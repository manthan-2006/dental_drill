import React from 'react';
import { SessionFormDetails } from '../types/telemetry';
import { BluetoothRequiredGate } from './BluetoothRequiredGate';

interface SessionDetailsScreenProps {
  isBleConnected: boolean;
  bleDeviceName: string | null;
  form: SessionFormDetails;
  onChangeForm: (patch: Partial<SessionFormDetails>) => void;
  onBack: () => void;
  onGoToBluetooth: () => void;
  onOpenCalibration: () => void;
  onQuickZeroHome: () => void;
  onStartMonitoring: () => void;
}

export const SessionDetailsScreen: React.FC<SessionDetailsScreenProps> = ({
  isBleConnected,
  bleDeviceName,
  form,
  onChangeForm,
  onBack,
  onGoToBluetooth,
  onOpenCalibration,
  onQuickZeroHome,
  onStartMonitoring,
}) => {
  if (!isBleConnected) {
    return (
      <BluetoothRequiredGate
        title="Bluetooth Handpiece Required"
        description="Connect your real Bluetooth dental drill before configuring a patient session."
        onGoToBluetooth={onGoToBluetooth}
        onBack={onBack}
      />
    );
  }

  const shortDevice = bleDeviceName || 'BLE Linked';

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex flex-col justify-between p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col lg:grid lg:grid-cols-12 lg:items-start justify-between gap-3 lg:gap-6">
        {/* Upper 60% Section (Left column on desktop) */}
        <div className="lg:col-span-7 flex-[3] flex flex-col gap-3">
          {/* Dynamic Gradient Clinical Header */}
          <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary p-4 flex flex-col gap-3">
            <svg
              viewBox="0 0 360 120"
              className="w-full h-full opacity-20 pointer-events-none absolute inset-0"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line x1="0" y1="30" x2="360" y2="30" stroke="#C1E0FF" strokeWidth="0.75" strokeDasharray="3 4" />
              <line x1="0" y1="60" x2="360" y2="60" stroke="#C1E0FF" strokeWidth="0.75" strokeDasharray="3 4" />
              <line x1="0" y1="90" x2="360" y2="90" stroke="#C1E0FF" strokeWidth="0.75" strokeDasharray="3 4" />
              <polyline
                points="0,82 70,82 95,64 115,96 135,54 155,82 230,82 250,70 270,92 290,82 360,82"
                fill="none"
                stroke="#B3FFF3"
                strokeWidth="1.5"
              />
              <circle cx="315" cy="42" r="28" fill="none" stroke="#C1E0FF" strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="315" cy="42" r="14" fill="none" stroke="#FFFFFF" strokeWidth="1" />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="Back to Bluetooth Pairing"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-primary-soft hover:text-on-primary-soft transition-colors duration-100 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                </button>
                <div className="flex flex-col">
                  <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-on-primary">
                    Session Details
                  </h1>
                  <span className="font-body text-[12px] leading-[16px] text-secondary-container">
                    Step 2 of 3 · Chairside Telemetry Setup
                  </span>
                </div>
              </div>

              <span
                role="status"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container shrink-0 max-w-[160px]"
              >
                <span className="w-2 h-2 rounded-full bg-success inline-block shrink-0" aria-hidden="true" />
                <span className="font-mono text-[12px] leading-[16px] font-medium truncate">
                  {shortDevice}
                </span>
              </span>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-1.5" aria-label="Active telemetry specifications">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-on-primary-soft text-secondary-container border border-secondary">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  explore
                </span>
                <span className="font-mono text-[12px]">3-Axis Gyro</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-on-primary-soft text-secondary-container border border-secondary">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  vibration
                </span>
                <span className="font-mono text-[12px]">1.2 kHz RMS</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-on-primary-soft text-secondary-container border border-secondary">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  verified
                </span>
                <span className="font-mono text-[12px]">±5.0° Limit</span>
              </span>
            </div>
          </header>

          {/* Session Form Card */}
          <main className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-4 lg:p-6 flex flex-col gap-4 flex-1 justify-center">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-outline-variant">
              <span className="font-label text-[11px] font-semibold text-primary tracking-wide">
                CLINICAL RECORD · {form.sessionId}
              </span>
              <span className="font-mono text-[12px] font-medium text-success">HARDWARE READY</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="relative block w-full">
                <span className="absolute -top-2.5 left-3 z-10 px-1 rounded-sm bg-surface-container-lowest font-headline text-[11px] font-semibold text-primary">
                  Patient ID
                </span>
                <input
                  type="text"
                  value={form.patientId}
                  onChange={(e) => onChangeForm({ patientId: e.target.value })}
                  placeholder="PT-0000"
                  className="w-full rounded-md bg-primary-soft border-2 border-secondary px-3 pt-3 pb-2 font-mono text-[15px] font-medium text-on-primary-soft placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </label>

              <label className="relative block w-full">
                <span className="absolute -top-2.5 left-3 z-10 px-1 rounded-sm bg-surface-container-lowest font-headline text-[11px] font-semibold text-primary">
                  Name
                </span>
                <input
                  type="text"
                  value={form.patientName}
                  onChange={(e) => onChangeForm({ patientName: e.target.value })}
                  placeholder="Elena Rostova"
                  className="w-full rounded-md bg-primary-soft border-2 border-secondary px-3 pt-3 pb-2 font-headline text-[14px] text-on-primary-soft placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="relative block w-full">
                <span className="absolute -top-2.5 left-3 z-10 px-1 rounded-sm bg-surface-container-lowest font-headline text-[11px] font-semibold text-primary">
                  Doctor Name
                </span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined absolute left-3 text-primary text-[16px]"
                  >
                    medical_services
                  </span>
                  <input
                    type="text"
                    value={form.doctorName}
                    onChange={(e) => onChangeForm({ doctorName: e.target.value })}
                    placeholder="Dr. Marcus Vance, DDS"
                    className="w-full rounded-md bg-primary-soft border-2 border-secondary pl-9 pr-3 pt-3 pb-2 font-headline text-[14px] text-on-primary-soft placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                </div>
              </label>

              <label className="relative block w-full">
                <span className="absolute -top-2.5 left-3 z-10 px-1 rounded-sm bg-surface-container-lowest font-headline text-[11px] font-semibold text-primary">
                  Target Tooth
                </span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined absolute left-3 text-primary text-[16px]"
                  >
                    dentistry
                  </span>
                  <input
                    type="text"
                    value={form.targetTooth}
                    onChange={(e) => onChangeForm({ targetTooth: e.target.value })}
                    placeholder="#19 Molar"
                    className="w-full rounded-md bg-primary-soft border-2 border-secondary pl-9 pr-3 pt-3 pb-2 font-headline text-[14px] text-on-primary-soft placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="relative block w-full">
                <span className="absolute -top-2.5 left-3 z-10 px-1 rounded-sm bg-surface-container-lowest font-headline text-[11px] font-semibold text-primary">
                  Date
                </span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined absolute left-3 text-primary text-[16px]"
                  >
                    calendar_today
                  </span>
                  <input
                    type="text"
                    value={form.date}
                    onChange={(e) => onChangeForm({ date: e.target.value })}
                    placeholder="Dec 17, 2026"
                    className="w-full rounded-md bg-primary-soft border-2 border-secondary pl-9 pr-2 pt-3 pb-2 font-mono text-[12px] font-medium text-on-primary-soft placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                </div>
              </label>

              <label className="relative block w-full">
                <span className="absolute -top-2.5 left-3 z-10 px-1 rounded-sm bg-surface-container-lowest font-headline text-[11px] font-semibold text-primary">
                  Time
                </span>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined absolute left-3 text-primary text-[16px]"
                  >
                    schedule
                  </span>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => onChangeForm({ time: e.target.value })}
                    placeholder="09:30 AM"
                    className="w-full rounded-md bg-primary-soft border-2 border-secondary pl-9 pr-2 pt-3 pb-2 font-mono text-[12px] font-medium text-on-primary-soft placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                </div>
              </label>
            </div>
          </main>
        </div>

        {/* Lower 40% Section (Right column on desktop): Sequential Workflow */}
        <footer
          className="lg:col-span-5 flex-[2] flex flex-col justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-outline-variant"
          aria-label="Sequential calibration and monitoring workflow"
        >
          {/* Workflow Step Card: Calibration */}
          <section className="bg-surface-container-lowest border border-primary rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">
                  my_location
                </span>
                <div className="flex flex-col">
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                    Step 1 · Home Position
                  </h2>
                  <span className="font-body text-[12px] leading-[16px] text-on-surface-variant">
                    Zero handpiece axes before drilling
                  </span>
                </div>
              </div>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full shrink-0 ${
                  form.homeZeroed
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-surface-container-low text-on-surface border border-outline-variant'
                }`}
              >
                <span className="font-mono text-[12px] font-medium tabular-nums">
                  {form.homeZeroed ? 'Zeroed 0.0°' : 'Pending'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={onQuickZeroHome}
                className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border active:scale-95 transition-colors duration-100 cursor-pointer ${
                  form.homeZeroed
                    ? 'bg-success-container text-on-success-container border-success'
                    : 'bg-primary-soft text-on-primary-soft border-outline-variant hover:bg-secondary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {form.homeZeroed ? 'check_circle' : 'center_focus_strong'}
                </span>
                <span className="font-label text-[14px] font-semibold">
                  {form.homeZeroed ? 'Home Position Set' : 'Set Home Position'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenCalibration}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-surface-container-low text-primary border border-outline-variant hover:bg-primary-soft transition-colors duration-100 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  explore
                </span>
                <span className="font-label text-[14px] font-semibold">
                  Open Gyroscope Calibration
                </span>
              </button>
            </div>
          </section>

          {/* Workflow Step 2: Start Monitoring */}
          <button
            type="button"
            onClick={onStartMonitoring}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              play_arrow
            </span>
            <span className="font-label text-[14px] font-semibold">Start Monitoring</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
