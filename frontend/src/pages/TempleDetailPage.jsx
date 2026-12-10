import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Calendar, ArrowLeft, HeartHandshake, FileText } from 'lucide-react';
import api, { getBackendOrigin } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import { LoadingSpinner, StatusBadge, TransparencyDisclaimer } from '../components/UIPrimitives';
import TempleIllustration from '../components/TempleIllustration';

export const TempleDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/temples/${id}`);
        setData(res.data);
      } catch (err) {
        setError(err?.response?.data?.message || 'Unable to load temple details.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading temple financial profile..." />;
  if (error || !data?.temple) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-800">
          {error || 'Temple not found.'}
        </div>
      </div>
    );
  }

  const { temple, festivals, recentApprovedExpenses } = data;
  const fs = temple.financialSummary || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/temples"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-temple-green hover:text-temple-saffron mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Temple Directory
      </Link>

      {/* Temple Hero Card */}
      <div className="bg-white rounded-3xl overflow-hidden shadow-card border border-temple-gold/25 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TempleIllustration image={temple.image} name={temple.name} className="h-64 lg:h-full w-full" />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-temple-saffron">
                <MapPin className="w-3.5 h-3.5" /> {temple.location}
              </span>
              <StatusBadge status={temple.status} />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-temple-green mt-2">
              {temple.name}
            </h1>
            {temple.deity && (
              <p className="text-sm font-medium text-temple-green/80 mt-1">
                Presiding Deity: {temple.deity}{' '}
                {temple.establishedYear ? `• Established ${temple.establishedYear}` : ''}
              </p>
            )}
            <p className="mt-4 text-sm text-temple-charcoal/80 leading-relaxed">
              {temple.description}
            </p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-temple-charcoal/75 bg-temple-ivory rounded-2xl p-4 border border-temple-gold/20">
              <div>
                <p className="font-semibold text-temple-green">Address</p>
                <p className="mt-0.5">{temple.address || temple.location}</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-temple-green">Trust Contact</p>
                {temple.contactDetails?.trusteeName && (
                  <p>Trustee: {temple.contactDetails.trusteeName}</p>
                )}
                {temple.contactDetails?.phone && (
                  <p className="flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {temple.contactDetails.phone}
                  </p>
                )}
                {temple.contactDetails?.email && (
                  <p className="flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {temple.contactDetails.email}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={`/donate?templeId=${temple._id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-temple-saffron hover:bg-temple-saffron/90 text-white text-sm font-semibold shadow-sm"
            >
              <HeartHandshake className="w-4 h-4" /> Donate to {temple.name.split(' ')[0]}
            </Link>
            <Link
              to={`/transparency?templeId=${temple._id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-temple-green text-temple-green hover:bg-temple-green hover:text-white text-sm font-semibold transition"
            >
              Full Financial Dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Temple Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs font-medium text-temple-charcoal/65">Verified Donations</p>
          <p className="mt-1 text-2xl font-bold text-temple-green tabular-nums">
            {formatCurrency(fs.totalDonations)}
          </p>
          <p className="text-xs text-temple-charcoal/60 mt-1">
            {fs.verifiedDonationCount || 0} verified receipts
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs font-medium text-temple-charcoal/65">Approved Expenses</p>
          <p className="mt-1 text-2xl font-bold text-temple-saffron tabular-nums">
            {formatCurrency(fs.totalApprovedExpenses)}
          </p>
          <p className="text-xs text-temple-charcoal/60 mt-1">
            {fs.approvedExpenseCount || 0} verified bills
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs font-medium text-temple-charcoal/65">Pending Expenses</p>
          <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
            {formatCurrency(fs.pendingExpenses)}
          </p>
          <p className="text-xs text-temple-charcoal/60 mt-1">Not deducted until approved</p>
        </div>
        <div className="bg-temple-green rounded-2xl p-5 shadow-card text-white">
          <p className="text-xs font-medium text-temple-ivory/75">Recorded Available Balance</p>
          <p className="mt-1 text-2xl font-bold text-temple-gold-light tabular-nums">
            {formatCurrency(fs.recordedBalance)}
          </p>
          <p className="text-xs text-temple-ivory/70 mt-1">Verified Donations - Approved Expenses</p>
        </div>
      </div>

      <TransparencyDisclaimer className="mt-6" />

      {/* Festivals & Approved Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Festival Campaigns
          </h2>
          {festivals.length === 0 ? (
            <p className="text-sm text-temple-charcoal/65">No festival campaigns listed for this temple yet.</p>
          ) : (
            <div className="space-y-4">
              {festivals.map((fest) => (
                <div
                  key={fest._id}
                  className="p-4 rounded-2xl bg-temple-ivory/70 border border-temple-gold/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl font-bold text-temple-green">
                        {fest.name}
                      </h3>
                      <p className="text-xs text-temple-charcoal/70 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(fest.startDate)} – {formatDate(fest.endDate)}
                      </p>
                    </div>
                    <StatusBadge status={fest.status} />
                  </div>
                  <p className="mt-2 text-xs text-temple-charcoal/80">{fest.description}</p>
                  <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                    <span className="text-temple-green">
                      Target: {formatCurrency(fest.targetAmount)}
                    </span>
                    <div className="flex gap-3">
                      <Link to={`/festivals/${fest._id}`} className="text-temple-green hover:underline">
                        View Ledger
                      </Link>
                      <Link
                        to={`/donate?templeId=${temple._id}&festivalId=${fest._id}`}
                        className="text-temple-saffron hover:underline"
                      >
                        Contribute →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Recent Approved Expenses
          </h2>
          {recentApprovedExpenses.length === 0 ? (
            <p className="text-sm text-temple-charcoal/65">No approved expenses published yet.</p>
          ) : (
            <div className="divide-y divide-temple-ivory-dark">
              {recentApprovedExpenses.map((exp) => (
                <div key={exp._id} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-temple-charcoal">{exp.title}</p>
                    <p className="text-xs text-temple-charcoal/65">
                      {exp.category} • {formatDate(exp.expenseDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-temple-green text-sm tabular-nums">
                      {formatCurrency(exp.amount)}
                    </span>
                    {exp.billDocument?.url && (
                      <a
                        href={`${getBackendOrigin()}${exp.billDocument.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-temple-ivory text-temple-green border border-temple-gold/30 hover:bg-temple-gold/20"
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

export default TempleDetailPage;
