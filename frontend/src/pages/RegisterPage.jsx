import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/formatters';
import TempleTrustLogo from '../components/TempleTrustLogo';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-elevated border border-temple-gold/30">
        <div className="text-center mb-6">
          <div className="inline-block mb-3">
            <TempleTrustLogo />
          </div>
          <h1 className="font-display text-3xl font-bold text-temple-green">Devotee Registration</h1>
          <p className="text-sm text-temple-charcoal/70 mt-1">
            Create an account to donate, download PDF receipts, and track festival contributions
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center gap-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block font-semibold text-temple-green mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Arjun Iyer"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-temple-green mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="arjun@example.org"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-temple-green mb-1">Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-temple-green mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-temple-green mb-1">Confirm Password *</label>
            <input
              type="password"
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Repeat password"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-temple-saffron hover:bg-temple-saffron/90 text-white font-semibold flex items-center justify-center gap-2 transition"
          >
            <UserPlus className="w-4 h-4" />
            {loading ? 'Creating Account...' : 'Create Devotee Account'}
          </button>
        </form>

        <p className="text-center text-xs text-temple-charcoal/75 mt-5">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-temple-green hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
