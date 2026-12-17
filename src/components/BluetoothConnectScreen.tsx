import React, { useState } from 'react';
import { BleConnectionConfig, LiveHardwareTelemetry } from '../hooks/useWebBluetooth';

interface BluetoothConnectScreenProps {
  isSupported: boolean;
  isEmbeddedFrame: boolean;
  isPolicyBlocked: boolean;
  isConnecting: boolean;
  isConnected: boolean;
  connectionStep: string | null;
  deviceName: string | null;
  deviceId: string | null;
  batteryPct: number | null;
  activeServiceUuid: string | null;
  activeCharUuid: string | null;
  discoveredServices: string[];
  error: string | null;
  telemetry: LiveHardwareTelemetry;
  config: BleConnectionConfig;
  onChangeConfig: (next: BleConnectionConfig) => void;
  onScanAndConnect: () => void;
  onDisconnect: () => void;
  onBack: () => void;
  onContinue: () => void;
}

export const BluetoothConnectScreen: React.FC<BluetoothConnectScreenProps> = ({
  isSupported,
  isEmbeddedFrame,
  isPolicyBlocked,
  isConnecting,
  isConnected,
  connectionStep,
  deviceName,
  deviceId,
  batteryPct,
  activeServiceUuid,
  activeCharUuid,
  discoveredServices,
  error,
  telemetry,
  config,
  onChangeConfig,
  onScanAndConnect,
  onDisconnect,
  onBack,
  onContinue,
}) => {
  const [showUuidConfig, setShowUuidConfig] = useState(false);
  const currentAppUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://dental-drill-c8da1.web.app';

  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex flex-col justify-between p-4 lg:p-8">
      <div className="w-full max-w-md lg:max-w-4xl mx-auto flex-1 flex flex-col justify-between gap-4 lg:gap-6">
        {/* Task Flow Header */}
        <header className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Welcome"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-primary-soft hover:text-on-primary-soft transition-colors duration-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-on-surface">
                Bluetooth Pairing
              </h1>
              <span className="font-body text-[12px] leading-[16px] text-on-surface-variant">
                Step 1 of 3 · Connect Real Handpiece
              </span>
            </div>
          </div>

          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border shrink-0 max-w-[190px] ${
              isConnected
                ? 'bg-success-container text-on-success-container border-success/40'
                : isSupported
                  ? 'bg-primary-soft text-on-primary-soft border-outline-variant'
                  : 'bg-error-container text-on-error-container border-error/40'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isConnected ? 'bg-success' : isSupported ? 'bg-primary' : 'bg-error'
              }`}
              aria-hidden="true"
            />
            <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
              {isConnected ? 'bluetooth_connected' : 'bluetooth'}
            </span>
            <span className="font-mono text-[12px] leading-[16px] font-medium truncate">
              {isConnected ? deviceName || 'Connected' : isSupported ? 'BLE Ready' : 'Unsupported'}
            </span>
          </span>
        </header>

        {/* Main Device Discovery Content */}
        <main className="flex flex-col gap-4 flex-1">
          {!isSupported && (
            <section
              role="alert"
              className="bg-error-container text-on-error-container border border-error rounded-2xl p-4 flex items-start gap-3"
            >
              <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
                warning
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-[15px] font-semibold">
                  Web Bluetooth Not Supported in This Browser
                </h2>
                <p className="font-body text-[13px] leading-relaxed">
                  Real hardware Bluetooth requires <strong>Android Chrome</strong>, <strong>Desktop Chrome / Edge</strong>, or the <strong>Bluefy</strong> browser on iOS. Standard iOS Safari blocks Web Bluetooth.
                </p>
              </div>
            </section>
          )}

          {isSupported && (isPolicyBlocked || isEmbeddedFrame) && !isConnected && (
            <section
              role="alert"
              className="bg-warning-container text-on-warning-container border border-outline-variant rounded-2xl p-4 flex flex-col gap-3"
            >
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
                  open_in_new
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="font-title text-[15px] font-semibold">
                    Preview Frame Blocks Bluetooth — Open in Full Browser Tab
                  </h2>
                  <p className="font-body text-[13px] leading-relaxed">
                    Browser security blocks <code className="font-mono text-[12px]">navigator.bluetooth</code> inside embedded preview iframes (Permissions Policy). Open this app in its own top-level Chrome tab or use your deployed Firebase / Android app to pair real hardware.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pl-8">
                <a
                  href={currentAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-[13px] font-semibold hover:brightness-110 transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    open_in_new
                  </span>
                  <span>Open Preview in New Tab</span>
                </a>
                <a
                  href="https://dental-drill-c8da1.web.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant text-[13px] font-semibold hover:bg-primary-soft transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    public
                  </span>
                  <span>Open dental-drill-c8da1.web.app</span>
                </a>
              </div>
            </section>
          )}

          {/* Real Hardware Scan Banner */}
          <section className="bg-primary-soft border border-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-container-lowest text-primary flex items-center justify-center shrink-0">
                <span
                  className={`material-symbols-outlined text-[20px] ${isConnecting ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                >
                  {isConnected ? 'bluetooth_connected' : 'bluetooth_searching'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-[16px] leading-[22px] font-semibold text-on-primary-soft">
                  {isConnecting
                    ? 'Opening Device Picker...'
                    : isConnected
                      ? 'Hardware Linked'
                      : 'Scan Real BLE Hardware'}
                </span>
                <span className="font-body text-[12px] leading-[16px] text-on-primary-soft">
                  {isConnected
                    ? `Active GATT link with ${deviceName}`
                    : 'Pair your dental handpiece sensor to unlock telemetry'}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!isSupported || isConnecting}
              onClick={onScanAndConnect}
              className="min-h-[42px] px-3.5 py-2 rounded-md bg-surface-container-lowest text-primary border border-outline-variant hover:bg-secondary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="font-label text-[14px] font-semibold">
                {isConnecting ? 'Connecting...' : isConnected ? 'Switch' : 'Scan'}
              </span>
            </button>
          </section>

          {error && (
            <section
              role="alert"
              className="bg-error-container text-on-error-container border border-error/40 rounded-xl px-4 py-3 text-[13px] flex flex-col gap-1.5"
            >
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <span>{error}</span>
              </div>
              <span className="text-[12px] opacity-90 pl-6">
                Tip: Turn Bluetooth OFF &amp; ON on your phone, unpair the device from OS Bluetooth Settings if already bound, and ensure your hardware uses <strong>BLE (GATT)</strong> rather than Classic Bluetooth (HC-05).
              </span>
            </section>
          )}

          {connectionStep && !error && (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 text-[12px] font-mono text-on-surface-variant flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-primary shrink-0" aria-hidden="true">
                info
              </span>
              <span>{connectionStep}</span>
            </div>
          )}

          {/* Connected Real Device Card OR Empty Waiting State */}
          <section className="flex flex-col gap-3" aria-label="Real Bluetooth device connection">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                Connected Handpiece
              </h2>
              <button
                type="button"
                onClick={() => setShowUuidConfig((v) => !v)}
                className="font-body text-[12px] text-primary hover:underline cursor-pointer"
              >
                {showUuidConfig ? 'Hide GATT UUIDs' : 'Configure GATT UUIDs'}
              </button>
            </div>

            {showUuidConfig && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 flex flex-col gap-3">
                <p className="font-body text-[12px] text-on-surface-variant">
                  Leave blank to auto-detect, or tap a preset / paste your hardware&apos;s BLE Service UUID (required by Chrome when a device uses a non-standard 128-bit UUID).
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {
                      label: 'Nordic UART',
                      svc: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
                      char: '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
                    },
                    { label: 'HM-10 (ffe0)', svc: 'ffe0', char: 'ffe1' },
                    {
                      label: 'ESP32 Demo',
                      svc: '4fafc201-1fb5-459e-8fcc-c5c9c331914b',
                      char: '',
                    },
                    {
                      label: 'ArduinoBLE IMU',
                      svc: '19b10000-e8f2-537e-4f6c-d104768a1214',
                      char: '',
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          serviceUuid: preset.svc,
                          characteristicUuid: preset.char,
                        })
                      }
                      className="px-2.5 py-1 rounded-md bg-primary-soft text-on-primary-soft border border-outline-variant text-[11px] font-mono hover:bg-secondary-container transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      Service UUID (Optional)
                    </span>
                    <input
                      type="text"
                      value={config.serviceUuid}
                      onChange={(e) =>
                        onChangeConfig({ ...config, serviceUuid: e.target.value })
                      }
                      placeholder="e.g. 6e400001-b5a3-f393-e0a9-e50e24dcca9e"
                      className="w-full rounded-md bg-surface-container-low border border-outline-variant px-3 py-2 font-mono text-[12px] text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      Telemetry Characteristic UUID
                    </span>
                    <input
                      type="text"
                      value={config.characteristicUuid}
                      onChange={(e) =>
                        onChangeConfig({ ...config, characteristicUuid: e.target.value })
                      }
                      placeholder="e.g. 6e400003-b5a3-f393-e0a9-e50e24dcca9e"
                      className="w-full rounded-md bg-surface-container-low border border-outline-variant px-3 py-2 font-mono text-[12px] text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            )}

            {isConnected && deviceName ? (
              <article className="bg-primary-soft border border-primary rounded-2xl p-4 flex flex-col gap-3">
                <header className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        bluetooth_connected
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <h3 className="font-title text-[16px] leading-[22px] font-semibold text-on-primary-soft">
                        {deviceName}
                      </h3>
                      <span className="font-mono text-[11px] leading-[16px] text-on-primary-soft break-all">
                        ID: {deviceId}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onDisconnect}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest text-error border border-error/30 text-[12px] font-semibold hover:bg-error-container transition-colors cursor-pointer shrink-0"
                  >
                    Disconnect
                  </button>
                </header>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-outline-variant">
                  <div className="flex flex-col">
                    <span className="font-body text-[12px] text-on-primary-soft">GATT Link</span>
                    <span className="font-mono text-[12px] font-medium text-success">
                      Active
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-body text-[12px] text-on-primary-soft">Battery</span>
                    <span className="font-mono text-[12px] font-medium text-on-primary-soft tabular-nums">
                      {batteryPct !== null ? `${batteryPct}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-body text-[12px] text-on-primary-soft">Packets</span>
                    <span className="font-mono text-[12px] font-medium text-on-primary-soft tabular-nums">
                      {telemetry.packetCount}
                    </span>
                  </div>
                </div>

                <div className="bg-surface-container-lowest/80 rounded-xl p-2.5 flex flex-col gap-1 text-[11px] font-mono text-on-surface-variant">
                  <span>
                    Service: {activeServiceUuid || 'GATT paired — custom telemetry Service UUID not yet unlocked'}
                  </span>
                  {activeCharUuid && <span>Char: {activeCharUuid}</span>}
                  {discoveredServices.length > 0 && (
                    <span>Found Services: {discoveredServices.join(', ')}</span>
                  )}
                  <span>
                    Last Packet:{' '}
                    {telemetry.rawPreview
                      ? telemetry.rawPreview
                      : 'Connected — waiting for sensor data...'}
                  </span>
                </div>

                {!activeCharUuid && (
                  <div className="bg-warning-container text-on-warning-container rounded-xl p-3 flex flex-col gap-2 text-[12px]">
                    <span className="font-semibold">
                      Hardware is GATT-connected, but Chrome needs its custom Service UUID to read sensor packets:
                    </span>
                    <span className="opacity-90">
                      Check your firmware or nRF Connect app for the device&apos;s primary Service UUID, enter it in <strong>Configure GATT UUIDs</strong> above, and tap <strong>Switch / Re-pair</strong>.
                    </span>
                    {!showUuidConfig && (
                      <button
                        type="button"
                        onClick={() => setShowUuidConfig(true)}
                        className="self-start px-3 py-1.5 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-semibold text-[12px] cursor-pointer"
                      >
                        Enter Service UUID Now
                      </button>
                    )}
                  </div>
                )}
              </article>
            ) : (
              <div className="bg-surface-container-lowest border border-dashed border-outline-variant rounded-2xl p-6 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    bluetooth_disabled
                  </span>
                </div>
                <div className="flex flex-col gap-1 max-w-sm">
                  <span className="font-title text-[15px] font-semibold text-on-surface">
                    No Bluetooth Handpiece Connected
                  </span>
                  <span className="font-body text-[13px] text-on-surface-variant">
                    Turn on your Bluetooth dental handpiece/sensor and tap <strong>Scan</strong> above. Calibration and Live Monitoring remain locked until real hardware is paired.
                  </span>
                </div>
              </div>
            )}
          </section>
        </main>

        {/* Primary Action Footer — Strictly Locked Until Real Bluetooth Connects */}
        <footer className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            disabled={!isConnected}
            onClick={onContinue}
            className="w-full lg:w-auto lg:min-w-[320px] lg:self-end min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 disabled:opacity-45 disabled:pointer-events-none transition-all duration-100 cursor-pointer"
          >
            <span className="font-label text-[14px] font-semibold">
              {isConnected && deviceName
                ? `Continue with ${deviceName}`
                : 'Connect Bluetooth to Continue'}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};
