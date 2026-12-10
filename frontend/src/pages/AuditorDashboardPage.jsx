import { useEffect, useState } from 'react';
import {
  FileSearch,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  FileText,
  Lock,
} from 'lucide-react';
import api, { downloadAuthorizedFile, getBackendOrigin } from '../services/api';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge, TransparencyDisclaimer } from '../components/UIPrimitives';

export const AuditorDashboardPage = () => {
  const [auditCheck, setAuditCheck] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [donations, setDonations] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAuditorData = async () => {
      try {
        const [checkRes, expRes, donRes, logRes] = await Promise.all([
          api.get('/reports/audit-check'),
          api.get('/expenses', { params: { limit: 40 } }),
          api.get('/donations', { params: { status: 'verified', limit: 25 } }),
          api.get('/reports/audit-logs', { params: { limit: 30 } }),
        ]);
        setAuditCheck(checkRes.data);
        setExpenses(expRes.data.expenses || []);
        setDonations(donRes.data.donations || []);
        setLogs(logRes.data.logs || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load auditor portal.'));
      } finally {
        setLoading(false);
      }
    };
    loadAuditorData();
  }, []);

  const handleExportAudit = async (format) => {
    setDownloading(format);
    try {
      await downloadAuthorizedFile(
        '/reports/audit-download',
        `TempleTrust-Audit-Report.${format}`,
        { format }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Audit report export failed.'));
    } finally {
      setDownloading('');
    }
  };

  if (loading) return <LoadingSpinner label="Running automated ledger verification..." />;

  const ov = auditCheck?.overview || {};
  const discrepancies = auditCheck?.discrepancies || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-temple-saffron mb-1">
            <Lock className="w-3.5 h-3.5" /> Read-Only Independent Oversight
          </div>
          <h1 className="font-display text-4xl font-bold text-temple-green">
            Auditor Verification & Discrepancy Portal
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            Inspect verified donations, approved/pending/rejected expenses, supporting vendor bills,
            automated discrepancy flags, and immutable audit logs in strict read-only mode.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => handleExportAudit('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-temple-green text-white text-sm font-semibold hover:bg-temple-green-light"
          >
            <Download className="w-4 h-4" />
            {downloading === 'pdf' ? 'Exporting...' : 'Generate Audit Report (PDF)'}
          </button>
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => handleExportAudit('csv')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-temple-gold/50 text-temple-green text-sm font-semibold hover:bg-temple-ivory-dark"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Audit CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs text-temple-charcoal/65">Verified Donations</p>
          <p className="text-xl font-bold text-temple-green mt-1 tabular-nums">
            {formatCurrency(ov.totalVerifiedDonations)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <p className="text-xs text-temple-charcoal/65">Approved Expenses</p>
          <p className="text-xl font-bold text-temple-saffron mt-1 tabular-nums">
            {formatCurrency(ov.totalApprovedExpenses)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-amber-200">
          <p className="text-xs text-amber-800">Pending Expenses</p>
          <p className="text-xl font-bold text-amber-800 mt-1 tabular-nums">
            {formatCurrency(ov.totalPendingExpenses)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-card border border-rose-200">
          <p className="text-xs text-rose-800">Rejected Expenses</p>
          <p className="text-xl font-bold text-rose-800 mt-1 tabular-nums">
            {formatCurrency(ov.totalRejectedExpenses)}
          </p>
        </div>
        <div className="bg-temple-green text-white rounded-2xl p-5 shadow-card">
          <p className="text-xs text-temple-ivory/75">Recorded Balance</p>
          <p className="text-xl font-bold text-temple-gold-light mt-1 tabular-nums">
            {formatCurrency(ov.recordedBalance)}
          </p>
        </div>
      </div>

      {/* Automated Discrepancy Findings */}
      <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
        <h2 className="font-display text-2xl font-bold text-temple-green flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-temple-saffron" />
          Automated Discrepancy & Documentation Flags ({discrepancies.length})
        </h2>

        {discrepancies.length === 0 ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" /> No discrepancies detected across donations, bills,
            or festival ledgers.
          </div>
        ) : (
          <div className="space-y-3">
            {discrepancies.map((d) => (
              <div
                key={d.id}
                className={`p-4 rounded-2xl border ${
                  d.severity === 'high'
                    ? 'bg-rose-50 border-rose-200'
                    : d.severity === 'medium'
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-temple-ivory border-temple-gold/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-temple-charcoal">
                    [{d.severity}] {d.type}
                  </span>
                  <span className="font-mono text-xs text-temple-charcoal/70">{d.entityId}</span>
                </div>
                <p className="font-semibold text-sm text-temple-green mt-1">{d.title}</p>
                <p className="text-xs text-temple-charcoal/80 mt-0.5">{d.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Expense Bill Verification Table */}
      <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
        <h2 className="font-display text-2xl font-bold text-temple-green flex items-center gap-2 mb-4">
          <FileSearch className="w-5 h-5 text-temple-green" />
          Expense & Supporting Bill Verification (All Statuses)
        </h2>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-temple-ivory-dark text-xs uppercase text-temple-charcoal/65">
              <th className="py-3 pr-3">Expense ID</th>
              <th className="py-3 pr-3">Title & Category</th>
              <th className="py-3 pr-3">Submitted / Verified By</th>
              <th className="py-3 pr-3">Status</th>
              <th className="py-3 pr-3 text-right">Amount</th>
              <th className="py-3 text-right">Document</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-temple-ivory-dark">
            {expenses.map((exp) => (
              <tr key={exp._id}>
                <td className="py-3 pr-3 font-mono text-xs font-semibold text-temple-green">
                  {exp.expenseId}
                </td>
                <td className="py-3 pr-3">
                  <p className="font-semibold text-temple-charcoal">{exp.title}</p>
                  <p className="text-xs text-temple-charcoal/65">
                    {exp.category} • {exp.templeId?.name}
                  </p>
                </td>
                <td className="py-3 pr-3 text-xs">
                  <p>Sub: {exp.submittedBy?.name || 'N/A'}</p>
                  <p className="text-temple-charcoal/65">
                    Ver: {exp.verifiedBy?.name || 'Pending'}
                  </p>
                </td>
                <td className="py-3 pr-3">
                  <StatusBadge status={exp.status} />
                </td>
                <td className="py-3 pr-3 text-right font-bold tabular-nums">
                  {formatCurrency(exp.amount)}
                </td>
                <td className="py-3 text-right">
                  {exp.billDocument?.url ? (
                    <a
                      href={`${getBackendOrigin()}${exp.billDocument.url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-temple-ivory border border-temple-gold/30 text-xs font-semibold text-temple-green"
                    >
                      <FileText className="w-3.5 h-3.5" /> Inspect
                    </a>
                  ) : (
                    <span className="text-xs font-semibold text-rose-700">Missing</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Donations & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Verified Donations Sample
          </h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-temple-ivory-dark uppercase text-temple-charcoal/65">
                <th className="py-2 pr-2">Donation ID</th>
                <th className="py-2 pr-2">Payment ID</th>
                <th className="py-2 pr-2">Date</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-temple-ivory-dark">
              {donations.map((d) => (
                <tr key={d._id}>
                  <td className="py-2 pr-2 font-mono text-temple-green">{d.donationId}</td>
                  <td className="py-2 pr-2 font-mono text-temple-charcoal/70">{d.paymentId || 'N/A'}</td>
                  <td className="py-2 pr-2">{formatDate(d.paymentDate)}</td>
                  <td className="py-2 text-right font-bold tabular-nums">
                    {formatCurrency(d.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Recent Financial Audit Trail
          </h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {logs.map((l) => (
              <div
                key={l._id}
                className="p-3 rounded-xl bg-temple-ivory/70 border border-temple-gold/20 text-xs"
              >
                <div className="flex justify-between font-semibold text-temple-green">
                  <span className="font-mono">{l.action}</span>
                  <span className="text-temple-charcoal/60">{formatDate(l.createdAt)}</span>
                </div>
                <p className="text-temple-charcoal/75 mt-0.5">
                  {l.entityType} ({l.entityId}) • By {l.actorName} ({l.actorRole})
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <TransparencyDisclaimer />
    </div>
  );
};

export default AuditorDashboardPage;
