import { ShieldCheck, EyeOff, FileCheck2, Scale } from 'lucide-react';
import { TransparencyDisclaimer } from '../components/UIPrimitives';

export const AboutPage = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-3xl mx-auto">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
          Our Mission & Governance Charter
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-temple-green mt-2">
          Restoring Sacred Confidence Through Financial Clarity
        </h1>
        <p className="mt-4 text-base text-temple-charcoal/80 leading-relaxed">
          TempleTrust was built so every devotee can witness the tangible social and spiritual impact
          of their offerings—while giving temple administrators and auditors disciplined digital
          controls.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <ShieldCheck className="w-8 h-8 text-temple-green mb-3" />
          <h2 className="font-display text-2xl font-bold text-temple-green">
            Cryptographic Payment Integrity
          </h2>
          <p className="mt-2 text-sm text-temple-charcoal/80 leading-relaxed">
            Donations are never accepted as verified based on frontend confirmation alone. Every
            transaction undergoes backend Razorpay HMAC-SHA256 verification and duplicate payment ID
            prevention.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <FileCheck2 className="w-8 h-8 text-temple-saffron mb-3" />
          <h2 className="font-display text-2xl font-bold text-temple-green">
            Dual-Control Expense Approval
          </h2>
          <p className="mt-2 text-sm text-temple-charcoal/80 leading-relaxed">
            No administrator may approve an expense they submitted themselves. Supporting bills must
            be uploaded and reviewed by a secondary authorized trustee before deducting from the
            published balance.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <EyeOff className="w-8 h-8 text-temple-green mb-3" />
          <h2 className="font-display text-2xl font-bold text-temple-green">
            Donor Privacy Protection
          </h2>
          <p className="mt-2 text-sm text-temple-charcoal/80 leading-relaxed">
            Public transparency dashboards never expose donor email addresses, phone numbers, or
            identities of devotees who select anonymous giving. Private personal data stays strictly
            isolated inside authenticated user profiles.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card border border-temple-gold/25">
          <Scale className="w-8 h-8 text-temple-gold mb-3" />
          <h2 className="font-display text-2xl font-bold text-temple-green">
            Read-Only Independent Auditing
          </h2>
          <p className="mt-2 text-sm text-temple-charcoal/80 leading-relaxed">
            Auditors receive dedicated read-only oversight across verified, pending, and rejected
            transactions, supporting bill PDFs, immutable audit logs, and discrepancy exports.
          </p>
        </div>
      </div>

      <TransparencyDisclaimer />
    </div>
  );
};

export default AboutPage;
