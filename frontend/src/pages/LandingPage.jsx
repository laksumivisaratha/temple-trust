import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  Receipt,
  Landmark,
  HeartHandshake,
  Calendar,
  MapPin,
  Sparkles,
  CheckCircle2,
  Quote,
} from 'lucide-react';
import api, { getBackendOrigin } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import { AnimatedCounter, StatusBadge, TransparencyDisclaimer } from '../components/UIPrimitives';
import TempleIllustration from '../components/TempleIllustration';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose Temple & Purpose',
    desc: 'Select a registered temple, choose a specific cause like Annadhanam or Renovation, or contribute to a festival campaign.',
    icon: Landmark,
  },
  {
    step: '02',
    title: 'Backend-Verified Payment',
    desc: 'Every Razorpay transaction is cryptographically verified on our server before being marked as a confirmed donation.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Instant PDF Receipt',
    desc: 'Receive a unique Donation Reference ID and downloadable official receipt linked directly to the ledger.',
    icon: Receipt,
  },
  {
    step: '04',
    title: 'Dual-Control Expense Proof',
    desc: 'Temple expenses require uploaded vendor bills and secondary admin approval before appearing on public dashboards.',
    icon: FileCheck2,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Knowing exactly how much went toward daily Annadhanam rice procurement and seeing the verified invoice gives our family immense peace of mind.',
    author: 'Lakshmi Narasimhan',
    role: 'Monthly Donor, Chennai',
  },
  {
    quote:
      'Dual-control expense approval and automatic monthly opening/closing balances eliminated manual spreadsheet reconciliation for our trustees.',
    author: 'Sundaresan V.',
    role: 'Temple Trust Treasurer, Madurai',
  },
  {
    quote:
      'Having read-only access to pending vs. approved bills alongside automated discrepancy alerts makes statutory review fast and reliable.',
    author: 'CA Vidya Balasubramanian',
    role: 'Independent Financial Reviewer',
  },
];

