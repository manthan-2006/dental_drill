import React, { useEffect, useRef, useState } from 'react';
import {
  HandpieceDevice,
  RecordedSession,
  SessionFormDetails,
  TelemetryPoint,
} from '../types/telemetry';
import { GyroscopeReticleSvg } from './GyroscopeReticleSvg';

interface LiveMonitoringScreenProps {
  device: HandpieceDevice;
  form: SessionFormDetails;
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
  device,
  form,
  onEndSession,
}) => {
  const [pitch, setPitch] = useState(1.8);
  const [roll, setRoll] = useState(-1.6);
  const [axialOffset, setAxialOffset] = useState(0.32);
  const [motorRpm, setMotorRpm] = useState(320.4);
  const [vibrationRms, setVibrationRms] = useState(1.42);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [manualOverride, setManualOverride] = useState(false);

  const samplesRef = useRef<TelemetryPoint[]>([
    {
      timeLabel: '0:00',
      seconds: 0,
      totalError: 2.4,
      pitch: 1.8,
      roll: -1.6,
      axialOffsetMm: 0.32,
      motorRpmK: 320.4,
      vibrationRms: 1.42,
    },
  ]);

  const tilt = Number(Math.hypot(pitch, roll).toFixed(1));
  const isExcessOffset = axialOffset >= 1.1 || tilt >= 4.5;

  // Color interpolation for numeric readouts matching Stitch script
  const colorT = Math.min(1, Math.max(0, (axialOffset - 0.3) / 1.2));
  const dynamicColor = `rgb(${lerp(0, 239, colorT)}, ${lerp(97, 68, colorT)}, ${lerp(148, 68, colorT)})`;

  useEffect(() => {
    if (isPaused) return;

    const tickTimer = window.setInterval(() => {
      if (!manualOverride) {
        const now = Date.now() / 1000;
        const nextPitch = Number((1.4 + Math.sin(now * 0.9) * 0.9 + Math.cos(now * 1.7) * 0.3).toFixed(1));
        const nextRoll = Number((-1.1 + Math.cos(now * 0.75) * 0.8 + Math.sin(now * 1.4) * 0.2).toFixed(1));
        const nextTilt = Math.hypot(nextPitch, nextRoll);
        const nextOffset = Number(Math.min(1.5, Math.max(0.08, nextTilt * 0.145)).toFixed(2));
        const nextRpm = Number((320.4 + Math.sin(now * 1.3) * 3.8).toFixed(1));
        const nextVib = Number(Math.max(0.9, 1.35 + (nextTilt - 1.5) * 0.18 + Math.sin(now * 2.1) * 0.12).toFixed(2));

        setPitch(nextPitch);
        setRoll(nextRoll);
        setAxialOffset(nextOffset);
        setMotorRpm(nextRpm);
        setVibrationRms(nextVib);
      }
    }, 250);

    return () => window.clearInterval(tickTimer);
  }, [isPaused, manualOverride]);

  useEffect(() => {
    if (isPaused) return;
    const secTimer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        const m = Math.floor(next / 60);
        const s = next % 60;
        const timeLabel = `${m}:${String(s).padStart(2, '0')}`;
        const currentTilt = Number(Math.hypot(pitch, roll).toFixed(1));
        samplesRef.current.push({
          timeLabel,
          seconds: next,
          totalError: currentTilt,
          pitch,
          roll,
          axialOffsetMm: axialOffset,
          motorRpmK: motorRpm,
          vibrationRms,
        });
        return next;
      });
    }, 1000);

    return () => window.clearInterval(secTimer);
  }, [isPaused, pitch, roll, axialOffset, motorRpm, vibrationRms]);

  const handleRezero = () => {
    setManualOverride(false);
    setPitch(0);
    setRoll(0);
    setAxialOffset(0);
  };

  const handlePointerTilt = (newPitch: number, newRoll: number) => {
    setManualOverride(true);
    setPitch(newPitch);
    setRoll(newRoll);
    const nextTilt = Math.hypot(newPitch, newRoll);
    setAxialOffset(Number(Math.min(1.5, nextTilt * 0.22).toFixed(2)));
  };

  const handleOffsetSlider = (nextOffsetMm: number) => {
    setManualOverride(true);
    setAxialOffset(nextOffsetMm);
    const targetTilt = nextOffsetMm * 7.5;
    const nextPitch = Number((targetTilt * 0.74).toFixed(1));
    const nextRoll = Number((-targetTilt * 0.66).toFixed(1));
    setPitch(nextPitch);
    setRoll(nextRoll);
  };

  const handleFinishSession = () => {
    const raw = samplesRef.current;
    // Downsample to up to 12 crisp points for charts if long, or keep all if short
    const step = Math.max(1, Math.floor(raw.length / 10));
    const series = raw.filter((_, idx) => idx % step === 0 || idx === raw.length - 1);

    const n = raw.length || 1;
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

    const durationStr = formatDuration(Math.max(12, elapsedSec));
    const peakIdx = raw.findIndex((p) => p.totalError === peakTilt);
    const peakTime = raw[Math.max(0, peakIdx)]?.timeLabel || '0:05';

    const recorded: RecordedSession = {
      sessionId: form.sessionId,
      patientId: form.patientId,
      patientName: form.patientName,
      targetTooth: form.targetTooth,
      doctorName: form.doctorName,
      date: form.date,
      time: form.time,
      duration: durationStr,
      deviceName: device.name,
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
      motorLoadStatus: avgRpm < 312 ? 'Elevated Torque' : 'Optimal Load',
      vibrationRms: avgVib,
      vibrationPeak: peakVib,
      vibrationBars: [
        Math.min(1, avgVib / 2.5),
        Math.min(1, (avgVib * 1.15) / 2.5),
        Math.min(1, peakVib / 2.5),
        Math.min(1, (avgVib * 1.05) / 2.5),
        Math.min(1, (avgVib * 0.85) / 2.5),
      ],
      cloudUploaded: false,
      series,
      phases: [
        {
          label: 'Initial Access',
          timeRange: `00:00 – ${raw[Math.floor(n / 3)]?.timeLabel || '0:04'}`,
          excursion: `±${Math.max(0.5, meanTilt * 0.8).toFixed(1)}°`,
        },
        {
          label: 'Peak Excursion',
          timeRange: `Peak @ ${peakTime}`,
          excursion: `+${peakTilt.toFixed(1)}°`,
          isPeak: true,
        },
        {
          label: 'Finishing Pass',
          timeRange: `${raw[Math.floor((n * 2) / 3)]?.timeLabel || '0:08'} – ${durationStr}`,
          excursion: `±${meanTilt.toFixed(1)}°`,
        },
      ],
    };

    onEndSession(recorded);
  };

  const shortTooth = form.targetTooth.split(' ')[0] || form.targetTooth;
  const shortDoc = form.doctorName.replace(', DDS', '').replace(', DMD', '').replace('Marcus ', '');
  const formatSigned = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}°`;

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
            <span className="font-body text-[12px] leading-[16px]">BLE Connected</span>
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
                interactive
                onPointerTilt={handlePointerTilt}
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

          {/* Right Column: Live Sensor Readings + Interactive Offset Probe + Controls */}
          <div className="w-full lg:col-span-5 flex flex-col gap-3">
            {/* Live Sensor Readings Grid */}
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
                    motorRpm < 312 ? 'text-warning' : 'text-success'
                  }`}
                >
                  {motorRpm < 312 ? 'Elevated Torque' : 'Optimal Load'}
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

            {/* Interactive Handpiece Offset Simulator (clean chairside probe control) */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  Handpiece Excursion Test
                </span>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  {isPaused ? 'Resume Stream' : 'Pause Stream'}
                </button>
              </div>
              <p className="font-body text-[12px] text-on-surface-variant">
                Drag the reticle or adjust axial offset to test ±5.0° threshold alerts.
              </p>
              <label className="flex flex-col gap-1 pt-1">
                <div className="flex items-center justify-between text-[12px] font-mono">
                  <span className="text-on-surface-variant">0.00 mm</span>
                  <span className="text-primary font-semibold tabular-nums">
                    {axialOffset.toFixed(2)} mm
                  </span>
                  <span className="text-error">1.50 mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.02}
                  value={axialOffset}
                  onChange={(e) => handleOffsetSlider(parseFloat(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                  aria-label="Test axial offset in millimeters"
                />
              </label>
              {manualOverride && (
                <button
                  type="button"
                  onClick={() => setManualOverride(false)}
                  className="self-start text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Return to Live Auto-Stream
                </button>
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
