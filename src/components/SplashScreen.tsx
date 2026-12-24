import { useEffect, useState } from 'react';

export function SplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, 1350);
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1850);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      role="status"
      aria-label="DZ Sport"
      onClick={() => setPhase('done')}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#042362] via-[#063280] to-[#021235] transition-opacity duration-500 cursor-pointer select-none ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.28),transparent_58%)]"
      />
      <div className="relative flex flex-col items-center gap-5 px-6">
        <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-[2.25rem] overflow-hidden shadow-[0_24px_70px_-10px_rgba(0,0,0,0.75)] ring-2 ring-white/25">
          <img
            src="/dz-sport-splash.png"
            alt="DZ Sport"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center space-y-1.5" dir="ltr">
          <p className="font-display text-3xl sm:text-4xl font-black tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)]">
            DZ <span className="text-[#FDE047]">Sport</span>
          </p>
        </div>
      </div>
    </div>
  );
}
