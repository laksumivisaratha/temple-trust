import { useEffect, useState } from 'react';

export const AnimatedCounter = ({ value, prefix = '', suffix = '', duration = 900 }) => {
  const [display, setDisplay] = useState(0);
  const target = Number(value || 0);

  useEffect(() => {
    let start = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - start) * eased);
      setDisplay(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const normalized = String(status || '').toLowerCase();
  let classes = 'bg-slate-100 text-slate-700 border-slate-200';

  if (['verified', 'approved', 'active', 'published'].includes(normalized)) {
    classes = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  } else if (['pending', 'pending verification', 'upcoming', 'draft'].includes(normalized)) {
    classes = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (['rejected', 'failed', 'suspended', 'inactive'].includes(normalized)) {
    classes = 'bg-rose-50 text-rose-800 border-rose-200';
  } else if (normalized === 'completed') {
    classes = 'bg-blue-50 text-blue-800 border-blue-200';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${classes}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
};

export const TransparencyDisclaimer = ({ className = '' }) => (
  <div
    className={`rounded-xl border border-temple-gold/40 bg-temple-ivory-dark/70 px-4 py-3 text-xs text-temple-charcoal/80 flex items-start gap-2.5 ${className}`}
  >
    <span className="inline-flex shrink-0 items-center justify-center w-5 h-5 rounded-full bg-temple-gold/20 text-temple-green font-bold">
      i
    </span>
    <p className="leading-relaxed">
      <strong className="text-temple-green">Transparency Notice:</strong> Published figures reflect
      recorded and verified platform transactions on TempleTrust (
      <span className="font-mono text-[11px]">
        Recorded Balance = Verified Donations - Approved Expenses
      </span>
      ) and are not automatically an independently certified statutory audit.
    </p>
  </div>
);

export const LoadingSpinner = ({ label = 'Loading financial ledger...' }) => (
  <div className="flex flex-col items-center justify-center py-16 gap-3">
    <div className="w-10 h-10 rounded-full border-4 border-temple-gold/30 border-t-temple-green animate-spin" />
    <p className="text-sm font-medium text-temple-green/70">{label}</p>
  </div>
);
