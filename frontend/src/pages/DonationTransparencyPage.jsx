import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { EyeOff, HeartHandshake, Calendar, Filter } from 'lucide-react';
import api from '../services/api';
import { DONATION_PURPOSES, formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge, TransparencyDisclaimer } from '../components/UIPrimitives';

const CHART_COLORS = ['#0F3D2E', '#C59B27', '#D97724', '#185944', '#E5C358', '#5A6560'];

export const DonationTransparencyPage = () => {
  const [temples, setTemples] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [filters, setFilters] = useState({
    templeId: 'all',
    purpose: 'all',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/temples', { params: { limit: 50 } })
      .then((res) => setTemples(res.data.temples || []))
      .catch(() => {});
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/dashboard/donations', {
        params: {
          templeId: filters.templeId,
          purpose: filters.purpose,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        },
      });
      setAnalytics(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load donation analytics.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = analytics?.summary || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Public Contribution Ledger
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            Donation Transparency Dashboard
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            Verified online donations across temples, purposes, and festivals. Donor emails, phone
            numbers, and anonymous donor identities are strictly protected.
          </p>
        </div>

        <Link
          to="/donate"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-temple-saffron text-white font-semibold text-sm hover:bg-temple-saffron/90 shrink-0"
        >
          <HeartHandshake className="w-4 h-4" /> Contribute Now
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-temple-gold/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        <div>
          <label className="text-xs font-semibold text-temple-green flex items-center gap-1 mb-1">
            <Filter className="w-3 h-3" /> Temple
          </label>
          <select
            value={filters.templeId}
            onChange={(e) => setFilters({ ...filters, templeId: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            <option value="all">All Registered Temples</option>
            {temples.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-temple-green mb-1 block">
            Donation Purpose
          </label>
          <select
            value={filters.purpose}
            onChange={(e) => setFilters({ ...filters, purpose: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            <option value="all">All Purposes</option>
            {DONATION_PURPOSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-temple-green flex items-center gap-1 mb-1">
            <Calendar className="w-3 h-3" /> From Date
          </label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-temple-green flex items-center gap-1 mb-1">
            <Calendar className="w-3 h-3" /> To Date
          </label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Aggregating verified donations..." />
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-temple-green text-white rounded-2xl p-5 shadow-card">
              <p className="text-xs text-temple-ivory/75">Total Verified Donations</p>
              <p className="text-2xl font-bold text-temple-gold-light mt-1 tabular-nums">
                {formatCurrency(summary.totalDonations)}
              </p>
              <p className="text-xs text-temple-ivory/70 mt-1">
                {summary.verifiedCount || 0} verified transactions
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
              <p className="text-xs text-temple-charcoal/65">Received This Month</p>
              <p className="text-2xl font-bold text-temple-green mt-1 tabular-nums">
                {formatCurrency(summary.thisMonthDonations)}
              </p>
              <p className="text-xs text-temple-charcoal/60 mt-1">
                {summary.thisMonthCount || 0} donations this month
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
              <p className="text-xs text-temple-charcoal/65 flex items-center gap-1">
                <EyeOff className="w-3.5 h-3.5 text-temple-saffron" /> Anonymous Donations
              </p>
              <p className="text-2xl font-bold text-temple-saffron mt-1 tabular-nums">
                {formatCurrency(summary.anonymousTotal)}
              </p>
              <p className="text-xs text-temple-charcoal/60 mt-1">
                {summary.anonymousCount || 0} privacy-protected offerings
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
              <p className="text-xs text-temple-charcoal/65">Active Festival Funds</p>
              <p className="text-2xl font-bold text-temple-charcoal mt-1 tabular-nums">
                {analytics?.byFestival?.length || 0}
              </p>
              <p className="text-xs text-temple-charcoal/60 mt-1">Tracked festival pools</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Monthly Donation Trend
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.trends || []}>
                    <defs>
                      <linearGradient id="donGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0F3D2E" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#0F3D2E" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD2" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      name="Verified Donations"
                      stroke="#0F3D2E"
                      strokeWidth={2.5}
                      fill="url(#donGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Donations by Purpose
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics?.byPurpose || []}
                      dataKey="amount"
                      nameKey="purpose"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {(analytics?.byPurpose || []).map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs mt-2">
                {(analytics?.byPurpose || []).map((p, idx) => (
                  <div key={p.purpose} className="flex items-center gap-1.5 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="truncate text-temple-charcoal/80">{p.purpose}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Festival Collections Bar Chart */}
          {(analytics?.byFestival || []).length > 0 && (
            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Donations by Festival Campaign
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byFestival}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD2" />
                    <XAxis dataKey="festivalName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="amount" name="Collected" fill="#C59B27" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Recent Verified Donations Table */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
            <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
              Recent Verified Donations (Privacy-Protected)
            </h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-temple-ivory-dark text-xs uppercase text-temple-charcoal/65">
                  <th className="py-3 pr-4">Reference ID</th>
                  <th className="py-3 pr-4">Donor</th>
                  <th className="py-3 pr-4">Temple</th>
                  <th className="py-3 pr-4">Purpose</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-temple-ivory-dark">
                {(analytics?.recentDonations || []).map((d) => (
                  <tr key={d._id} className="hover:bg-temple-ivory/50">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-temple-green">
                      {d.donationId}
                    </td>
                    <td className="py-3 pr-4">
                      {d.anonymous ? (
                        <span className="inline-flex items-center gap-1 text-xs text-temple-charcoal/70 italic">
                          <EyeOff className="w-3 h-3" /> Anonymous Devotee
                        </span>
                      ) : (
                        d.donorDisplayName
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs">{d.templeName}</td>
                    <td className="py-3 pr-4 text-xs">
                      {d.purpose}
                      {d.festivalName && (
                        <span className="block text-[11px] text-temple-saffron">
                          {d.festivalName}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-temple-charcoal/70">
                      {formatDate(d.paymentDate)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status="Verified" />
                    </td>
                    <td className="py-3 text-right font-bold text-temple-green tabular-nums">
                      {formatCurrency(d.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <TransparencyDisclaimer />
        </>
      )}
    </div>
  );
};

export default DonationTransparencyPage;
