import React, { useState } from 'react';
import { RecordedSession, TelemetryPoint } from '../types/telemetry';
import { exportSessionCsv, exportSessionReportJson } from '../utils/exportTelemetry';
import { GyroscopeReticleSvg } from './GyroscopeReticleSvg';

interface PostSessionAnalysisScreenProps {
  sessions: RecordedSession[];
  activeSession: RecordedSession;
  initialShowArchive?: boolean;
  onSelectSession: (sessionId: string) => void;
  onCloudUpload: (sessionId: string) => void;
  onOpenAngularReport: () => void;
  onBack: () => void;
}

function buildPolylinePoints(
  series: TelemetryPoint[],
  accessor: (p: TelemetryPoint) => number,
  xStart: number,
  xEnd: number,
  yTop: number,
  yBottom: number
): { points: string; peakPt: { x: number; y: number; val: number } } {
  if (series.length === 0) {
    return { points: '', peakPt: { x: xStart, y: (yTop + yBottom) / 2, val: 0 } };
  }
  const yMid = (yTop + yBottom) / 2;
  const halfH = (yBottom - yTop) / 2; // corresponds to +/- 5 degrees

  let peakIdx = 0;
  let peakVal = -Infinity;

  const coords = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? (xStart + xEnd) / 2
        : xStart + (idx / (series.length - 1)) * (xEnd - xStart);
    const val = accessor(pt);
    if (Math.abs(val) > peakVal) {
      peakVal = Math.abs(val);
      peakIdx = idx;
    }
    const clamped = Math.max(-5, Math.min(5, val));
    const y = yMid - (clamped / 5) * halfH;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), val };
  });

  return {
    points: coords.map((c) => `${c.x},${c.y}`).join(' '),
    peakPt: coords[peakIdx],
  };
}

