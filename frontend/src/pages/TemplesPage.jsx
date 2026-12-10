import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Landmark, ArrowRight, HeartHandshake } from 'lucide-react';
import api from '../services/api';
import { formatCurrency } from '../utils/formatters';
import { LoadingSpinner, StatusBadge } from '../components/UIPrimitives';
import TempleIllustration from '../components/TempleIllustration';

export const TemplesPage = () => {
  const [temples, setTemples] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTemples = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/temples', {
        params: {
          search: search || undefined,
          location: locationFilter !== 'all' ? locationFilter : undefined,
          limit: 24,
        },
      });
      setTemples(data.temples || []);
      if (data.locations?.length) {
        setLocations(data.locations);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load temple directory.');
    } finally {
      setLoading(false);
    }
  }, [search, locationFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchTemples, 250);
    return () => clearTimeout(timer);
  }, [fetchTemples]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-temple-saffron">
            Verified Temple Registry
          </p>
          <h1 className="font-display text-4xl font-bold text-temple-green mt-1">
            Temple Directory
          </h1>
          <p className="mt-2 text-sm text-temple-charcoal/75 max-w-2xl">
            Browse registered temples, inspect each trust's verified financial balance, explore
            active festival campaigns, and donate with official receipt tracking.
          </p>
        </div>
        <Link
          to="/donate"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-temple-saffron text-white font-semibold text-sm hover:bg-temple-saffron/90 shadow-sm shrink-0"
        >
          <HeartHandshake className="w-4 h-4" />
          Make a Donation
        </Link>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-temple-gold/25 mb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-7 relative">
          <Search className="w-4 h-4 text-temple-green/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by temple name, presiding deity, or city..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/50 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
          />
        </div>
        <div className="md:col-span-5 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-temple-saffron shrink-0" />
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-temple-gold/30 bg-temple-ivory/50 text-sm focus:outline-none focus:ring-2 focus:ring-temple-green/30"
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading temple directory..." />
      ) : error ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-800 text-sm">
          {error}
        </div>
      ) : temples.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-temple-gold/20">
          <Landmark className="w-10 h-10 text-temple-gold mx-auto mb-3" />
          <h3 className="font-display text-2xl font-bold text-temple-green">No temples matched</h3>
          <p className="text-sm text-temple-charcoal/70 mt-1">
            Try clearing your search query or selecting All Locations.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {temples.map((temple) => {
            const fs = temple.financialSummary || {};
            return (
              <div
                key={temple._id}
                className="bg-white rounded-3xl overflow-hidden shadow-card border border-temple-gold/25 hover:shadow-elevated transition-all flex flex-col"
              >
                <TempleIllustration image={temple.image} name={temple.name} className="h-48 w-full" />
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-temple-saffron">
                        <MapPin className="w-3.5 h-3.5" />
                        {temple.location}
                      </div>
                      <h2 className="font-display text-2xl font-bold text-temple-green mt-1">
                        {temple.name}
                      </h2>
                    </div>
                    <StatusBadge status={temple.status} />
                  </div>

                  {temple.deity && (
                    <p className="text-xs font-medium text-temple-green/80 mt-1">
                      Presiding Deity: {temple.deity}
                    </p>
                  )}

                  <p className="mt-3 text-sm text-temple-charcoal/80 leading-relaxed flex-1">
                    {temple.description}
                  </p>

                  {/* Mini Transparency Metrics */}
                  <div className="mt-5 grid grid-cols-3 gap-2 p-3 rounded-2xl bg-temple-ivory border border-temple-gold/25 text-center">
                    <div>
                      <p className="text-[11px] text-temple-charcoal/65">Verified Donations</p>
                      <p className="text-sm font-bold text-temple-green tabular-nums">
                        {formatCurrency(fs.totalDonations)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-temple-charcoal/65">Approved Spent</p>
                      <p className="text-sm font-bold text-temple-saffron tabular-nums">
                        {formatCurrency(fs.totalApprovedExpenses)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-temple-charcoal/65">Recorded Balance</p>
                      <p className="text-sm font-bold text-temple-charcoal tabular-nums">
                        {formatCurrency(fs.recordedBalance)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <Link
                      to={`/temples/${temple._id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-temple-green hover:text-temple-saffron transition"
                    >
                      View Transparency & Festivals <ArrowRight className="w-4 h-4" />
                    </Link>

                    <Link
                      to={`/donate?templeId=${temple._id}`}
                      className="px-4 py-2 rounded-xl bg-temple-green hover:bg-temple-green-light text-white text-sm font-semibold transition"
                    >
                      Donate Now
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TemplesPage;
