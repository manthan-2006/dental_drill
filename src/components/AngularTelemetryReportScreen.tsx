import React, { useState } from 'react';
import { RecordedSession, TelemetryPoint } from '../types/telemetry';
import { exportSessionCsv } from '../utils/exportTelemetry';

interface AngularTelemetryReportScreenProps {
  session: RecordedSession;
  onBack: () => void;
}

type SeriesKey = 'total' | 'pitch' | 'roll' | 'home';

function mapSeriesToCoords(
  series: TelemetryPoint[],
  accessor: (p: TelemetryPoint) => number,
  xStart = 34,
  xEnd = 330,
  yTop = 18,
  yBottom = 160
) {
  if (series.length === 0) return [];
  const yMid = (yTop + yBottom) / 2;
  const halfH = (yBottom - yTop) / 2;

  return series.map((pt, idx) => {
    const x =
      series.length === 1
        ? (xStart + xEnd) / 2
        : xStart + (idx / (series.length - 1)) * (xEnd - xStart);
    const val = accessor(pt);
    const clamped = Math.max(-5, Math.min(5, val));
    const y = yMid - (clamped / 5) * halfH;
    return {
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      val,
      pt,
    };
  });
}

export const AngularTelemetryReportScreen: React.FC<AngularTelemetryReportScreenProps> = ({
  session,
  onBack,
}) => {
  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    total: true,
    pitch: true,
    roll: true,
    home: true,
  });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalCoords = mapSeriesToCoords(session.series, (p) => p.totalError);
  const pitchCoords = mapSeriesToCoords(session.series, (p) => p.pitch);
  const rollCoords = mapSeriesToCoords(session.series, (p) => p.roll);

  let peakTotalIdx = 0;
  totalCoords.forEach((c, idx) => {
    if (Math.abs(c.val) > Math.abs(totalCoords[peakTotalIdx]?.val || 0)) {
      peakTotalIdx = idx;
    }
  });
  let peakPitchIdx = 0;
  pitchCoords.forEach((c, idx) => {
    if (Math.abs(c.val) > Math.abs(pitchCoords[peakPitchIdx]?.val || 0)) {
      peakPitchIdx = idx;
    }
  });
  let peakRollIdx = 0;
  rollCoords.forEach((c, idx) => {
    if (Math.abs(c.val) > Math.abs(rollCoords[peakRollIdx]?.val || 0)) {
      peakRollIdx = idx;
    }
  });

  const inspectedPt = hoveredIdx !== null ? session.series[hoveredIdx] : null;
  const formatSigned = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}°`;

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex flex-col p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex flex-col gap-4">
        {/* Contextual Task Flow Header */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Session Analysis"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-primary-soft hover:text-on-primary-soft transition-colors duration-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-on-surface">
                Angular Telemetry
              </h1>
              <span className="font-body text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                {session.sessionId} · {session.patientId} · {session.duration}
              </span>
            </div>
          </div>

          <span
            role="status"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container shrink-0"
          >
            <span className="font-body text-[12px] leading-[16px] tabular-nums">
              {session.inZonePct.toFixed(1)}% In-Zone
            </span>
          </span>
        </header>

        <main className="flex flex-col lg:grid lg:grid-cols-12 gap-4 flex-1 items-start">
          {/* Full-Page Merged Telemetry Graph Card */}
          <article className="w-full lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 lg:p-6 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                  Merged Axis Telemetry
                </h2>
                <span className="font-body text-[12px] leading-[16px] text-on-surface-variant">
                  Tap series to isolate or compare
                </span>
              </div>
              <span className="font-mono text-[12px] font-medium text-primary tabular-nums">
                Peak {session.peakTilt.toFixed(1)}°
              </span>
            </header>

            {/* Interactive Series Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toggle telemetry series">
              <button
                type="button"
                aria-pressed={visibleSeries.total}
                onClick={() => toggleSeries('total')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-soft text-on-primary-soft border border-primary transition-opacity duration-100 cursor-pointer ${
                  visibleSeries.total ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-primary inline-block" aria-hidden="true" />
                <span className="font-label text-[11px] font-semibold">Total Error</span>
              </button>

              <button
                type="button"
                aria-pressed={visibleSeries.pitch}
                onClick={() => toggleSeries('pitch')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container border border-warning transition-opacity duration-100 cursor-pointer ${
                  visibleSeries.pitch ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-warning inline-block" aria-hidden="true" />
                <span className="font-label text-[11px] font-semibold">Pitch</span>
              </button>

              <button
                type="button"
                aria-pressed={visibleSeries.roll}
                onClick={() => toggleSeries('roll')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container border border-secondary transition-opacity duration-100 cursor-pointer ${
                  visibleSeries.roll ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-secondary inline-block" aria-hidden="true" />
                <span className="font-label text-[11px] font-semibold">Roll</span>
              </button>

              <button
                type="button"
                aria-pressed={visibleSeries.home}
                onClick={() => toggleSeries('home')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container border border-success transition-opacity duration-100 cursor-pointer ${
                  visibleSeries.home ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-success inline-block" aria-hidden="true" />
                <span className="font-label text-[11px] font-semibold">Home 0°</span>
              </button>
            </div>

            {/* High-Detail Multi-Line Telemetry SVG */}
            <div className="relative">
              <svg
                viewBox="0 0 340 190"
                className="w-full h-44 lg:h-64 cursor-crosshair"
                aria-label="Detailed merged angular error, pitch, roll, and home baseline telemetry chart"
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <rect x="34" y="18" width="296" height="142" fill="#F7F9FF" rx="4" />

                {/* Horizontal Grid Lines */}
                <line x1="34" y1="18" x2="330" y2="18" stroke="#BFC7D2" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="34" y1="53.5" x2="330" y2="53.5" stroke="#DFE3E8" strokeWidth="1" />
                <line x1="34" y1="89" x2="330" y2="89" stroke="#DFE3E8" strokeWidth="1" />
                <line x1="34" y1="124.5" x2="330" y2="124.5" stroke="#DFE3E8" strokeWidth="1" />
                <line x1="34" y1="160" x2="330" y2="160" stroke="#BFC7D2" strokeWidth="1" strokeDasharray="3 3" />

                {/* Vertical Time Grid Lines */}
                <line x1="108" y1="18" x2="108" y2="160" stroke="#EBEEF4" strokeWidth="1" />
                <line x1="182" y1="18" x2="182" y2="160" stroke="#EBEEF4" strokeWidth="1" />
                <line x1="256" y1="18" x2="256" y2="160" stroke="#EBEEF4" strokeWidth="1" />

                {/* Y-axis Labels */}
                <text x="4" y="22" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  +5°
                </text>
                <text x="4" y="57" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  +2.5
                </text>
                <text x="4" y="93" fill="#006A61" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  0°
                </text>
                <text x="4" y="128" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  -2.5
                </text>
                <text x="4" y="163" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  -5°
                </text>

                {/* Home Position Baseline */}
                <g style={{ opacity: visibleSeries.home ? 1 : 0.12, transition: 'opacity 120ms ease' }}>
                  <line x1="34" y1="89" x2="330" y2="89" stroke="#006A61" strokeWidth="1.8" strokeDasharray="5 3" />
                </g>

                {/* Roll Series */}
                <g style={{ opacity: visibleSeries.roll ? 1 : 0.12, transition: 'opacity 120ms ease' }}>
                  <polyline
                    points={rollCoords.map((c) => `${c.x},${c.y}`).join(' ')}
                    fill="none"
                    stroke="#43617C"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {rollCoords[peakRollIdx] && (
                    <circle
                      cx={rollCoords[peakRollIdx].x}
                      cy={rollCoords[peakRollIdx].y}
                      r="3"
                      fill="#43617C"
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                  )}
                </g>

                {/* Pitch Series */}
                <g style={{ opacity: visibleSeries.pitch ? 1 : 0.12, transition: 'opacity 120ms ease' }}>
                  <polyline
                    points={pitchCoords.map((c) => `${c.x},${c.y}`).join(' ')}
                    fill="none"
                    stroke="#904D00"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {pitchCoords[peakPitchIdx] && (
                    <circle
                      cx={pitchCoords[peakPitchIdx].x}
                      cy={pitchCoords[peakPitchIdx].y}
                      r="3"
                      fill="#904D00"
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                  )}
                </g>

                {/* Total Angular Error Series */}
                <g style={{ opacity: visibleSeries.total ? 1 : 0.12, transition: 'opacity 120ms ease' }}>
                  <polyline
                    points={totalCoords.map((c) => `${c.x},${c.y}`).join(' ')}
                    fill="none"
                    stroke="#006194"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {totalCoords[peakTotalIdx] && (
                    <>
                      <circle
                        cx={totalCoords[peakTotalIdx].x}
                        cy={totalCoords[peakTotalIdx].y}
                        r="4"
                        fill="#006194"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={Math.min(296, totalCoords[peakTotalIdx].x + 6)}
                        y={Math.max(28, totalCoords[peakTotalIdx].y - 3)}
                        fill="#006194"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="Spline Sans Mono, monospace"
                      >
                        {session.peakTilt.toFixed(1)}°
                      </text>
                    </>
                  )}
                </g>

                {/* Hover Crosshair & Hit Targets */}
                {hoveredIdx !== null && totalCoords[hoveredIdx] && (
                  <line
                    x1={totalCoords[hoveredIdx].x}
                    y1="18"
                    x2={totalCoords[hoveredIdx].x}
                    y2="160"
                    stroke="#006194"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                )}
                {totalCoords.map((c, idx) => (
                  <rect
                    key={idx}
                    x={c.x - 14}
                    y="18"
                    width="28"
                    height="142"
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  />
                ))}

                {/* X-axis Labels */}
                <text x="34" y="178" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  0:00
                </text>
                <text x="108" y="178" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  {session.series[Math.floor(session.series.length * 0.25)]?.timeLabel || '1:00'}
                </text>
                <text x="176" y="178" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  {session.series[Math.floor(session.series.length * 0.5)]?.timeLabel || '2:00'}
                </text>
                <text x="246" y="178" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  {session.series[Math.floor(session.series.length * 0.75)]?.timeLabel || '3:00'}
                </text>
                <text x="304" y="178" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  {session.duration}
                </text>
              </svg>

              {/* Compact Crosshair Readout Strip */}
              <div className="mt-1 px-3 py-1.5 rounded-lg bg-surface-container-low flex items-center justify-between text-[12px] font-mono tabular-nums">
                {inspectedPt ? (
                  <>
                    <span className="text-on-surface-variant">@{inspectedPt.timeLabel}</span>
                    <span className="text-primary font-semibold">
                      Err +{inspectedPt.totalError.toFixed(1)}°
                    </span>
                    <span className="text-warning">Pitch {formatSigned(inspectedPt.pitch)}</span>
                    <span className="text-secondary">Roll {formatSigned(inspectedPt.roll)}</span>
                  </>
                ) : (
                  <>
                    <span className="text-on-surface-variant">Hover or tap chart to inspect points</span>
                    <span className="text-primary font-semibold">{session.series.length} samples</span>
                  </>
                )}
              </div>
            </div>
          </article>

          {/* Right Column on Desktop: Axis Breakdown + Procedure Log + Export */}
          <div className="w-full lg:col-span-5 flex flex-col gap-4">
            {/* Comprehensive Axis-by-Axis Breakdown */}
            <section className="grid grid-cols-2 gap-2.5" aria-label="Axis telemetry breakdown">
              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-label text-[11px] font-semibold text-primary">TOTAL ERROR</span>
                  <span className="w-2 h-2 rounded-full bg-primary inline-block" aria-hidden="true" />
                </div>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  +{session.meanTilt.toFixed(1)}°
                </span>
                <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                  Peak {session.peakTilt.toFixed(1)}° · SD ±{session.stdDev.toFixed(1)}°
                </span>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-label text-[11px] font-semibold text-warning">PITCH AXIS</span>
                  <span className="w-2 h-2 rounded-full bg-warning inline-block" aria-hidden="true" />
                </div>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  {formatSigned(session.meanPitch)}
                </span>
                <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                  Peak {formatSigned(session.peakPitch)} · Drift {formatSigned(session.pitchDrift)}
                </span>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-label text-[11px] font-semibold text-secondary">ROLL AXIS</span>
                  <span className="w-2 h-2 rounded-full bg-secondary inline-block" aria-hidden="true" />
                </div>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  {formatSigned(session.meanRoll)}
                </span>
                <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                  Peak {formatSigned(session.peakRoll)} · Drift {formatSigned(session.rollDrift)}
                </span>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-label text-[11px] font-semibold text-success">HOME BASELINE</span>
                  <span className="w-2 h-2 rounded-full bg-success inline-block" aria-hidden="true" />
                </div>
                <span className="font-mono text-[22px] leading-[26px] font-semibold text-on-surface tabular-nums">
                  0.0°
                </span>
                <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                  Calibrated · ±5.0° Limit
                </span>
              </article>
            </section>

            {/* Procedure Interval & Excursion Log */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-2.5">
              <header className="flex items-center justify-between gap-2">
                <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                  Procedure Interval Log
                </h2>
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                  {session.phases.length} Phases
                </span>
              </header>

              <div className="flex flex-col gap-1.5">
                {session.phases.map((phase) => (
                  <div
                    key={phase.label}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl ${
                      phase.isPeak ? 'bg-primary-soft' : 'bg-surface-container-low'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span
                        className={`font-label text-[14px] font-semibold ${
                          phase.isPeak ? 'text-on-primary-soft' : 'text-on-surface'
                        }`}
                      >
                        {phase.label}
                      </span>
                      <span
                        className={`font-mono text-[12px] tabular-nums ${
                          phase.isPeak ? 'text-on-primary-soft' : 'text-on-surface-variant'
                        }`}
                      >
                        {phase.timeRange}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[15px] font-medium tabular-nums ${
                        phase.isPeak ? 'text-primary' : 'text-success'
                      }`}
                    >
                      {phase.excursion}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            {/* Export Telemetry Report Action */}
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  exportSessionCsv(session, false);
                  setExportNotice(`Exported ${session.sessionId}_${session.patientId}_telemetry.csv`);
                  window.setTimeout(() => setExportNotice(null), 2200);
                }}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  download
                </span>
                <span className="font-label text-[14px] font-semibold">Export Telemetry CSV</span>
              </button>
              {exportNotice && (
                <p role="status" className="font-body text-[12px] text-success text-center">
                  {exportNotice}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