export const PostSessionAnalysisScreen: React.FC<PostSessionAnalysisScreenProps> = ({
  sessions,
  activeSession,
  initialShowArchive = false,
  onSelectSession,
  onCloudUpload,
  onOpenAngularReport,
  onBack,
}) => {
  const [showArchive, setShowArchive] = useState(initialShowArchive);
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const filteredSessions = sessions.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.patientName.toLowerCase().includes(q) ||
      s.patientId.toLowerCase().includes(q) ||
      s.sessionId.toLowerCase().includes(q) ||
      s.targetTooth.toLowerCase().includes(q)
    );
  });

  const { points: totalPts, peakPt } = buildPolylinePoints(
    activeSession.series,
    (p) => p.totalError,
    34,
    310,
    14,
    126
  );
  const { points: pitchPts } = buildPolylinePoints(
    activeSession.series,
    (p) => p.pitch,
    34,
    310,
    14,
    126
  );
  const { points: rollPts } = buildPolylinePoints(
    activeSession.series,
    (p) => p.roll,
    34,
    310,
    14,
    126
  );

  const midIdx = Math.floor(activeSession.series.length / 2);
  const midLabel = activeSession.series[midIdx]?.timeLabel || '2:00';
  const formatSigned = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}°`;

  const triggerNotice = (msg: string) => {
    setDownloadNotice(msg);
    window.setTimeout(() => setDownloadNotice(null), 2200);
  };

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex flex-col justify-between p-3 sm:p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col gap-3 lg:gap-5">
        {/* Task Flow Header */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-primary-soft hover:text-on-primary-soft transition-colors duration-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-on-surface">
                Session Analysis
              </h1>
              <span className="font-body text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                {activeSession.sessionId} · {activeSession.patientId} · {activeSession.duration}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowArchive((v) => !v)}
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-md bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-primary hover:bg-primary-soft transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                history
              </span>
              <span>Archive ({sessions.length})</span>
            </button>
            <span
              role="status"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container shrink-0"
            >
              <span className="font-body text-[12px] leading-[16px]">Complete</span>
            </span>
          </div>
        </header>

        {/* Expandable Cloud Session Archive Panel */}
        {showArchive && (
          <section
            aria-label="Previous patient sessions archive"
            className="bg-surface-container-lowest border border-primary rounded-2xl p-4 flex flex-col gap-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-col">
                <h2 className="font-title text-[16px] font-semibold text-on-surface">
                  Cloud-Synced Patient Sessions
                </h2>
                <span className="font-body text-[12px] text-on-surface-variant">
                  Select a session to inspect telemetry and export reports
                </span>
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient, ID, tooth..."
                className="w-full sm:w-56 rounded-md bg-surface-container-low border border-outline-variant px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
              {filteredSessions.map((sess) => {
                const isSelected = sess.sessionId === activeSession.sessionId;
                return (
                  <button
                    key={sess.sessionId}
                    type="button"
                    onClick={() => {
                      onSelectSession(sess.sessionId);
                      setShowArchive(false);
                    }}
                    className={`text-left rounded-xl p-3 border transition-colors cursor-pointer flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-primary-soft border-primary'
                        : 'bg-surface-container-low border-outline-variant hover:bg-primary-soft/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-semibold text-primary tabular-nums">
                        {sess.sessionId} · {sess.patientId}
                      </span>
                      <span className="font-mono text-[11px] text-success tabular-nums">
                        {sess.inZonePct.toFixed(1)}%
                      </span>
                    </div>
                    <span className="font-title text-[14px] font-semibold text-on-surface truncate">
                      {sess.patientName}
                    </span>
                    <span className="font-body text-[12px] text-on-surface-variant truncate">
                      {sess.targetTooth} · {sess.date} · {sess.duration}
                    </span>
                  </button>
                );
              })}
              {filteredSessions.length === 0 && (
                <p className="text-[13px] text-on-surface-variant col-span-full py-2">
                  No matching patient sessions found.
                </p>
              )}
            </div>
          </section>
        )}

        {/* Main Analysis Content */}
        <main className="flex flex-col lg:grid lg:grid-cols-12 gap-3 lg:gap-5 flex-1 items-start">
          {/* Left Column on Desktop: Orientation Summary */}
          <article className="w-full lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                Orientation Summary
              </h2>
              <span className="font-mono text-[12px] font-medium text-success tabular-nums">
                {activeSession.inZonePct.toFixed(1)}% In-Zone
              </span>
            </header>

            <div className="flex flex-col items-center gap-1.5">
              <GyroscopeReticleSvg
                tiltDeg={activeSession.meanTilt}
                pitchDeg={activeSession.meanPitch}
                rollDeg={activeSession.meanRoll}
                axialOffsetMm={activeSession.meanTilt * 0.14}
                sizeClassName="w-44 h-44 lg:w-52 lg:h-52"
                ariaLabel={`Session circular tilt, pitch, and roll indicator showing ${activeSession.meanTilt} degrees mean tilt`}
              />

              <div className="inline-flex items-center justify-center px-4 py-1 rounded-md bg-surface-container-lowest border border-primary">
                <span className="font-mono text-[24px] leading-[30px] font-bold text-primary tabular-nums">
                  +{activeSession.meanTilt.toFixed(1)}°
                </span>
              </div>

              <div
                className="w-48 flex items-center justify-between px-2 pt-1 border-t border-outline-variant"
                aria-label="Gyroscope degree scale"
              >
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">-5°</span>
                <span className="font-mono text-[12px] text-primary tabular-nums">0°</span>
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">+5°</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-surface-container-low rounded-xl p-2 flex flex-col items-center">
                <span className="font-body text-[12px] text-on-surface-variant">Mean Tilt</span>
                <span className="font-mono text-[15px] font-medium text-primary tabular-nums">
                  +{activeSession.meanTilt.toFixed(1)}°
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-2 flex flex-col items-center">
                <span className="font-body text-[12px] text-on-surface-variant">Pitch</span>
                <span className="font-mono text-[15px] font-medium text-on-surface tabular-nums">
                  {formatSigned(activeSession.meanPitch)}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-xl p-2 flex flex-col items-center">
                <span className="font-body text-[12px] text-on-surface-variant">Roll</span>
                <span className="font-mono text-[15px] font-medium text-on-surface tabular-nums">
                  {formatSigned(activeSession.meanRoll)}
                </span>
              </div>
            </div>

            {/* Patient & Clinician Context Metadata */}
            <div className="pt-2 border-t border-outline-variant flex items-center justify-between text-[12px] text-on-surface-variant">
              <span>{activeSession.patientName} · {activeSession.targetTooth}</span>
              <span>{activeSession.date}</span>
            </div>
          </article>

          {/* Right Column on Desktop: Angular Error Graph + Sensor Row + Export Actions */}
          <div className="w-full lg:col-span-7 flex flex-col gap-3">
            {/* Interactive Multi-Metric Angular Error Graph Card */}
            <button
              type="button"
              onClick={onOpenAngularReport}
              aria-label="Open detailed Angular Telemetry Report"
              className="w-full text-left bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-2 hover:bg-primary-soft hover:border-primary transition-colors duration-100 cursor-pointer"
            >
              <header className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-1">
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                    Angular Error (°)
                  </h2>
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                    chevron_right
                  </span>
                </div>
                <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                  Limit ±5.0°
                </span>
              </header>

              {/* Compact Series Legend */}
              <div className="flex flex-wrap items-center gap-3" aria-label="Chart legend">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-primary inline-block rounded-full" aria-hidden="true" />
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">Total</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-warning inline-block rounded-full" aria-hidden="true" />
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">Pitch</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-secondary inline-block rounded-full" aria-hidden="true" />
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">Roll</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-success inline-block rounded-full" aria-hidden="true" />
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">Home 0°</span>
                </span>
              </div>

              <svg
                viewBox="0 0 320 148"
                className="w-full h-36 lg:h-44"
                aria-label="Combined angular error, pitch, roll, and home baseline over time graph"
              >
                <rect x="34" y="14" width="276" height="112" fill="#F7F9FF" rx="4" />
                <line x1="34" y1="14" x2="310" y2="14" stroke="#BFC7D2" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="34" y1="42" x2="310" y2="42" stroke="#DFE3E8" strokeWidth="1" />
                <line x1="34" y1="70" x2="310" y2="70" stroke="#DFE3E8" strokeWidth="1" />
                <line x1="34" y1="98" x2="310" y2="98" stroke="#DFE3E8" strokeWidth="1" />
                <line x1="34" y1="126" x2="310" y2="126" stroke="#BFC7D2" strokeWidth="1" strokeDasharray="3 3" />

                <text x="2" y="18" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  +5°
                </text>
                <text x="2" y="46" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  +2.5
                </text>
                <text x="2" y="74" fill="#006A61" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  0°
                </text>
                <text x="2" y="102" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  -2.5
                </text>
                <text x="2" y="129" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  -5°
                </text>

                <line x1="34" y1="70" x2="310" y2="70" stroke="#006A61" strokeWidth="1.8" strokeDasharray="5 3" />

                <polyline
                  points={rollPts}
                  fill="none"
                  stroke="#43617C"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={pitchPts}
                  fill="none"
                  stroke="#904D00"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={totalPts}
                  fill="none"
                  stroke="#006194"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <circle cx={peakPt.x} cy={peakPt.y} r="4" fill="#006194" stroke="#FFFFFF" strokeWidth="1.5" />
                <text
                  x={Math.min(276, peakPt.x + 7)}
                  y={Math.max(24, peakPt.y - 3)}
                  fill="#006194"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="Spline Sans Mono, monospace"
                >
                  {activeSession.peakTilt.toFixed(1)}°
                </text>

                <text x="34" y="142" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  0:00
                </text>
                <text x="158" y="142" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  {midLabel}
                </text>
                <text x="284" y="142" fill="#3F4850" fontSize="10" fontFamily="Spline Sans Mono, monospace">
                  {activeSession.duration}
                </text>
              </svg>
            </button>

            {/* Compact Sensor Row: Speed/Duration + Non-Full-Width Vibration Indicator */}
            <section
              className="grid grid-cols-[1fr_auto] gap-2 items-stretch"
              aria-label="Session speed and compact vibration summary"
            >
              <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex flex-col justify-center gap-1">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                  MOTOR SPEED
                </span>
                <span className="font-mono text-[15px] font-medium text-on-surface tabular-nums">
                  {activeSession.motorSpeedKrpm.toFixed(1)} kRPM
                </span>
                <span
                  className={`font-body text-[12px] ${
                    activeSession.motorLoadStatus === 'Elevated Torque' ? 'text-warning' : 'text-success'
                  }`}
                >
                  {activeSession.motorLoadStatus}
                </span>
              </article>

              <article
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex items-center gap-3"
                aria-label="Compact vibration summary"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                    VIBRATION
                  </span>
                  <span className="font-mono text-[15px] font-medium text-primary tabular-nums">
                    {activeSession.vibrationRms.toFixed(2)} mm/s²
                  </span>
                  <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                    Peak {activeSession.vibrationPeak.toFixed(1)}
                  </span>
                </div>
                <svg viewBox="0 0 48 36" className="w-12 h-9 shrink-0" aria-label="Mini vibration bar sparkline">
                  {activeSession.vibrationBars.map((ratio, idx) => {
                    const h = Math.max(8, Math.round(ratio * 30));
                    const y = 34 - h;
                    const x = 2 + idx * 9;
                    const fill = idx === 2 ? '#006194' : idx === 3 ? '#007BB9' : '#C1E0FF';
                    return <rect key={idx} x={x} y={y} width="6" height={h} rx="2" fill={fill} />;
                  })}
                </svg>
              </article>
            </section>

            {/* Export & Cloud Actions */}
            <section
              className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 flex flex-col gap-2"
              aria-label="Export and upload options"
            >
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportSessionReportJson(activeSession);
                    triggerNotice('Downloaded JSON report');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary-soft text-on-primary-soft border border-outline-variant hover:bg-secondary-container active:scale-95 transition-colors duration-100 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    download
                  </span>
                  <span className="font-label text-[14px] font-semibold">Download</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCloudUpload(activeSession.sessionId);
                    triggerNotice('Synced to cloud operatory archive');
                  }}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border active:scale-95 transition-colors duration-100 cursor-pointer ${
                    activeSession.cloudUploaded
                      ? 'bg-success-container text-on-success-container border-success'
                      : 'bg-primary-soft text-on-primary-soft border-outline-variant hover:bg-secondary-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {activeSession.cloudUploaded ? 'cloud_done' : 'cloud_upload'}
                  </span>
                  <span className="font-label text-[14px] font-semibold">
                    {activeSession.cloudUploaded ? 'Uploaded' : 'Cloud Upload'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  exportSessionCsv(activeSession, true);
                  triggerNotice('Exported Excel-ready spreadsheet (.csv)');
                }}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  table_view
                </span>
                <span className="font-label text-[14px] font-semibold">Export as Excel Sheet</span>
              </button>

              {downloadNotice && (
                <p role="status" className="font-body text-[12px] text-success text-center pt-0.5">
                  {downloadNotice}
                </p>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};
