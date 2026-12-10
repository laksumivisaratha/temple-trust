import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Plus, Sparkles, ArrowRight, HeartHandshake, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';

export const FestivalsPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [festivals, setFestivals] = useState([]);
  const [temples, setTemples] = useState([]);
  const [templeFilter, setTempleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin Create Modal
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    templeId: '',
    description: '',
    targetAmount: '',
    startDate: '',
    endDate: '',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, tRes] = await Promise.all([
        api.get('/festivals', {
          params: {
            templeId: templeFilter !== 'all' ? templeFilter : undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
          },
        }),
        api.get('/temples', { params: { limit: 50 } }),
      ]);
      setFestivals(fRes.data.festivals || []);
      const tList = tRes.data.temples || [];
      setTemples(tList);
      if (tList.length > 0 && !form.templeId) {
        setForm((prev) => ({ ...prev, templeId: tList[0]._id }));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load festival campaigns.'));
    } finally {
      setLoading(false);
    }
  }, [templeFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/festivals', {
        ...form,
        targetAmount: Number(form.targetAmount),
      });
      setShowCreate(false);
      setForm({
        name: '',
        templeId: temples[0]?._id || '',
        description: '',
        targetAmount: '',
        startDate: '',
        endDate: '',
        status: 'active',
      });
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create festival campaign.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Dedicated Festival Accounting
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            Festival Contribution Tracking
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            Every festival campaign tracks contributions collected, approved expenses spent, and
            remaining festival balance independently from general temple funds.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-temple-green hover:bg-temple-green-light text-white text-sm font-semibold shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" /> Create Festival Campaign
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-temple-gold/25 mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select
          value={templeFilter}
          onChange={(e) => setTempleFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/50 text-sm focus:outline-none"
        >
          <option value="all">All Temples</option>
          {temples.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/50 text-sm focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="upcoming">Upcoming</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading festival campaigns..." />
      ) : festivals.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-temple-gold/25">
          <Sparkles className="w-10 h-10 text-temple-gold mx-auto mb-3" />
          <h3 className="font-display text-2xl font-bold text-temple-green">
            No festival campaigns found
          </h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {festivals.map((fest) => (
            <div
              key={fest._id}
              className="bg-white rounded-3xl overflow-hidden shadow-card border border-temple-gold/25 flex flex-col hover:shadow-elevated transition-all"
            >
              {/* Decorative Banner */}
              <div className="temple-pattern-bg p-5 text-white relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-temple-gold-light">
                    {fest.templeId?.name || 'Temple Campaign'}
                  </span>
                  <StatusBadge status={fest.status} />
                </div>
                <h2 className="font-display text-2xl font-bold mt-2 leading-snug">{fest.name}</h2>
                <p className="text-xs text-temple-ivory/75 mt-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-temple-gold-light" />
                  {formatDate(fest.startDate)} – {formatDate(fest.endDate)}
                </p>
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <p className="text-sm text-temple-charcoal/80 leading-relaxed flex-1">
                  {fest.description}
                </p>

                {/* Progress Bar */}
                <div className="mt-5">
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-temple-green tabular-nums">
                      {fest.progressPercent}% of goal
                    </span>
                    <span className="text-temple-charcoal/70 tabular-nums">
                      Target: {formatCurrency(fest.targetAmount)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-temple-ivory-dark overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${fest.progressPercent}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8 }}
                      className="h-full rounded-full bg-gradient-to-r from-temple-green via-temple-gold to-temple-saffron"
                    />
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="mt-4 grid grid-cols-3 gap-2 p-3 rounded-2xl bg-temple-ivory border border-temple-gold/20 text-center">
                  <div>
                    <p className="text-[11px] text-temple-charcoal/65">Collected</p>
                    <p className="text-xs sm:text-sm font-bold text-temple-green tabular-nums">
                      {formatCurrency(fest.amountCollected)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-temple-charcoal/65">Spent</p>
                    <p className="text-xs sm:text-sm font-bold text-temple-saffron tabular-nums">
                      {formatCurrency(fest.amountSpent)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-temple-charcoal/65">Remaining</p>
                    <p className="text-xs sm:text-sm font-bold text-temple-charcoal tabular-nums">
                      {formatCurrency(fest.remainingBalance)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2">
                  <Link
                    to={`/festivals/${fest._id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-temple-green hover:text-temple-saffron"
                  >
                    Breakdown & Donors <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {fest.status !== 'completed' && (
                    <Link
                      to={`/donate?templeId=${fest.templeId?._id || fest.templeId}&festivalId=${fest._id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-temple-saffron hover:bg-temple-saffron/90 text-white text-xs font-semibold"
                    >
                      <HeartHandshake className="w-3.5 h-3.5" /> Contribute
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Admin Create Festival Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-elevated border border-temple-gold/30 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-bold text-temple-green">
                New Festival Campaign
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg hover:bg-temple-ivory"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-temple-green mb-1">Festival Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Thai Poosam Annadhanam"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                />
              </div>

              <div>
                <label className="block font-semibold text-temple-green mb-1">Temple *</label>
                <select
                  required
                  value={form.templeId}
                  onChange={(e) => setForm({ ...form, templeId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                >
                  {temples.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-temple-green mb-1">
                    Target Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.targetAmount}
                    onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-temple-green mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  >
                    <option value="active">Active</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-temple-green mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-temple-green mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/35"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-temple-green text-white font-semibold hover:bg-temple-green-light"
              >
                {saving ? 'Creating...' : 'Publish Festival Campaign'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FestivalsPage;