export const LandingPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await api.get('/dashboard/overview');
        setData(res.data);
      } catch (err) {
        console.error('Failed to load landing overview:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, []);

  const stats = data?.stats || {
    totalDonations: 0,
    totalApprovedExpenses: 0,
    registeredTemples: 0,
    verifiedTransactions: 0,
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden temple-pattern-bg text-temple-ivory">
        {/* Decorative Temple Mandala SVG Backdrop */}
        <svg
          viewBox="0 0 600 600"
          className="hidden md:block absolute -right-28 -top-24 w-[540px] h-[540px] opacity-10 pointer-events-none"
          fill="none"
        >
          <circle cx="300" cy="300" r="260" stroke="#C59B27" strokeWidth="2" strokeDasharray="8 8" />
          <circle cx="300" cy="300" r="200" stroke="#E5C358" strokeWidth="1.5" />
          <circle cx="300" cy="300" r="140" stroke="#C59B27" strokeWidth="1.5" strokeDasharray="4 6" />
          <path d="M300 40L325 120H275L300 40Z" fill="#C59B27" />
          <path d="M300 560L325 480H275L300 560Z" fill="#C59B27" />
          <path d="M40 300L120 275V325L40 300Z" fill="#C59B27" />
          <path d="M560 300L480 275V325L560 300Z" fill="#C59B27" />
        </svg>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-temple-gold/40 text-temple-gold-light text-xs font-semibold tracking-wide uppercase mb-6">
                <Sparkles className="w-3.5 h-3.5" />
                Public Temple Financial Transparency Platform
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] text-white">
                Every Donation Deserves{' '}
                <span className="text-temple-gold-light italic">Transparency.</span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-temple-ivory/85 max-w-2xl leading-relaxed">
                TempleTrust empowers devotees to contribute with confidence while giving every
                registered temple a verifiable digital ledger—from instant PDF receipts and festival
                budgets to bill-backed expense approvals and monthly financial statements.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/donate"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-temple-saffron hover:bg-temple-saffron-light text-white font-semibold shadow-lg transition-all"
                >
                  <HeartHandshake className="w-5 h-5" />
                  Donate Now
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/transparency"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-temple-gold/50 text-white font-semibold transition-all"
                >
                  Explore Financial Reports
                </Link>
              </div>
            </motion.div>

            {/* Right Live Ledger Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-temple-gold/35 p-6 sm:p-7 shadow-elevated">
                <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-5">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-temple-gold-light font-semibold">
                      Live Verified Ledger
                    </p>
                    <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                      Platform Stewardship
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-semibold">
                    Live MongoDB
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-black/20 p-4 border border-white/10">
                    <p className="text-xs text-temple-ivory/70">Total Verified Donations</p>
                    <p className="mt-1 text-xl sm:text-2xl font-bold text-temple-gold-light tabular-nums">
                      {loading ? '...' : <AnimatedCounter value={stats.totalDonations} prefix="₹" />}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/20 p-4 border border-white/10">
                    <p className="text-xs text-temple-ivory/70">Total Approved Expenses</p>
                    <p className="mt-1 text-xl sm:text-2xl font-bold text-white tabular-nums">
                      {loading ? (
                        '...'
                      ) : (
                        <AnimatedCounter value={stats.totalApprovedExpenses} prefix="₹" />
                      )}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/20 p-4 border border-white/10">
                    <p className="text-xs text-temple-ivory/70">Registered Temples</p>
                    <p className="mt-1 text-xl sm:text-2xl font-bold text-white tabular-nums">
                      {loading ? '...' : <AnimatedCounter value={stats.registeredTemples} />}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/20 p-4 border border-white/10">
                    <p className="text-xs text-temple-ivory/70">Verified Transactions</p>
                    <p className="mt-1 text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
                      {loading ? '...' : <AnimatedCounter value={stats.verifiedTransactions} />}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-temple-ivory/80">
                  <span>Recorded Balance Available</span>
                  <span className="font-bold text-temple-gold-light text-sm tabular-nums">
                    {formatCurrency(stats.recordedBalance || 0)}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            End-to-End Accountability
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-temple-green mt-2">
            How TempleTrust Works
          </h2>
          <p className="mt-3 text-sm sm:text-base text-temple-charcoal/75">
            Designed with strict financial controls so devotees and temple boards share one
            verifiable source of truth.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                className="bg-white rounded-2xl p-6 shadow-card border border-temple-gold/20 hover:shadow-elevated transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-temple-green/10 text-temple-green flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-temple-gold bg-temple-ivory px-2.5 py-1 rounded-full border border-temple-gold/30">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-temple-green">{item.title}</h3>
                <p className="mt-2 text-sm text-temple-charcoal/75 leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Why Transparency Matters */}
      <section className="bg-temple-ivory-dark/70 border-y border-temple-gold/25 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
              Sacred Trust & Modern Governance
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-temple-green mt-2">
              Why Transparency Matters
            </h2>
            <p className="mt-4 text-temple-charcoal/80 leading-relaxed">
              Devotees contribute generously toward Annadhanam, daily rituals, heritage preservation,
              and charitable education. Transparency transforms goodwill into enduring institutional
              trust.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-temple-charcoal/85">
              {[
                'No pending or failed payment is ever inflated into verified donation totals.',
                'Administrators cannot approve their own expense submissions—dual verification is mandatory.',
                'Public dashboards protect donor privacy while showing exact category-wise fund utilization.',
                'Independent auditors inspect supporting bills and detect anomalies in read-only mode.',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-temple-green shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-temple-gold/30">
            <h3 className="font-display text-2xl font-bold text-temple-green">
              Financial Integrity Equation
            </h3>
            <p className="mt-2 text-sm text-temple-charcoal/75">
              Every figure published on TempleTrust strictly follows real-time database reconciliation:
            </p>
            <div className="mt-5 p-4 rounded-2xl bg-temple-green text-white font-mono text-xs sm:text-sm space-y-2">
              <div className="flex justify-between">
                <span>(+) Verified Donations</span>
                <span className="text-temple-gold-light">{formatCurrency(stats.totalDonations)}</span>
              </div>
              <div className="flex justify-between">
                <span>(-) Approved Expenses</span>
                <span className="text-rose-200">{formatCurrency(stats.totalApprovedExpenses)}</span>
              </div>
              <div className="border-t border-white/20 pt-2 flex justify-between font-bold text-temple-gold-light">
                <span>(=) Recorded Balance</span>
                <span>{formatCurrency(stats.recordedBalance || 0)}</span>
              </div>
            </div>
            <TransparencyDisclaimer className="mt-5" />
          </div>
        </div>
      </section>

      {/* Featured Temples */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
              Verified Partners
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-temple-green mt-1">
              Featured Registered Temples
            </h2>
          </div>
          <Link
            to="/temples"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-temple-green hover:text-temple-saffron transition"
          >
            View All Temples <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.featuredTemples || []).map((temple) => (
            <div
              key={temple._id}
              className="bg-white rounded-2xl overflow-hidden shadow-card border border-temple-gold/20 hover:shadow-elevated transition-all flex flex-col"
            >
              <TempleIllustration image={temple.image} name={temple.name} className="h-40 w-full" />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-1 text-xs font-medium text-temple-saffron mb-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {temple.location}
                </div>
                <h3 className="font-display text-xl font-bold text-temple-green leading-snug">
                  {temple.name}
                </h3>
                <p className="mt-2 text-xs text-temple-charcoal/75 line-clamp-3 flex-1">
                  {temple.description}
                </p>
                <div className="mt-4 pt-3 border-t border-temple-ivory-dark flex items-center justify-between gap-2">
                  <Link
                    to={`/temples/${temple._id}`}
                    className="text-xs font-semibold text-temple-green hover:underline"
                  >
                    View Ledger
                  </Link>
                  <Link
                    to={`/donate?templeId=${temple._id}`}
                    className="px-3 py-1.5 rounded-lg bg-temple-green text-white text-xs font-semibold hover:bg-temple-green-light transition"
                  >
                    Donate
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Verified Expenses & Active Festivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Verified Expenses */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 shadow-card border border-temple-gold/25">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-temple-saffron">
                Approved Ledger
              </p>
              <h2 className="font-display text-2xl font-bold text-temple-green">
                Recent Verified Expenses
              </h2>
            </div>
            <Link
              to="/expenses"
              className="text-xs font-semibold text-temple-green hover:text-temple-saffron inline-flex items-center gap-1"
            >
              All Expenses <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-temple-ivory-dark">
            {(data?.recentApprovedExpenses || []).length === 0 ? (
              <p className="text-sm text-temple-charcoal/60 py-6">No approved expenses yet.</p>
            ) : (
              data.recentApprovedExpenses.map((exp) => (
                <div key={exp._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-temple-charcoal">{exp.title}</span>
                      <StatusBadge status={exp.status} />
                    </div>
                    <p className="text-xs text-temple-charcoal/65 mt-0.5">
                      {exp.templeId?.name} • {exp.category} • {formatDate(exp.expenseDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-temple-green tabular-nums">
                      {formatCurrency(exp.amount)}
                    </span>
                    {exp.billDocument?.url && (
                      <a
                        href={`${getBackendOrigin()}${exp.billDocument.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-temple-ivory text-temple-green border border-temple-gold/30 hover:bg-temple-gold/15"
                      >
                        Bill PDF
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Festival Campaigns */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 shadow-card border border-temple-gold/25">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-temple-saffron">
                Dedicated Tracking
              </p>
              <h2 className="font-display text-2xl font-bold text-temple-green">
                Festival Campaigns
              </h2>
            </div>
            <Link
              to="/festivals"
              className="text-xs font-semibold text-temple-green hover:text-temple-saffron inline-flex items-center gap-1"
            >
              All Festivals <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {(data?.activeFestivals || []).map((fest) => (
              <div
                key={fest._id}
                className="p-4 rounded-2xl bg-temple-ivory/70 border border-temple-gold/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-temple-green">{fest.name}</h4>
                    <p className="text-xs text-temple-charcoal/65 mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {fest.templeId?.name}
                    </p>
                  </div>
                  <StatusBadge status={fest.status} />
                </div>

                <div className="mt-3">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-temple-green tabular-nums">
                      Raised: {formatCurrency(fest.amountCollected)}
                    </span>
                    <span className="text-temple-charcoal/65 tabular-nums">
                      Goal: {formatCurrency(fest.targetAmount)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-temple-ivory-dark overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${fest.progressPercent}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8 }}
                      className="h-full rounded-full bg-gradient-to-r from-temple-green to-temple-gold"
                    />
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <Link
                    to={`/festivals/${fest._id}`}
                    className="text-xs font-semibold text-temple-saffron hover:underline"
                  >
                    Track Contributions →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-temple-green text-temple-ivory py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-gold-light">
              Community Confidence
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
              Trusted by Devotees, Trustees & Auditors
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.author}
                className="rounded-2xl bg-white/10 border border-temple-gold/30 p-6 flex flex-col justify-between"
              >
                <div>
                  <Quote className="w-6 h-6 text-temple-gold-light mb-3 opacity-80" />
                  <p className="text-sm text-temple-ivory/90 leading-relaxed">"{t.quote}"</p>
                </div>
                <div className="mt-5 pt-4 border-t border-white/15">
                  <p className="font-semibold text-sm text-white">{t.author}</p>
                  <p className="text-xs text-temple-gold-light">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
