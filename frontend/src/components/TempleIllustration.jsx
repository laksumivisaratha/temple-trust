// Bespoke Indian Temple architectural illustrations for seeded & custom temples
const PALETTES = [
  { bg: 'from-[#0F3D2E] via-[#185944] to-[#09281E]', accent: '#C59B27', glow: '#D97724' },
  { bg: 'from-[#1B3B36] via-[#0F3D2E] to-[#234E42]', accent: '#E5C358', glow: '#C59B27' },
  { bg: 'from-[#2A2D1E] via-[#0F3D2E] to-[#185944]', accent: '#D97724', glow: '#E5C358' },
  { bg: 'from-[#09281E] via-[#144D3B] to-[#1E5C45]', accent: '#C59B27', glow: '#F49D4E' },
];

export const TempleIllustration = ({ image = '', name = 'Temple', className = 'h-48 w-full' }) => {
  if (image && (image.startsWith('http://') || image.startsWith('https://'))) {
    return (
      <img
        src={image}
        alt={name}
        className={`object-cover ${className}`}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  const hash = Array.from(name).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = PALETTES[hash % PALETTES.length];

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} flex items-end justify-center ${className}`}
    >
      {/* Subtle Aura Circle */}
      <div
        className="absolute top-6 w-36 h-36 rounded-full opacity-20 blur-xl"
        style={{ backgroundColor: palette.glow }}
      />
      <svg
        viewBox="0 0 400 220"
        className="w-full h-full max-w-md opacity-90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Decorative Mandala Ring */}
        <circle cx="200" cy="86" r="56" stroke={palette.accent} strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="200" cy="86" r="42" stroke={palette.accent} strokeOpacity="0.2" strokeWidth="1" />

        {/* Kalasham */}
        <path d="M200 24L206 36H194L200 24Z" fill={palette.accent} />
        <circle cx="200" cy="39" r="3.5" fill={palette.glow} />

        {/* Gopuram Tiers */}
        <path d="M174 44H226L234 62H166L174 44Z" fill={palette.accent} fillOpacity="0.9" />
        <path d="M158 65H242L252 86H148L158 65Z" fill="#FAF7F0" fillOpacity="0.18" stroke={palette.accent} strokeWidth="1.2" />
        <path d="M140 89H260L272 114H128L140 89Z" fill={palette.accent} fillOpacity="0.75" />
        <path d="M122 117H278L292 146H108L122 117Z" fill="#FAF7F0" fillOpacity="0.16" stroke={palette.accent} strokeWidth="1.2" />

        {/* Mandapam Base & Pillars */}
        <rect x="86" y="149" width="228" height="54" rx="2" fill="#09281E" fillOpacity="0.75" stroke={palette.accent} strokeOpacity="0.5" />
        <rect x="112" y="156" width="12" height="47" fill={palette.accent} fillOpacity="0.5" />
        <rect x="148" y="156" width="12" height="47" fill={palette.accent} fillOpacity="0.5" />
        <rect x="240" y="156" width="12" height="47" fill={palette.accent} fillOpacity="0.5" />
        <rect x="276" y="156" width="12" height="47" fill={palette.accent} fillOpacity="0.5" />

        {/* Sanctum Arch */}
        <path
          d="M178 203V174C178 161.85 187.85 152 200 152C212.15 152 222 161.85 222 174V203H178Z"
          fill="#061912"
          stroke={palette.accent}
          strokeWidth="1.5"
        />
        {/* Sacred Lamp Flame */}
        <path d="M200 174C200 174 206 181 206 185C206 188.3 203.3 191 200 191C196.7 191 194 188.3 194 185C194 181 200 174 200 174Z" fill={palette.glow} />

        {/* Ground Steps */}
        <rect x="64" y="203" width="272" height="7" fill={palette.accent} fillOpacity="0.45" />
        <rect x="48" y="210" width="304" height="10" fill={palette.accent} fillOpacity="0.25" />
      </svg>
    </div>
  );
};

export default TempleIllustration;
