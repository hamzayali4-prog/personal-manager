import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  onDark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  onDark = false,
}) => {
  const dims = size === 'sm' ? 32 : size === 'lg' ? 46 : 38;

  return (
    <div className="inline-flex items-center gap-3 shrink-0 select-none">
      <svg
        width={dims}
        height={dims}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="aliShieldNavy" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F294D" />
            <stop offset="100%" stopColor="#071326" />
          </linearGradient>
          <linearGradient id="aliGold" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0C764" />
            <stop offset="55%" stopColor="#C9972C" />
            <stop offset="100%" stopColor="#9A6D0C" />
          </linearGradient>
        </defs>
        <path
          d="M24 3.5L41 10.2V23.4C41 33.8 33.6 41.6 24 44.5C14.4 41.6 7 33.8 7 23.4V10.2L24 3.5Z"
          fill="url(#aliShieldNavy)"
          stroke="url(#aliGold)"
          strokeWidth="2.2"
        />
        <rect x="14.5" y="25.5" width="4" height="8" rx="1" fill="url(#aliGold)" />
        <rect x="20.5" y="20.5" width="4" height="13" rx="1" fill="url(#aliGold)" />
        <rect x="26.5" y="15.5" width="4" height="18" rx="1" fill="url(#aliGold)" />
        <circle cx="28.5" cy="13.5" r="2.6" fill="#F0C764" />
        <path
          d="M14 21L21 15L25 18L33 11.5"
          stroke="#F0C764"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.75"
        />
      </svg>

      {showText && (
        <span
          className={`font-display font-bold tracking-tight whitespace-nowrap ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'
          } ${onDark ? 'text-white' : 'text-[#0B1D3A] dark:text-white'}`}
        >
          ALI HAMZA
        </span>
      )}
    </div>
  );
};
