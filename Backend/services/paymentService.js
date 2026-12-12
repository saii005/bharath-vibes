const Stripe = require('stripe');
const paypal = require('@paypal/checkout-server-sdk');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const PLANS = [
  {
    id: 'starter',
    name: 'Starter Explorer',
    emoji: '🌱',
    priceMonthly: 14,
    priceAnnual: 120,
    description: 'Ideal for 1 student exploring core modules',
    features: [
      '1 Student Account',
      'All Published Video Lessons',
      'Basic Quizzes & Stars',
      'Standard Screen Time Controls'
    ],
    color: '#138808',
    colorLight: '#e9f7e7',
    colorBorder: '#a6dfa1'
  },
  {
    id: 'family',
    name: 'Family Pro',
    emoji: '👨‍👩‍👧',
    priceMonthly: 29,
    priceAnnual: 260,
    description: 'Most popular for families with up to 3 learners',
    features: [
      'Up to 3 Student Accounts',
      'Full Curriculum & Interactive Quizzes',
      'Parental Lock Hours & Minute Limits',
      'Detailed Gradebook & Teacher Feedback',
      'Direct Teacher Messaging'
    ],
    highlight: true,
    color: '#000080',
    colorLight: '#eef0fa',
    colorBorder: '#b8c0ea'
  },
  {
    id: 'academy',
    name: 'Academy All-Access',
    emoji: '🎓',
    priceMonthly: 49,
    priceAnnual: 450,
    description: 'Unlimited access + live virtual tutoring cohorts',
    features: [
      'Unlimited Students',
      'Live Sessions & Virtual Classrooms',
      '1-on-1 Instructor Rubric Review',
      'Priority Parent Support',
      'Custom Learning Paths'
    ],
    color: '#FF9933',
    colorLight: '#fff3e6',
    colorBorder: '#ffd1a3'
  }
];

const getPlanById = (planId) => PLANS.find((p) => p.id === planId) || null;

const getCapabilities = () => ({
  stripeEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
  paypalEnabled: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
  sandboxMode: !process.env.STRIPE_SECRET_KEY && !(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET)
});

const getStripeClient = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
};

const getPayPalClient = () => {
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) return null;
  const Environment =
    process.env.PAYPAL_MODE === 'live'
      ? paypal.core.LiveEnvironment
      : paypal.core.SandboxEnvironment;
  const env = new Environment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET);
  return new paypal.core.PayPalHttpClient(env);
};

/**
 * Creates a checkout session via Stripe, PayPal, or built-in Sandbox mode.
 */
