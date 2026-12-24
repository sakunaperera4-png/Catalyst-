import { useCallback, useEffect, useRef, useState } from 'react';

export interface NetworkTelemetry {
  online: boolean;
  wifiEnabled: boolean;
  networkName: string;
  effectiveType: string;
  downlinkMbps: number | null;
  rttMs: number | null;
  measuredRttMs: number | null;
  signalBars: 0 | 1 | 2 | 3 | 4;
  probing: boolean;
  lastCheckedAt: string | null;
}

export interface BluetoothPeripheral {
  id: string;
  name: string;
  connected: boolean;
  batteryPct: number | null;
  lastSeenAt: number;
  liveGatt: boolean;
}

interface NetworkInformationLike extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  type?: string;
}

interface BluetoothRemoteGATTCharacteristicLike {
  readValue: () => Promise<DataView>;
}

interface BluetoothRemoteGATTServiceLike {
  getCharacteristic: (uuid: string | number) => Promise<BluetoothRemoteGATTCharacteristicLike>;
}

interface BluetoothRemoteGATTServerLike {
  connected: boolean;
  connect: () => Promise<BluetoothRemoteGATTServerLike>;
  disconnect: () => void;
  getPrimaryService: (uuid: string | number) => Promise<BluetoothRemoteGATTServiceLike>;
}

interface BluetoothDeviceLike extends EventTarget {
  id: string;
  name?: string;
  gatt?: BluetoothRemoteGATTServerLike;
}

interface NavigatorWithConnectivity extends Navigator {
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<BluetoothDeviceLike>;
    getAvailability?: () => Promise<boolean>;
  };
}

const WIFI_SSID_KEY = 'catalyst_wifi_ssid_v1';
const BT_SAVED_KEY = 'catalyst_bt_peripherals_v1';

export const PRESET_WIFI_PROFILES = [
  { ssid: 'Device Network (Auto)', band: '5 GHz / Wi-Fi 6' },
  { ssid: 'Catalyst-5G', band: '5 GHz' },
  { ssid: 'Studio-Fiber-6E', band: '6 GHz' },
  { ssid: 'Campus-Secure', band: '5 GHz Enterprise' },
];

function getNetworkConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as NavigatorWithConnectivity;
  return nav.connection || nav.mozConnection || nav.webkitConnection;
}

function loadSavedSsid(): string {
  if (typeof window === 'undefined') return PRESET_WIFI_PROFILES[0].ssid;
  try {
    return window.localStorage.getItem(WIFI_SSID_KEY) || PRESET_WIFI_PROFILES[0].ssid;
  } catch {
    return PRESET_WIFI_PROFILES[0].ssid;
  }
}

function loadSavedPeripherals(): BluetoothPeripheral[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BT_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p: BluetoothPeripheral) => ({
      ...p,
      connected: false,
      liveGatt: false,
    }));
  } catch {
    return [];
  }
}

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithConnectivity;
  return Boolean(nav.bluetooth && typeof nav.bluetooth.requestDevice === 'function');
}

