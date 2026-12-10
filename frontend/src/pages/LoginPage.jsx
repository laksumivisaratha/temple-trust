import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/formatters';
import TempleTrustLogo from '../components/TempleTrustLogo';

const DEMO_ACCOUNTS = [
  { label: 'Devotee', email: 'devotee@templetrust.org', password: 'Password@123' },
  { label: 'Admin 1', email: 'admin@templetrust.org', password: 'Password@123' },
  { label: 'Admin 2 (Approver)', email: 'trustee@templetrust.org', password: 'Password@123' },
  { label: 'Auditor', email: 'auditor@templetrust.org', password: 'Password@123' },
];

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      if (fromPath !== '/') {
        navigate(fromPath, { replace: true });
      } else if (loggedUser.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (loggedUser.role === 'auditor') {
        navigate('/auditor', { replace: true });
      } else {
        navigate('/profile', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials.'));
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
          <h1 className="font-display text-3xl font-bold text-temple-green">Welcome Back</h1>
          <p className="text-sm text-temple-charcoal/70 mt-1">
            Sign in as a Devotee, Temple Administrator, or Auditor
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
            <label className="block font-semibold text-temple-green mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.org"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-temple-green mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-temple-gold/35 bg-temple-ivory/40 focus:outline-none focus:ring-2 focus:ring-temple-green/30"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-temple-green hover:bg-temple-green-light text-white font-semibold flex items-center justify-center gap-2 transition"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-temple-charcoal/75 mt-5">
          New devotee?{' '}
          <Link to="/register" className="font-semibold text-temple-saffron hover:underline">
            Create a Devotee Account
          </Link>
        </p>

        {/* Quick Demo Credentials Helper */}
        <div className="mt-6 pt-5 border-t border-temple-ivory-dark">
          <p className="text-[11px] font-bold uppercase tracking-wider text-temple-green/75 flex items-center gap-1.5 mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5 text-temple-gold" />
            Quick Fill Role Credentials (Testing)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
                className="text-left px-3 py-2 rounded-xl bg-temple-ivory hover:bg-temple-ivory-dark border border-temple-gold/25 transition"
              >
                <p className="text-xs font-bold text-temple-green">{acc.label}</p>
                <p className="text-[10px] text-temple-charcoal/70 truncate">{acc.email}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
