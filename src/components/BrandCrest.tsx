import React from 'react';

interface BrandCrestProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const BrandCrest: React.FC<BrandCrestProps> = ({ size = 44, showWordmark = true, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} dir="ltr">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Football Legends Crest"
      >
        <defs>
          <linearGradient id="flBlueGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#63c5ff" />
            <stop offset="50%" stopColor="#1b72e8" />
            <stop offset="100%" stopColor="#0a1f4a" />
          </linearGradient>
          <linearGradient id="flSilverGrad" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>
        {/* Outer winged shield ring */}
        <path
          d="M12 18L32 8L52 18V36C52 47 42 54 32 58C22 54 12 47 12 36V18Z"
          fill="#061024"
          stroke="url(#flBlueGrad)"
          strokeWidth="3"
        />
        {/* Crown */}
        <path d="M23 18L26 11L32 15L38 11L41 18H23Z" fill="url(#flSilverGrad)" />
        {/* Original geometric football */}
        <circle cx="32" cy="34" r="12" fill="#f8fafc" stroke="#0a1428" strokeWidth="2" />
        <polygon points="32,27 37,31 35,37 29,37 27,31" fill="#0d2b66" />
        <path d="M32 22V27M43 30L37 31M39 43L35 37M25 43L29 37M21 30L27 31" stroke="#0d2b66" strokeWidth="1.6" />
        {/* Wing accents */}
        <path d="M6 25L12 22V31L7 33Z" fill="#22a7ff" opacity="0.85" />
        <path d="M58 25L52 22V31L57 33Z" fill="#22a7ff" opacity="0.85" />
      </svg>
      {showWordmark && (
        <div className="leading-none">
          <div className="font-display font-extrabold tracking-wider text-white text-lg">FOOTBALL</div>
          <div className="font-display font-extrabold tracking-widest text-[#38bdf8] text-sm -mt-0.5">LEGENDS</div>
        </div>
      )}
    </div>
  );
};
