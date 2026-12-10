import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  HeartHandshake,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  EyeOff,
  CreditCard,
  XCircle,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { DONATION_PURPOSES, formatCurrency, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner } from '../components/UIPrimitives';

const PRESET_AMOUNTS = [501, 1101, 2501, 5001, 11001];

export const DonatePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [temples, setTemples] = useState([]);
  const [festivals, setFestivals] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [templeId, setTempleId] = useState(searchParams.get('templeId') || '');
  const [festivalId, setFestivalId] = useState(searchParams.get('festivalId') || '');
  const [amount, setAmount] = useState('1101');
  const [purpose, setPurpose] = useState(
    searchParams.get('festivalId') ? 'Festival Contributions' : 'Annadhanam'
  );
  const [donorName, setDonorName] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [notes, setNotes] = useState('');

  const [step, setStep] = useState(1); // 1: Form, 2: Review
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [gatewayModal, setGatewayModal] = useState(null); // { order, donation }
  const [gatewayFeedback, setGatewayFeedback] = useState('');

  useEffect(() => {
    if (user?.name && !donorName) {
      setDonorName(user.name);
    }
  }, [user, donorName]);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [tRes, fRes] = await Promise.all([
          api.get('/temples', { params: { limit: 50 } }),
          api.get('/festivals'),
        ]);
        const tList = tRes.data.temples || [];
        setTemples(tList);
        setFestivals(fRes.data.festivals || []);

        if (!searchParams.get('templeId') && tList.length > 0) {
          setTempleId(tList[0]._id);
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load temples and festivals.'));
      } finally {
        setLoadingInit(false);
      }
    };
    loadInitial();
  }, [searchParams]);

  const templeFestivals = festivals.filter(
    (f) => String(f.templeId?._id || f.templeId) === String(templeId) && f.status !== 'completed'
  );

  const selectedTemple = temples.find((t) => String(t._id) === String(templeId));
  const selectedFestival = festivals.find((f) => String(f._id) === String(festivalId));

  const handleReview = (e) => {
    e.preventDefault();
    setError('');

    if (!templeId) {
      setError('Please select a registered temple.');
      return;
    }
    const numAmt = Number(amount);
    if (!Number.isFinite(numAmt) || numAmt < 1) {
      setError('Please enter a valid donation amount (minimum ₹1).');
      return;
    }
    if (purpose === 'Festival Contributions' && templeFestivals.length > 0 && !festivalId) {
      setError('Please select which festival campaign you are contributing to.');
      return;
    }
    setStep(2);
  };

  const initiatePayment = async () => {
    setError('');
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/donate${window.location.search}` } } });
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/donations/create-order', {
        templeId,
        festivalId: festivalId || null,
        amount: Number(amount),
        purpose,
        anonymous,
        donorName: donorName || user?.name,
        notes,
      });

      const { order, donation } = data;

      if (order.mode === 'razorpay_test' && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'TempleTrust',
          description: `${selectedTemple?.name || 'Temple'} - ${purpose}`,
          order_id: order.orderId,
          handler: async (response) => {
            try {
              const verifyRes = await api.post('/donations/verify', {
                donationId: donation._id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              navigate(`/donations/confirmation/${verifyRes.data.donation._id}`);
            } catch (vErr) {
              setError(getErrorMessage(vErr, 'Payment signature verification failed.'));
            }
          },
          prefill: {
            name: user?.name || donorName,
            email: user?.email,
            contact: user?.phone || '',
          },
          theme: { color: '#0F3D2E' },
        });
        rzp.open();
      } else {
        // Open secure Razorpay Test Mode Simulator modal
        setGatewayFeedback('');
        setGatewayModal({ order, donation });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not initiate payment order.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxSuccess = async () => {
    if (!gatewayModal) return;
    setSubmitting(true);
    setGatewayFeedback('');
    try {
      const { data } = await api.post('/donations/sandbox-complete', {
        donationId: gatewayModal.donation._id,
        orderId: gatewayModal.order.orderId,
      });
      setGatewayModal(null);
      navigate(`/donations/confirmation/${data.donation._id}`);
    } catch (err) {
      setGatewayFeedback(getErrorMessage(err, 'Verification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxFailure = async () => {
    if (!gatewayModal) return;
    setSubmitting(true);
    try {
      await api.post('/donations/mark-failed', {
        donationId: gatewayModal.donation._id,
        orderId: gatewayModal.order.orderId,
        reason: 'Simulated payment failure in Razorpay test mode',
      });
      setGatewayModal(null);
      setError(
        'Payment failed or declined at gateway. Transaction was recorded as FAILED and NOT added to verified donations.'
      );
      setStep(1);
    } catch (err) {
      setGatewayFeedback(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxPending = () => {
    setGatewayModal(null);
    setError(
      'Payment left in PENDING status. Pending transactions are never displayed as verified donations until gateway verification succeeds.'
    );
    setStep(1);
  };

  if (loadingInit) return <LoadingSpinner label="Preparing donation portal..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
          Verified Online Offering
        </p>
        <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
          Make a Transparent Donation
        </h1>
        <p className="mt-2 text-sm text-temple-charcoal/75">
          Every contribution is cryptographically verified on our backend before generating your
          official PDF receipt.
        </p>
      </div>

      {!isAuthenticated && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              Sign in as a Devotee to save receipts to your profile and track your contribution
              history.
            </span>
          </div>
          <Link
            to="/login"
            state={{ from: { pathname: `/donate${window.location.search}` } }}
            className="px-4 py-1.5 rounded-xl bg-temple-green text-white font-semibold text-xs shrink-0 text-center"
          >
            Login / Register
          </Link>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-temple-gold/25">
          {/* Progress Steps */}
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-temple-ivory-dark text-xs font-semibold">
            <span
              className={`px-3 py-1 rounded-full ${
                step === 1 ? 'bg-temple-green text-white' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              1. Donation Details
            </span>
            <span className="h-px flex-1 bg-temple-gold/30" />
            <span
              className={`px-3 py-1 rounded-full ${
                step === 2 ? 'bg-temple-green text-white' : 'bg-temple-ivory-dark text-temple-charcoal/60'
              }`}
            >
              2. Review & Pay
            </span>
          </div>

          {step === 1 ? (
            <form onSubmit={handleReview} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-temple-green mb-1.5">
                  Select Registered Temple *
                </label>
                <select
                  value={templeId}
                  onChange={(e) => {
                    setTempleId(e.target.value);
                    setFestivalId('');
                  }}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
                >
                  <option value="">-- Choose a Temple --</option>
                  {temples.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} ({t.location})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-temple-green mb-2">
                  Donation Amount (INR) *
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRESET_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmount(String(amt))}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                        Number(amount) === amt
                          ? 'bg-temple-green text-white border-temple-green'
                          : 'bg-temple-ivory/60 text-temple-green border-temple-gold/35 hover:border-temple-green'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="10000000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  placeholder="Enter custom amount in ₹"
                  className="w-full px-4 py-3 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 text-base font-bold text-temple-green tabular-nums focus:outline-none focus:ring-2 focus:ring-temple-green/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-temple-green mb-1.5">
                    Donation Purpose *
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => {
                      setPurpose(e.target.value);
                      if (e.target.value !== 'Festival Contributions') {
                        setFestivalId('');
                      }
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
                  >
                    {DONATION_PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-temple-green mb-1.5">
                    Link to Festival Campaign (Optional)
                  </label>
                  <select
                    value={festivalId}
                    onChange={(e) => {
                      setFestivalId(e.target.value);
                      if (e.target.value) setPurpose('Festival Contributions');
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
                  >
                    <option value="">General / No Specific Festival</option>
                    {templeFestivals.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-temple-green mb-1.5">
                    Donor Name (for Receipt)
                  </label>
                  <input
                    type="text"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-temple-green mb-1.5">
                    Prayer / Sankalpam Note (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={250}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Family well-being, Annadhanam seva"
                    className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl bg-temple-ivory border border-temple-gold/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-temple-green"
                />
                <div className="text-sm">
                  <span className="font-semibold text-temple-green flex items-center gap-1.5">
                    <EyeOff className="w-4 h-4 text-temple-saffron" />
                    Make this an Anonymous Donation
                  </span>
                  <p className="text-xs text-temple-charcoal/70 mt-0.5">
                    Your name will appear as "Anonymous Devotee" on all public transparency
                    dashboards, while you can still download your official receipt from your profile.
                  </p>
                </div>
              </label>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-temple-green hover:bg-temple-green-light text-white font-semibold text-sm shadow-sm transition"
              >
                Review Donation Summary →
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-bold text-temple-green">
                Confirm Your Offering Details
              </h2>

              <div className="rounded-2xl bg-temple-ivory p-5 border border-temple-gold/30 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-temple-charcoal/70">Temple</span>
                  <span className="font-semibold text-temple-green">{selectedTemple?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-temple-charcoal/70">Purpose</span>
                  <span className="font-semibold">{purpose}</span>
                </div>
                {selectedFestival && (
                  <div className="flex justify-between">
                    <span className="text-temple-charcoal/70">Festival Campaign</span>
                    <span className="font-semibold text-temple-saffron">{selectedFestival.name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-temple-charcoal/70">Public Display</span>
                  <span className="font-semibold">
                    {anonymous ? 'Anonymous Devotee' : donorName || user?.name || 'Devotee'}
                  </span>
                </div>
                <div className="pt-3 border-t border-temple-gold/25 flex justify-between items-center">
                  <span className="font-semibold text-temple-green">Total Contribution</span>
                  <span className="text-2xl font-bold text-temple-green tabular-nums">
                    {formatCurrency(amount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="sm:w-1/3 py-3 rounded-xl border border-temple-gold/40 text-temple-charcoal font-semibold text-sm hover:bg-temple-ivory"
                >
                  ← Edit Details
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={initiatePayment}
                  className="sm:w-2/3 py-3.5 rounded-xl bg-temple-saffron hover:bg-temple-saffron/90 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
                >
                  <CreditCard className="w-4 h-4" />
                  {submitting
                    ? 'Initiating Razorpay Order...'
                    : isAuthenticated
                    ? `Proceed to Razorpay (${formatCurrency(amount)})`
                    : 'Login to Complete Payment'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Security Guarantee Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-temple-green text-temple-ivory rounded-3xl p-6 shadow-card">
            <div className="flex items-center gap-2 text-temple-gold-light font-semibold text-sm mb-3">
              <ShieldCheck className="w-5 h-5" />
              Payment Security Guarantees
            </div>
            <ul className="space-y-3 text-xs text-temple-ivory/85 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-temple-gold-light shrink-0 mt-0.5" />
                <span>Backend HMAC-SHA256 Razorpay signature verification before recording.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-temple-gold-light shrink-0 mt-0.5" />
                <span>Duplicate payment IDs are automatically blocked at database & API level.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-temple-gold-light shrink-0 mt-0.5" />
                <span>Failed or incomplete attempts are never counted as verified donations.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-temple-gold-light shrink-0 mt-0.5" />
                <span>Instant PDF receipt generated with unique Donation ID.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 text-xs text-temple-charcoal/80 space-y-2">
            <p className="font-semibold text-temple-green text-sm flex items-center gap-1.5">
              <HeartHandshake className="w-4 h-4 text-temple-saffron" /> Where Your Offering Goes
            </p>
            <p className="leading-relaxed">
              Verified donations immediately credit the temple's recorded balance. Every rupee
              spent from this pool requires an invoice upload and secondary trustee verification.
            </p>
          </div>
        </div>
      </div>

      {/* Razorpay Test Mode Interactive Gateway Modal */}
      {gatewayModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-elevated border border-temple-gold/40">
            <div className="bg-temple-green px-6 py-5 text-white">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-widest text-temple-gold-light font-bold">
                  Razorpay Test Mode
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-white/15">Sandbox</span>
              </div>
              <h3 className="font-display text-2xl font-bold mt-1">{selectedTemple?.name}</h3>
              <p className="text-2xl font-bold text-temple-gold-light mt-2 tabular-nums">
                {formatCurrency(amount)}
              </p>
              <p className="text-[11px] font-mono text-white/70 mt-1">
                Order: {gatewayModal.order.orderId}
              </p>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-xs text-temple-charcoal/75 leading-relaxed">
                Test payment verification outcomes directly against the backend ledger:
              </p>

              {gatewayFeedback && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs">{gatewayFeedback}</div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleSandboxSuccess}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Verifying Signature...' : 'Authorize Test Payment (Success)'}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSandboxFailure}
                className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <XCircle className="w-4 h-4" />
                Simulate Gateway Failure
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSandboxPending}
                className="w-full py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <Clock className="w-4 h-4" />
                Cancel / Leave Pending
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonatePage;
