import { useEffect, useState, useCallback } from 'react';
import { Download, FileSpreadsheet, CheckCircle2, Save, Calendar } from 'lucide-react';
import api, { downloadAuthorizedFile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge, TransparencyDisclaimer } from '../components/UIPrimitives';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MonthlyReportsPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const now = new Date();

  const [temples, setTemples] = useState([]);
  const [templeId, setTempleId] = useState('all');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [report, setReport] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/temples', { params: { limit: 50 } }), api.get('/reports/list')])
      .then(([tRes, lRes]) => {
        setTemples(tRes.data.temples || []);
        setSavedReports(lRes.data.reports || []);
      })
      .catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reports/monthly', {
        params: { templeId, month, year },
      });
      setReport(data.report);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to compute monthly report.'));
    } finally {
      setLoading(false);
    }
  }, [templeId, month, year]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handlePublishReport = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await api.post('/reports/monthly', { templeId, month, year });
      setMessage('Monthly financial report snapshot published and saved to MongoDB.');
      const listRes = await api.get('/reports/list');
      setSavedReports(listRes.data.reports || []);
      loadReport();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to publish report.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (format) => {
    setDownloading(format);
    try {
      await downloadAuthorizedFile(
        '/reports/download',
        `TempleTrust-Report-${year}-${String(month).padStart(2, '0')}.${format}`,
        { format, templeId, month, year }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Download failed.'));
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Automated Period Reconciliation
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            Monthly Financial Reports
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            Automatically calculates Opening Balance, Verified Donations, Approved Expenses,
            Category & Festival breakdowns, and Closing Recorded Balance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {isAdmin && (
            <button
              type="button"
              disabled={saving}
              onClick={handlePublishReport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-temple-saffron hover:bg-temple-saffron/90 text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Publishing...' : 'Publish & Save Snapshot'}
            </button>
          )}
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => handleDownload('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-temple-green hover:bg-temple-green-light text-white text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            {downloading === 'pdf' ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => handleDownload('csv')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-temple-gold/50 text-temple-green text-sm font-semibold hover:bg-temple-ivory-dark"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {downloading === 'csv' ? 'Exporting CSV...' : 'Download CSV'}
          </button>
        </div>
      </div>

      {/* Period Selector */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-temple-gold/25 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <label className="text-xs font-semibold text-temple-green block mb-1">Temple Scope</label>
          <select
            value={templeId}
            onChange={(e) => setTempleId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            <option value="all">All Temples (Consolidated)</option>
            {temples.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-temple-green block mb-1">Month</label>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-temple-green block mb-1">Year</label>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {message && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Generating monthly financial statement..." />
      ) : report ? (
        <div className="space-y-6">
          {/* Statement Card */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-card border border-temple-gold/30">
            <div className="bg-temple-green text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-widest text-temple-gold-light font-semibold">
                  {report.templeName}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
                  Statement for {MONTHS[report.month - 1]} {report.year}
                </h2>
              </div>
              <StatusBadge status={report.isSaved ? 'Published' : 'Live Preview'} />
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-4 rounded-2xl bg-temple-ivory border border-temple-gold/25">
                <p className="text-xs text-temple-charcoal/65">Opening Balance</p>
                <p className="text-xl font-bold text-temple-charcoal mt-1 tabular-nums">
                  {formatCurrency(report.openingBalance)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <p className="text-xs text-emerald-800">(+) Verified Donations</p>
                <p className="text-xl font-bold text-emerald-800 mt-1 tabular-nums">
                  {formatCurrency(report.totalDonations)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200">
                <p className="text-xs text-temple-saffron">(-) Approved Expenses</p>
                <p className="text-xl font-bold text-temple-saffron mt-1 tabular-nums">
                  {formatCurrency(report.totalApprovedExpenses)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                <p className="text-xs text-amber-800">Pending (Excluded)</p>
                <p className="text-xl font-bold text-amber-800 mt-1 tabular-nums">
                  {formatCurrency(report.pendingExpensesAmount)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-temple-green text-white">
                <p className="text-xs text-temple-ivory/75">(=) Closing Balance</p>
                <p className="text-xl font-bold text-temple-gold-light mt-1 tabular-nums">
                  {formatCurrency(report.closingBalance)}
                </p>
              </div>
            </div>

            {/* Breakdowns */}
            <div className="px-6 pb-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-temple-gold/25 p-5">
                <h3 className="font-display text-xl font-bold text-temple-green mb-3">
                  Category-Wise Expense Breakdown
                </h3>
                {(report.categoryBreakdown || []).length === 0 ? (
                  <p className="text-sm text-temple-charcoal/60">
                    No approved expenses recorded in this month.
                  </p>
                ) : (
                  <div className="divide-y divide-temple-ivory-dark text-sm">
                    {report.categoryBreakdown.map((item) => (
                      <div key={item.category} className="py-2.5 flex justify-between">
                        <span>
                          {item.category}{' '}
                          <span className="text-xs text-temple-charcoal/60">({item.count})</span>
                        </span>
                        <span className="font-bold text-temple-green tabular-nums">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-temple-gold/25 p-5">
                <h3 className="font-display text-xl font-bold text-temple-green mb-3">
                  Festival Collections
                </h3>
                {(report.festivalCollections || []).length === 0 ? (
                  <p className="text-sm text-temple-charcoal/60">
                    No festival-specific contributions in this month.
                  </p>
                ) : (
                  <div className="divide-y divide-temple-ivory-dark text-sm">
                    {report.festivalCollections.map((f) => (
                      <div key={f.festivalId} className="py-2.5 flex justify-between">
                        <span>
                          {f.festivalName}{' '}
                          <span className="text-xs text-temple-charcoal/60">({f.count})</span>
                        </span>
                        <span className="font-bold text-temple-saffron tabular-nums">
                          {formatCurrency(f.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-temple-ivory border-t border-temple-gold/25 flex flex-wrap items-center justify-between gap-3 text-xs text-temple-charcoal/75">
              <span>
                Transactions: {report.transactionSummary?.verifiedDonationCount || 0} verified
                donations • {report.transactionSummary?.approvedExpenseCount || 0} approved expenses
                • {report.transactionSummary?.pendingExpenseCount || 0} pending •{' '}
                {report.transactionSummary?.rejectedExpenseCount || 0} rejected
              </span>
              <span>
                Source: {report.verificationInfo?.generatedByName || 'Platform Ledger'}
              </span>
            </div>
          </div>

          {/* Saved Historical Monthly Reports */}
          {savedReports.length > 0 && (
            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Published Monthly Report Archive
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {savedReports.map((sr) => (
                  <button
                    key={sr._id}
                    type="button"
                    onClick={() => {
                      setTempleId(sr.templeId?._id || 'all');
                      setMonth(sr.month);
                      setYear(sr.year);
                    }}
                    className="text-left p-4 rounded-2xl bg-temple-ivory/70 hover:bg-temple-ivory border border-temple-gold/25 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-temple-green flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-temple-saffron" />
                        {MONTHS[sr.month - 1]} {sr.year}
                      </span>
                      <StatusBadge status={sr.status} />
                    </div>
                    <p className="text-xs text-temple-charcoal/70 mt-1 truncate">
                      {sr.templeId?.name || 'All Registered Temples'}
                    </p>
                    <p className="text-sm font-bold text-temple-green mt-2 tabular-nums">
                      Closing: {formatCurrency(sr.closingBalance)}
                    </p>
                    <p className="text-[11px] text-temple-charcoal/55 mt-0.5">
                      Published {formatDate(sr.generatedAt)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <TransparencyDisclaimer />
        </div>
      ) : null}
    </div>
  );
};

export default MonthlyReportsPage;
