export type ScreenId =
  | 'splash'
  | 'welcome'
  | 'bluetooth'
  | 'session-details'
  | 'calibration'
  | 'live-monitoring'
  | 'post-session'
  | 'angular-report';

export interface HandpieceDevice {
  id: string;
  name: string;
  bay: string;
  bleVersion: string;
  signalDbm: number;
  batteryPct: number;
  firmware: string;
  status: 'Paired' | 'Standby' | 'Ready';
}

export interface SessionFormDetails {
  sessionId: string;
  patientId: string;
  patientName: string;
  targetTooth: string;
  doctorName: string;
  date: string;
  time: string;
  homeZeroed: boolean;
  homeOffsetPitch: number;
  homeOffsetRoll: number;
}

export interface TelemetryPoint {
  timeLabel: string;
  seconds: number;
  totalError: number; // degrees
  pitch: number; // degrees
  roll: number; // degrees
  axialOffsetMm: number;
  motorRpmK: number;
  vibrationRms: number;
}

export interface ProcedurePhase {
  label: string;
  timeRange: string;
  excursion: string;
  isPeak?: boolean;
}

export interface RecordedSession {
  sessionId: string;
  patientId: string;
  patientName: string;
  targetTooth: string;
  doctorName: string;
  date: string;
  time: string;
  duration: string;
  deviceName: string;
  inZonePct: number;
  meanTilt: number;
  meanPitch: number;
  meanRoll: number;
  peakTilt: number;
  peakPitch: number;
  peakRoll: number;
  stdDev: number;
  pitchDrift: number;
  rollDrift: number;
  motorSpeedKrpm: number;
  motorLoadStatus: 'Optimal Load' | 'Elevated Torque' | 'Light Load';
  vibrationRms: number;
  vibrationPeak: number;
  vibrationBars: number[]; // 5 normalized bar heights (0..1)
  cloudUploaded: boolean;
  series: TelemetryPoint[];
  phases: ProcedurePhase[];
}