const createCheckoutSession = async ({ user, plan, billingCycle, provider, returnBaseUrl }) => {
  const amountDollars = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
  const amountCents = amountDollars * 100;
  const baseUrl = (returnBaseUrl || 'http://localhost:5173').replace(/\/$/, '');

  // 1. Live Stripe Checkout when STRIPE_SECRET_KEY is configured
  const stripe = getStripeClient();
  if (provider === 'stripe' && stripe) {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Bharath Vibes — ${plan.name} (${billingCycle})`,
              description: plan.description
            },
            unit_amount: amountCents
          },
          quantity: 1
        }
      ],
      metadata: {
        userId: user._id.toString(),
        planId: plan.id,
        billingCycle
      },
      success_url: `${baseUrl}/parents/billing?checkout=success&provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/parents/billing?checkout=cancelled`
    });

    return {
      mode: 'redirect',
      provider: 'stripe',
      sessionId: session.id,
      checkoutUrl: session.url,
      amountCents
    };
  }

  // 2. Live PayPal Order when PAYPAL_CLIENT_ID + PAYPAL_CLIENT_SECRET are configured
  const ppClient = getPayPalClient();
  if (provider === 'paypal' && ppClient) {
    const request = new paypal.orders.OrdersCreateRequest();
    request.prefer('return=representation');
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [
        {
          amount: {
            currency_code: 'USD',
            value: amountDollars.toFixed(2)
          },
          description: `Bharath Vibes — ${plan.name} (${billingCycle})`,
          custom_id: `${user._id.toString()}:${plan.id}:${billingCycle}`
        }
      ],
      application_context: {
        brand_name: 'Bharath Vibes LMS',
        return_url: `${baseUrl}/parents/billing?checkout=success&provider=paypal`,
        cancel_url: `${baseUrl}/parents/billing?checkout=cancelled`
      }
    });

    const response = await ppClient.execute(request);
    const approveLink = response.result.links?.find((l) => l.rel === 'approve')?.href;

    return {
      mode: 'redirect',
      provider: 'paypal',
      sessionId: response.result.id,
      checkoutUrl: approveLink,
      amountCents
    };
  }

  // 3. Built-in Sandbox Checkout (when live keys aren't set)
  const sessionId = `sbx_${provider || 'card'}_${Date.now()}_${Math.round(Math.random() * 1e6)}`;
  return {
    mode: 'sandbox',
    provider: provider === 'paypal' || provider === 'stripe' ? provider : 'sandbox',
    sessionId,
    checkoutUrl: null,
    amountCents
  };
};

/**
 * Verifies payment completion for Stripe / PayPal / Sandbox sessions.
 */
const verifyCheckoutSession = async ({ sessionId, provider }) => {
  if (sessionId && sessionId.startsWith('sbx_')) {
    return { paid: true, provider: provider || 'sandbox' };
  }

  const stripe = getStripeClient();
  if (provider === 'stripe' && stripe && sessionId) {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return {
      paid: session.payment_status === 'paid',
      provider: 'stripe',
      customerId: session.customer ? String(session.customer) : '',
      metadata: session.metadata || {}
    };
  }

  const ppClient = getPayPalClient();
  if (provider === 'paypal' && ppClient && sessionId) {
    const request = new paypal.orders.OrdersCaptureRequest(sessionId);
    request.requestBody({});
    const response = await ppClient.execute(request);
    return {
      paid: response.result.status === 'COMPLETED',
      provider: 'paypal'
    };
  }

  return { paid: false, provider: provider || 'sandbox' };
};

/**
 * Generates an official Tiranga-styled PDF invoice receipt using pdf-lib.
 */
const generateInvoicePdf = async (invoice, user) => {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 420]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const saffron = rgb(1, 0.6, 0.2);
  const navy = rgb(0, 0, 0.5);
  const green = rgb(0.075, 0.533, 0.031);
  const slate = rgb(0.35, 0.4, 0.5);

  // Tiranga top stripe
  page.drawRectangle({ x: 0, y: 408, width: 198, height: 12, color: saffron });
  page.drawRectangle({ x: 198, y: 408, width: 199, height: 12, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 397, y: 408, width: 198, height: 12, color: green });

  // Brand header
  page.drawText('Bharath Vibes LMS', { x: 40, y: 365, size: 22, font: fontBold, color: navy });
  page.drawText('Official Payment Receipt', { x: 40, y: 344, size: 11, font: fontRegular, color: slate });

  page.drawText(invoice.invoiceNumber, { x: 410, y: 365, size: 14, font: fontBold, color: navy });
  page.drawText(`Status: ${String(invoice.status).toUpperCase()}`, { x: 410, y: 345, size: 10, font: fontBold, color: green });

  // Divider
  page.drawLine({ start: { x: 40, y: 325 }, end: { x: 555, y: 325 }, thickness: 1, color: rgb(0.88, 0.9, 0.95) });

  // Billed To & Payment Details
  page.drawText('BILLED TO', { x: 40, y: 298, size: 9, font: fontBold, color: slate });
  page.drawText(user?.name || 'Parent Account', { x: 40, y: 280, size: 12, font: fontBold, color: navy });
  page.drawText(user?.email || '', { x: 40, y: 263, size: 10, font: fontRegular, color: slate });

  const paidDate = invoice.paidAt ? new Date(invoice.paidAt).toDateString() : new Date(invoice.createdAt).toDateString();
  page.drawText('PAYMENT DATE', { x: 340, y: 298, size: 9, font: fontBold, color: slate });
  page.drawText(paidDate, { x: 340, y: 280, size: 11, font: fontBold, color: navy });
  page.drawText(`Method: ${String(invoice.provider || 'sandbox').toUpperCase()}`, { x: 340, y: 263, size: 10, font: fontRegular, color: slate });

  // Line Item Box
  page.drawRectangle({ x: 40, y: 175, width: 515, height: 60, color: rgb(0.98, 0.985, 1), borderColor: navy, borderWidth: 0.6 });
  page.drawText('SUBSCRIPTION PLAN', { x: 55, y: 215, size: 9, font: fontBold, color: slate });
  page.drawText('BILLING CYCLE', { x: 310, y: 215, size: 9, font: fontBold, color: slate });
  page.drawText('AMOUNT PAID', { x: 455, y: 215, size: 9, font: fontBold, color: slate });

  page.drawText(invoice.planName, { x: 55, y: 192, size: 13, font: fontBold, color: navy });
  page.drawText(invoice.billingCycle.toUpperCase(), { x: 310, y: 192, size: 11, font: fontBold, color: saffron });
  page.drawText(`$${(invoice.amountCents / 100).toFixed(2)} ${invoice.currency || 'USD'}`, { x: 455, y: 192, size: 13, font: fontBold, color: green });

  // Footer
  page.drawText('Thank you for empowering learning with Bharath Vibes.', { x: 40, y: 65, size: 10, font: fontRegular, color: slate });
  page.drawRectangle({ x: 0, y: 0, width: 595, height: 8, color: green });

  return await pdfDoc.save();
};

module.exports = {
  PLANS,
  getPlanById,
  getCapabilities,
  getStripeClient,
  createCheckoutSession,
  verifyCheckoutSession,
  generateInvoicePdf
};
