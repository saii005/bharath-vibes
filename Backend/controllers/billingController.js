const User = require('../models/User');
const Invoice = require('../models/Invoice');
const paymentService = require('../services/paymentService');

const buildInvoiceNumber = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${year}-${rand}`;
};

const computePeriodEnd = (billingCycle) => {
  const days = billingCycle === 'annual' ? 365 : 30;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

// GET /api/billing/plans
exports.getPlans = async (req, res) => {
  res.json({
    plans: paymentService.PLANS,
    capabilities: paymentService.getCapabilities()
  });
};

// GET /api/billing/summary
exports.getBillingSummary = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('subscription name email');
    const invoices = await Invoice.find({ user: req.user._id }).sort({ createdAt: -1 });

    const subscription = user?.subscription || {
      planId: 'starter',
      billingCycle: 'monthly',
      status: 'active',
      provider: 'sandbox'
    };

    res.json({
      subscription,
      invoices,
      capabilities: paymentService.getCapabilities()
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load billing summary.', error: err.message });
  }
};

// POST /api/billing/checkout
exports.createCheckout = async (req, res) => {
  try {
    const { planId, billingCycle = 'monthly', provider = 'stripe' } = req.body;
    const plan = paymentService.getPlanById(planId);
    if (!plan) {
      return res.status(400).json({ message: 'Invalid subscription plan selected.' });
    }
    if (!['monthly', 'annual'].includes(billingCycle)) {
      return res.status(400).json({ message: 'Invalid billingCycle. Use monthly or annual.' });
    }

    const session = await paymentService.createCheckoutSession({
      user: req.user,
      plan,
      billingCycle,
      provider,
      returnBaseUrl: req.headers.origin || process.env.CLIENT_URL
    });

    const invoice = await Invoice.create({
      user: req.user._id,
      invoiceNumber: buildInvoiceNumber(),
      planId: plan.id,
      planName: `${plan.name} (${billingCycle === 'annual' ? 'Annual' : 'Monthly'})`,
      billingCycle,
      amountCents: session.amountCents,
      provider: session.provider,
      providerSessionId: session.sessionId,
      status: 'pending'
    });

    res.status(201).json({
      mode: session.mode,
      provider: session.provider,
      sessionId: session.sessionId,
      checkoutUrl: session.checkoutUrl,
      amountCents: session.amountCents,
      plan,
      billingCycle,
      invoiceId: invoice._id
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to initiate checkout.', error: err.message });
  }
};

// POST /api/billing/confirm
exports.confirmCheckout = async (req, res) => {
  try {
    const { sessionId, planId, billingCycle = 'monthly', provider = 'sandbox' } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required.' });
    }

    const verification = await paymentService.verifyCheckoutSession({ sessionId, provider });
    if (!verification.paid) {
      return res.status(402).json({ message: 'Payment has not been completed.' });
    }

    let invoice = await Invoice.findOne({ providerSessionId: sessionId, user: req.user._id });
    const resolvedPlanId = invoice?.planId || planId;
    const resolvedCycle = invoice?.billingCycle || billingCycle;
    const plan = paymentService.getPlanById(resolvedPlanId);

    if (!plan) {
      return res.status(400).json({ message: 'Unknown subscription plan.' });
    }

    if (invoice) {
      invoice.status = 'paid';
      invoice.paidAt = new Date();
      await invoice.save();
    } else {
      const amountDollars = resolvedCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
      invoice = await Invoice.create({
        user: req.user._id,
        invoiceNumber: buildInvoiceNumber(),
        planId: plan.id,
        planName: `${plan.name} (${resolvedCycle === 'annual' ? 'Annual' : 'Monthly'})`,
        billingCycle: resolvedCycle,
        amountCents: amountDollars * 100,
        provider: verification.provider,
        providerSessionId: sessionId,
        status: 'paid',
        paidAt: new Date()
      });
    }

    const subscriptionUpdate = {
      planId: plan.id,
      billingCycle: resolvedCycle,
      status: 'active',
      provider: verification.provider,
      stripeCustomerId: verification.customerId || '',
      currentPeriodEnd: computePeriodEnd(resolvedCycle)
    };

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { subscription: subscriptionUpdate } },
      { returnDocument: 'after' }
    ).select('subscription');

    res.json({
      message: `Subscription upgraded to ${plan.name}!`,
      subscription: user.subscription,
      invoice
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to confirm payment.', error: err.message });
  }
};

// POST /api/billing/cancel
exports.cancelSubscription = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { 'subscription.status': 'cancelled' } },
      { returnDocument: 'after' }
    ).select('subscription');

    res.json({
      message: 'Subscription has been cancelled.',
      subscription: user?.subscription
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to cancel subscription.', error: err.message });
  }
};

// GET /api/billing/invoices/:invoiceId/receipt
exports.downloadInvoiceReceipt = async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.invoiceId, user: req.user._id });
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found.' });
    }

    const pdfBytes = await paymentService.generateInvoicePdf(invoice, req.user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate PDF receipt.', error: err.message });
  }
};

// POST /api/billing/webhook/stripe
exports.handleStripeWebhook = async (req, res) => {
  const stripe = paymentService.getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    return res.status(200).json({ received: true, mode: 'unconfigured' });
  }

  try {
    const sig = req.headers['stripe-signature'];
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { userId, planId, billingCycle } = session.metadata || {};
      if (userId && planId) {
        await Invoice.findOneAndUpdate(
          { providerSessionId: session.id },
          { $set: { status: 'paid', paidAt: new Date() } }
        );
        await User.findByIdAndUpdate(userId, {
          $set: {
            subscription: {
              planId,
              billingCycle: billingCycle || 'monthly',
              status: 'active',
              provider: 'stripe',
              stripeCustomerId: session.customer ? String(session.customer) : '',
              currentPeriodEnd: computePeriodEnd(billingCycle || 'monthly')
            }
          }
        });
      }
    }

    res.json({ received: true });
  } catch (err) {
    res.status(400).json({ message: `Webhook error: ${err.message}` });
  }
};
