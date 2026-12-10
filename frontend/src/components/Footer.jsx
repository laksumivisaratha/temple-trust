import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import TempleTrustLogo from './TempleTrustLogo';

export const Footer = () => {
  return (
    <footer className="bg-temple-green-dark text-temple-ivory border-t-4 border-temple-gold mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <TempleTrustLogo light />
            <p className="mt-4 text-sm text-temple-ivory/75 leading-relaxed">
              Bridging sacred temple devotion with modern financial accountability. Every
              verified contribution and approved expenditure is openly traceable.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs text-temple-gold-light bg-white/5 px-3 py-1.5 rounded-lg border border-temple-gold/30">
              <ShieldCheck className="w-4 h-4" />
              Backend-Verified Razorpay & Dual-Control Ledger
            </div>
          </div>

          <div>
            <h4 className="font-display text-lg font-bold text-temple-gold-light mb-4">
              Platform Navigation
            </h4>
            <ul className="space-y-2.5 text-sm text-temple-ivory/80">
              <li><Link to="/temples" className="hover:text-temple-gold transition">Temple Directory</Link></li>
              <li><Link to="/donate" className="hover:text-temple-gold transition">Make a Donation</Link></li>
              <li><Link to="/transparency" className="hover:text-temple-gold transition">Financial Transparency</Link></li>
              <li><Link to="/donations" className="hover:text-temple-gold transition">Donation Analytics</Link></li>
              <li><Link to="/festivals" className="hover:text-temple-gold transition">Festival Campaigns</Link></li>
              <li><Link to="/reports" className="hover:text-temple-gold transition">Monthly Financial Reports</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-lg font-bold text-temple-gold-light mb-4">
              Governance & Policies
            </h4>
            <ul className="space-y-2.5 text-sm text-temple-ivory/80">
              <li><Link to="/expenses" className="hover:text-temple-gold transition">Approved Expense Ledger</Link></li>
              <li><Link to="/about" className="hover:text-temple-gold transition">Transparency Policy</Link></li>
              <li><Link to="/about" className="hover:text-temple-gold transition">Donor Privacy Protection</Link></li>
              <li><Link to="/about" className="hover:text-temple-gold transition">Terms of Stewardship</Link></li>
              <li><Link to="/login" className="hover:text-temple-gold transition">Admin & Auditor Access</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-lg font-bold text-temple-gold-light mb-4">
              Trust & Support Desk
            </h4>
            <ul className="space-y-3 text-sm text-temple-ivory/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-temple-gold shrink-0 mt-0.5" />
                <span>24, Mylapore Temple Governance Plaza, Chennai, Tamil Nadu 600004</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-temple-gold shrink-0" />
                <span>+91 44 2464 8900 (Mon–Sat, 9 AM–6 PM IST)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-temple-gold shrink-0" />
                <span>transparency@templetrust.org</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-temple-ivory/65">
          <p>© {new Date().getFullYear()} TempleTrust Financial Transparency Initiative. All rights reserved.</p>
          <p className="text-center sm:text-right max-w-xl">
            Disclaimer: Published figures reflect recorded and verified platform transactions and are
            not automatically an independently certified statutory audit.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
