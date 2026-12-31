import React, { useEffect, useState } from 'react';
import { BrandCrest } from './BrandCrest';

interface SplashIntroProps {
  onComplete: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('out'), 2400);
    const t2 = window.setTimeout(() => onComplete(), 2950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className={`fixed inset-0 z-50 bg-[#02050c] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-opacity duration-500 ${
        phase === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle silver & electric blue background light sweeps */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,167,255,0.20)_0%,rgba(4,8,18,0.95)_62%,#02050c_100%)]" />
      <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/12 to-transparent animate-fl-sweep pointer-events-none" />
      <div
        className="absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-transparent via-[#38bdf8]/20 to-transparent animate-fl-sweep pointer-events-none"
        style={{ animationDelay: '0.35s' }}
      />

      {/* Thin horizontal silver stadium horizon line */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78vw] h-px bg-gradient-to-r from-transparent via-[#94a3b8]/40 to-transparent" />

      <div className="relative z-10 flex flex-col items-center animate-fl-logo">
        <BrandCrest size={112} showWordmark={false} />
        <h1 className="mt-4 font-display font-extrabold text-4xl sm:text-6xl tracking-[0.14em] text-white" dir="ltr">
          FOOTBALL <span className="text-[#38bdf8]">LEGENDS</span>
        </h1>
        <p className="mt-1.5 text-base sm:text-lg font-semibold text-[#c8d4e3] tracking-wide">
          عظماء كرة القدم
        </p>
      </div>
    </div>
  );
};
