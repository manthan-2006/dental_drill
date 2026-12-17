import React from 'react';

interface SplashScreenProps {
  onEnter: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onEnter }) => {
  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-on-secondary-container via-on-primary-soft to-primary text-on-primary flex flex-col justify-between p-4 lg:px-12 lg:py-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between gap-6">
        {/* Top Minimal Telemetry Header */}
        <header className="flex items-center justify-between pt-2">
          <span className="font-mono text-[12px] leading-[16px] font-medium text-secondary-container">
            SYS v2.4
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-on-secondary-container text-success-container border border-primary">
            <span className="w-2 h-2 rounded-full bg-success-container inline-block" aria-hidden="true" />
            <span className="font-mono text-[12px] leading-[16px] font-medium">BLE 5.2 · READY</span>
          </span>
        </header>

        {/* Cinematic Glowing Medical Telemetry Reticle & Sleek Wordmark */}
        <main className="flex flex-col lg:grid lg:grid-cols-2 items-center text-center lg:text-left gap-8 lg:gap-16 my-auto py-4">
          {/* Glowing Reticle */}
          <div className="relative w-64 h-64 lg:w-80 lg:h-80 flex items-center justify-center lg:justify-self-center">
            <svg viewBox="0 0 260 260" className="w-full h-full" aria-label="Glowing medical telemetry reticle">
              <defs>
                <radialGradient id="reticleHalo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#B3FFF3" stopOpacity="0.45" />
                  <stop offset="45%" stopColor="#54B3F8" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#001D31" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="sweepCyan" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#B3FFF3" />
                  <stop offset="100%" stopColor="#54B3F8" />
                </linearGradient>
                <filter id="reticleGlow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <circle
                cx="130"
                cy="130"
                r="122"
                fill="url(#reticleHalo)"
                className="halo-pulse"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />

              <g className="orbit-cw" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                <circle
                  cx="130"
                  cy="130"
                  r="106"
                  fill="none"
                  stroke="#93CCFF"
                  strokeWidth="1.25"
                  strokeDasharray="4 8"
                  strokeOpacity="0.7"
                />
                <line x1="130" y1="16" x2="130" y2="26" stroke="#B3FFF3" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="130" y1="234" x2="130" y2="244" stroke="#B3FFF3" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="16" y1="130" x2="26" y2="130" stroke="#B3FFF3" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="234" y1="130" x2="244" y2="130" stroke="#B3FFF3" strokeWidth="2.5" strokeLinecap="round" />
              </g>

              <g
                className="orbit-ccw"
                filter="url(#reticleGlow)"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                <path
                  d="M 48 130 A 82 82 0 0 1 130 48"
                  fill="none"
                  stroke="url(#sweepCyan)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M 212 130 A 82 82 0 0 1 130 212"
                  fill="none"
                  stroke="#93CCFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeOpacity="0.8"
                />
              </g>

              <circle
                cx="130"
                cy="130"
                r="62"
                fill="#001D31"
                fillOpacity="0.55"
                stroke="#54B3F8"
                strokeWidth="1.5"
              />
              <circle
                cx="130"
                cy="130"
                r="36"
                fill="none"
                stroke="#B3FFF3"
                strokeWidth="1"
                strokeDasharray="2 4"
                strokeOpacity="0.75"
              />
              <line x1="68" y1="130" x2="192" y2="130" stroke="#93CCFF" strokeWidth="0.75" strokeOpacity="0.5" />
              <line x1="130" y1="68" x2="130" y2="192" stroke="#93CCFF" strokeWidth="0.75" strokeOpacity="0.5" />

              <g transform="rotate(-16 130 130)">
                <rect x="122" y="74" width="16" height="58" rx="8" fill="#FFFFFF" fillOpacity="0.95" />
                <rect x="126" y="82" width="4" height="30" rx="2" fill="#54B3F8" />
                <path d="M125 132 L135 132 L133 152 L127 152 Z" fill="#C1E0FF" />
                <rect x="123" y="152" width="14" height="9" rx="3" fill="#FFFFFF" />
                <path d="M128.5 161 L131.5 161 L130.5 176 L129.5 176 Z" fill="#B3FFF3" />
              </g>

              <circle
                cx="130"
                cy="130"
                r="6"
                fill="#B3FFF3"
                stroke="#001D31"
                strokeWidth="2"
                filter="url(#reticleGlow)"
              />
            </svg>
          </div>

          {/* Sleek Clinical Typography & Desktop CTA */}
          <div className="splash-reveal flex flex-col items-center lg:items-start gap-4 max-w-md">
            <span className="font-mono text-[11px] leading-[14px] font-semibold text-success-container tracking-widest">
              PRECISION HANDPIECE SUITE
            </span>
            <h1 className="font-display text-[36px] leading-[42px] lg:text-[48px] lg:leading-[54px] tracking-[-0.5px] font-bold text-on-primary text-balance">
              The Dental Drill
            </h1>
            <p className="font-body text-[14px] lg:text-[16px] leading-[22px] text-secondary-container text-pretty max-w-xs lg:max-w-md">
              Real-time 3-axis gyroscope alignment, vibration telemetry, and chairside diagnostics.
            </p>

            {/* Desktop inline primary action */}
            <div className="hidden lg:flex flex-col items-start gap-3 pt-4 w-full max-w-xs">
              <button
                type="button"
                onClick={onEnter}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_forward
                </span>
                <span className="font-label text-[14px] font-semibold">Enter Clinical Suite</span>
              </button>
              <span className="font-mono text-[12px] text-secondary-container">
                3-AXIS GYRO · 1.2 KHZ RMS
              </span>
            </div>
          </div>
        </main>

        {/* Mobile Transition Footer */}
        <footer className="flex lg:hidden flex-col items-center gap-3 pb-2">
          <button
            type="button"
            onClick={onEnter}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
            <span className="font-label text-[14px] font-semibold">Enter Clinical Suite</span>
          </button>
          <span className="font-mono text-[12px] leading-[16px] font-medium text-secondary-container">
            3-AXIS GYRO · 1.2 KHZ RMS
          </span>
        </footer>
      </div>
    </div>
  );
};
