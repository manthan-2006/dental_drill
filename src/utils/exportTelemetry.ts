import { RecordedSession } from '../types/telemetry';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSessionCsv(session: RecordedSession, excelCompatible = false) {
  const metaRows = [
    ['The Dental Drill — Clinical Angular Telemetry Export'],
    ['Session ID', session.sessionId],
    ['Patient ID', session.patientId],
    ['Patient Name', session.patientName],
    ['Target Tooth', session.targetTooth],
    ['Attending Doctor', session.doctorName],
    ['Date', session.date],
    ['Time', session.time],
    ['Duration', session.duration],
    ['Handpiece', session.deviceName],
    ['In-Zone (%)', `${session.inZonePct.toFixed(1)}%`],
    ['Mean Tilt (deg)', `+${session.meanTilt.toFixed(1)}`],
    ['Peak Tilt (deg)', `+${session.peakTilt.toFixed(1)}`],
    ['Motor Speed (kRPM)', session.motorSpeedKrpm.toFixed(1)],
    ['Vibration RMS (mm/s^2)', session.vibrationRms.toFixed(2)],
    [],
    [
      'Timestamp',
      'Elapsed (s)',
      'Total Angular Error (deg)',
      'Pitch (deg)',
      'Roll (deg)',
      'Axial Offset (mm)',
      'Motor Speed (kRPM)',
      'Vibration RMS (mm/s^2)',
    ],
  ];

  const dataRows = session.series.map((pt) => [
    pt.timeLabel,
    String(pt.seconds),
    pt.totalError.toFixed(2),
    pt.pitch.toFixed(2),
    pt.roll.toFixed(2),
    pt.axialOffsetMm.toFixed(2),
    pt.motorRpmK.toFixed(1),
    pt.vibrationRms.toFixed(2),
  ]);

  const csvLines = [...metaRows, ...dataRows]
    .map((row) =>
      row
        .map((cell) => {
          const escaped = String(cell).replace(/"/g, '""');
          return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
        })
        .join(',')
    )
    .join('\n');

  const prefix = excelCompatible ? '\uFEFF' : '';
  const suffix = excelCompatible ? '_excel.csv' : '_telemetry.csv';
  triggerDownload(
    `${session.sessionId}_${session.patientId}${suffix}`,
    prefix + csvLines,
    'text/csv;charset=utf-8;'
  );
}

export function exportSessionReportJson(session: RecordedSession) {
  const payload = JSON.stringify(session, null, 2);
  triggerDownload(
    `${session.sessionId}_${session.patientId}_report.json`,
    payload,
    'application/json;charset=utf-8;'
  );
}
