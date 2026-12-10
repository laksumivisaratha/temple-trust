import { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Plus,
  CheckCircle2,
  XCircle,
  Upload,
  Search,
  AlertCircle,
  X,
} from 'lucide-react';
import api, { getBackendOrigin } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { EXPENSE_CATEGORIES, formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';

export const ExpenseManagementPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isPrivileged = user && ['admin', 'auditor'].includes(user.role);

  const [expenses, setExpenses] = useState([]);
  const [temples, setTemples] = useState([]);
  const [festivals, setFestivals] = useState([]);
  const [filters, setFilters] = useState({
    templeId: 'all',
    category: 'all',
    status: 'all',
    search: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Submit new expense modal
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [billFile, setBillFile] = useState(null);
  const [form, setForm] = useState({
    templeId: '',
    festivalId: '',
    category: EXPENSE_CATEGORIES[0],
    title: '',
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
    description: '',
  });

  // Approve/Reject remarks modal
  const [verifyModal, setVerifyModal] = useState(null); // { expense, action: 'approve'|'reject' }
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    Promise.all([api.get('/temples', { params: { limit: 50 } }), api.get('/festivals')])
      .then(([tRes, fRes]) => {
        const tList = tRes.data.temples || [];
        setTemples(tList);
        setFestivals(fRes.data.festivals || []);
        if (tList.length > 0) {
          setForm((prev) => ({ ...prev, templeId: tList[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/expenses', {
        params: {
          templeId: filters.templeId,
          category: filters.category,
          status: isPrivileged ? filters.status : 'Approved',
          search: filters.search || undefined,
          limit: 50,
        },
      });
      setExpenses(data.expenses || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load expense records.'));
    } finally {
      setLoading(false);
    }
  }, [filters, isPrivileged]);

  useEffect(() => {
    const t = setTimeout(loadExpenses, 200);
    return () => clearTimeout(t);
  }, [loadExpenses]);

  const handleSubmitExpense = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const formData = new FormData();
      formData.append('templeId', form.templeId);
      if (form.festivalId) formData.append('festivalId', form.festivalId);
      formData.append('category', form.category);
      formData.append('title', form.title);
      formData.append('amount', form.amount);
      formData.append('expenseDate', form.expenseDate);
      formData.append('description', form.description);
      if (billFile) {
        formData.append('billDocument', billFile);
      }

      const { data } = await api.post('/expenses', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setShowAdd(false);
      setBillFile(null);
      setForm({
        templeId: temples[0]?._id || '',
        festivalId: '',
        category: EXPENSE_CATEGORIES[0],
        title: '',
        amount: '',
        expenseDate: new Date().toISOString().split('T')[0],
        description: '',
      });
      setSuccessMsg(
        `Expense ${data.expense.expenseId} submitted with status 'Pending Verification'. Another admin must approve it.`
      );
      loadExpenses();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not submit expense.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAction = async (e) => {
    e.preventDefault();
    if (!verifyModal) return;
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const { expense, action } = verifyModal;
      await api.put(`/expenses/${expense._id}/${action}`, { remarks });
      setSuccessMsg(
        `Expense ${expense.expenseId} ${action === 'approve' ? 'approved' : 'rejected'} successfully.`
      );
      setVerifyModal(null);
      setRemarks('');
      loadExpenses();
    } catch (err) {
      setError(getErrorMessage(err, 'Verification action failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const templeFestivals = festivals.filter(
    (f) => String(f.templeId?._id || f.templeId) === String(form.templeId)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Bill-Backed Expenditure Ledger
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            {isPrivileged ? 'Expense Management & Verification' : 'Verified Temple Expenses'}
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            {isPrivileged
              ? 'Administrators submit expenses with supporting vendor bills. Dual-control requires a different administrator to approve or reject pending items.'
              : 'Only expenses verified and approved by secondary temple administrators appear on this public transparency ledger.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-temple-green hover:bg-temple-green-light text-white text-sm font-semibold shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" /> Submit New Expense
          </button>
        )}
      </div>

      {successMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-temple-gold/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-temple-green/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search title or expense ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          />
        </div>

        <select
          value={filters.templeId}
          onChange={(e) => setFilters({ ...filters, templeId: e.target.value })}
          className="px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
        >
          <option value="all">All Temples</option>
          {temples.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
        >
          <option value="all">All Categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {isPrivileged ? (
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 rounded-xl border border-temple-gold/30 bg-temple-ivory/40"
          >
            <option value="all">All Statuses</option>
            <option value="Pending Verification">Pending Verification</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        ) : (
          <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-center">
            Public View: Approved Expenses Only
          </div>
        )}
      </div>

      {/* Expense List */}
      {loading ? (
        <LoadingSpinner label="Loading expense records..." />
      ) : expenses.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-temple-gold/25 text-sm text-temple-charcoal/70">
          No expense records match your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {expenses.map((exp) => {
            const isOwnSubmission =
              user && String(exp.submittedBy?._id || exp.submittedBy) === String(user._id);

            return (
              <div
                key={exp._id}
                className="bg-white rounded-2xl p-5 shadow-card border border-temple-gold/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-temple-green bg-temple-ivory px-2 py-0.5 rounded border border-temple-gold/25">
                      {exp.expenseId}
                    </span>
                    <StatusBadge status={exp.status} />
                    <span className="text-xs font-semibold text-temple-saffron">{exp.category}</span>
                    {exp.festivalId?.name && (
                      <span className="text-xs px-2 py-0.5 rounded bg-temple-ivory-dark text-temple-green">
                        Festival: {exp.festivalId.name}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-bold text-temple-green">{exp.title}</h3>
                  <p className="text-xs text-temple-charcoal/80">{exp.description}</p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-temple-charcoal/65 pt-1">
                    <span>Temple: {exp.templeId?.name}</span>
                    <span>Date: {formatDate(exp.expenseDate)}</span>
                    {exp.submittedBy?.name && <span>Submitted by: {exp.submittedBy.name}</span>}
                    {exp.verifiedBy?.name && (
                      <span>
                        Reviewed by: {exp.verifiedBy.name} ({formatDate(exp.verificationDate)})
                      </span>
                    )}
                  </div>

                  {exp.verificationRemarks && (
                    <p className="text-xs text-temple-charcoal/75 bg-temple-ivory px-3 py-1.5 rounded-lg border border-temple-gold/20 mt-1">
                      <strong>Review Note:</strong> {exp.verificationRemarks}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap lg:flex-col items-end justify-between gap-3 shrink-0">
                  <span className="text-2xl font-bold text-temple-green tabular-nums">
                    {formatCurrency(exp.amount)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {exp.billDocument?.url ? (
                      <a
                        href={`${getBackendOrigin()}${exp.billDocument.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-temple-ivory hover:bg-temple-ivory-dark text-temple-green border border-temple-gold/35 text-xs font-semibold"
                      >
                        <FileText className="w-3.5 h-3.5" /> View Bill
                      </a>
                    ) : (
                      <span className="text-[11px] text-rose-700 font-medium px-2 py-1 bg-rose-50 rounded-lg">
                        No bill attached
                      </span>
                    )}

                    {isAdmin && exp.status === 'Pending Verification' && (
                      <>
                        {isOwnSubmission ? (
                          <span
                            title="Dual-control policy: Another admin must review your submission"
                            className="text-[11px] px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-medium"
                          >
                            Awaiting Peer Admin Review
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyModal({ expense: exp, action: 'approve' });
                                setRemarks('Verified invoice & authorized.');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyModal({ expense: exp, action: 'reject' });
                                setRemarks('');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Submit Expense Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-elevated border border-temple-gold/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-bold text-temple-green">
                Submit Expense for Verification
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-lg hover:bg-temple-ivory"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitExpense} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-temple-green mb-1">Temple *</label>
                <select
                  required
                  value={form.templeId}
                  onChange={(e) => setForm({ ...form, templeId: e.target.value, festivalId: '' })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                >
                  {temples.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-temple-green mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Annadhanam Rice & Dal Procurement"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-temple-green mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-temple-green mb-1">
                    Festival (Optional)
                  </label>
                  <select
                    value={form.festivalId}
                    onChange={(e) => setForm({ ...form, festivalId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  >
                    <option value="">General Expense</option>
                    {templeFestivals.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-temple-green mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-temple-green mb-1">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.expenseDate}
                    onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-temple-green mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Provide itemized details and vendor name..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                />
              </div>

              <div>
                <label className="block font-semibold text-temple-green mb-1">
                  Upload Bill / Invoice (PDF, JPG, PNG — max 5MB)
                </label>
                <label className="flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-temple-gold/45 bg-temple-ivory/40 cursor-pointer hover:bg-temple-ivory">
                  <Upload className="w-4 h-4 text-temple-green" />
                  <span className="text-xs text-temple-charcoal/80 truncate">
                    {billFile ? billFile.name : 'Choose supporting invoice document...'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-temple-green hover:bg-temple-green-light text-white font-semibold"
              >
                {submitting ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Approve / Reject Modal */}
      {verifyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-elevated border border-temple-gold/30">
            <h2 className="font-display text-2xl font-bold text-temple-green">
              {verifyModal.action === 'approve' ? 'Approve Expense' : 'Reject Expense'}
            </h2>
            <p className="text-xs text-temple-charcoal/75 mt-1">
              {verifyModal.expense.expenseId} • {verifyModal.expense.title} (
              {formatCurrency(verifyModal.expense.amount)})
            </p>

            <form onSubmit={handleVerifyAction} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-temple-green mb-1">
                  Verification Remarks {verifyModal.action === 'reject' ? '*' : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  required={verifyModal.action === 'reject'}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter audit verification notes or rejection reason..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setVerifyModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-temple-gold/40 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 py-2.5 rounded-xl text-white font-semibold ${
                    verifyModal.action === 'approve'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submitting
                    ? 'Processing...'
                    : verifyModal.action === 'approve'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseManagementPage;
