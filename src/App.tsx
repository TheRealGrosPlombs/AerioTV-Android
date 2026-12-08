import React, { useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_CHANNELS } from './data/channels';
import { Channel, DeviceState, ApiCommandLog } from './types';
import { NavigationRail } from './components/NavigationRail';
import { VideoPlayer } from './components/VideoPlayer';
import { EpgGuide } from './components/EpgGuide';
import { Multiview } from './components/Multiview';
import { SettingsModal } from './components/SettingsModal';
import { RemoteControlCompanion } from './components/RemoteControlCompanion';
import { ApiDocsModal } from './components/ApiDocsModal';
import { Settings, Tv, Radio, Sparkles, Volume2, VolumeX } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'live' | 'guide' | 'multiview' | 'remote' | 'docs'>('live');
  const [channels, setChannels] = useState<Channel[]>(INITIAL_CHANNELS);
  const [currentChannel, setCurrentChannel] = useState<Channel>(INITIAL_CHANNELS[0]);
  const [playbackState, setPlaybackState] = useState<'playing' | 'paused' | 'stopped'>('playing');
  const [volume, setVolume] = useState<number>(75);
  const [isMuted, setIsMuted] = useState<boolean>(true); // Start muted for browser autoplay policy
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [remoteCommandNotice, setRemoteCommandNotice] = useState<string | null>(null);
  const [commandLogs, setCommandLogs] = useState<ApiCommandLog[]>([]);

  // Default device state
  const [device, setDevice] = useState<DeviceState>({
    id: 'aerio-tv-primary',
    friendlyName: 'Living Room TV',
    model: 'AerioTV Android TV / Leanback Edition',
    ipAddress: '192.168.1.145',
    port: 3000,
    status: 'streaming',
    currentChannelId: INITIAL_CHANNELS[0].id,
    currentChannel: INITIAL_CHANNELS[0],
    currentProgram: INITIAL_CHANNELS[0].epg[0],
    playbackState: 'playing',
    volume: 75,
    isMuted: true,
    activePlaylistName: 'Dispatcharr Primary Live M3U',
    registeredAt: Date.now(),
    lastHeartbeat: Date.now(),
  });

  const [allDevices, setAllDevices] = useState<DeviceState[]>([device]);
  const [selectedTargetDevice, setSelectedTargetDevice] = useState<DeviceState>(device);

  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = useCallback((msg: string) => {
    setRemoteCommandNotice(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setRemoteCommandNotice(null);
    }, 4500);
  }, []);

  // Fetch initial device & channels
  const refreshAllDevices = useCallback(async () => {
    try {
      const res = await fetch('/api/devices');
      if (res.ok) {
        const data = await res.json();
        if (data.devices) {
          setAllDevices(data.devices);
          const found = data.devices.find((d: DeviceState) => d.id === 'aerio-tv-primary');
          if (found) {
            setDevice((prev) => ({ ...prev, ...found }));
            setSelectedTargetDevice((prev) => (prev.id === found.id ? found : prev));
          }
        }
      }
    } catch {
      // In standalone client preview without backend, fallback to state
    }
  }, []);

  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const res = await fetch('/api/channels');
        if (res.ok) {
          const data = await res.json();
          if (data.channels && data.channels.length > 0) {
            setChannels(data.channels);
          }
        }
      } catch {
        // Fallback to INITIAL_CHANNELS
      }
    };

    fetchChannels();
    refreshAllDevices();
  }, [refreshAllDevices]);

  // Connect to SSE for real-time remote commands
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/control/events');

      eventSource.addEventListener('initial_state', (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.devices) setAllDevices(payload.devices);
          if (payload.primary) {
            setDevice(payload.primary);
            if (payload.primary.friendlyName) {
              setDevice((prev) => ({ ...prev, friendlyName: payload.primary.friendlyName }));
            }
          }
        } catch {}
      });

      eventSource.addEventListener('channel_changed', (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.channel) {
            // Check if this applies to current device
            if (!payload.deviceId || payload.deviceId === 'aerio-tv-primary') {
              setCurrentChannel(payload.channel);
              setPlaybackState('playing');
              showToast(`Remote API tuned to Ch ${payload.channel.number}: ${payload.channel.name}`);
            }
          }
          refreshAllDevices();
        } catch {}
      });

      eventSource.addEventListener('device_updated', (e: MessageEvent) => {
        try {
          const updatedDev: DeviceState = JSON.parse(e.data);
          if (updatedDev.id === 'aerio-tv-primary') {
            setDevice(updatedDev);
            if (updatedDev.currentChannel) {
              setCurrentChannel(updatedDev.currentChannel);
            }
            if (updatedDev.playbackState) {
              setPlaybackState(updatedDev.playbackState);
            }
            if (typeof updatedDev.volume === 'number') {
              setVolume(updatedDev.volume);
            }
            if (typeof updatedDev.isMuted === 'boolean') {
              setIsMuted(updatedDev.isMuted);
            }
          }
          setAllDevices((prev) =>
            prev.map((d) => (d.id === updatedDev.id ? updatedDev : d))
          );
        } catch {}
      });

      eventSource.addEventListener('remote_key', (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.key === 'guide') {
            setCurrentTab('guide');
            showToast(`Remote Key: Opened Guide`);
          } else if (payload.key === 'settings') {
            setIsSettingsOpen(true);
            showToast(`Remote Key: Opened Settings`);
          } else if (payload.key === 'home') {
            setCurrentTab('live');
            showToast(`Remote Key: Home Screen`);
          } else {
            showToast(`Remote D-Pad Button: [${payload.key?.toUpperCase()}]`);
          }
        } catch {}
      });

      eventSource.addEventListener('command_log', (e: MessageEvent) => {
        try {
          const log: ApiCommandLog = JSON.parse(e.data);
          setCommandLogs((prev) => [log, ...prev.slice(0, 49)]);
        } catch {}
      });
    } catch {}

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [showToast, refreshAllDevices]);

  // Channel selection handler
  const handleSelectChannel = async (channel: Channel) => {
    setCurrentChannel(channel);
    setPlaybackState('playing');

    // Notify backend
    try {
      await fetch('/api/control/channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice: device.friendlyName,
          channelId: channel.id,
          channelNumber: channel.number,
        }),
      });
    } catch {}
  };

  // Playback handlers
  const handleTogglePlayback = async () => {
    const nextState = playbackState === 'playing' ? 'paused' : 'playing';
    setPlaybackState(nextState);

    try {
      await fetch('/api/control/playback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice: device.friendlyName,
          action: nextState === 'playing' ? 'play' : 'pause',
        }),
      });
    } catch {}
  };

  const handleToggleMute = async () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);

    try {
      await fetch('/api/control/playback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice: device.friendlyName,
          action: nextMute ? 'mute' : 'unmute',
        }),
      });
    } catch {}
  };

  const handleVolumeChange = async (newVol: number) => {
    setVolume(newVol);
    setIsMuted(false);

    try {
      await fetch('/api/control/playback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice: device.friendlyName,
          action: 'volume',
          volume: newVol,
        }),
      });
    } catch {}
  };

  // Update Friendly Device Name (The requested feature!)
  const handleUpdateDeviceName = async (newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;

    try {
      const res = await fetch('/api/device/name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          deviceId: device.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.device) {
          setDevice(data.device);
          setSelectedTargetDevice((prev) => (prev.id === device.id ? data.device : prev));
        }
      }
    } catch {
      // In local fallback
      setDevice((prev) => ({ ...prev, friendlyName: trimmed }));
    }

    showToast(`Device friendly name changed to "${trimmed}"`);
    refreshAllDevices();
  };

  // Remote Companion actions
  const handleCommandStreamChannel = async (targetDevice: string, ch: Channel) => {
    try {
      const res = await fetch('/api/control/channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice,
          channelId: ch.id,
          channelNumber: ch.number,
        }),
      });
      if (res.ok) {
        showToast(`Sent stream command: Ch ${ch.number} -> ${targetDevice}`);
      }
    } catch {}
    refreshAllDevices();
  };

  const handleCommandCustomStream = async (targetDevice: string, streamUrl: string) => {
    try {
      await fetch('/api/control/channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice,
          streamUrl,
        }),
      });
      showToast(`Injected custom stream to ${targetDevice}`);
    } catch {}
    refreshAllDevices();
  };

  const handleCommandPlayback = async (targetDevice: string, action: string, vol?: number) => {
    try {
      await fetch('/api/control/playback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice,
          action,
          volume: vol,
        }),
      });
    } catch {}
    refreshAllDevices();
  };

  const handleCommandNavigation = async (targetDevice: string, key: string) => {
    try {
      await fetch('/api/control/navigation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice,
          key,
        }),
      });
    } catch {}
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#090d16] text-slate-100 overflow-hidden font-sans">
      {/* Universal Top Bar Contract (§2 of frontend-design) */}
      <header className="h-14 bg-slate-950 border-b border-slate-800/80 px-6 flex items-center justify-between gap-8 shrink-0 select-none z-40">
        {/* Zone 1: Single text element wordmark */}
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <span className="text-base font-bold tracking-tight text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-sky-600 flex items-center justify-center text-xs font-black">
              A
            </span>
            AerioTV
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-xs text-sky-400 font-medium">
            {device.friendlyName}
          </span>
        </div>

        {/* Zone 2: 4-5 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-400">
          <button
            onClick={() => setCurrentTab('live')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentTab === 'live' ? 'text-sky-400 font-bold' : 'hover:text-slate-100'
            }`}
          >
            Live Player
          </button>
          <button
            onClick={() => setCurrentTab('guide')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentTab === 'guide' ? 'text-sky-400 font-bold' : 'hover:text-slate-100'
            }`}
          >
            EPG Guide
          </button>
          <button
            onClick={() => setCurrentTab('multiview')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentTab === 'multiview' ? 'text-sky-400 font-bold' : 'hover:text-slate-100'
            }`}
          >
            Multiview
          </button>
          <button
            onClick={() => setCurrentTab('remote')}
            className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
              currentTab === 'remote' ? 'text-sky-400 font-bold' : 'hover:text-slate-100'
            }`}
          >
            <Radio className="w-3 h-3 text-emerald-400" />
            <span>Remote Controller</span>
          </button>
          <button
            onClick={() => setCurrentTab('docs')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentTab === 'docs' ? 'text-sky-400 font-bold' : 'hover:text-slate-100'
            }`}
          >
            REST API & cURL
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 hover:border-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
            title="Edit friendly name & device settings"
          >
            <Settings className="w-3.5 h-3.5 text-sky-400" />
            <span>Settings: {device.friendlyName}</span>
          </button>
        </div>
      </header>

      {/* Main Body Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Android TV Navigation Rail */}
        <NavigationRail
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
          deviceFriendlyName={device.friendlyName}
          isStreaming={playbackState === 'playing'}
        />

        {/* Viewport Render based on active tab */}
        {currentTab === 'live' && (
          <VideoPlayer
            channel={currentChannel}
            currentProgram={currentChannel.epg[0]}
            deviceFriendlyName={device.friendlyName}
            playbackState={playbackState}
            volume={volume}
            isMuted={isMuted}
            channels={channels}
            onSelectChannel={handleSelectChannel}
            onTogglePlayback={handleTogglePlayback}
            onToggleMute={handleToggleMute}
            onVolumeChange={handleVolumeChange}
            remoteCommandNotice={remoteCommandNotice}
          />
        )}

        {currentTab === 'guide' && (
          <EpgGuide
            channels={channels}
            currentChannel={currentChannel}
            onSelectChannel={(ch) => {
              handleSelectChannel(ch);
              setCurrentTab('live');
            }}
            deviceFriendlyName={device.friendlyName}
          />
        )}

        {currentTab === 'multiview' && (
          <Multiview
            channels={channels}
            onSelectPrimaryChannel={(ch) => {
              handleSelectChannel(ch);
              setCurrentTab('live');
            }}
            deviceFriendlyName={device.friendlyName}
          />
        )}

        {currentTab === 'remote' && (
          <RemoteControlCompanion
            devices={allDevices}
            selectedDevice={selectedTargetDevice}
            onSelectTargetDevice={setSelectedTargetDevice}
            channels={channels}
            onCommandStreamChannel={handleCommandStreamChannel}
            onCommandCustomStream={handleCommandCustomStream}
            onCommandPlayback={handleCommandPlayback}
            onCommandNavigation={handleCommandNavigation}
            commandLogs={commandLogs}
          />
        )}

        {currentTab === 'docs' && (
          <ApiDocsModal deviceFriendlyName={device.friendlyName} />
        )}
      </div>

      {/* Settings Modal (Friendly Name Assignment) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        device={device}
        allDevices={allDevices}
        onUpdateDeviceName={handleUpdateDeviceName}
        onRefreshDevices={refreshAllDevices}
      />
    </div>
  );
}
