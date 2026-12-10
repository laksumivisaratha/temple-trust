import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Download,
  Lock,
  HeartHandshake,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api, { downloadAuthorizedFile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';

export const UserProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const [donations, setDonations] = useState([]);
  const [festivalContribs, setFestivalContribs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const [dRes, fRes] = await Promise.all([
          api.get('/donations/my-donations'),
          api.get('/festivals/my-contributions'),
        ]);
        setDonations(dRes.data.donations || []);
        setFestivalContribs(fRes.data.contributions || []);
      } catch (err) {
        setFeedback({ type: 'error', text: getErrorMessage(err) });
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback({ type: '', text: '' });
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateUserState(data.user);
      setFeedback({ type: 'success', text: 'Profile details updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setSavingPwd(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setFeedback({ type: 'success', text: 'Password changed successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSavingPwd(false);
    }
  };

  const handleDownloadReceipt = async (donation) => {
    setDownloadingId(donation._id);
    try {
      await downloadAuthorizedFile(
        `/donations/${donation._id}/receipt`,
        `TempleTrust-Receipt-${donation.donationId}.pdf`
      );
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err, 'Receipt download failed.') });
    } finally {
      setDownloadingId('');
    }
  };

  const verifiedTotal = donations
    .filter((d) => d.paymentStatus === 'verified')
    .reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="bg-temple-green text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-elevated">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-temple-gold text-temple-green-dark flex items-center justify-center font-display text-2xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || 'D'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-3xl font-bold">{user?.name}</h1>
              <span className="text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-white/15 text-temple-gold-light font-semibold">
                {user?.role}
              </span>
            </div>
            <p className="text-sm text-temple-ivory/80">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs text-temple-ivory/75">Verified Contributions</p>
            <p className="text-2xl font-bold text-temple-gold-light tabular-nums">
              {formatCurrency(verifiedTotal)}
            </p>
          </div>
          <Link
            to="/donate"
            className="px-5 py-2.5 rounded-xl bg-temple-saffron hover:bg-temple-saffron-light text-white text-sm font-semibold flex items-center gap-2"
          >
            <HeartHandshake className="w-4 h-4" /> Donate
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

      {loading ? (
        <LoadingSpinner label="Loading your contribution records..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Donation History & Festival Contributions */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25 overflow-x-auto">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4">
                Personal Donation History & Receipts
              </h2>

              {donations.length === 0 ? (
                <div className="py-8 text-center text-sm text-temple-charcoal/70">
                  You have not made any donations yet.{' '}
                  <Link to="/donate" className="text-temple-saffron font-semibold underline">
                    Make your first offering
                  </Link>
                </div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-temple-ivory-dark text-xs uppercase text-temple-charcoal/65">
                      <th className="py-3 pr-3">ID & Date</th>
                      <th className="py-3 pr-3">Temple & Purpose</th>
                      <th className="py-3 pr-3">Status</th>
                      <th className="py-3 pr-3 text-right">Amount</th>
                      <th className="py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-temple-ivory-dark">
                    {donations.map((d) => (
                      <tr key={d._id} className="hover:bg-temple-ivory/40">
                        <td className="py-3 pr-3">
                          <p className="font-mono text-xs font-bold text-temple-green">
                            {d.donationId}
                          </p>
                          <p className="text-xs text-temple-charcoal/65">
                            {formatDate(d.paymentDate || d.createdAt)}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-temple-charcoal">{d.templeId?.name}</p>
                          <p className="text-xs text-temple-charcoal/65">
                            {d.purpose} {d.anonymous ? '• (Anonymous)' : ''}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <StatusBadge status={d.paymentStatus} />
                        </td>
                        <td className="py-3 pr-3 text-right font-bold text-temple-green tabular-nums">
                          {formatCurrency(d.amount)}
                        </td>
                        <td className="py-3 text-right">
                          {d.paymentStatus === 'verified' ? (
                            <button
                              type="button"
                              disabled={downloadingId === d._id}
                              onClick={() => handleDownloadReceipt(d)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-temple-ivory hover:bg-temple-gold/20 text-temple-green border border-temple-gold/40 text-xs font-semibold"
                            >
                              <Download className="w-3.5 h-3.5" />
                              {downloadingId === d._id ? '...' : 'PDF'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-temple-charcoal/50">Unavailable</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h2 className="font-display text-2xl font-bold text-temple-green mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-temple-saffron" /> Festival Contribution History
              </h2>
              {festivalContribs.length === 0 ? (
                <p className="text-sm text-temple-charcoal/65">
                  No festival campaign contributions recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {festivalContribs.map((fc) => (
                    <div
                      key={fc._id}
                      className="p-4 rounded-2xl bg-temple-ivory border border-temple-gold/25 flex items-center justify-between gap-3"
                    >
                      <div>
                        <Link
                          to={`/festivals/${fc.festivalId?._id}`}
                          className="font-semibold text-sm text-temple-green hover:underline"
                        >
                          {fc.festivalId?.name}
                        </Link>
                        <p className="text-xs text-temple-charcoal/70">
                          {fc.templeId?.name} • {fc.donationId?.donationId} •{' '}
                          {formatDate(fc.createdAt)}
                        </p>
                      </div>
                      <span className="font-bold text-temple-saffron tabular-nums">
                        {formatCurrency(fc.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Account Settings & Password Change */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h3 className="font-display text-2xl font-bold text-temple-green mb-4 flex items-center gap-2">
                <User className="w-5 h-5" /> Personal Details
              </h3>
              <form onSubmit={handleProfileSave} className="space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-temple-green mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-temple-green mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full py-2.5 rounded-xl bg-temple-green text-white font-semibold hover:bg-temple-green-light"
                >
                  {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
              <h3 className="font-display text-2xl font-bold text-temple-green mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-temple-saffron" /> Change Password
              </h3>
              <form onSubmit={handlePasswordChange} className="space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-temple-green mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-temple-green mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-temple-green mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordForm.confirmNewPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, confirmNewPassword: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-temple-gold/35"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="w-full py-2.5 rounded-xl bg-temple-saffron text-white font-semibold hover:bg-temple-saffron/90"
                >
                  {savingPwd ? 'Updating...' : 'Change Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfilePage;
