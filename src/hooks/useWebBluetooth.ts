import { useCallback, useEffect, useRef, useState } from 'react';
import {
  WebBluetoothDevice,
  WebBluetoothRemoteGATTCharacteristic,
  WebBluetoothRemoteGATTServer,
} from '../types/webBluetooth';

export interface LiveHardwareTelemetry {
  rawPitch: number;
  rawRoll: number;
  motorRpmK: number;
  vibrationRms: number;
  packetCount: number;
  lastUpdatedAt: number | null;
  rawPreview: string;
}

export interface BleConnectionConfig {
  serviceUuid: string;
  characteristicUuid: string;
}

const DEFAULT_OPTIONAL_SERVICES = [
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART Service (NUS / ESP32 / Adafruit)
  '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10 / JDY-08 / AT-09 / CC2541 UART
  '0000ffe1-0000-1000-8000-00805f9b34fb', // Common BLE UART alt
  '0000ffe5-0000-1000-8000-00805f9b34fb', // Common BLE module alt
  '0000fff0-0000-1000-8000-00805f9b34fb', // Generic BLE sensor module
  '0000ff00-0000-1000-8000-00805f9b34fb', // Generic custom BLE 0xFF00
  '0000ffa0-0000-1000-8000-00805f9b34fb', // Generic custom BLE 0xFFA0
  '0000ffb0-0000-1000-8000-00805f9b34fb', // Generic custom BLE 0xFFB0
  '4fafc201-1fb5-459e-8fcc-c5c9c331914b', // ESP32 Arduino BLE example UUID
  '19b10000-e8f2-537e-4f6c-d104768a1214', // ArduinoBLE official IMU / sensor UUID
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // Microchip / ISSC Transparent UART
  '00001523-1212-efde-1523-785feabcd123', // Nordic LBS
  '0003cdd0-0000-1000-8000-00805f01f95b', // USR-BLE / WH-BLE serial
  '0000dfb0-0000-1000-8000-00805f9b34fb', // DFRobot Bluno BLE
  '0000ae00-0000-1000-8000-00805f9b34fb', // BLE serial bridge
  '0000ae30-0000-1000-8000-00805f9b34fb', // BLE serial bridge alt
  '0000fe59-0000-1000-8000-00805f9b34fb', // Nordic DFU
  '0000fe95-0000-1000-8000-00805f9b34fb', // Xiaomi BLE
  '0000fee0-0000-1000-8000-00805f9b34fb', // Huami / Wearable
  '0000fee1-0000-1000-8000-00805f9b34fb', // Huami / Wearable alt
  '0000fee7-0000-1000-8000-00805f9b34fb', // Generic wearable BLE
  '00001800-0000-1000-8000-00805f9b34fb', // Generic Access
  '00001801-0000-1000-8000-00805f9b34fb', // Generic Attribute
  '0000180d-0000-1000-8000-00805f9b34fb', // Heart Rate
  '0000180f-0000-1000-8000-00805f9b34fb', // Battery Service
  '0000180a-0000-1000-8000-00805f9b34fb', // Device Information
  '00001816-0000-1000-8000-00805f9b34fb', // Cycling Speed and Cadence
  '0000181a-0000-1000-8000-00805f9b34fb', // Environmental Sensing
  '0000181c-0000-1000-8000-00805f9b34fb', // User Data
];

