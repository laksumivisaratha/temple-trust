import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Download, ArrowRight, ShieldCheck } from 'lucide-react';
import api, { downloadAuthorizedFile } from '../services/api';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';

export const DonationConfirmationPage = () => {
  const { id } = useParams();
  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/donations/${id}`);
        setDonation(data.donation);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to retrieve donation confirmation.'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleDownloadReceipt = async () => {
    if (!donation) return;
    setDownloading(true);
    try {
      await downloadAuthorizedFile(
        `/donations/${donation._id}/receipt`,
        `TempleTrust-Receipt-${donation.donationId}.pdf`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Could not download PDF receipt.'));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading official receipt details..." />;
  if (error || !donation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-800">
          {error || 'Donation record not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white rounded-3xl overflow-hidden shadow-elevated border border-temple-gold/35">
        <div className="bg-temple-green text-white px-6 sm:px-8 py-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-300/40 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-8 h-8 text-temple-gold-light" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-temple-gold-light font-bold">
            Payment Cryptographically Verified
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">
            Thank You for Your Offering
          </h1>
          <p className="text-3xl font-bold text-temple-gold-light mt-3 tabular-nums">
            {formatCurrency(donation.amount)}
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-temple-ivory rounded-2xl p-5 border border-temple-gold/25 text-sm">
            <div>
              <p className="text-xs text-temple-charcoal/65">Unique Donation ID</p>
              <p className="font-mono font-bold text-temple-green">{donation.donationId}</p>
            </div>
            <div>
              <p className="text-xs text-temple-charcoal/65">Verification Status</p>
              <div className="mt-0.5">
                <StatusBadge status={donation.paymentStatus} />
              </div>
            </div>
            <div>
              <p className="text-xs text-temple-charcoal/65">Temple</p>
              <p className="font-semibold text-temple-charcoal">
                {donation.templeId?.name || 'Registered Temple'}
              </p>
            </div>
            <div>
              <p className="text-xs text-temple-charcoal/65">Purpose</p>
              <p className="font-semibold text-temple-charcoal">{donation.purpose}</p>
            </div>
            <div>
              <p className="text-xs text-temple-charcoal/65">Payment Reference</p>
              <p className="font-mono text-xs text-temple-charcoal">{donation.paymentId || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs text-temple-charcoal/65">Date</p>
              <p className="font-medium">{formatDate(donation.paymentDate || donation.createdAt)}</p>
            </div>
            {donation.festivalId && (
              <div className="sm:col-span-2">
                <p className="text-xs text-temple-charcoal/65">Festival Campaign</p>
                <p className="font-semibold text-temple-saffron">{donation.festivalId.name}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {donation.paymentStatus === 'verified' && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadReceipt}
                className="flex-1 py-3.5 px-5 rounded-xl bg-temple-green hover:bg-temple-green-light text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <Download className="w-4 h-4" />
                {downloading ? 'Generating PDF Receipt...' : 'Download Official PDF Receipt'}
              </button>
            )}

            <Link
              to="/profile"
              className="flex-1 py-3.5 px-5 rounded-xl border border-temple-green text-temple-green hover:bg-temple-ivory font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              View My Donation History <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex items-center gap-2 text-xs text-temple-charcoal/70 pt-2">
            <ShieldCheck className="w-4 h-4 text-temple-green shrink-0" />
            <span>
              This transaction is permanently recorded in TempleTrust's verified financial ledger.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonationConfirmationPage;
