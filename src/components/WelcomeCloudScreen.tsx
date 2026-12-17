import React, { useState } from 'react';
import { PWAInstallButton } from './PWAInstallButton';

interface WelcomeCloudScreenProps {
  sessionCount: number;
  lastSyncedText: string;
  isBleConnected: boolean;
  bleDeviceName: string | null;
  onCloudSync: () => void;
  onOpenReports: () => void;
  onConnectHandpiece: () => void;
}

export const WelcomeCloudScreen: React.FC<WelcomeCloudScreenProps> = ({
  sessionCount,
  lastSyncedText,
  isBleConnected,
  bleDeviceName,
  onCloudSync,
  onOpenReports,
  onConnectHandpiece,
}) => {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setTimeout(() => {
      onCloudSync();
      setIsSyncing(false);
    }, 550);
  };

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-gradient-to-b from-primary-soft via-surface to-surface-container-lowest text-on-surface flex flex-col justify-between p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between gap-4 lg:gap-8">
        {/* Minimal Brand & Cloud Sync Header */}
        <header className="flex items-center justify-between pt-1 gap-2">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">
              dentistry
            </span>
            <span className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
              The Dental Drill
            </span>
          </div>
          <div className="hidden lg:flex flex-col">
            <span className="font-mono text-[11px] font-semibold text-primary tracking-wider uppercase">
              Operatory Hub
            </span>
            <span className="font-body text-[13px] text-on-surface-variant">
              Cloud-synced telemetry &amp; chairside diagnostics
            </span>
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton compact />

            <button
              type="button"
              onClick={onConnectHandpiece}
              aria-label={isBleConnected ? `Bluetooth connected: ${bleDeviceName}` : 'Connect Bluetooth hardware'}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border max-w-[140px] transition-colors duration-100 cursor-pointer ${
                isBleConnected
                  ? 'bg-success-container text-on-success-container border-success/40'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                {isBleConnected ? 'bluetooth_connected' : 'bluetooth_disabled'}
              </span>
              <span className="font-mono text-[11px] font-medium truncate">
                {isBleConnected ? bleDeviceName || 'BLE On' : 'No BLE'}
              </span>
            </button>

            {/* Interactive Cloud Sync Status Pill */}
            <button
              type="button"
              onClick={handleSync}
              aria-label="Sync patient data with cloud storage"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary hover:bg-primary-soft transition-colors duration-100 cursor-pointer"
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  isSyncing ? 'text-primary animate-spin' : 'text-success'
                }`}
                aria-hidden="true"
              >
                {isSyncing ? 'sync' : 'cloud_done'}
              </span>
              <span className="font-body text-[12px] leading-[16px] tabular-nums">
                {isSyncing ? 'Syncing...' : lastSyncedText}
              </span>
            </button>
          </div>
        </header>

        {/* Spacious Minimal Centered Hero */}
        <main className="flex flex-col lg:grid lg:grid-cols-12 items-center text-center lg:text-left gap-6 lg:gap-12 my-auto py-3">
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-48 h-48 lg:w-64 lg:h-64 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center shadow-sm">
              <svg
                viewBox="0 0 220 220"
                className="w-44 h-44 lg:w-56 lg:h-56"
                aria-label="Stylized dental handpiece and telemetry gyroscope graphic"
              >
                <defs>
                  <radialGradient id="clinicalGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#93CCFF" stopOpacity="0.45" />
                    <stop offset="70%" stopColor="#E7F2FF" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="handpieceBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#004B73" />
                    <stop offset="40%" stopColor="#3198DC" />
                    <stop offset="100%" stopColor="#006194" />
                  </linearGradient>
                </defs>

                <circle cx="110" cy="110" r="94" fill="url(#clinicalGlow)" />
                <circle cx="110" cy="110" r="88" fill="#FFFFFF" stroke="#DBE3EE" strokeWidth="1" />
                <circle
                  cx="110"
                  cy="110"
                  r="74"
                  fill="none"
                  stroke="#006194"
                  strokeWidth="1.25"
                  strokeDasharray="3 6"
                />
                <circle cx="110" cy="110" r="46" fill="#E7F2FF" stroke="#BFC7D2" strokeWidth="1" />

                <g transform="rotate(-18 110 110)">
                  <rect x="102" y="46" width="16" height="64" rx="8" fill="url(#handpieceBodyGrad)" />
                  <rect x="106" y="54" width="4" height="36" rx="2" fill="#93CCFF" fillOpacity="0.5" />
                  <path d="M105 108 L115 108 L113 130 L107 130 Z" fill="#003351" />
                  <rect x="103" y="130" width="14" height="10" rx="3" fill="url(#handpieceBodyGrad)" />
                  <path d="M108.5 140 L111.5 140 L110.5 156 L109.5 156 Z" fill="#3F4850" />
                </g>

                <circle cx="110" cy="110" r="5" fill="#006A61" stroke="#FFFFFF" strokeWidth="1.75" />
              </svg>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col items-center lg:items-start gap-4">
            <div className="flex flex-col items-center lg:items-start gap-2 max-w-xs lg:max-w-lg">
              <h1 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[46px] tracking-[-0.25px] font-bold text-on-surface text-balance">
                Precision Dental Telemetry
              </h1>
              <p className="font-body text-[14px] lg:text-[16px] leading-[22px] text-on-surface-variant text-pretty">
                Chairside gyroscope alignment and vibration logs, automatically synced across your operatory devices.
              </p>
            </div>

            {/* Desktop Action Cards right below hero copy */}
            <div className="hidden lg:flex flex-col gap-3 w-full max-w-md pt-2">
              <button
                type="button"
                onClick={onOpenReports}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3 hover:bg-primary-soft hover:border-primary transition-colors duration-100 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      folder_shared
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                      Previous Patient Reports
                    </span>
                    <span className="font-body text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                      {sessionCount} cloud-synced sessions · Review
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
                  chevron_right
                </span>
              </button>

              <button
                type="button"
                onClick={onConnectHandpiece}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  bluetooth_searching
                </span>
                <span className="font-label text-[14px] font-semibold">Connect Handpiece</span>
              </button>
            </div>
          </div>
        </main>

        {/* Mobile Bottom Action Area */}
        <footer className="flex lg:hidden flex-col gap-2 pb-2">
          <button
            type="button"
            onClick={onOpenReports}
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex items-center justify-between gap-3 hover:bg-primary-soft hover:border-primary transition-colors duration-100 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  folder_shared
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                  Previous Patient Reports
                </span>
                <span className="font-body text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                  {sessionCount} cloud-synced sessions · Review
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={onConnectHandpiece}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              bluetooth_searching
            </span>
            <span className="font-label text-[14px] font-semibold">Connect Handpiece</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
