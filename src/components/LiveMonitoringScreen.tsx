import React, { useEffect, useRef, useState } from 'react';
import { LiveHardwareTelemetry } from '../hooks/useWebBluetooth';
import {
  RecordedSession,
  SessionFormDetails,
  TelemetryPoint,
} from '../types/telemetry';
import { BluetoothRequiredGate } from './BluetoothRequiredGate';
import { GyroscopeReticleSvg } from './GyroscopeReticleSvg';

interface LiveMonitoringScreenProps {
  isBleConnected: boolean;
  bleDeviceName: string | null;
  telemetry: LiveHardwareTelemetry;
  form: SessionFormDetails;
  onRezero: (rawPitch: number, rawRoll: number) => void;
  onGoToBluetooth: () => void;
  onEndSession: (recorded: RecordedSession) => void;
}

function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LiveMonitoringScreen: React.FC<LiveMonitoringScreenProps> = ({
  isBleConnected,
  bleDeviceName,
  telemetry,
  form,
  onRezero,
  onGoToBluetooth,
  onEndSession,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const samplesRef = useRef<TelemetryPoint[]>([]);

  const pitch = Number((telemetry.rawPitch - form.homeOffsetPitch).toFixed(1));
  const roll = Number((telemetry.rawRoll - form.homeOffsetRoll).toFixed(1));
  const tilt = Number(Math.hypot(pitch, roll).toFixed(1));
  const axialOffset = Number(Math.min(2.5, tilt * 0.145).toFixed(2));
  const motorRpm = telemetry.motorRpmK;
  const vibrationRms = telemetry.vibrationRms;

  const isExcessOffset = axialOffset >= 1.1 || tilt >= 4.5;

  const colorT = Math.min(1, Math.max(0, (axialOffset - 0.3) / 1.2));
  const dynamicColor = `rgb(${lerp(0, 239, colorT)}, ${lerp(97, 68, colorT)}, ${lerp(148, 68, colorT)})`;

  // Elapsed session clock (only runs while real BLE hardware is connected)
  useEffect(() => {
    if (!isBleConnected) return;
    const secTimer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(secTimer);
  }, [isBleConnected]);

  // Record real incoming BLE telemetry samples
  useEffect(() => {
    if (!isBleConnected || telemetry.packetCount === 0) return;
    const m = Math.floor(elapsedSec / 60);
    const s = elapsedSec % 60;
    const timeLabel = `${m}:${String(s).padStart(2, '0')}`;
    samplesRef.current.push({
      timeLabel,
      seconds: elapsedSec,
      totalError: tilt,
      pitch,
      roll,
      axialOffsetMm: axialOffset,
      motorRpmK: motorRpm,
      vibrationRms,
    });
  }, [isBleConnected, telemetry.packetCount, elapsedSec, tilt, pitch, roll, axialOffset, motorRpm, vibrationRms]);

  if (!isBleConnected) {
    return (
      <BluetoothRequiredGate
        title="Bluetooth Disconnected"
        description="Live monitoring stopped because no Bluetooth dental handpiece is connected. Pair your real BLE hardware to resume."
        onGoToBluetooth={onGoToBluetooth}
      />
    );
  }

  const handleRezero = () => {
    onRezero(telemetry.rawPitch, telemetry.rawRoll);
  };

  const handleFinishSession = () => {
    const raw =
      samplesRef.current.length > 0
        ? samplesRef.current
        : [
            {
              timeLabel: '0:00',
              seconds: 0,
              totalError: tilt,
              pitch,
              roll,
              axialOffsetMm: axialOffset,
              motorRpmK: motorRpm,
              vibrationRms,
            },
          ];

    const step = Math.max(1, Math.floor(raw.length / 10));
    const series = raw.filter((_, idx) => idx % step === 0 || idx === raw.length - 1);

    const n = raw.length;
    const meanTilt = Number((raw.reduce((acc, p) => acc + p.totalError, 0) / n).toFixed(1));
    const meanPitch = Number((raw.reduce((acc, p) => acc + p.pitch, 0) / n).toFixed(1));
    const meanRoll = Number((raw.reduce((acc, p) => acc + p.roll, 0) / n).toFixed(1));
    const peakTilt = Number(Math.max(...raw.map((p) => p.totalError)).toFixed(1));
    const peakPitch = Number(
      raw.reduce((max, p) => (Math.abs(p.pitch) > Math.abs(max) ? p.pitch : max), raw[0].pitch).toFixed(1)
    );
    const peakRoll = Number(
      raw.reduce((max, p) => (Math.abs(p.roll) > Math.abs(max) ? p.roll : max), raw[0].roll).toFixed(1)
    );
    const inZoneCount = raw.filter((p) => p.totalError <= 5.0).length;
    const inZonePct = Number(((inZoneCount / n) * 100).toFixed(1));
    const avgRpm = Number((raw.reduce((acc, p) => acc + p.motorRpmK, 0) / n).toFixed(1));
    const avgVib = Number((raw.reduce((acc, p) => acc + p.vibrationRms, 0) / n).toFixed(2));
    const peakVib = Number(Math.max(...raw.map((p) => p.vibrationRms)).toFixed(1));

    const variance =
      raw.reduce((acc, p) => acc + Math.pow(p.totalError - meanTilt, 2), 0) / n;
    const stdDev = Number(Math.sqrt(variance).toFixed(1));

    const durationStr = formatDuration(Math.max(1, elapsedSec));
    const peakIdx = raw.findIndex((p) => p.totalError === peakTilt);
    const peakTime = raw[Math.max(0, peakIdx)]?.timeLabel || '0:00';

    const recorded: RecordedSession = {
      sessionId: form.sessionId,
      patientId: form.patientId,
      patientName: form.patientName,
      targetTooth: form.targetTooth,
      doctorName: form.doctorName,
      date: form.date,
      time: form.time,
      duration: durationStr,
      deviceName: bleDeviceName || 'BLE Handpiece',
      inZonePct,
      meanTilt,
      meanPitch,
      meanRoll,
      peakTilt,
      peakPitch,
      peakRoll,
      stdDev,
      pitchDrift: Number((raw[raw.length - 1].pitch - raw[0].pitch).toFixed(1)),
      rollDrift: Number((raw[raw.length - 1].roll - raw[0].roll).toFixed(1)),
      motorSpeedKrpm: avgRpm,
      motorLoadStatus: avgRpm > 0 && avgRpm < 312 ? 'Elevated Torque' : 'Optimal Load',
      vibrationRms: avgVib,
      vibrationPeak: peakVib,
      vibrationBars: [
        Math.min(1, Math.max(0.15, avgVib / 2.5)),
        Math.min(1, Math.max(0.2, (avgVib * 1.15) / 2.5)),
        Math.min(1, Math.max(0.25, peakVib / 2.5)),
        Math.min(1, Math.max(0.2, (avgVib * 1.05) / 2.5)),
        Math.min(1, Math.max(0.15, (avgVib * 0.85) / 2.5)),
      ],
      cloudUploaded: false,
      series,
      phases: [
        {
          label: 'Initial Access',
          timeRange: `00:00 – ${raw[Math.floor(n / 3)]?.timeLabel || '0:01'}`,
          excursion: `±${Math.max(0.0, meanTilt * 0.8).toFixed(1)}°`,
        },
        {
          label: 'Peak Excursion',
          timeRange: `Peak @ ${peakTime}`,
          excursion: `+${peakTilt.toFixed(1)}°`,
          isPeak: true,
        },
        {
          label: 'Finishing Pass',
          timeRange: `${raw[Math.floor((n * 2) / 3)]?.timeLabel || '0:01'} – ${durationStr}`,
          excursion: `±${meanTilt.toFixed(1)}°`,
        },
      ],
    };

    onEndSession(recorded);
  };

  const shortTooth = form.targetTooth.split(' ')[0] || form.targetTooth;
  const shortDoc = form.doctorName.replace(', DDS', '').replace(', DMD', '').replace('Marcus ', '');
  const formatSigned = (v: number) =>
    Math.abs(v) < 0.05 ? '0.0°' : `${v > 0 ? '+' : ''}${v.toFixed(1)}°`;

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex flex-col justify-between p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col justify-between gap-3 lg:gap-6">
        {/* Monitoring Header with Connection Status */}
        <header className="flex items-center justify-between gap-2 pt-1">
          <div className="flex flex-col">
            <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-on-surface">
              Live Monitoring
            </h1>
            <span className="font-body text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
              {form.patientId} · Tooth {shortTooth} · {shortDoc} · {formatDuration(elapsedSec)}
            </span>
          </div>

          <span
            role="status"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
            <span className="font-body text-[12px] leading-[16px] max-w-[130px] truncate">
              {bleDeviceName || 'BLE Connected'}
            </span>
          </span>
        </header>

        {/* Main Telemetry View */}
        <main className="flex flex-col lg:grid lg:grid-cols-12 gap-3 lg:gap-6 flex-1 items-start">
          {/* Visual Gyroscope Card */}
          <section
            className="w-full lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 lg:p-6 flex flex-col gap-3"
            aria-label="Visual gyroscope and orientation telemetry"
          >
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
                  <circle cx="14" cy="14" r="11" fill="#E7F2FF" stroke="#006194" strokeWidth="2" />
                  <line x1="14" y1="2" x2="14" y2="6" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <line x1="14" y1="22" x2="14" y2="26" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <line x1="2" y1="14" x2="6" y2="14" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <line x1="22" y1="14" x2="26" y2="14" stroke="#006194" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="14" cy="14" r="4" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
                </svg>
                <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                  Visual Gyroscope
                </h2>
              </div>
              <span
                role="status"
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors duration-150 ${
                  isExcessOffset
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-primary-soft text-on-primary-soft'
                }`}
              >
                <span className="font-mono text-[12px] font-medium tabular-nums">
                  {isExcessOffset ? 'Excess Offset' : 'Home 0.0°'}
                </span>
              </span>
            </header>

            {/* Extra-Large SVG Artificial Horizon / Gyroscope Reticle */}
            <div className="flex flex-col items-center gap-2 py-1">
              <GyroscopeReticleSvg
                tiltDeg={tilt}
                pitchDeg={pitch}
                rollDeg={roll}
                axialOffsetMm={axialOffset}
                sizeClassName="w-72 h-72 sm:w-80 sm:h-80"
              />

              {/* Prominent Degree Readout Directly Below Graphic */}
              <div
                className="inline-flex items-center justify-center px-6 py-2 rounded-md bg-surface-container-lowest border transition-colors"
                style={{ borderColor: dynamicColor }}
              >
                <span
                  className="font-mono text-[28px] leading-[34px] font-bold tabular-nums transition-colors"
                  style={{ color: dynamicColor }}
                >
                  {tilt === 0 ? '0.0°' : `+${tilt.toFixed(1)}°`}
                </span>
              </div>

              {/* Degree Scale Numbers Directly Below Graphic */}
              <div
                className="w-72 sm:w-80 flex items-center justify-between px-3 pt-1 border-t border-outline-variant"
                aria-label="Gyroscope degree scale"
              >
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">-5°</span>
                <span className="font-mono text-[12px] text-primary tabular-nums">0°</span>
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">+5°</span>
              </div>
            </div>

            {/* 4-Axis Telemetry Grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Tilt Angle</span>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-primary tabular-nums">
                  {tilt === 0 ? '0.0°' : `+${tilt.toFixed(1)}°`}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Pitch</span>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  {formatSigned(pitch)}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Roll</span>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  {formatSigned(roll)}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                <span className="font-body text-[12px] text-on-surface-variant">Axial Offset</span>
                <span
                  className="font-mono text-[22px] leading-[26px] font-semibold tabular-nums transition-colors"
                  style={{ color: dynamicColor }}
                >
                  {axialOffset.toFixed(2)} mm
                </span>
              </div>
            </div>
          </section>

          {/* Right Column: Live Sensor Readings + Real BLE Stream Status + Controls */}
          <div className="w-full lg:col-span-5 flex flex-col gap-3">
            <section className="grid grid-cols-2 lg:grid-cols-1 gap-3" aria-label="Live handpiece sensor readings">
              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[12px] text-on-surface-variant">Motor Speed</span>
                  <span className="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">
                    speed
                  </span>
                </div>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  {motorRpm.toFixed(1)} kRPM
                </span>
                <span
                  className={`font-body text-[12px] ${
                    motorRpm > 0 && motorRpm < 312 ? 'text-warning' : 'text-success'
                  }`}
                >
                  {telemetry.packetCount === 0
                    ? 'Awaiting sensor data'
                    : motorRpm > 0 && motorRpm < 312
                      ? 'Elevated Torque'
                      : 'Optimal Load'}
                </span>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[12px] text-on-surface-variant">Vibration RMS</span>
                  <span className="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">
                    vibration
                  </span>
                </div>
                <span
                  className={`font-mono text-[22px] leading-[26px] font-semibold tabular-nums ${
                    vibrationRms > 2.2 ? 'text-error' : 'text-on-surface'
                  }`}
                >
                  {vibrationRms.toFixed(2)} mm/s²
                </span>
                <span className="font-body text-[12px] text-on-surface-variant">
                  Limit: 2.50 mm/s²
                </span>
              </article>
            </section>

            {/* Real BLE Telemetry Stream Diagnostics */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  Hardware BLE Stream
                </span>
                <span className="font-mono text-[12px] text-success tabular-nums">
                  {telemetry.packetCount} packets
                </span>
              </div>
              <p className="font-body text-[12px] text-on-surface-variant">
                {telemetry.packetCount > 0
                  ? 'Receiving live orientation and vibration notifications from paired hardware.'
                  : 'Connected to GATT server. Waiting for incoming BLE Notify packets (CSV, JSON, or binary).'}
              </p>
              {telemetry.rawPreview && (
                <div className="rounded-lg bg-surface-container-low px-3 py-2 font-mono text-[11px] text-on-surface-variant break-all">
                  RX: {telemetry.rawPreview}
                </div>
              )}
            </section>

            {/* Desktop Session Controls */}
            <div className="hidden lg:grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleRezero}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-md bg-primary-soft text-on-primary-soft border border-outline-variant hover:bg-secondary-container active:scale-95 transition-colors duration-100 cursor-pointer"
              >
                <span className="font-label text-[14px] font-semibold">Re-Zero Home</span>
              </button>

              <button
                type="button"
                onClick={handleFinishSession}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
              >
                <span className="font-label text-[14px] font-semibold">End Session</span>
              </button>
            </div>
          </div>
        </main>

        {/* Mobile Bottom Session Controls */}
        <footer className="grid lg:hidden grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleRezero}
            className="min-h-[48px] inline-flex items-center justify-center gap-1 px-4 py-3 rounded-md bg-primary-soft text-on-primary-soft border border-outline-variant hover:bg-secondary-container active:scale-95 transition-colors duration-100 cursor-pointer"
          >
            <span className="font-label text-[14px] font-semibold">Re-Zero Home</span>
          </button>

          <button
            type="button"
            onClick={handleFinishSession}
            className="min-h-[48px] inline-flex items-center justify-center gap-1 px-4 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
          >
            <span className="font-label text-[14px] font-semibold">End Session</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