export function useDeviceConnectivity(options: {
  wifiOn: boolean;
  bluetoothOn: boolean;
  onChangeWifiOn: (next: boolean) => void;
  onChangeBluetoothOn: (next: boolean) => void;
  onShowToast?: (msg: string, title?: string) => void;
}) {
  const { wifiOn, bluetoothOn, onChangeWifiOn, onChangeBluetoothOn, onShowToast } = options;

  const [networkName, setNetworkName] = useState<string>(() => loadSavedSsid());
  const [measuredRttMs, setMeasuredRttMs] = useState<number | null>(null);
  const [probing, setProbing] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [browserNet, setBrowserNet] = useState(() => {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const conn = getNetworkConnection();
    return {
      online,
      effectiveType: conn?.effectiveType || (online ? '4g' : 'offline'),
      downlinkMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
      rttMs: typeof conn?.rtt === 'number' ? conn.rtt : null,
    };
  });

  const [bluetoothDevices, setBluetoothDevices] = useState<BluetoothPeripheral[]>(() =>
    loadSavedPeripherals()
  );
  const [bluetoothBusy, setBluetoothBusy] = useState(false);
  const [bluetoothStatusNote, setBluetoothStatusNote] = useState<string | null>(null);
  const btDeviceMapRef = useRef<Map<string, BluetoothDeviceLike>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(WIFI_SSID_KEY, networkName);
    } catch {
      // ignore
    }
  }, [networkName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BT_SAVED_KEY, JSON.stringify(bluetoothDevices));
    } catch {
      // ignore
    }
  }, [bluetoothDevices]);

  const syncNetworkState = useCallback(() => {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const conn = getNetworkConnection();
    setBrowserNet({
      online,
      effectiveType: conn?.effectiveType || (online ? '4g' : 'offline'),
      downlinkMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
      rttMs: typeof conn?.rtt === 'number' ? conn.rtt : null,
    });
  }, []);

  useEffect(() => {
    syncNetworkState();
    const conn = getNetworkConnection();
    window.addEventListener('online', syncNetworkState);
    window.addEventListener('offline', syncNetworkState);
    conn?.addEventListener?.('change', syncNetworkState);
    return () => {
      window.removeEventListener('online', syncNetworkState);
      window.removeEventListener('offline', syncNetworkState);
      conn?.removeEventListener?.('change', syncNetworkState);
    };
  }, [syncNetworkState]);

  const refreshNetwork = useCallback(async () => {
    setProbing(true);
    syncNetworkState();
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const resp = await fetch(`/manifest.json?ping=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (resp.ok) {
        const elapsed = Math.max(
          1,
          Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started)
        );
        setMeasuredRttMs(elapsed);
      }
    } catch {
      setMeasuredRttMs(null);
    } finally {
      setLastCheckedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setProbing(false);
    }
  }, [syncNetworkState]);

  useEffect(() => {
    if (wifiOn && browserNet.online) {
      void refreshNetwork();
    }
  }, [wifiOn, browserNet.online, refreshNetwork]);

  const selectWifiProfile = useCallback(
    (ssid: string) => {
      setNetworkName(ssid);
      if (!wifiOn) onChangeWifiOn(true);
      onShowToast?.(`Connected Wi-Fi profile: ${ssid}`, 'Wi-Fi');
      void refreshNetwork();
    },
    [wifiOn, onChangeWifiOn, onShowToast, refreshNetwork]
  );

  const toggleWifi = useCallback(() => {
    const next = !wifiOn;
    onChangeWifiOn(next);
    if (next) {
      void refreshNetwork();
    }
    onShowToast?.(next ? `Wi-Fi enabled (${networkName})` : 'Wi-Fi turned off', 'Wi-Fi');
  }, [wifiOn, networkName, onChangeWifiOn, onShowToast, refreshNetwork]);

  const attachBluetoothListeners = useCallback((device: BluetoothDeviceLike) => {
    const onDisconnected = () => {
      setBluetoothDevices((prev) =>
        prev.map((d) => (d.id === device.id ? { ...d, connected: false, liveGatt: false } : d))
      );
    };
    device.addEventListener?.('gattserverdisconnected', onDisconnected);
  }, []);

  const connectGattDevice = useCallback(
    async (device: BluetoothDeviceLike): Promise<number | null> => {
      if (!device.gatt) return null;
      const server = await device.gatt.connect();
      let batteryPct: number | null = null;
      try {
        const batService = await server.getPrimaryService('battery_service');
        const batChar = await batService.getCharacteristic('battery_level');
        const val = await batChar.readValue();
        batteryPct = val.getUint8(0);
      } catch {
        // Not all Bluetooth devices expose Battery Service 0x180F
      }
      return batteryPct;
    },
    []
  );

  const pairBluetoothDevice = useCallback(async () => {
    if (!bluetoothOn) {
      onChangeBluetoothOn(true);
    }
    if (!isWebBluetoothSupported()) {
      const msg =
        'Web Bluetooth hardware picker is unavailable in this embedded preview context. Open in Chrome desktop/Android HTTPS to pair nearby hardware.';
      setBluetoothStatusNote(msg);
      onShowToast?.(msg, 'Bluetooth');
      return;
    }

    setBluetoothBusy(true);
    setBluetoothStatusNote('Scanning for nearby Bluetooth devices...');
    try {
      const nav = navigator as NavigatorWithConnectivity;
      const device = await nav.bluetooth!.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service', 'device_information'],
      });
      btDeviceMapRef.current.set(device.id, device);
      attachBluetoothListeners(device);

      let batteryPct: number | null = null;
      let gattConnected = false;
      try {
        batteryPct = await connectGattDevice(device);
        gattConnected = Boolean(device.gatt?.connected);
      } catch {
        gattConnected = false;
      }

      const label = device.name?.trim() || `Bluetooth Device (${device.id.slice(0, 6)})`;
      const entry: BluetoothPeripheral = {
        id: device.id,
        name: label,
        connected: true,
        batteryPct,
        lastSeenAt: Date.now(),
        liveGatt: gattConnected,
      };
      setBluetoothDevices((prev) => [entry, ...prev.filter((d) => d.id !== device.id)]);
      const status = gattConnected
        ? `Connected to ${label}${batteryPct !== null ? ` · ${batteryPct}% battery` : ''}`
        : `Paired ${label}`;
      setBluetoothStatusNote(status);
      onShowToast?.(status, 'Bluetooth');
    } catch (err) {
      const errObj = err as { name?: string; message?: string };
      if (errObj?.name === 'NotFoundError') {
        setBluetoothStatusNote('Pairing cancelled or no device selected.');
      } else {
        const msg = errObj?.message || 'Bluetooth access requires Chrome user gesture over HTTPS.';
        setBluetoothStatusNote(msg);
        onShowToast?.(msg, 'Bluetooth');
      }
    } finally {
      setBluetoothBusy(false);
    }
  }, [attachBluetoothListeners, bluetoothOn, connectGattDevice, onChangeBluetoothOn, onShowToast]);

  const togglePeripheralConnection = useCallback(
    async (id: string) => {
      const target = bluetoothDevices.find((d) => d.id === id);
      if (!target) return;
      const liveDev = btDeviceMapRef.current.get(id);

      if (target.connected) {
        try {
          if (liveDev?.gatt?.connected) liveDev.gatt.disconnect();
        } catch {
          // ignore
        }
        setBluetoothDevices((prev) =>
          prev.map((d) => (d.id === id ? { ...d, connected: false, liveGatt: false } : d))
        );
        onShowToast?.(`Disconnected ${target.name}`, 'Bluetooth');
        return;
      }

      if (!bluetoothOn) onChangeBluetoothOn(true);
      if (liveDev?.gatt) {
        setBluetoothBusy(true);
        try {
          const batteryPct = await connectGattDevice(liveDev);
          setBluetoothDevices((prev) =>
            prev.map((d) =>
              d.id === id
                ? {
                    ...d,
                    connected: true,
                    liveGatt: true,
                    batteryPct: batteryPct ?? d.batteryPct,
                    lastSeenAt: Date.now(),
                  }
                : d
            )
          );
          onShowToast?.(`Reconnected ${target.name}`, 'Bluetooth');
          return;
        } catch {
          // fallback to re-pair prompt
        } finally {
          setBluetoothBusy(false);
        }
      }

      void pairBluetoothDevice();
    },
    [
      bluetoothDevices,
      bluetoothOn,
      connectGattDevice,
      onChangeBluetoothOn,
      onShowToast,
      pairBluetoothDevice,
    ]
  );

  const removeBluetoothDevice = useCallback((id: string) => {
    const liveDev = btDeviceMapRef.current.get(id);
    try {
      if (liveDev?.gatt?.connected) liveDev.gatt.disconnect();
    } catch {
      // ignore
    }
    btDeviceMapRef.current.delete(id);
    setBluetoothDevices((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const toggleBluetooth = useCallback(() => {
    const next = !bluetoothOn;
    onChangeBluetoothOn(next);
    if (!next) {
      btDeviceMapRef.current.forEach((dev) => {
        try {
          if (dev.gatt?.connected) dev.gatt.disconnect();
        } catch {
          // ignore
        }
      });
      setBluetoothDevices((prev) => prev.map((d) => ({ ...d, connected: false, liveGatt: false })));
    }
    onShowToast?.(next ? 'Bluetooth radio enabled' : 'Bluetooth turned off', 'Bluetooth');
  }, [bluetoothOn, onChangeBluetoothOn, onShowToast]);

  const signalBars: 0 | 1 | 2 | 3 | 4 =
    !wifiOn || !browserNet.online
      ? 0
      : browserNet.effectiveType === '4g'
      ? 4
      : browserNet.effectiveType === '3g'
      ? 3
      : browserNet.effectiveType === '2g'
      ? 2
      : 1;

  const network: NetworkTelemetry = {
    online: browserNet.online,
    wifiEnabled: wifiOn,
    networkName,
    effectiveType: browserNet.effectiveType,
    downlinkMbps: browserNet.downlinkMbps,
    rttMs: browserNet.rttMs,
    measuredRttMs,
    signalBars,
    probing,
    lastCheckedAt,
  };

  return {
    network,
    wifiProfiles: PRESET_WIFI_PROFILES,
    selectWifiProfile,
    toggleWifi,
    refreshNetwork,
    bluetoothSupported: isWebBluetoothSupported(),
    bluetoothDevices,
    bluetoothBusy,
    bluetoothStatusNote,
    toggleBluetooth,
    pairBluetoothDevice,
    togglePeripheralConnection,
    removeBluetoothDevice,
  };
}
