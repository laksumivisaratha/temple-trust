// Premium SVG TempleTrust Emblem & Wordmark
export const TempleTrustLogo = ({ light = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl flex items-center justify-center shadow-sm ${
          light
            ? 'bg-temple-gold/20 border border-temple-gold/50'
            : 'bg-temple-green border border-temple-gold/40'
        }`}
      >
        <svg viewBox="0 0 40 40" className="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Gopuram / Temple Spire Silhouette */}
          <path
            d="M20 4L23 9H17L20 4Z"
            fill="#C59B27"
          />
          <path
            d="M15 11H25L27 16H13L15 11Z"
            fill="#E5C358"
          />
          <path
            d="M11 18H29L31 24H9L11 18Z"
            fill="#C59B27"
          />
          <path
            d="M7 26H33V34H24V28C24 26.3431 22.2091 25 20 25C17.7909 25 16 26.3431 16 28V34H7V26Z"
            fill={light ? '#FAF7F0' : '#FAF7F0'}
          />
          <circle cx="20" cy="30" r="2" fill="#D97724" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight ${textSize} ${
            light ? 'text-white' : 'text-temple-green'
          }`}
        >
          Temple<span className="text-temple-gold">Trust</span>
        </span>
        <span
          className={`text-[10px] tracking-[0.18em] uppercase font-semibold ${
            light ? 'text-temple-ivory/75' : 'text-temple-green/70'
          }`}
        >
          Transparent Dharma
        </span>
      </div>
    </div>
  );
};

export default TempleTrustLogo;
