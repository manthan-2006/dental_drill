import React, { useState } from 'react';
import { HandpieceDevice } from '../types/telemetry';
import { EXTRA_DISCOVERABLE_DEVICE } from '../data/mockSessions';

interface BluetoothConnectScreenProps {
  devices: HandpieceDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  onUpdateDevices: (devices: HandpieceDevice[]) => void;
  onBack: () => void;
  onContinue: () => void;
}

export const BluetoothConnectScreen: React.FC<BluetoothConnectScreenProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onUpdateDevices,
  onBack,
  onContinue,
}) => {
  const [isScanning, setIsScanning] = useState(false);

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || devices[0];

  const handleRescan = () => {
    if (isScanning) return;
    setIsScanning(true);
    setTimeout(() => {
      const hasExtra = devices.some((d) => d.id === EXTRA_DISCOVERABLE_DEVICE.id);
      const updated = (hasExtra ? devices : [...devices, EXTRA_DISCOVERABLE_DEVICE]).map((d) => ({
        ...d,
        signalDbm: d.signalDbm + (Math.floor(Math.random() * 5) - 2),
      }));
      onUpdateDevices(updated);
      setIsScanning(false);
    }, 650);
  };

  const handlePickDevice = (id: string) => {
    onSelectDevice(id);
    onUpdateDevices(
      devices.map((d) => ({
        ...d,
        status: d.id === id ? 'Paired' : d.status === 'Paired' ? 'Standby' : d.status,
      }))
    );
  };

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
                Step 1 of 3 · Select Handpiece
              </span>
            </div>
          </div>

          <span
            role="status"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-on-primary-soft"
          >
            <span className="font-body text-[12px] leading-[16px]">BLE On</span>
          </span>
        </header>

        {/* Main Device Discovery Content */}
        <main className="flex flex-col gap-4 flex-1">
          {/* Scanning Banner */}
          <section className="bg-primary-soft border border-outline-variant rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-container-lowest text-primary flex items-center justify-center shrink-0">
                <span
                  className={`material-symbols-outlined text-[20px] ${isScanning ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                >
                  bluetooth_searching
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-[16px] leading-[22px] font-semibold text-on-primary-soft">
                  {isScanning ? 'Scanning Operatory...' : 'Scanning Nearby'}
                </span>
                <span className="font-body text-[12px] leading-[16px] text-on-primary-soft tabular-nums">
                  {devices.length} dental handpieces detected
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRescan}
              className="min-h-[40px] px-3 py-2 rounded-md bg-surface-container-lowest text-primary border border-outline-variant hover:bg-secondary-container transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="font-label text-[14px] font-semibold">
                {isScanning ? 'Scanning...' : 'Rescan'}
              </span>
            </button>
          </section>

          {/* Available Handpieces List */}
          <section className="flex flex-col gap-3" aria-label="Detected Bluetooth devices">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                Available Devices
              </h2>
              <span className="font-body text-[12px] leading-[16px] text-on-surface-variant">
                Tap to select
              </span>
            </div>

            <div className="flex flex-col lg:grid lg:grid-cols-2 gap-3">
              {devices.map((device) => {
                const isSelected = device.id === selectedDevice.id;
                return (
                  <button
                    key={device.id}
                    type="button"
                    onClick={() => handlePickDevice(device.id)}
                    aria-pressed={isSelected}
                    className={`text-left rounded-2xl p-4 flex flex-col gap-3 border transition-colors duration-100 cursor-pointer ${
                      isSelected
                        ? 'bg-primary-soft border-primary'
                        : 'bg-surface-container-lowest border-outline-variant hover:bg-primary-soft/60'
                    }`}
                  >
                    <header className="flex items-start justify-between gap-2 w-full">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                            {isSelected ? 'bluetooth_connected' : 'bluetooth'}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <h3
                            className={`font-title text-[16px] leading-[22px] font-semibold ${
                              isSelected ? 'text-on-primary-soft' : 'text-on-surface'
                            }`}
                          >
                            {device.name}
                          </h3>
                          <span
                            className={`font-body text-[12px] leading-[16px] ${
                              isSelected ? 'text-on-primary-soft' : 'text-on-surface-variant'
                            }`}
                          >
                            {device.bay} · {device.bleVersion}
                          </span>
                        </div>
                      </div>

                      {isSelected ? (
                        <span
                          role="status"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container shrink-0"
                        >
                          <span className="font-body text-[12px] leading-[16px]">Paired</span>
                        </span>
                      ) : (
                        <span className="font-body text-[12px] leading-[16px] text-on-surface-variant shrink-0">
                          {device.status}
                        </span>
                      )}
                    </header>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-outline-variant w-full">
                      <div className="flex flex-col">
                        <span
                          className={`font-body text-[12px] leading-[16px] ${
                            isSelected ? 'text-on-primary-soft' : 'text-on-surface-variant'
                          }`}
                        >
                          Signal
                        </span>
                        <span
                          className={`font-mono text-[12px] leading-[16px] font-medium tabular-nums ${
                            isSelected ? 'text-on-primary-soft' : 'text-on-surface'
                          }`}
                        >
                          {device.signalDbm} dBm
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span
                          className={`font-body text-[12px] leading-[16px] ${
                            isSelected ? 'text-on-primary-soft' : 'text-on-surface-variant'
                          }`}
                        >
                          Battery
                        </span>
                        <span
                          className={`font-mono text-[12px] leading-[16px] font-medium tabular-nums ${
                            isSelected ? 'text-on-primary-soft' : 'text-on-surface'
                          }`}
                        >
                          {device.batteryPct}%
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span
                          className={`font-body text-[12px] leading-[16px] ${
                            isSelected ? 'text-on-primary-soft' : 'text-on-surface-variant'
                          }`}
                        >
                          Firmware
                        </span>
                        <span
                          className={`font-mono text-[12px] leading-[16px] font-medium tabular-nums ${
                            isSelected ? 'text-on-primary-soft' : 'text-on-surface'
                          }`}
                        >
                          {device.firmware}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </main>

        {/* Primary Action Footer */}
        <footer className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onContinue}
            className="w-full lg:w-auto lg:min-w-[320px] lg:self-end min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 active:translate-y-0.5 transition-all duration-100 cursor-pointer"
          >
            <span className="font-label text-[14px] font-semibold">
              Continue with {selectedDevice.name}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};
