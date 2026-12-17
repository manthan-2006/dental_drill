export interface WebBluetoothRemoteGATTCharacteristic extends EventTarget {
  uuid: string;
  properties: {
    broadcast: boolean;
    read: boolean;
    writeWithoutResponse: boolean;
    write: boolean;
    notify: boolean;
    indicate: boolean;
  };
  value?: DataView;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
  stopNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
}

export interface WebBluetoothRemoteGATTService {
  uuid: string;
  getCharacteristic(characteristic: string | number): Promise<WebBluetoothRemoteGATTCharacteristic>;
  getCharacteristics(): Promise<WebBluetoothRemoteGATTCharacteristic[]>;
}

export interface WebBluetoothRemoteGATTServer {
  connected: boolean;
  connect(): Promise<WebBluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryService(service: string | number): Promise<WebBluetoothRemoteGATTService>;
  getPrimaryServices(): Promise<WebBluetoothRemoteGATTService[]>;
}

export interface WebBluetoothDevice extends EventTarget {
  id: string;
  name?: string;
  gatt?: WebBluetoothRemoteGATTServer;
}

export interface WebBluetoothRequestDeviceOptions {
  filters?: Array<{
    services?: Array<string | number>;
    name?: string;
    namePrefix?: string;
  }>;
  optionalServices?: Array<string | number>;
  acceptAllDevices?: boolean;
}

export interface WebBluetoothNavigator {
  requestDevice(options: WebBluetoothRequestDeviceOptions): Promise<WebBluetoothDevice>;
  getAvailability?(): Promise<boolean>;
}

declare global {
  interface Navigator {
    bluetooth?: WebBluetoothNavigator;
  }
}