export function normalizeBleUuid(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().replace(/^0x/, '');
  if (!cleaned) return null;
  if (/^[0-9a-f]{4}$/.test(cleaned)) {
    return `0000${cleaned}-0000-1000-8000-00805f9b34fb`;
  }
  if (/^[0-9a-f]{8}$/.test(cleaned)) {
    return `${cleaned}-0000-1000-8000-00805f9b34fb`;
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseTelemetryDataView(
  view: DataView,
  prev: LiveHardwareTelemetry
): LiveHardwareTelemetry {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  let text = '';
  try {
    text = new TextDecoder('utf-8', { fatal: false }).decode(bytes).trim();
  } catch {
    text = '';
  }

  // 1. Try JSON payload: {"pitch":1.2,"roll":-0.8,"rpm":320.4,"vib":1.35}
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text);
      const pitch = Number(parsed.pitch ?? parsed.p ?? prev.rawPitch);
      const roll = Number(parsed.roll ?? parsed.r ?? prev.rawRoll);
      const rpm = Number(parsed.rpm ?? parsed.speed ?? prev.motorRpmK);
      const vib = Number(parsed.vib ?? parsed.vibration ?? prev.vibrationRms);
      if (Number.isFinite(pitch) && Number.isFinite(roll)) {
        return {
          rawPitch: Number(pitch.toFixed(1)),
          rawRoll: Number(roll.toFixed(1)),
          motorRpmK: Number.isFinite(rpm) ? Number(rpm.toFixed(1)) : prev.motorRpmK,
          vibrationRms: Number.isFinite(vib) ? Number(vib.toFixed(2)) : prev.vibrationRms,
          packetCount: prev.packetCount + 1,
          lastUpdatedAt: Date.now(),
          rawPreview: text.slice(0, 64),
        };
      }
    } catch {
      // fall through to CSV/numeric parsing
    }
  }

  // 2. Try ASCII CSV / labeled numbers (e.g. "1.8,-1.6,320.4,1.42" or "P:1.8,R:-1.6")
  if (text && /^[\x20-\x7E\r\n]+$/.test(text)) {
    const matches = text.match(/-?\d+(\.\d+)?/g);
    if (matches && matches.length >= 2) {
      const nums = matches.map(Number);
      return {
        rawPitch: Number(nums[0].toFixed(1)),
        rawRoll: Number(nums[1].toFixed(1)),
        motorRpmK:
          nums[2] !== undefined && Number.isFinite(nums[2])
            ? Number(nums[2].toFixed(1))
            : prev.motorRpmK,
        vibrationRms:
          nums[3] !== undefined && Number.isFinite(nums[3])
            ? Number(nums[3].toFixed(2))
            : prev.vibrationRms,
        packetCount: prev.packetCount + 1,
        lastUpdatedAt: Date.now(),
        rawPreview: text.slice(0, 64),
      };
    }
  }

  // 3. Binary DataView fallback (Float32 or Int16 scaled by 100)
  if (view.byteLength >= 16) {
    const pitch = view.getFloat32(0, true);
    const roll = view.getFloat32(4, true);
    const rpm = view.getFloat32(8, true);
    const vib = view.getFloat32(12, true);
    if (
      Number.isFinite(pitch) &&
      Number.isFinite(roll) &&
      Math.abs(pitch) <= 180 &&
      Math.abs(roll) <= 180
    ) {
      return {
        rawPitch: Number(pitch.toFixed(1)),
        rawRoll: Number(roll.toFixed(1)),
        motorRpmK: Number.isFinite(rpm) ? Number(rpm.toFixed(1)) : prev.motorRpmK,
        vibrationRms: Number.isFinite(vib) ? Number(vib.toFixed(2)) : prev.vibrationRms,
        packetCount: prev.packetCount + 1,
        lastUpdatedAt: Date.now(),
        rawPreview: Array.from(bytes.slice(0, 12))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join(' '),
      };
    }
  }

  if (view.byteLength >= 4) {
    const pitch = view.getInt16(0, true) / 100;
    const roll = view.getInt16(2, true) / 100;
    const rpm = view.byteLength >= 6 ? view.getUint16(4, true) / 10 : prev.motorRpmK;
    const vib = view.byteLength >= 8 ? view.getUint16(6, true) / 100 : prev.vibrationRms;
    return {
      rawPitch: Number(pitch.toFixed(1)),
      rawRoll: Number(roll.toFixed(1)),
      motorRpmK: Number(rpm.toFixed(1)),
      vibrationRms: Number(vib.toFixed(2)),
      packetCount: prev.packetCount + 1,
      lastUpdatedAt: Date.now(),
      rawPreview: Array.from(bytes.slice(0, 8))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' '),
    };
  }

  return prev;
}

