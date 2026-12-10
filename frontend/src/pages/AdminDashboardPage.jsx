import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  ShieldCheck,
  Users,
  Landmark,
  Receipt,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  FileText,
  X,
  AlertCircle,
} from 'lucide-react';
import api, { getBackendOrigin } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';

export const AdminDashboardPage = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview'); // overview | temples | users | audit
  const [overview, setOverview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [pendingExpenses, setPendingExpenses] = useState([]);
  const [recentDonations, setRecentDonations] = useState([]);
  const [temples, setTemples] = useState([]);
  const [festivals, setFestivals] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Temple Modal
  const [templeModal, setTempleModal] = useState(false);
  const [editingTemple, setEditingTemple] = useState(null);
  const [templeForm, setTempleForm] = useState({
    name: '',
    location: '',
    address: '',
    deity: '',
    description: '',
    phone: '',
    email: '',
    trusteeName: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, sumRes, expRes, donRes, tRes, fRes, uRes, aRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/reports/summary'),
        api.get('/expenses', { params: { status: 'Pending Verification', limit: 25 } }),
        api.get('/donations', { params: { limit: 10 } }),
        api.get('/temples', { params: { limit: 50, status: 'active' } }),
        api.get('/festivals'),
        api.get('/auth/users', { params: { limit: 50 } }),
        api.get('/reports/audit-logs', { params: { limit: 40 } }),
      ]);
      setOverview(ovRes.data);
      setSummary(sumRes.data);
      setPendingExpenses(expRes.data.expenses || []);
      setRecentDonations(donRes.data.donations || []);
      setTemples(tRes.data.temples || []);
      setFestivals(fRes.data.festivals || []);
      setUsers(uRes.data.users || []);
      setAuditLogs(aRes.data.logs || []);
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Failed to load admin dashboard.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const quickExpenseAction = async (expense, action) => {
    setFeedback({ type: '', text: '' });
    try {
      let remarks = 'Verified supporting invoice and approved.';
      if (action === 'reject') {
        remarks = window.prompt('Enter rejection reason (required):');
        if (!remarks) return;
      }
      await api.put(`/expenses/${expense._id}/${action}`, { remarks });
      setFeedback({
        type: 'success',
        text: `Expense ${expense.expenseId} ${action === 'approve' ? 'approved' : 'rejected'}.`,
      });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const openTempleForm = (temple = null) => {
    setEditingTemple(temple);
    if (temple) {
      setTempleForm({
        name: temple.name || '',
        location: temple.location || '',
        address: temple.address || '',
        deity: temple.deity || '',
        description: temple.description || '',
        phone: temple.contactDetails?.phone || '',
        email: temple.contactDetails?.email || '',
        trusteeName: temple.contactDetails?.trusteeName || '',
      });
    } else {
      setTempleForm({
        name: '',
        location: '',
        address: '',
        deity: '',
        description: '',
        phone: '',
        email: '',
        trusteeName: '',
      });
    }
    setTempleModal(true);
  };

  const handleSaveTemple = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: templeForm.name,
        location: templeForm.location,
        address: templeForm.address,
        deity: templeForm.deity,
        description: templeForm.description,
        contactDetails: {
          phone: templeForm.phone,
          email: templeForm.email,
          trusteeName: templeForm.trusteeName,
        },
      };
      if (editingTemple) {
        await api.put(`/temples/${editingTemple._id}`, payload);
        setFeedback({ type: 'success', text: 'Temple updated successfully.' });
      } else {
        await api.post('/temples', payload);
        setFeedback({ type: 'success', text: 'New temple registered successfully.' });
      }
      setTempleModal(false);
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleUserUpdate = async (targetUser, changes) => {
    try {
      await api.put(`/auth/users/${targetUser._id}`, changes);
      setFeedback({ type: 'success', text: `Updated ${targetUser.name}'s account.` });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    }
  };

  if (loading) return <LoadingSpinner label="Loading administrative console..." />;

  const stats = overview?.stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Administrator Governance Console
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            Admin Dashboard
          </h1>
          <p className="text-sm text-temple-charcoal/75 mt-1">
            Signed in as <strong>{user?.name}</strong>. Manage expenses, temples, festivals, users,
            and monthly financial statements.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/expenses"
            className="px-4 py-2 rounded-xl bg-temple-green text-white text-xs font-semibold hover:bg-temple-green-light"
          >
            + Submit Expense
          </Link>
          <Link
            to="/festivals"
            className="px-4 py-2 rounded-xl bg-temple-saffron text-white text-xs font-semibold hover:bg-temple-saffron/90"
          >
            Manage Festivals
          </Link>
          <Link
            to="/reports"
            className="px-4 py-2 rounded-xl bg-white border border-temple-gold/40 text-temple-green text-xs font-semibold hover:bg-temple-ivory-dark"
          >
            Publish Monthly Report
          </Link>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`rounded-2xl p-4 text-sm flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <div className="flex items-center justify-between text-xs text-temple-charcoal/65">
            <span>Registered Devotees</span>
            <Users className="w-4 h-4 text-temple-green" />
          </div>
          <p className="text-2xl font-bold text-temple-green mt-1 tabular-nums">
            {stats.registeredDevotees || 0}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <div className="flex items-center justify-between text-xs text-temple-charcoal/65">
            <span>Verified Donations</span>
            <Receipt className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatCurrency(stats.totalDonations)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25">
          <div className="flex items-center justify-between text-xs text-temple-charcoal/65">
            <span>Approved Expenses</span>
            <Landmark className="w-4 h-4 text-temple-saffron" />
          </div>
          <p className="text-2xl font-bold text-temple-saffron mt-1 tabular-nums">
            {formatCurrency(stats.totalApprovedExpenses)}
          </p>
        </div>

        <div className="bg-amber-50 rounded-2xl p-5 shadow-card border border-amber-200">
          <div className="flex items-center justify-between text-xs text-amber-800 font-semibold">
            <span>Pending Approvals</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-amber-800 mt-1 tabular-nums">
            {stats.pendingExpenseCount || 0}
          </p>
          <p className="text-[11px] text-amber-700">{formatCurrency(stats.pendingExpenses)}</p>
        </div>

        <div className="bg-temple-green text-white rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-temple-ivory/75">
            <span>Recorded Balance</span>
            <ShieldCheck className="w-4 h-4 text-temple-gold-light" />
          </div>
          <p className="text-2xl font-bold text-temple-gold-light mt-1 tabular-nums">
            {formatCurrency(stats.recordedBalance)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-temple-gold/25 pb-2">
        {[
          { id: 'overview', label: 'Operations & Approvals' },
          { id: 'temples', label: `Temples (${temples.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'audit', label: 'Audit Trail Logs' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              tab === t.id
                ? 'bg-temple-green text-white'
                : 'bg-white text-temple-charcoal hover:bg-temple-ivory-dark border border-temple-gold/25'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-8">
          {/* Pending Expense Approvals */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-temple-green">
                  Pending Expense Approvals
                </h2>
                <p className="text-xs text-temple-charcoal/65">
                  Dual-control: you can approve/reject submissions created by other trustees, never
                  your own.
                </p>
              </div>
              <Link to="/expenses" className="text-xs font-semibold text-temple-saffron hover:underline">
                Full Expense Console →
              </Link>
            </div>

            {pendingExpenses.length === 0 ? (
              <p className="text-sm text-temple-charcoal/65 py-4">
                All expense submissions have been reviewed!
              </p>
            ) : (
              <div className="space-y-3">
                {pendingExpenses.map((exp) => {
                  const isOwn = String(exp.submittedBy?._id || exp.submittedBy) === String(user?._id);
                  return (
                    <div
                      key={exp._id}
                      className="p-4 rounded-2xl bg-temple-ivory/70 border border-temple-gold/25 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-temple-green">
                            {exp.expenseId}
                          </span>
                          <StatusBadge status={exp.status} />
                          <span className="text-xs text-temple-saffron font-semibold">
                            {exp.category}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-temple-charcoal mt-1">
                          {exp.title}
                        </p>
                        <p className="text-xs text-temple-charcoal/65">
                          {exp.templeId?.name} • Submitted by {exp.submittedBy?.name} •{' '}
                          {formatDate(exp.expenseDate)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-bold text-temple-green tabular-nums mr-2">
                          {formatCurrency(exp.amount)}
                        </span>
                        {exp.billDocument?.url && (
                          <a
                            href={`${getBackendOrigin()}${exp.billDocument.url}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-temple-gold/30 text-xs font-semibold text-temple-green"
                          >
                            <FileText className="w-3.5 h-3.5" /> Bill
                          </a>
                        )}

                        {isOwn ? (
                          <span className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-medium">
                            Own Submission
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => quickExpenseAction(exp, 'approve')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => quickExpenseAction(exp, 'reject')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Monthly Revenue Chart & Festival Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Monthly Revenue vs. Expenditure
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary?.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD2" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Area
                      type="monotone"
                      dataKey="donations"
                      name="Donations"
                      stroke="#0F3D2E"
                      fill="#0F3D2E"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Approved Expenses"
                      stroke="#D97724"
                      fill="#D97724"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Festival Campaign Performance
              </h2>
              <div className="space-y-3">
                {festivals.slice(0, 5).map((f) => (
                  <div key={f._id} className="p-3 rounded-xl bg-temple-ivory border border-temple-gold/20">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-temple-green truncate pr-2">{f.name}</span>
                      <span className="tabular-nums text-temple-saffron">{f.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-temple-ivory-dark mt-1.5 overflow-hidden">
                      <div
                        className="h-full bg-temple-green rounded-full"
                        style={{ width: `${f.progressPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-temple-charcoal/65 mt-1">
                      <span>Raised: {formatCurrency(f.amountCollected)}</span>
                      <span>Spent: {formatCurrency(f.amountSpent)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Donations */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
            <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
              Recent Verified Donations
            </h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-temple-ivory-dark text-xs uppercase text-temple-charcoal/65">
                  <th className="py-2.5 pr-3">ID</th>
                  <th className="py-2.5 pr-3">Donor</th>
                  <th className="py-2.5 pr-3">Temple</th>
                  <th className="py-2.5 pr-3">Purpose</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-temple-ivory-dark">
                {recentDonations.map((d) => (
                  <tr key={d._id}>
                    <td className="py-2.5 pr-3 font-mono text-xs text-temple-green">
                      {d.donationId}
                    </td>
                    <td className="py-2.5 pr-3">{d.donorDisplayName}</td>
                    <td className="py-2.5 pr-3 text-xs">{d.templeId?.name}</td>
                    <td className="py-2.5 pr-3 text-xs">{d.purpose}</td>
                    <td className="py-2.5 text-right font-bold text-temple-green tabular-nums">
                      {formatCurrency(d.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'temples' && (
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-temple-green">
              Temple Management
            </h2>
            <button
              type="button"
              onClick={() => openTempleForm(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-temple-green text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Register Temple
            </button>
          </div>

          <div className="divide-y divide-temple-ivory-dark">
            {temples.map((t) => (
              <div key={t._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-temple-green">{t.name}</h3>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-xs text-temple-charcoal/70">{t.location}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openTempleForm(t)}
                    className="px-3 py-1.5 rounded-lg border border-temple-gold/40 text-xs font-semibold text-temple-green hover:bg-temple-ivory"
                  >
                    Edit Details
                  </button>
                  <Link
                    to={`/temples/${t._id}`}
                    className="px-3 py-1.5 rounded-lg bg-temple-ivory text-xs font-semibold text-temple-saffron"
                  >
                    View Page
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            User & Role Management
          </h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-temple-ivory-dark text-xs uppercase text-temple-charcoal/65">
                <th className="py-3 pr-3">Name</th>
                <th className="py-3 pr-3">Email</th>
                <th className="py-3 pr-3">Role</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-temple-ivory-dark">
              {users.map((u) => {
                const isSelf = String(u._id) === String(user?._id);
                return (
                  <tr key={u._id}>
                    <td className="py-3 pr-3 font-semibold">{u.name}</td>
                    <td className="py-3 pr-3 text-xs">{u.email}</td>
                    <td className="py-3 pr-3">
                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) => handleUserUpdate(u, { role: e.target.value })}
                        className="px-2.5 py-1 rounded-lg border border-temple-gold/30 text-xs bg-temple-ivory/50 disabled:opacity-50"
                      >
                        <option value="devotee">devotee</option>
                        <option value="admin">admin</option>
                        <option value="auditor">auditor</option>
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="py-3 text-right">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUserUpdate(u, {
                              status: u.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className="text-xs font-semibold px-3 py-1 rounded-lg border border-temple-gold/35 hover:bg-temple-ivory"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
          <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
            Immutable Financial Audit Trail
          </h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-temple-ivory-dark uppercase text-temple-charcoal/65">
                <th className="py-2.5 pr-3">Timestamp</th>
                <th className="py-2.5 pr-3">Action</th>
                <th className="py-2.5 pr-3">Entity</th>
                <th className="py-2.5 pr-3">Actor</th>
                <th className="py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-temple-ivory-dark">
              {auditLogs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2.5 pr-3 text-temple-charcoal/70">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-temple-green">
                    {log.action}
                  </td>
                  <td className="py-2.5 pr-3">
                    {log.entityType} ({log.entityId})
                  </td>
                  <td className="py-2.5 pr-3">
                    {log.actorName} ({log.actorRole})
                  </td>
                  <td className="py-2.5 font-mono text-[11px] text-temple-charcoal/75">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Temple Modal */}
      {templeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-elevated border border-temple-gold/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-bold text-temple-green">
                {editingTemple ? 'Update Temple Details' : 'Register New Temple'}
              </h2>
              <button type="button" onClick={() => setTempleModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemple} className="space-y-3.5 text-sm">
              <div>
                <label className="block font-semibold text-temple-green mb-1">Temple Name *</label>
                <input
                  type="text"
                  required
                  value={templeForm.name}
                  onChange={(e) => setTempleForm({ ...templeForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-temple-green mb-1">
                    City, State *
                  </label>
                  <input
                    type="text"
                    required
                    value={templeForm.location}
                    onChange={(e) => setTempleForm({ ...templeForm, location: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-temple-green mb-1">
                    Presiding Deity
                  </label>
                  <input
                    type="text"
                    value={templeForm.deity}
                    onChange={(e) => setTempleForm({ ...templeForm, deity: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-temple-green mb-1">Full Address</label>
                <input
                  type="text"
                  value={templeForm.address}
                  onChange={(e) => setTempleForm({ ...templeForm, address: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                />
              </div>
              <div>
                <label className="block font-semibold text-temple-green mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={templeForm.description}
                  onChange={(e) => setTempleForm({ ...templeForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-temple-green mb-1">
                    Trustee Contact Name
                  </label>
                  <input
                    type="text"
                    value={templeForm.trusteeName}
                    onChange={(e) => setTempleForm({ ...templeForm, trusteeName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-temple-green mb-1">Phone</label>
                  <input
                    type="text"
                    value={templeForm.phone}
                    onChange={(e) => setTempleForm({ ...templeForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-temple-green text-white font-semibold hover:bg-temple-green-light"
              >
                {editingTemple ? 'Save Changes' : 'Register Temple'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
