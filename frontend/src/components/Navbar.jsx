import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
  FileSearch,
  HeartHandshake,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TempleTrustLogo from './TempleTrustLogo';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/temples', label: 'Temples' },
  { to: '/donations', label: 'Donations' },
  { to: '/transparency', label: 'Transparency' },
  { to: '/festivals', label: 'Festivals' },
  { to: '/reports', label: 'Reports' },
  { to: '/about', label: 'About Us' },
];

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-temple-ivory/95 backdrop-blur-md border-b border-temple-gold/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <TempleTrustLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-temple-green text-white'
                    : 'text-temple-charcoal/80 hover:text-temple-green hover:bg-temple-ivory-dark'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Action Area */}
        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/donate"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-temple-saffron hover:bg-temple-saffron/90 text-white text-sm font-semibold shadow-sm transition-all"
          >
            <HeartHandshake className="w-4 h-4" />
            Donate Now
          </Link>

          {!isAuthenticated ? (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl border border-temple-green text-temple-green hover:bg-temple-green hover:text-white text-sm font-semibold transition-colors"
            >
              Login
            </Link>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((p) => !p)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-temple-gold/40 hover:border-temple-green text-sm font-semibold text-temple-green shadow-sm transition"
              >
                <span className="w-6 h-6 rounded-full bg-temple-green text-temple-gold flex items-center justify-center text-xs font-bold">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="max-w-[110px] truncate">{user?.name?.split(' ')[0]}</span>
                <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-temple-ivory-dark text-temple-green/80">
                  {user?.role}
                </span>
                <ChevronDown className="w-4 h-4 text-temple-green/60" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-white shadow-elevated border border-temple-gold/30 py-2 z-50"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <div className="px-4 py-2 border-b border-temple-ivory-dark">
                    <p className="text-xs font-semibold text-temple-charcoal truncate">{user?.name}</p>
                    <p className="text-[11px] text-temple-charcoal/60 truncate">{user?.email}</p>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-temple-charcoal hover:bg-temple-ivory transition"
                  >
                    <User className="w-4 h-4 text-temple-green" />
                    My Profile & Receipts
                  </Link>

                  <Link
                    to="/expenses"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-temple-charcoal hover:bg-temple-ivory transition"
                  >
                    <FileSearch className="w-4 h-4 text-temple-green" />
                    Expense Ledger
                  </Link>

                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-temple-green hover:bg-temple-ivory transition"
                    >
                      <ShieldCheck className="w-4 h-4 text-temple-saffron" />
                      Admin Dashboard
                    </Link>
                  )}

                  {user?.role === 'auditor' && (
                    <Link
                      to="/auditor"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-temple-green hover:bg-temple-ivory transition"
                    >
                      <FileSearch className="w-4 h-4 text-temple-saffron" />
                      Auditor Portal
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-700 hover:bg-rose-50 transition border-t border-temple-ivory-dark mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-xl text-temple-green hover:bg-temple-ivory-dark"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-temple-gold/20 bg-temple-ivory px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  isActive ? 'bg-temple-green text-white' : 'text-temple-charcoal hover:bg-temple-ivory-dark'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/expenses"
            onClick={() => setMobileOpen(false)}
            className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-temple-charcoal hover:bg-temple-ivory-dark"
          >
            Expense Transparency
          </Link>

          <div className="pt-2 border-t border-temple-gold/20 flex flex-col gap-2">
            <Link
              to="/donate"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-xl bg-temple-saffron text-white font-semibold text-sm"
            >
              Donate Now
            </Link>
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-xl bg-white border border-temple-gold/40 text-temple-green font-semibold text-sm"
                >
                  Profile ({user?.name?.split(' ')[0]})
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-temple-green text-white font-semibold text-sm"
                  >
                    Admin Dashboard
                  </Link>
                )}
                {user?.role === 'auditor' && (
                  <Link
                    to="/auditor"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-temple-green text-white font-semibold text-sm"
                  >
                    Auditor Portal
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-4 py-2 rounded-xl text-rose-700 font-semibold text-sm hover:bg-rose-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl border border-temple-green text-temple-green font-semibold text-sm"
              >
                Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