export function useWebBluetooth() {
  const isSupported =
    typeof navigator !== 'undefined' && typeof navigator.bluetooth !== 'undefined';

  const isEmbeddedFrame =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const initialPolicyBlocked = (() => {
    if (typeof document === 'undefined') return false;
    const docAny = document as Document & {
      permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
      featurePolicy?: { allowsFeature?: (feature: string) => boolean };
    };
    if (docAny.permissionsPolicy?.allowsFeature) {
      return !docAny.permissionsPolicy.allowsFeature('bluetooth');
    }
    if (docAny.featurePolicy?.allowsFeature) {
      return !docAny.featurePolicy.allowsFeature('bluetooth');
    }
    return isEmbeddedFrame;
  })();

  const [isPolicyBlocked, setIsPolicyBlocked] = useState(initialPolicyBlocked);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStep, setConnectionStep] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [batteryPct, setBatteryPct] = useState<number | null>(null);
  const [activeServiceUuid, setActiveServiceUuid] = useState<string | null>(null);
  const [activeCharUuid, setActiveCharUuid] = useState<string | null>(null);
  const [discoveredServices, setDiscoveredServices] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [telemetry, setTelemetry] = useState<LiveHardwareTelemetry>({
    rawPitch: 0,
    rawRoll: 0,
    motorRpmK: 0,
    vibrationRms: 0,
    packetCount: 0,
    lastUpdatedAt: null,
    rawPreview: '',
  });

  const deviceRef = useRef<WebBluetoothDevice | null>(null);
  const charRef = useRef<WebBluetoothRemoteGATTCharacteristic | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const handleDisconnectEvent = useCallback(() => {
    clearPollTimer();
    setIsConnected(false);
    setActiveCharUuid(null);
    setActiveServiceUuid(null);
    setConnectionStep('Disconnected from hardware');
    charRef.current = null;
  }, [clearPollTimer]);

  const handleCharacteristicChanged = useCallback((event: Event) => {
    const target = event.target as WebBluetoothRemoteGATTCharacteristic | null;
    if (!target?.value) return;
    const view = target.value;
    setTelemetry((prev) => parseTelemetryDataView(view, prev));
  }, []);

  const disconnect = useCallback(() => {
    clearPollTimer();
    if (charRef.current) {
      charRef.current.removeEventListener(
        'characteristicvaluechanged',
        handleCharacteristicChanged
      );
      charRef.current.stopNotifications().catch(() => {});
      charRef.current = null;
    }
    if (deviceRef.current) {
      deviceRef.current.removeEventListener(
        'gattserverdisconnected',
        handleDisconnectEvent
      );
      if (deviceRef.current.gatt?.connected) {
        deviceRef.current.gatt.disconnect();
      }
      deviceRef.current = null;
    }
    setIsConnected(false);
    setDeviceId(null);
    setDeviceName(null);
    setBatteryPct(null);
    setActiveServiceUuid(null);
    setActiveCharUuid(null);
    setDiscoveredServices([]);
    setConnectionStep(null);
  }, [clearPollTimer, handleCharacteristicChanged, handleDisconnectEvent]);

  const connect = useCallback(
    async (config?: BleConnectionConfig) => {
      if (!isSupported || !navigator.bluetooth) {
        setError(
          'Web Bluetooth is not supported in this browser. Open in Android Chrome, Desktop Chrome/Edge, or Bluefy on iOS.'
        );
        return false;
      }

      const rawSvcInput = config?.serviceUuid?.trim() || '';
      const rawCharInput = config?.characteristicUuid?.trim() || '';
      const rawSvcTokens = rawSvcInput
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const customServices: string[] = [];
      for (const token of rawSvcTokens) {
        const norm = normalizeBleUuid(token);
        if (!norm) {
          setError(
            `Invalid Service UUID "${token}". Use a 16-bit hex ID (e.g. ffe0) or 128-bit UUID (e.g. 6e400001-b5a3-f393-e0a9-e50e24dcca9e).`
          );
          return false;
        }
        customServices.push(norm);
      }
      const customService = customServices[0] ?? null;
      const customChar = normalizeBleUuid(rawCharInput);

      if (rawCharInput && !customChar) {
        setError(
          `Invalid Characteristic UUID "${rawCharInput}". Use a 16-bit hex ID (e.g. ffe1) or 128-bit UUID.`
        );
        return false;
      }

      setError(null);
      setIsConnecting(true);
      setConnectionStep('Opening Bluetooth device chooser...');

      try {
        const optionalServices = Array.from(
          new Set([...customServices, ...DEFAULT_OPTIONAL_SERVICES])
        );

        const device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices,
        });

        disconnect();

        deviceRef.current = device;
        device.addEventListener('gattserverdisconnected', handleDisconnectEvent);

        if (!device.gatt) {
          throw new Error(
            `"${device.name || 'Selected device'}" does not support Bluetooth Low Energy (GATT). Classic Bluetooth devices (like HC-05 or audio headsets) cannot connect via Web Bluetooth.`
          );
        }

        const label = device.name || 'BLE Dental Handpiece';
        setConnectionStep(`Connecting GATT to ${label}...`);

        let server: WebBluetoothRemoteGATTServer | null = null;
        let lastConnectErr: unknown = null;

        // Retry GATT connect up to 3 attempts (Android/Windows BLE often fails once with GATT 133)
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            if (attempt > 1) {
              setConnectionStep(`Retrying GATT connection (${attempt}/3) to ${label}...`);
              await sleep(350 * attempt);
            }
            server = await device.gatt.connect();
            if (server && server.connected) {
              break;
            }
          } catch (connectErr) {
            lastConnectErr = connectErr;
          }
        }

        if (!server || !server.connected) {
          const reason =
            lastConnectErr instanceof Error
              ? lastConnectErr.message
              : 'GATT connection timed out or was rejected.';
          throw new Error(
            `Could not establish GATT link with "${label}" (${reason}). Ensure it is a BLE 4.0+ device (not Classic Bluetooth HC-05), powered on, in range, and not already exclusively connected to another app or OS audio profile.`
          );
        }

        let resolvedName = label;
        if (!device.name) {
          try {
            const gaSvc = await server.getPrimaryService('generic_access');
            const nameChar = await gaSvc.getCharacteristic('gap.device_name');
            const nameVal = await nameChar.readValue();
            const decoded = new TextDecoder().decode(nameVal).trim();
            if (decoded) resolvedName = decoded;
          } catch {
            // Keep default label
          }
        }

        setDeviceId(device.id);
        setDeviceName(resolvedName);
        setIsConnected(true);
        setConnectionStep('GATT linked — reading services...');

        // Try reading standard Battery Level (0x180F / 0x2A19) if exposed
        try {
          const batSvc = await server.getPrimaryService('battery_service');
          const batChar = await batSvc.getCharacteristic('battery_level');
          const batVal = await batChar.readValue();
          setBatteryPct(batVal.getUint8(0));
        } catch {
          setBatteryPct(null);
        }

        // Discover primary services & subscribe to telemetry characteristic
        let chosenChar: WebBluetoothRemoteGATTCharacteristic | null = null;
        let chosenSvcUuid: string | null = null;
        let subscribedMode: 'notify' | 'read' | null = null;
        const foundServiceUuids: string[] = [];

        const tryStartNotify = async (
          char: WebBluetoothRemoteGATTCharacteristic,
          svcUuid: string
        ): Promise<boolean> => {
          try {
            char.addEventListener(
              'characteristicvaluechanged',
              handleCharacteristicChanged
            );
            await char.startNotifications();
            charRef.current = char;
            setActiveServiceUuid(svcUuid);
            setActiveCharUuid(char.uuid);
            return true;
          } catch {
            char.removeEventListener(
              'characteristicvaluechanged',
              handleCharacteristicChanged
            );
            return false;
          }
        };

        if (customService && customChar) {
          try {
            const svc = await server.getPrimaryService(customService);
            foundServiceUuids.push(svc.uuid);
            const char = await svc.getCharacteristic(customChar);
            if (char.properties.notify || char.properties.indicate) {
              const ok = await tryStartNotify(char, svc.uuid);
              if (ok) {
                chosenChar = char;
                chosenSvcUuid = svc.uuid;
                subscribedMode = 'notify';
              }
            }
            if (!subscribedMode && char.properties.read) {
              charRef.current = char;
              chosenChar = char;
              chosenSvcUuid = svc.uuid;
              setActiveServiceUuid(svc.uuid);
              setActiveCharUuid(char.uuid);
              subscribedMode = 'read';
            }
          } catch {
            // Fall through to general service scan
          }
        }

        if (!subscribedMode) {
          try {
            const services = await server.getPrimaryServices();
            for (const svc of services) {
              foundServiceUuids.push(svc.uuid);
            }

            // Pass 1: try notify/indicate characteristics across non-standard services
            for (const svc of services) {
              const lowerUuid = svc.uuid.toLowerCase();
              if (
                lowerUuid.includes('1800') ||
                lowerUuid.includes('1801') ||
                lowerUuid.includes('180f') ||
                lowerUuid.includes('180a')
              ) {
                continue;
              }
              try {
                const chars = await svc.getCharacteristics();
                for (const c of chars) {
                  if (c.properties.notify || c.properties.indicate) {
                    const ok = await tryStartNotify(c, svc.uuid);
                    if (ok) {
                      chosenChar = c;
                      chosenSvcUuid = svc.uuid;
                      subscribedMode = 'notify';
                      break;
                    }
                  }
                }
              } catch {
                // Skip inaccessible service
              }
              if (subscribedMode) break;
            }

            // Pass 2: fallback to readable characteristic polling if notify wasn't supported
            if (!subscribedMode) {
              for (const svc of services) {
                const lowerUuid = svc.uuid.toLowerCase();
                if (
                  lowerUuid.includes('1800') ||
                  lowerUuid.includes('1801') ||
                  lowerUuid.includes('180f') ||
                  lowerUuid.includes('180a')
                ) {
                  continue;
                }
                try {
                  const chars = await svc.getCharacteristics();
                  const readChar = chars.find((c) => c.properties.read);
                  if (readChar) {
                    charRef.current = readChar;
                    chosenChar = readChar;
                    chosenSvcUuid = svc.uuid;
                    setActiveServiceUuid(svc.uuid);
                    setActiveCharUuid(readChar.uuid);
                    subscribedMode = 'read';
                    break;
                  }
                } catch {
                  // Skip
                }
              }
            }
          } catch {
            // No optionalServices exposed by this device
          }
        }

        setDiscoveredServices(foundServiceUuids);

        if (subscribedMode === 'read' && chosenChar) {
          const readTarget = chosenChar;
          clearPollTimer();
          pollTimerRef.current = window.setInterval(() => {
            if (!deviceRef.current?.gatt?.connected) return;
            readTarget
              .readValue()
              .then((val) => {
                setTelemetry((prev) => parseTelemetryDataView(val, prev));
              })
              .catch(() => {});
          }, 150);
          setConnectionStep(`Connected (${chosenSvcUuid}) — polling readable characteristic`);
        } else if (subscribedMode === 'notify') {
          setConnectionStep(`Connected & streaming (${chosenSvcUuid})`);
        } else {
          setConnectionStep(
            foundServiceUuids.length === 0
              ? 'GATT connected, but custom Service UUID was not allowed — enter Service UUID in Configure GATT UUIDs'
              : 'GATT connected — no Notify/Read telemetry characteristic found'
          );
        }

        setTelemetry({
          rawPitch: 0,
          rawRoll: 0,
          motorRpmK: 0,
          vibrationRms: 0,
          packetCount: 0,
          lastUpdatedAt: null,
          rawPreview: '',
        });

        setIsConnecting(false);
        return true;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Bluetooth connection cancelled or failed.';
        const lower = msg.toLowerCase();
        if (lower.includes('permissions policy') || lower.includes('disallowed')) {
          setIsPolicyBlocked(true);
          setError(
            'Bluetooth is blocked inside this embedded preview iframe by browser Permissions Policy. Open this app directly in a full Chrome tab or your deployed Firebase/Android app.'
          );
        } else if (lower.includes('cancelled') || lower.includes('canceled')) {
          setError('Bluetooth device selection was cancelled.');
        } else {
          setError(msg);
        }
        setConnectionStep('Connection failed');
        setIsConnecting(false);
        setIsConnected(false);
        return false;
      }
    },
    [
      clearPollTimer,
      disconnect,
      handleCharacteristicChanged,
      handleDisconnectEvent,
      isSupported,
    ]
  );

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isSupported,
    isEmbeddedFrame,
    isPolicyBlocked,
    isConnecting,
    isConnected,
    connectionStep,
    deviceId,
    deviceName,
    batteryPct,
    activeServiceUuid,
    activeCharUuid,
    discoveredServices,
    error,
    telemetry,
    connect,
    disconnect,
  };
}
