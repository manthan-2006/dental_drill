import { useEffect, useState } from 'react';
import {
  DEFAULT_SESSION_FORM,
  INITIAL_DEVICES,
  INITIAL_SESSIONS,
} from './data/mockSessions';
import {
  HandpieceDevice,
  RecordedSession,
  ScreenId,
  SessionFormDetails,
} from './types/telemetry';
import { DesktopTopBar } from './components/DesktopTopBar';
import { SplashScreen } from './components/SplashScreen';
import { WelcomeCloudScreen } from './components/WelcomeCloudScreen';
import { BluetoothConnectScreen } from './components/BluetoothConnectScreen';
import { SessionDetailsScreen } from './components/SessionDetailsScreen';
import { GyroscopeCalibrationScreen } from './components/GyroscopeCalibrationScreen';
import { LiveMonitoringScreen } from './components/LiveMonitoringScreen';
import { PostSessionAnalysisScreen } from './components/PostSessionAnalysisScreen';
import { AngularTelemetryReportScreen } from './components/AngularTelemetryReportScreen';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY = 'dental_drill_sessions_v1';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [devices, setDevices] = useState<HandpieceDevice[]>(INITIAL_DEVICES);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(INITIAL_DEVICES[0].id);
  const [form, setForm] = useState<SessionFormDetails>(DEFAULT_SESSION_FORM);

  const [sessions, setSessions] = useState<RecordedSession[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_SESSIONS;
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(sessions[0].sessionId);
  const [openArchiveOnReports, setOpenArchiveOnReports] = useState<boolean>(false);
  const [lastSyncedText, setLastSyncedText] = useState<string>('Synced · 2m');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // ignore storage quota errors
    }
  }, [sessions]);

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || devices[0];
  const activeSession =
    sessions.find((s) => s.sessionId === activeSessionId) || sessions[0];

  const handlePatchForm = (patch: Partial<SessionFormDetails>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleQuickZeroHome = () => {
    setForm((prev) => ({
      ...prev,
      homeZeroed: true,
      homeOffsetPitch: 0,
      homeOffsetRoll: 0,
    }));
  };

  const handleCalibrationZero = (pitchOffset: number, rollOffset: number) => {
    setForm((prev) => ({
      ...prev,
      homeZeroed: true,
      homeOffsetPitch: pitchOffset,
      homeOffsetRoll: rollOffset,
    }));
  };

  const handleEndSession = (recorded: RecordedSession) => {
    setSessions((prev) => [recorded, ...prev.filter((s) => s.sessionId !== recorded.sessionId)]);
    setActiveSessionId(recorded.sessionId);
    setOpenArchiveOnReports(false);
    setScreen('post-session');

    // Prepare next sequential session ID for subsequent runs
    const numMatch = recorded.sessionId.match(/\d+/);
    const nextNum = numMatch ? parseInt(numMatch[0], 10) + 1 : 1096;
    setForm((prev) => ({
      ...prev,
      sessionId: `SES-${nextNum}`,
      homeZeroed: false,
    }));
  };

  const handleCloudUpload = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === sessionId ? { ...s, cloudUploaded: true } : s))
    );
    setLastSyncedText('Synced · Now');
  };

  const handleGlobalCloudSync = () => {
    setSessions((prev) => prev.map((s) => ({ ...s, cloudUploaded: true })));
    setLastSyncedText('Synced · Now');
  };

  const handleStartNewSession = () => {
    setOpenArchiveOnReports(false);
    setScreen('bluetooth');
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body">
      <DesktopTopBar
        currentScreen={screen}
        onNavigate={(target) => {
          if (target === 'post-session') setOpenArchiveOnReports(false);
          setScreen(target);
        }}
        onStartNewSession={handleStartNewSession}
      />

      {screen === 'splash' && <SplashScreen onEnter={() => setScreen('welcome')} />}

      {screen === 'welcome' && (
        <WelcomeCloudScreen
          sessionCount={sessions.length}
          lastSyncedText={lastSyncedText}
          onCloudSync={handleGlobalCloudSync}
          onOpenReports={() => {
            setOpenArchiveOnReports(true);
            setScreen('post-session');
          }}
          onConnectHandpiece={() => setScreen('bluetooth')}
        />
      )}

      {screen === 'bluetooth' && (
        <BluetoothConnectScreen
          devices={devices}
          selectedDeviceId={selectedDeviceId}
          onSelectDevice={setSelectedDeviceId}
          onUpdateDevices={setDevices}
          onBack={() => setScreen('welcome')}
          onContinue={() => setScreen('session-details')}
        />
      )}

      {screen === 'session-details' && (
        <SessionDetailsScreen
          device={selectedDevice}
          form={form}
          onChangeForm={handlePatchForm}
          onBack={() => setScreen('bluetooth')}
          onOpenCalibration={() => setScreen('calibration')}
          onQuickZeroHome={handleQuickZeroHome}
          onStartMonitoring={() => setScreen('live-monitoring')}
        />
      )}

      {screen === 'calibration' && (
        <GyroscopeCalibrationScreen
          form={form}
          onZeroHome={handleCalibrationZero}
          onBack={() => setScreen('session-details')}
          onStartMonitoring={() => setScreen('live-monitoring')}
        />
      )}

      {screen === 'live-monitoring' && (
        <LiveMonitoringScreen
          device={selectedDevice}
          form={form}
          onEndSession={handleEndSession}
        />
      )}

      {screen === 'post-session' && (
        <PostSessionAnalysisScreen
          sessions={sessions}
          activeSession={activeSession}
          initialShowArchive={openArchiveOnReports}
          onSelectSession={(id) => setActiveSessionId(id)}
          onCloudUpload={handleCloudUpload}
          onOpenAngularReport={() => setScreen('angular-report')}
          onBack={() => setScreen('welcome')}
        />
      )}

      {screen === 'angular-report' && (
        <AngularTelemetryReportScreen
          session={activeSession}
          onBack={() => setScreen('post-session')}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
