import React, { useState } from 'react';
import { LiveHardwareTelemetry } from '../hooks/useWebBluetooth';
import { SessionFormDetails } from '../types/telemetry';
import { BluetoothRequiredGate } from './BluetoothRequiredGate';
import { GyroscopeReticleSvg } from './GyroscopeReticleSvg';

interface GyroscopeCalibrationScreenProps {
  isBleConnected: boolean;
  telemetry: LiveHardwareTelemetry;
  form: SessionFormDetails;
  onZeroHome: (pitchOffset: number, rollOffset: number) => void;
  onGoToBluetooth: () => void;
  onBack: () => void;
  onStartMonitoring: () => void;
}

export const GyroscopeCalibrationScreen: React.FC<GyroscopeCalibrationScreenProps> = ({
  isBleConnected,
  telemetry,
  form,
  onZeroHome,
  onGoToBluetooth,
  onBack,
  onStartMonitoring,
}) => {
  const [zeroOffsetPitch, setZeroOffsetPitch] = useState(form.homeOffsetPitch);
  const [zeroOffsetRoll, setZeroOffsetRoll] = useState(form.homeOffsetRoll);
  const [isZeroed, setIsZeroed] = useState(form.homeZeroed);

  if (!isBleConnected) {
    return (
      <BluetoothRequiredGate
        title="Bluetooth Required for Calibration"
        description="Connect your real Bluetooth handpiece before calibrating the gyroscope home position."
        onGoToBluetooth={onGoToBluetooth}
        onBack={onBack}
      />
    );
  }

  const pitch = Number((telemetry.rawPitch - (isZeroed ? zeroOffsetPitch : 0)).toFixed(1));
  const roll = Number((telemetry.rawRoll - (isZeroed ? zeroOffsetRoll : 0)).toFixed(1));
  const tilt = Number(Math.hypot(pitch, roll).toFixed(1));
  const shortTooth = form.targetTooth.split(' ')[0] || form.targetTooth;
  const shortDoc = form.doctorName.replace(', DDS', '').replace(', DMD', '').replace('Marcus ', '');

  const handleSetHome = () => {
    setZeroOffsetPitch(telemetry.rawPitch);
    setZeroOffsetRoll(telemetry.rawRoll);
    setIsZeroed(true);
    onZeroHome(telemetry.rawPitch, telemetry.rawRoll);
  };

  const formatSigned = (val: number) => {
    if (Math.abs(val) < 0.05) return '0.0°';
    return `${val > 0 ? '+' : ''}${val.toFixed(1)}°`;
  };

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex flex-col justify-between p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-4xl mx-auto flex-1 flex flex-col justify-between gap-3 lg:gap-6">
        {/* Task Flow Header */}
        <header className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Session Details"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-primary-soft hover:text-on-primary-soft transition-colors duration-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-on-surface">
                Calibration
              </h1>
              <span className="font-body text-[12px] leading-[16px] text-on-surface-variant">
                {form.patientId} · Tooth {shortTooth} · {shortDoc}
              </span>
            </div>
          </div>

          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full transition-colors duration-150 shrink-0 ${
              isZeroed
                ? 'bg-success-container text-on-success-container'
                : 'bg-primary-soft text-on-primary-soft'
            }`}
          >
            <span className="font-mono text-[12px] leading-[16px] font-medium tabular-nums">
              {isZeroed ? 'Home Zeroed' : 'Awaiting Zero'}
            </span>
          </span>
        </header>

        {/* Main Real-Time Gyroscope Calibration View */}
        <main className="flex flex-col lg:grid lg:grid-cols-12 gap-4 flex-1 items-center">
          <section
            className="w-full lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 lg:p-6 flex flex-col gap-3"
            aria-label="Real-time gyroscope calibration display"
          >
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
                  <circle cx="14" cy="14" r="11" fill="#E7F2FF" stroke="#006194" strokeWidth="2" />
                  <line x1="14" y1="2" x2="14" y2="6" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <line x1="14" y1="22" x2="14" y2="26" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <line x1="2" y1="14" x2="6" y2="14" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <line x1="22" y1="14" x2="26" y2="14" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="14" cy="14" r="4" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
                </svg>
                <div className="flex flex-col">
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                    Home Position
                  </h2>
                  <span className="font-body text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                    {telemetry.packetCount > 0
                      ? `Live BLE stream · ${telemetry.packetCount} packets`
                      : 'GATT connected — waiting for sensor packets'}
                  </span>
                </div>
              </div>
            </header>

            {/* Concentric Radar Gyroscope Display */}
            <div className="flex flex-col items-center gap-2">
              <GyroscopeReticleSvg
                tiltDeg={tilt}
                pitchDeg={pitch}
                rollDeg={roll}
                axialOffsetMm={tilt * 0.12}
                sizeClassName="w-64 h-64"
              />

              <div className="inline-flex items-center justify-center px-6 py-1 rounded-md bg-surface-container-lowest border border-primary">
                <span className="font-mono text-[24px] leading-[30px] font-bold text-primary tabular-nums">
                  {tilt === 0 ? '0.0°' : `+${tilt.toFixed(1)}°`}
                </span>
              </div>

              <div
                className="w-64 flex items-center justify-between px-3 pt-1 border-t border-outline-variant"
                aria-label="Gyroscope degree scale"
              >
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">-5°</span>
                <span className="font-mono text-[12px] text-primary tabular-nums">0°</span>
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">+5°</span>
              </div>
            </div>

            {/* Tilt, Pitch & Roll Live Readouts */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-surface-container-low rounded-xl p-2 flex flex-col items-center gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Tilt</span>
                <span className="font-mono text-[15px] font-medium text-primary tabular-nums">
                  {tilt === 0 ? '0.0°' : `+${tilt.toFixed(1)}°`}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-2 flex flex-col items-center gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Pitch</span>
                <span className="font-mono text-[15px] font-medium text-on-surface tabular-nums">
                  {formatSigned(pitch)}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-2 flex flex-col items-center gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Roll</span>
                <span className="font-mono text-[15px] font-medium text-on-surface tabular-nums">
                  {formatSigned(roll)}
                </span>
              </div>
            </div>
          </section>

          {/* Desktop Side Calibration Checklist & Actions */}
          <aside className="hidden lg:flex lg:col-span-5 flex-col gap-4 w-full">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
              <h2 className="font-title text-[16px] font-semibold text-on-surface">
                Hardware Calibration
              </h2>
              <p className="font-body text-[14px] text-on-surface-variant leading-relaxed">
                Hold your real Bluetooth dental handpiece steady against the target reference tooth and tap <strong>Set Home Position</strong> to lock the hardware zero baseline.
              </p>
              <div className="flex flex-col gap-3 pt-2 border-t border-outline-variant">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-on-surface-variant">Raw Sensor Pitch / Roll</span>
                  <span className="font-mono font-medium text-on-surface tabular-nums">
                    {formatSigned(telemetry.rawPitch)} / {formatSigned(telemetry.rawRoll)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-on-surface-variant">Target Excursion Window</span>
                  <span className="font-mono font-medium text-on-surface">±5.0°</span>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-on-surface-variant">Baseline Lock</span>
                  <span className={`font-mono font-medium ${isZeroed ? 'text-success' : 'text-primary'}`}>
                    {isZeroed ? 'Locked (0.0°)' : 'Awaiting Zero'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleSetHome}
                className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md border active:scale-95 transition-colors duration-100 cursor-pointer ${
                  isZeroed
                    ? 'bg-success-container text-on-success-container border-success'
                    : 'bg-primary-soft text-on-primary-soft border-outline-variant hover:bg-secondary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isZeroed ? 'check_circle' : 'center_focus_strong'}
                </span>
                <span className="font-label text-[14px] font-semibold">
                  {isZeroed ? 'Home Position Zeroed (0.0°)' : 'Set Home Position'}
                </span>
              </button>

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
            </div>
          </aside>
        </main>

        {/* Mobile Calibration & Start Monitoring Actions */}
        <footer className="flex lg:hidden flex-col gap-2 pb-1">
          <button
            type="button"
            onClick={handleSetHome}
            className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md border active:scale-95 transition-colors duration-100 cursor-pointer ${
              isZeroed
                ? 'bg-success-container text-on-success-container border-success'
                : 'bg-primary-soft text-on-primary-soft border-outline-variant hover:bg-secondary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isZeroed ? 'check_circle' : 'center_focus_strong'}
            </span>
            <span className="font-label text-[14px] font-semibold">
              {isZeroed ? 'Home Position Zeroed (0.0°)' : 'Set Home Position'}
            </span>
          </button>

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
