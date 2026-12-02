import React from 'react';

interface NevoraLogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const NevoraEmblem: React.FC<{ className?: string }> = ({ className = 'w-10 h-8' }) => {
  const gradId = React.useId();
  const arcGradId = React.useId();
  return (
    <svg
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="18" y1="62" x2="96" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C5315" />
          <stop offset="28%" stopColor="#C49334" />
          <stop offset="52%" stopColor="#F0D182" />
          <stop offset="76%" stopColor="#AD7B22" />
          <stop offset="100%" stopColor="#784F13" />
        </linearGradient>
        <linearGradient id={arcGradId} x1="36" y1="66" x2="108" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8E631D" />
          <stop offset="45%" stopColor="#DFBA63" />
          <stop offset="100%" stopColor="#8F631B" />
        </linearGradient>
      </defs>

      {/* Left petal */}
      <path
        d="M55 55C40 53 26 42 18 28C33 27 46 33 55 46C56.5 48.2 57 52 55 55Z"
        fill={`url(#${gradId})`}
      />
      {/* Center tallest botanical petal */}
      <path
        d="M59 53C50 40 48 22 54 6C68 15 74 33 65 50C63.5 52.6 61 54 59 53Z"
        fill={`url(#${gradId})`}
      />
      {/* Right delicate petal */}
      <path
        d="M65 53C67 40 75 29 90 25C86 38 77 48 67 54C65.8 54.6 64.8 54 65 53Z"
        fill={`url(#${gradId})`}
      />
      {/* Sweeping golden ground arc */}
      <path
        d="M36 62C56 54 88 47 108 61C93 53 64 56 42 64.5C38.5 65.5 34 63 36 62Z"
        fill={`url(#${arcGradId})`}
      />
    </svg>
  );
};

export const NevoraLogo: React.FC<NevoraLogoProps> = ({
  variant = 'dark',
  showTagline = false,
  size = 'md',
  className = '',
}) => {
  const isLight = variant === 'light';

  const emblemSizes = {
    sm: 'w-9 h-6',
    md: 'w-12 h-8',
    lg: 'w-16 h-10',
  };

  const wordmarkSizes = {
    sm: 'text-[1.4rem] tracking-[0.16em]',
    md: 'text-[1.85rem] tracking-[0.17em]',
    lg: 'text-[2.5rem] tracking-[0.18em]',
  };

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <NevoraEmblem className={`${emblemSizes[size]} -mb-0.5`} />
      <span
        className={`font-serif font-medium leading-none ${wordmarkSizes[size]} ${
          isLight ? 'text-alabaster' : 'text-obsidian'
        }`}
      >
        NEVORA
      </span>

      {showTagline && (
        <div className="mt-2 flex flex-col items-center">
          <div
            className={`flex items-center gap-2 text-[9px] font-medium uppercase tracking-[0.26em] ${
              isLight ? 'text-stone-300' : 'text-stone-700'
            }`}
          >
            <span>Home</span>
            <span className="text-gold-400 font-light">|</span>
            <span>Party</span>
            <span className="text-gold-400 font-light">|</span>
            <span>Lifestyle</span>
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-px w-10 bg-gradient-to-r from-transparent via-gold-400/80 to-gold-400" />
            <svg
              viewBox="0 0 12 12"
              className="h-2.5 w-2.5 text-gold-400"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6 0L7.4 4.6L12 6L7.4 7.4L6 12L4.6 7.4L0 6L4.6 4.6L6 0Z" />
            </svg>
            <span className="h-px w-10 bg-gradient-to-l from-transparent via-gold-400/80 to-gold-400" />
          </div>
        </div>
      )}
    </div>
  );
};
