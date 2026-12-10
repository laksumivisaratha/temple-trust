import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, HeartHandshake, Users, FileText } from 'lucide-react';
import api, { getBackendOrigin } from '../services/api';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';

export const FestivalDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/festivals/${id}`);
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load festival campaign details.'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading festival ledger..." />;
  if (error || !data?.festival) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-800">
          {error || 'Festival campaign not found.'}
        </div>
      </div>
    );
  }

  const { festival, contributions, expenses } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/festivals"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-temple-green hover:text-temple-saffron mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Festival Campaigns
      </Link>

      {/* Banner Card */}
      <div className="temple-pattern-bg rounded-3xl p-6 sm:p-10 text-white shadow-elevated">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-widest text-temple-gold-light">
            {festival.templeId?.name} • {festival.templeId?.location}
          </span>
          <StatusBadge status={festival.status} />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold mt-3">{festival.name}</h1>
        <p className="mt-3 text-sm sm:text-base text-temple-ivory/85 max-w-3xl leading-relaxed">
          {festival.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-6 text-xs text-temple-ivory/80">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-temple-gold-light" />
            {formatDate(festival.startDate)} – {formatDate(festival.endDate)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-temple-gold-light" />
            {festival.donorCount} Verified Contributions
          </span>
        </div>

        <div className="mt-6 max-w-2xl">
          <div className="flex justify-between text-xs font-semibold mb-1.5">
            <span className="text-temple-gold-light">
              {festival.progressPercent}% Raised ({formatCurrency(festival.amountCollected)})
            </span>
            <span>Goal: {formatCurrency(festival.targetAmount)}</span>
          </div>
          <div className="h-3 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-temple-gold to-temple-saffron-light"
              style={{ width: `${festival.progressPercent}%` }}
            />
          </div>
        </div>

        {festival.status !== 'completed' && (
          <div className="mt-6">
            <Link
              to={`/donate?templeId=${festival.templeId?._id}&festivalId=${festival._id}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-temple-saffron hover:bg-temple-saffron-light text-white text-sm font-semibold shadow-lg"
            >
              <HeartHandshake className="w-4 h-4" /> Contribute to This Festival
            </Link>
          </div>
        )}
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5 mt-8">
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs text-temple-charcoal/65">Target Contribution</p>
          <p className="mt-1 text-2xl font-bold text-temple-charcoal tabular-nums">
            {formatCurrency(festival.targetAmount)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs text-temple-charcoal/65">Amount Collected</p>
          <p className="mt-1 text-2xl font-bold text-temple-green tabular-nums">
            {formatCurrency(festival.amountCollected)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs text-temple-charcoal/65">Approved Spent</p>
          <p className="mt-1 text-2xl font-bold text-temple-saffron tabular-nums">
            {formatCurrency(festival.amountSpent)}
          </p>
        </div>
        <div className="bg-temple-green rounded-2xl p-5 shadow-card text-white">
          <p className="text-xs text-temple-ivory/75">Remaining Balance</p>
          <p className="mt-1 text-2xl font-bold text-temple-gold-light tabular-nums">
            {formatCurrency(festival.remainingBalance)}
          </p>
        </div>
      </div>

      {/* Donor Records & Expense Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Donor Contribution Records
          </h2>
          {contributions.length === 0 ? (
            <p className="text-sm text-temple-charcoal/65">No verified contributions yet.</p>
          ) : (
            <div className="divide-y divide-temple-ivory-dark">
              {contributions.map((c) => (
                <div key={c._id} className="py-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-temple-charcoal">{c.donorName}</p>
                    <p className="text-xs text-temple-charcoal/60 font-mono">
                      {c.donationId} • {formatDate(c.paymentDate)}
                    </p>
                  </div>
                  <span className="font-bold text-temple-green tabular-nums">
                    {formatCurrency(c.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Festival Expense Breakdown
          </h2>
          {expenses.length === 0 ? (
            <p className="text-sm text-temple-charcoal/65">
              No approved festival expenses published yet.
            </p>
          ) : (
            <div className="divide-y divide-temple-ivory-dark">
              {expenses.map((exp) => (
                <div key={exp._id} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-temple-charcoal">{exp.title}</p>
                    <p className="text-xs text-temple-charcoal/65">
                      {exp.category} • {formatDate(exp.expenseDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-temple-saffron tabular-nums">
                      {formatCurrency(exp.amount)}
                    </span>
                    {exp.billDocument?.url && (
                      <a
                        href={`${getBackendOrigin()}${exp.billDocument.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-temple-ivory text-temple-green border border-temple-gold/30"
                      >
                        <FileText className="w-3.5 h-3.5" /> Bill
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FestivalDetailPage;
