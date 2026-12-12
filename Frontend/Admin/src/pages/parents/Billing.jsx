import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CreditCard,
  Check,
  Sparkles,
  Receipt,
  ShieldCheck,
  Download,
  Zap,
  X,
  AlertCircle,
  Lock
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import AshokaChakra from '../../components/AshokaChakra';

export default function Billing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState({ planId: 'starter', billingCycle: 'monthly', status: 'active' });
  const [invoices, setInvoices] = useState([]);
  const [capabilities, setCapabilities] = useState({ stripeEnabled: false, paypalEnabled: false, sandboxMode: true });
  const [isAnnual, setIsAnnual] = useState(false);
  const [loading, setLoading] = useState(true);

  // Checkout Modal State
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [provider, setProvider] = useState('stripe');
  const [processing, setProcessing] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState(() =>
    searchParams.get('checkout') === 'cancelled' ? 'Checkout was cancelled. No charges were made.' : ''
  );

  const loadBilling = useCallback(async () => {
    try {
      const [plansRes, summaryRes] = await Promise.all([
        axiosClient.get('/billing/plans'),
        axiosClient.get('/billing/summary')
      ]);
      if (Array.isArray(plansRes.data?.plans)) {
        setPlans(plansRes.data.plans);
      }
      if (plansRes.data?.capabilities) {
        setCapabilities(plansRes.data.capabilities);
      }
      if (summaryRes.data?.subscription) {
        setSubscription(summaryRes.data.subscription);
        setIsAnnual(summaryRes.data.subscription.billingCycle === 'annual');
      }
      if (Array.isArray(summaryRes.data?.invoices)) {
        setInvoices(summaryRes.data.invoices);
      }
    } catch {
      setErrorMsg('Unable to load billing details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      axiosClient.get('/billing/plans'),
      axiosClient.get('/billing/summary')
    ])
      .then(([plansRes, summaryRes]) => {
        if (!active) return;
        if (Array.isArray(plansRes.data?.plans)) {
          setPlans(plansRes.data.plans);
        }
        if (plansRes.data?.capabilities) {
          setCapabilities(plansRes.data.capabilities);
        }
        if (summaryRes.data?.subscription) {
          setSubscription(summaryRes.data.subscription);
          setIsAnnual(summaryRes.data.subscription.billingCycle === 'annual');
        }
        if (Array.isArray(summaryRes.data?.invoices)) {
          setInvoices(summaryRes.data.invoices);
        }
      })
      .catch(() => {
        if (active) setErrorMsg('Unable to load billing details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Handle redirect return from live Stripe / PayPal checkout
  useEffect(() => {
    const status = searchParams.get('checkout');
    const sessionId = searchParams.get('session_id') || searchParams.get('token');
    const returnProvider = searchParams.get('provider') || 'stripe';

    if (status === 'success' && sessionId) {
      axiosClient
        .post('/billing/confirm', { sessionId, provider: returnProvider })
        .then(({ data }) => {
          setSuccessMsg(data.message || 'Payment confirmed and subscription activated!');
          loadBilling();
        })
        .catch((err) => {
          setErrorMsg(err.response?.data?.message || 'Could not confirm payment.');
        })
        .finally(() => {
          setSearchParams({});
        });
    } else if (status === 'cancelled') {
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, loadBilling]);

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!checkoutPlan || processing) return;

    setProcessing(true);
    setErrorMsg('');
    setSuccessMsg('');
    const cycle = isAnnual ? 'annual' : 'monthly';

    try {
      const { data: session } = await axiosClient.post('/billing/checkout', {
        planId: checkoutPlan.id,
        billingCycle: cycle,
        provider
      });

      if (session.mode === 'redirect' && session.checkoutUrl) {
        window.location.href = session.checkoutUrl;
        return;
      }

      // Sandbox Checkout Confirmation
      const { data: confirmRes } = await axiosClient.post('/billing/confirm', {
        sessionId: session.sessionId,
        planId: checkoutPlan.id,
        billingCycle: cycle,
        provider: session.provider
      });

      setSubscription(confirmRes.subscription);
      setCheckoutPlan(null);
      setSuccessMsg(confirmRes.message || `Upgraded to ${checkoutPlan.name}!`);
      await loadBilling();
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Checkout failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelPlan = async () => {
    if (!window.confirm('Are you sure you want to cancel your active subscription?')) return;
    setErrorMsg('');
    try {
      const { data } = await axiosClient.post('/billing/cancel');
      setSubscription(data.subscription);
      setSuccessMsg('Subscription cancelled. You retain access until the end of your current period.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to cancel subscription.');
    }
  };

  const handleDownloadReceipt = async (inv) => {
    try {
      setDownloadingId(inv._id);
      const response = await axiosClient.get(`/billing/invoices/${inv._id}/receipt`, {
        responseType: 'blob'
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `${inv.invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      setErrorMsg('Failed to download PDF receipt.');
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <AshokaChakra size={44} color="#1B2440" fast />
        <p className="text-xs font-bold text-[#1B2440]">Loading subscription &amp; invoices…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden tiranga-hero-bg rounded-3xl p-6 md:p-8 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#D96B38] flex items-center justify-center shadow-md shrink-0">
              <CreditCard size={26} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-white">Billing &amp; Subscriptions</h1>
                <span
                  className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    subscription.status === 'active'
                      ? 'bg-[#2F6F48] text-white'
                      : 'bg-[#D96B38] text-white'
                  }`}
                >
                  {subscription.planId} • {subscription.status}
                </span>
              </div>
              <p className="text-sm text-white/80 mt-0.5">
                {capabilities.sandboxMode
                  ? 'Sandbox Checkout active (configure Stripe/PayPal keys in .env for live processing)'
                  : 'Secured by Stripe & PayPal Checkout'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1 bg-white/15 backdrop-blur-sm p-1 rounded-2xl border border-white/25">
              <button
                onClick={() => setIsAnnual(false)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  !isAnnual ? 'bg-white text-[#1B2440] shadow-sm' : 'text-white/80 hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsAnnual(true)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  isAnnual ? 'bg-white text-[#1B2440] shadow-sm' : 'text-white/80 hover:text-white'
                }`}
              >
                Annual
                <span className="bg-[#D96B38] text-white text-[10px] px-1.5 py-0.5 rounded-md font-black">
                  Save 25%
                </span>
              </button>
            </div>

            {subscription.status === 'active' && (
              <button
                onClick={handleCancelPlan}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-bold transition cursor-pointer"
              >
                Cancel Plan
              </button>
            )}
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#2F6F48] text-white text-sm font-bold glow-green">
          <ShieldCheck size={18} className="shrink-0" /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#D96B38]/15 border border-[#D96B38]/40 text-[#9a4600] text-sm font-bold">
          <AlertCircle size={18} className="shrink-0" /> {errorMsg}
        </div>
      )}

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrent =
            subscription.planId === plan.id &&
            subscription.status === 'active' &&
            subscription.billingCycle === (isAnnual ? 'annual' : 'monthly');
          const price = isAnnual ? plan.priceAnnual : plan.priceMonthly;
          const period = isAnnual ? '/year' : '/month';

          return (
            <div
              key={plan.id}
              className={`relative rounded-3xl flex flex-col justify-between transition-all duration-300 overflow-hidden bg-white card-hover ${
                isCurrent ? 'ring-2 ring-offset-2' : 'border border-[#1B2440]/12'
              }`}
              style={isCurrent ? { boxShadow: `0 10px 30px ${plan.color}25`, borderColor: plan.color } : {}}
            >
              <div className="h-1.5 w-full" style={{ background: plan.color }} />
              <div className="p-6 flex-1 space-y-5 relative">
                {plan.highlight && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full text-white"
                    style={{ background: plan.color }}
                  >
                    <Zap size={10} /> Most Popular
                  </span>
                )}

                <div className="space-y-1">
                  <div className="text-3xl">{plan.emoji}</div>
                  <h3 className="font-black text-[#1B2440] text-lg mt-2">{plan.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{plan.description}</p>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-[#1B2440]">${price}</span>
                  <span className="text-sm font-semibold text-slate-400">{period}</span>
                  {isAnnual && (
                    <span className="ml-auto text-xs text-[#2F6F48] font-bold bg-[#2F6F48]/10 px-2 py-0.5 rounded-full">
                      Save ${plan.priceMonthly * 12 - plan.priceAnnual}
                    </span>
                  )}
                </div>

                <div className="pt-4 border-t space-y-3" style={{ borderColor: plan.colorBorder }}>
                  {plan.features.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: plan.colorLight }}
                      >
                        <Check size={11} style={{ color: plan.color }} />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 pb-6">
                <button
                  onClick={() => !isCurrent && setCheckoutPlan(plan)}
                  disabled={isCurrent}
                  className="w-full py-3 rounded-2xl text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-default"
                  style={
                    isCurrent
                      ? { background: plan.color, color: 'white' }
                      : { background: plan.colorLight, color: plan.color, border: `1px solid ${plan.colorBorder}` }
                  }
                >
                  {isCurrent ? <><Check size={16} /> Current Active Plan</> : <><Sparkles size={14} /> Select &amp; Pay</>}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Invoice History */}
      <div className="tiranga-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2">
            <Receipt size={20} className="text-[#D96B38]" /> Payment &amp; Invoice History
          </h2>
          <span className="text-xs text-slate-500 font-medium">{invoices.length} records</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#1B2440]/10">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#1B2440]/[0.04] border-b border-[#1B2440]/10">
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider">Invoice ID</th>
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider">Date</th>
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider">Plan</th>
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider">Method</th>
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider">Amount</th>
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider">Status</th>
                <th className="pb-3 pt-4 px-4 font-black text-[#1B2440] uppercase tracking-wider text-right">PDF Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.length > 0 ? (
                invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-[#D96B38]/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#1B2440]">{inv.invoiceNumber}</td>
                    <td className="py-4 px-4 text-slate-500">
                      {new Date(inv.paidAt || inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4 text-slate-700 font-semibold">{inv.planName}</td>
                    <td className="py-4 px-4 uppercase font-bold text-[10px] text-slate-500">{inv.provider}</td>
                    <td className="py-4 px-4 font-black text-[#1B2440]">
                      ${((inv.amountCents || 0) / 100).toFixed(2)}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1 font-bold px-3 py-1 rounded-full border uppercase text-[10px] ${
                          inv.status === 'paid'
                            ? 'bg-[#2F6F48]/12 text-[#2F6F48] border-[#2F6F48]/30'
                            : 'bg-[#D96B38]/15 text-[#b85600] border-[#D96B38]/40'
                        }`}
                      >
                        {inv.status === 'paid' && <Check size={11} />} {inv.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={() => handleDownloadReceipt(inv)}
                        disabled={downloadingId === inv._id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1B2440]/8 hover:bg-[#1B2440] text-[#1B2440] hover:text-white font-bold text-[11px] transition cursor-pointer disabled:opacity-50"
                        title="Download Official PDF Receipt"
                      >
                        <Download size={13} />
                        {downloadingId === inv._id ? 'Generating…' : 'Receipt PDF'}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400">
                    No invoices recorded yet. Select a plan above to subscribe.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 bg-[#1B2440]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#1B2440]/15 space-y-5">
            <div className="h-1 tiranga-ribbon rounded-full" />
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-[#1B2440]">Complete Subscription</h3>
                <p className="text-xs text-slate-500">
                  {checkoutPlan.name} ({isAnnual ? 'Annual' : 'Monthly'})
                </p>
              </div>
              <button
                onClick={() => setCheckoutPlan(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-[#1B2440] hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#D96B38]/10 border border-[#D96B38]/35 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#b85600] uppercase">Total Due Today</p>
                <p className="text-2xl font-black text-[#1B2440]">
                  ${isAnnual ? checkoutPlan.priceAnnual : checkoutPlan.priceMonthly}.00 USD
                </p>
              </div>
              <span className="text-3xl">{checkoutPlan.emoji}</span>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1B2440]">Select Payment Gateway</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setProvider('stripe')}
                    className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                      provider === 'stripe'
                        ? 'border-[#1B2440] bg-[#1B2440]/8'
                        : 'border-slate-200 hover:border-[#D96B38]'
                    }`}
                  >
                    <p className="text-xs font-black text-[#1B2440]">💳 Card (Stripe)</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {capabilities.stripeEnabled ? 'Live Checkout' : 'Sandbox Mode'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProvider('paypal')}
                    className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                      provider === 'paypal'
                        ? 'border-[#2F6F48] bg-[#2F6F48]/10'
                        : 'border-slate-200 hover:border-[#D96B38]'
                    }`}
                  >
                    <p className="text-xs font-black text-[#1B2440]">🅿️ PayPal</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {capabilities.paypalEnabled ? 'Live Checkout' : 'Sandbox Mode'}
                    </p>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <Lock size={13} className="text-[#2F6F48] shrink-0" />
                <span>
                  {capabilities.sandboxMode
                    ? 'Demo Sandbox mode: immediately activates plan and generates a downloadable PDF receipt.'
                    : 'You will be securely redirected to complete payment.'}
                </span>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="w-1/2 py-3 bg-[#2F6F48] hover:bg-[#245A39] text-white text-xs font-bold rounded-2xl transition glow-green disabled:opacity-50 cursor-pointer"
                >
                  {processing ? 'Processing…' : 'Pay & Activate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
