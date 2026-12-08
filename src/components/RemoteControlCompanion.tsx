import React, { useState } from 'react';
import { 
  Radio, 
  Tv, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Power, 
  ChevronUp, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  Home, 
  ArrowLeft, 
  Copy, 
  Check, 
  Terminal, 
  Sliders, 
  Sparkles, 
  Send 
} from 'lucide-react';
import { Channel, DeviceState, ApiCommandLog } from '../types';

interface RemoteControlCompanionProps {
  devices: DeviceState[];
  selectedDevice: DeviceState;
  onSelectTargetDevice: (device: DeviceState) => void;
  channels: Channel[];
  onCommandStreamChannel: (targetDevice: string, channel: Channel) => Promise<void>;
  onCommandCustomStream: (targetDevice: string, streamUrl: string) => Promise<void>;
  onCommandPlayback: (targetDevice: string, action: string, volume?: number) => Promise<void>;
  onCommandNavigation: (targetDevice: string, key: string) => Promise<void>;
  commandLogs: ApiCommandLog[];
}

export const RemoteControlCompanion: React.FC<RemoteControlCompanionProps> = ({
  devices,
  selectedDevice,
  onSelectTargetDevice,
  channels,
  onCommandStreamChannel,
  onCommandCustomStream,
  onCommandPlayback,
  onCommandNavigation,
  commandLogs,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [customStreamInput, setCustomStreamInput] = useState<string>('');
  const [lastExecutedCurl, setLastExecutedCurl] = useState<string>(
    `curl -X POST /api/control/channel -H "Content-Type: application/json" -d '{"targetDevice": "${selectedDevice.friendlyName}", "channelNumber": 101}'`
  );
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'channels' | 'keypad' | 'logs'>('channels');

  const categories = ['All', 'News', 'Sports', 'Movies', 'Science', 'Music', 'Kids'];

  const filteredChannels = selectedCategory === 'All'
    ? channels
    : channels.filter((c) => c.category === selectedCategory);

  const handleTuneChannel = async (channel: Channel) => {
    const curl = `curl -X POST /api/control/channel \\\n  -H "Content-Type: application/json" \\\n  -d '{"targetDevice": "${selectedDevice.friendlyName}", "channelId": "${channel.id}", "channelNumber": ${channel.number}}'`;
    setLastExecutedCurl(curl);
    await onCommandStreamChannel(selectedDevice.friendlyName, channel);
  };

  const handleSendCustomStream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStreamInput.trim()) return;
    const curl = `curl -X POST /api/control/channel \\\n  -H "Content-Type: application/json" \\\n  -d '{"targetDevice": "${selectedDevice.friendlyName}", "streamUrl": "${customStreamInput.trim()}"}'`;
    setLastExecutedCurl(curl);
    await onCommandCustomStream(selectedDevice.friendlyName, customStreamInput.trim());
    setCustomStreamInput('');
  };

  const handleKeyClick = async (key: string) => {
    const curl = `curl -X POST /api/control/navigation \\\n  -H "Content-Type: application/json" \\\n  -d '{"targetDevice": "${selectedDevice.friendlyName}", "key": "${key}"}'`;
    setLastExecutedCurl(curl);
    await onCommandNavigation(selectedDevice.friendlyName, key);
  };

  const handlePlaybackAction = async (action: string, volume?: number) => {
    const curl = `curl -X POST /api/control/playback \\\n  -H "Content-Type: application/json" \\\n  -d '{"targetDevice": "${selectedDevice.friendlyName}", "action": "${action}"${volume !== undefined ? `, "volume": ${volume}` : ''}}'`;
    setLastExecutedCurl(curl);
    await onCommandPlayback(selectedDevice.friendlyName, action, volume);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="flex-1 bg-slate-950 flex flex-col overflow-hidden">
      {/* Top Controller Header */}
      <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/70 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <h2 className="text-lg font-bold text-white tracking-tight">
              AerioTV Remote Controller Companion
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Control playback & choose channels on any friendly-named AerioTV instance via REST API
          </p>
        </div>

        {/* Target Instance Picker (By Friendly Name) */}
        <div className="flex items-center gap-3 bg-slate-950/80 p-2 rounded-2xl border border-slate-800">
          <label htmlFor="targetDeviceSelect" className="text-xs text-slate-400 font-medium pl-2 flex items-center gap-1.5">
            <Tv className="w-3.5 h-3.5 text-sky-400" />
            Target Device:
          </label>
          <div className="flex gap-1.5">
            {devices.map((dev) => {
              const isSelected = dev.friendlyName.toLowerCase() === selectedDevice.friendlyName.toLowerCase();
              return (
                <button
                  key={dev.id}
                  onClick={() => onSelectTargetDevice(dev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-sky-600 text-white shadow-lg shadow-sky-900/50'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${dev.status === 'streaming' ? 'bg-emerald-400' : 'bg-slate-400'}`}></span>
                  <span>{dev.friendlyName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Studio Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Side: Channel Chooser & Custom Stream Injection */}
        <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-5 border-r border-slate-800/80">
          {/* Active Target Device Status Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-950/60 to-slate-900/90 border border-sky-800/40 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-600/20 border border-sky-500/40 flex items-center justify-center text-2xl">
                {selectedDevice.currentChannel?.logo || '📺'}
              </div>
              <div>
                <div className="text-xs text-sky-400 font-mono flex items-center gap-1.5">
                  <span>CONTROLLING INSTANCE:</span>
                  <span className="font-bold text-white uppercase">{selectedDevice.friendlyName}</span>
                </div>
                <div className="text-sm font-bold text-white">
                  Currently Streaming: Ch {selectedDevice.currentChannel?.number} · {selectedDevice.currentChannel?.name}
                </div>
                <div className="text-xs text-slate-400">
                  {selectedDevice.currentProgram?.title || 'Live Stream Active'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePlaybackAction(selectedDevice.playbackState === 'playing' ? 'pause' : 'play')}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                {selectedDevice.playbackState === 'playing' ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                onClick={() => handlePlaybackAction(selectedDevice.isMuted ? 'unmute' : 'mute')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                title={selectedDevice.isMuted ? 'Unmute' : 'Mute'}
              >
                {selectedDevice.isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Sub-view switcher */}
          <div className="flex items-center justify-between">
            <div className="flex gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('channels')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'channels' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Channel Directory
              </button>
              <button
                onClick={() => setActiveTab('keypad')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'keypad' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Virtual D-Pad Keypad
              </button>
              <button
                onClick={() => setActiveTab('logs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'logs' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                API Command History ({commandLogs.length})
              </button>
            </div>

            {/* Custom Direct Stream Injection */}
            <form onSubmit={handleSendCustomStream} className="flex gap-1.5">
              <input
                type="text"
                placeholder="Stream direct URL (HLS / MP4)..."
                value={customStreamInput}
                onChange={(e) => setCustomStreamInput(e.target.value)}
                className="w-56 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={!customStreamInput.trim()}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <Send className="w-3 h-3" />
                <span>Stream</span>
              </button>
            </form>
          </div>

          {activeTab === 'channels' && (
            <div className="space-y-4">
              {/* Category Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-slate-200 text-slate-950 font-semibold'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Channels Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredChannels.map((ch) => {
                  const isCurrent = selectedDevice.currentChannel?.id === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                        isCurrent
                          ? 'bg-sky-950/40 border-sky-500/80 shadow-lg shadow-sky-950/40'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl shrink-0">
                          {ch.logo}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-sky-400">
                              CH {ch.number}
                            </span>
                            <span className="text-[10px] text-slate-400 px-1.5 py-0.2 bg-slate-800 rounded">
                              {ch.category}
                            </span>
                          </div>
                          <h4 className="font-bold text-white text-sm truncate mt-0.5">{ch.name}</h4>
                          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                            {ch.epg[0]?.title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                        <div className="text-[11px] font-mono text-slate-500">
                          {ch.resolution} · {ch.codec}
                        </div>
                        <button
                          onClick={() => handleTuneChannel(ch)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                            isCurrent
                              ? 'bg-emerald-600 text-white'
                              : 'bg-sky-600 hover:bg-sky-500 text-white'
                          }`}
                        >
                          <Radio className="w-3 h-3" />
                          <span>{isCurrent ? 'Now Playing' : `Stream to ${selectedDevice.friendlyName}`}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'keypad' && (
            <div className="flex flex-col items-center justify-center py-6">
              <div className="w-64 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-6">
                <div className="text-xs font-semibold text-slate-400">
                  Target: <span className="text-white">{selectedDevice.friendlyName}</span>
                </div>

                {/* D-Pad */}
                <div className="relative w-44 h-44 bg-slate-950 rounded-full border border-slate-800 flex items-center justify-center shadow-inner">
                  {/* Up */}
                  <button
                    onClick={() => handleKeyClick('up')}
                    className="absolute top-2 w-12 h-10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-t-xl transition-colors"
                  >
                    <ChevronUp className="w-6 h-6" />
                  </button>

                  {/* Down */}
                  <button
                    onClick={() => handleKeyClick('down')}
                    className="absolute bottom-2 w-12 h-10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-b-xl transition-colors"
                  >
                    <ChevronDown className="w-6 h-6" />
                  </button>

                  {/* Left */}
                  <button
                    onClick={() => handleKeyClick('left')}
                    className="absolute left-2 w-10 h-12 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-l-xl transition-colors"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>

                  {/* Right */}
                  <button
                    onClick={() => handleKeyClick('right')}
                    className="absolute right-2 w-10 h-12 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-r-xl transition-colors"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>

                  {/* Center OK */}
                  <button
                    onClick={() => handleKeyClick('select')}
                    className="w-16 h-16 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-lg transition-transform active:scale-95 flex items-center justify-center"
                  >
                    SELECT
                  </button>
                </div>

                {/* Back / Home / Guide buttons */}
                <div className="grid grid-cols-3 gap-2 w-full">
                  <button
                    onClick={() => handleKeyClick('back')}
                    className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex flex-col items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    onClick={() => handleKeyClick('home')}
                    className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex flex-col items-center gap-1 transition-colors"
                  >
                    <Home className="w-4 h-4" />
                    <span>Home</span>
                  </button>
                  <button
                    onClick={() => handleKeyClick('guide')}
                    className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex flex-col items-center gap-1 transition-colors"
                  >
                    <Tv className="w-4 h-4" />
                    <span>Guide</span>
                  </button>
                </div>

                {/* Volume & Channel rockers */}
                <div className="flex justify-between w-full pt-2 border-t border-slate-800">
                  <div className="flex flex-col items-center bg-slate-950 p-2 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase font-bold mb-1">VOL</span>
                    <button
                      onClick={() => handlePlaybackAction('volume', Math.min(100, selectedDevice.volume + 5))}
                      className="p-2 text-slate-300 hover:text-white"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono font-bold text-white my-1">
                      {selectedDevice.volume}
                    </span>
                    <button
                      onClick={() => handlePlaybackAction('volume', Math.max(0, selectedDevice.volume - 5))}
                      className="p-2 text-slate-300 hover:text-white"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col items-center bg-slate-950 p-2 rounded-2xl border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase font-bold mb-1">CH</span>
                    <button
                      onClick={() => handlePlaybackAction('channel_up')}
                      className="p-2 text-slate-300 hover:text-white"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono font-bold text-sky-400 my-1">
                      {selectedDevice.currentChannel?.number}
                    </span>
                    <button
                      onClick={() => handlePlaybackAction('channel_down')}
                      className="p-2 text-slate-300 hover:text-white"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400 mb-2">
                Real-time API Commands received by AerioTV Server:
              </div>
              {commandLogs.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                  No remote commands logged yet. Switch a channel or press a remote key to see live logs!
                </div>
              ) : (
                <div className="space-y-1.5 font-mono text-xs">
                  {commandLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${log.method === 'POST' ? 'bg-sky-950 text-sky-400' : 'bg-slate-800 text-slate-300'}`}>
                            {log.method}
                          </span>
                          <span className="text-slate-300 font-semibold">{log.endpoint}</span>
                          <span className="text-slate-500">[{log.targetDevice}]</span>
                        </div>
                        <div className="text-slate-400 text-[11px] mt-1">
                          {log.responseMessage}
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0">{log.timestamp}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Live cURL Command Generator & API Inspector */}
        <div className="w-full lg:w-96 bg-slate-900/60 p-6 flex flex-col justify-between border-t lg:border-t-0 border-slate-800">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span>Live Remote API Command</span>
              </div>
              <button
                onClick={() => copyToClipboard(lastExecutedCurl)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
              >
                {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCurl ? 'Copied' : 'Copy cURL'}</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 font-mono text-xs text-sky-300 border border-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {lastExecutedCurl}
            </div>

            <div className="space-y-2 text-xs text-slate-400">
              <div className="font-semibold text-slate-300">How Controlling Apps Connect:</div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                <li>Discover devices via <code className="text-sky-300 font-mono">GET /api/devices</code></li>
                <li>Filter by friendly name: <strong className="text-white">"{selectedDevice.friendlyName}"</strong></li>
                <li>Send channel switch: <code className="text-sky-300 font-mono">POST /api/control/channel</code></li>
                <li>Listen to state changes in real time via Server-Sent Events (<code className="text-sky-300 font-mono">/api/control/events</code>)</li>
              </ol>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800/80">
            <div className="p-3 rounded-xl bg-sky-950/30 border border-sky-800/40 text-xs text-slate-300 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Compatible with Home Assistant, Stream Deck, Android TV remotes, and iOS Shortcuts.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
