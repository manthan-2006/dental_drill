import { useEffect, useState } from 'react';
import {
  DEFAULT_SESSION_FORM,
  INITIAL_SESSIONS,
} from './data/mockSessions';
import {
  RecordedSession,
  ScreenId,
  SessionFormDetails,
} from './types/telemetry';
import { BleConnectionConfig, useWebBluetooth } from './hooks/useWebBluetooth';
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
const BLE_CONFIG_STORAGE_KEY = 'dental_drill_ble_config_v1';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [bleConfig, setBleConfig] = useState<BleConnectionConfig>(() => {
    try {
      const saved = localStorage.getItem(BLE_CONFIG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            serviceUuid: typeof parsed.serviceUuid === 'string' ? parsed.serviceUuid : '',
            characteristicUuid:
              typeof parsed.characteristicUuid === 'string' ? parsed.characteristicUuid : '',
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return { serviceUuid: '', characteristicUuid: '' };
  });
  const ble = useWebBluetooth();

  useEffect(() => {
    try {
      localStorage.setItem(BLE_CONFIG_STORAGE_KEY, JSON.stringify(bleConfig));
    } catch {
      // ignore storage errors
    }
  }, [bleConfig]);

  const [form, setForm] = useState<SessionFormDetails>({
    ...DEFAULT_SESSION_FORM,
    homeOffsetPitch: 0,
    homeOffsetRoll: 0,
  });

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

  const activeSession =
    sessions.find((s) => s.sessionId === activeSessionId) || sessions[0];

  const handlePatchForm = (patch: Partial<SessionFormDetails>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleQuickZeroHome = () => {
    setForm((prev) => ({
      ...prev,
      homeZeroed: true,
      homeOffsetPitch: ble.telemetry.rawPitch,
      homeOffsetRoll: ble.telemetry.rawRoll,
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
        isBleConnected={ble.isConnected}
        bleDeviceName={ble.deviceName}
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
          isBleConnected={ble.isConnected}
          bleDeviceName={ble.deviceName}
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
          isSupported={ble.isSupported}
          isEmbeddedFrame={ble.isEmbeddedFrame}
          isPolicyBlocked={ble.isPolicyBlocked}
          isConnecting={ble.isConnecting}
          isConnected={ble.isConnected}
          connectionStep={ble.connectionStep}
          deviceName={ble.deviceName}
          deviceId={ble.deviceId}
          batteryPct={ble.batteryPct}
          activeServiceUuid={ble.activeServiceUuid}
          activeCharUuid={ble.activeCharUuid}
          discoveredServices={ble.discoveredServices}
          error={ble.error}
          telemetry={ble.telemetry}
          config={bleConfig}
          onChangeConfig={setBleConfig}
          onScanAndConnect={() => ble.connect(bleConfig)}
          onDisconnect={ble.disconnect}
          onBack={() => setScreen('welcome')}
          onContinue={() => setScreen('session-details')}
        />
      )}

      {screen === 'session-details' && (
        <SessionDetailsScreen
          isBleConnected={ble.isConnected}
          bleDeviceName={ble.deviceName}
          form={form}
          onChangeForm={handlePatchForm}
          onBack={() => setScreen('bluetooth')}
          onGoToBluetooth={() => setScreen('bluetooth')}
          onOpenCalibration={() => setScreen('calibration')}
          onQuickZeroHome={handleQuickZeroHome}
          onStartMonitoring={() => setScreen('live-monitoring')}
        />
      )}

      {screen === 'calibration' && (
        <GyroscopeCalibrationScreen
          isBleConnected={ble.isConnected}
          telemetry={ble.telemetry}
          form={form}
          onZeroHome={handleCalibrationZero}
          onGoToBluetooth={() => setScreen('bluetooth')}
          onBack={() => setScreen('session-details')}
          onStartMonitoring={() => setScreen('live-monitoring')}
        />
      )}

      {screen === 'live-monitoring' && (
        <LiveMonitoringScreen
          isBleConnected={ble.isConnected}
          bleDeviceName={ble.deviceName}
          telemetry={ble.telemetry}
          form={form}
          onRezero={handleCalibrationZero}
          onGoToBluetooth={() => setScreen('bluetooth')}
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
