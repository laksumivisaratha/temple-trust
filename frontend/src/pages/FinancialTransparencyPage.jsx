import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Download,
  FileSpreadsheet,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Clock,
  Wallet,
} from 'lucide-react';
import api, { downloadAuthorizedFile } from '../services/api';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge, TransparencyDisclaimer } from '../components/UIPrimitives';

export const FinancialTransparencyPage = () => {
  const [searchParams] = useSearchParams();
  const [temples, setTemples] = useState([]);
  const [templeId, setTempleId] = useState(searchParams.get('templeId') || 'all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/temples', { params: { limit: 50 } })
      .then((res) => setTemples(res.data.temples || []))
      .catch(() => {});
  }, []);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reports/summary', {
        params: {
          templeId,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      setSummary(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load financial transparency dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [templeId, startDate, endDate]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleDownloadStatement = async (format) => {
    const now = new Date();
    setDownloading(format);
    try {
      await downloadAuthorizedFile(
        '/reports/download',
        `TempleTrust-Statement-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
          2,
          '0'
        )}.${format}`,
        {
          format,
          templeId,
          month: now.getMonth() + 1,
          year: now.getFullYear(),
        }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Download failed.'));
    } finally {
      setDownloading('');
    }
  };

  const ov = summary?.overview || {};
  const comparisonData = [
    {
      name: 'Verified Ledger',
      'Verified Donations': ov.totalDonations || 0,
      'Approved Expenses': ov.totalApprovedExpenses || 0,
      'Pending Expenses': ov.pendingExpenses || 0,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Real-Time Open Ledger
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            Financial Transparency Dashboard
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            Every rupee tracked directly from verified Razorpay inflows and dual-approved vendor
            bills. Pending and rejected transactions are strictly separated from verified balances.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => handleDownloadStatement('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-temple-green text-white text-sm font-semibold hover:bg-temple-green-light"
          >
            <Download className="w-4 h-4" />
            {downloading === 'pdf' ? 'Exporting...' : 'Download Statement (PDF)'}
          </button>
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => handleDownloadStatement('csv')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-temple-gold/50 text-temple-green text-sm font-semibold hover:bg-temple-ivory-dark"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {downloading === 'csv' ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-temple-gold/25 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div>
          <label className="text-xs font-semibold text-temple-green block mb-1">Filter Temple</label>
          <select
            value={templeId}
            onChange={(e) => setTempleId(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            <option value="all">All Registered Temples (Consolidated)</option>
            {temples.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-temple-green block mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-temple-green block mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          />
        </div>
      </div>

      <TransparencyDisclaimer />

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Reconciling verified ledger..." />
      ) : (
        <>
          {/* Core 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span>TOTAL VERIFIED DONATIONS</span>
                <TrendingUp className="w-4 h-4" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-temple-green tabular-nums">
                {formatCurrency(ov.totalDonations)}
              </p>
              <p className="text-xs text-temple-charcoal/65 mt-1">
                {ov.verifiedDonationCount || 0} verified receipts •{' '}
                {ov.pendingDonationCount || 0} pending excluded
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
              <div className="flex items-center justify-between text-xs font-semibold text-temple-saffron">
                <span>APPROVED EXPENSES</span>
                <TrendingDown className="w-4 h-4" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-temple-saffron tabular-nums">
                {formatCurrency(ov.totalApprovedExpenses)}
              </p>
              <p className="text-xs text-temple-charcoal/65 mt-1">
                {ov.approvedExpenseCount || 0} dual-verified bills
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-card border border-amber-200">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
                <span>PENDING EXPENSES</span>
                <Clock className="w-4 h-4" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
                {formatCurrency(ov.pendingExpenses)}
              </p>
              <p className="text-xs text-temple-charcoal/65 mt-1">
                {ov.pendingExpenseCount || 0} awaiting review (NOT deducted)
              </p>
            </div>

            <div className="bg-temple-green text-white rounded-2xl p-5 shadow-elevated border border-temple-gold/40">
              <div className="flex items-center justify-between text-xs font-semibold text-temple-gold-light">
                <span>AVAILABLE RECORDED BALANCE</span>
                <Wallet className="w-4 h-4" />
              </div>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-temple-gold-light tabular-nums">
                {formatCurrency(ov.recordedBalance)}
              </p>
              <p className="text-xs text-temple-ivory/75 mt-1">
                Verified Donations − Approved Expenses
              </p>
            </div>
          </div>

          {/* Charts Row 1: Donation vs Expense & Monthly Financial Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Donations vs. Expenses Comparison
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD2" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="Verified Donations" fill="#0F3D2E" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="Approved Expenses" fill="#D97724" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="Pending Expenses" fill="#C59B27" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Monthly Financial Trends
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary?.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD2" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="donations"
                      name="Verified Donations"
                      stroke="#0F3D2E"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Approved Expenses"
                      stroke="#D97724"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 2: Category-wise Expenses & Festival-wise Collections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-bold text-temple-green">
                  Category-Wise Approved Expenses
                </h2>
                <Link to="/expenses" className="text-xs font-semibold text-temple-saffron hover:underline">
                  Inspect Bills →
                </Link>
              </div>

              {(summary?.categoryExpenses || []).length === 0 ? (
                <p className="text-sm text-temple-charcoal/60 py-6">No approved expenses in range.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.categoryExpenses} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD2" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="category" type="category" width={135} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="amount" name="Approved Spent" fill="#0F3D2E" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-bold text-temple-green">
                  Festival-Wise Collections
                </h2>
                <Link to="/festivals" className="text-xs font-semibold text-temple-saffron hover:underline">
                  View Campaigns →
                </Link>
              </div>

              {(summary?.festivalCollections || []).length === 0 ? (
                <p className="text-sm text-temple-charcoal/60 py-6">
                  No festival collections recorded in range.
                </p>
              ) : (
                <div className="space-y-3">
                  {summary.festivalCollections.map((f) => (
                    <div
                      key={f.festivalId}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-temple-ivory border border-temple-gold/20"
                    >
                      <div>
                        <p className="font-semibold text-sm text-temple-green">{f.festivalName}</p>
                        <p className="text-xs text-temple-charcoal/65">{f.count} verified gifts</p>
                      </div>
                      <span className="font-bold text-temple-green tabular-nums">
                        {formatCurrency(f.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Financial Activities with explicit Verification Status */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-temple-green">
                  Recent Financial Activities
                </h2>
                <p className="text-xs text-temple-charcoal/65">
                  Verified, Pending, and Rejected transactions are clearly labeled; only Verified /
                  Approved items enter the recorded balance.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-temple-green">
                <ShieldCheck className="w-4 h-4 text-temple-gold" /> Real-Time Ledger
              </span>
            </div>

            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-temple-ivory-dark text-xs uppercase text-temple-charcoal/65">
                  <th className="py-3 pr-4">Ref ID</th>
                  <th className="py-3 pr-4">Activity</th>
                  <th className="py-3 pr-4">Temple</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Verification Status</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-temple-ivory-dark">
                {(summary?.recentActivities || []).map((act, idx) => (
                  <tr key={`${act.referenceId}-${idx}`} className="hover:bg-temple-ivory/40">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-temple-green">
                      {act.referenceId}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-temple-charcoal">{act.title}</p>
                      <p className="text-xs text-temple-charcoal/60">{act.subtitle}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">{act.templeName}</td>
                    <td className="py-3 pr-4 text-xs text-temple-charcoal/70">
                      {formatDate(act.date)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={act.status} />
                    </td>
                    <td
                      className={`py-3 text-right font-bold tabular-nums ${
                        act.type === 'donation' ? 'text-emerald-700' : 'text-temple-saffron'
                      }`}
                    >
                      {act.type === 'donation' ? '+' : '-'} {formatCurrency(act.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default FinancialTransparencyPage;
