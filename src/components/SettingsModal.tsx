import React, { useState } from 'react';
import { 
  X, 
  Tv, 
  Wifi, 
  Radio, 
  Check, 
  Terminal, 
  Save, 
  Server, 
  Layers, 
  ShieldCheck, 
  RefreshCw,
  Download,
  Copy,
  Smartphone
} from 'lucide-react';
import { DeviceState } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  device: DeviceState;
  allDevices: DeviceState[];
  onUpdateDeviceName: (newName: string) => Promise<void>;
  onRefreshDevices: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  device,
  allDevices,
  onUpdateDeviceName,
  onRefreshDevices,
}) => {
  const [friendlyNameInput, setFriendlyNameInput] = useState<string>(device.friendlyName);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'device' | 'network' | 'sources' | 'apk'>('device');
  const [copiedCli, setCopiedCli] = useState<boolean>(false);

  if (!isOpen) return null;

  const presets = [
    'Living Room TV',
    'Bedroom TV',
    'Master Bedroom',
    'Home Theater',
    'Basement Den',
    'Kitchen TV',
    'Office Display',
    'Patio TV',
  ];

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!friendlyNameInput.trim()) return;
    setIsSaving(true);
    try {
      await onUpdateDeviceName(friendlyNameInput.trim());
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const selectPreset = (presetName: string) => {
    setFriendlyNameInput(presetName);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div 
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h2 id="settings-title" className="text-lg font-bold text-white tracking-tight">
                AerioTV Settings
              </h2>
              <p className="text-xs text-slate-400">
                Configure friendly device name & remote control API
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 px-6 bg-slate-950/40">
          <button
            onClick={() => setActiveTab('device')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'device'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Device Name & Identity
          </button>
          <button
            onClick={() => setActiveTab('network')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'network'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Remote API & Network
          </button>
          <button
            onClick={() => setActiveTab('sources')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'sources'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            IPTV Sources & M3U
          </button>
          <button
            onClick={() => setActiveTab('apk')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'apk'
                ? 'border-sky-500 text-sky-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Build Android TV APK</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'device' && (
            <div className="space-y-6">
              {/* Friendly Name Assignment Section */}
              <div className="bg-slate-950/60 border border-slate-800/90 rounded-xl p-5 space-y-4">
                <div>
                  <label htmlFor="friendlyName" className="block text-sm font-bold text-white mb-1">
                    Friendly Device Name
                  </label>
                  <p className="text-xs text-slate-400">
                    This friendly name is broadcasted over the local network and returned by the Remote API so controlling apps (like Home Assistant, companion remotes, or mobile apps) can identify and choose this specific TV to control.
                  </p>
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      id="friendlyName"
                      type="text"
                      value={friendlyNameInput}
                      onChange={(e) => setFriendlyNameInput(e.target.value)}
                      placeholder="e.g. Living Room TV, Bedroom..."
                      className="flex-1 bg-slate-900 border border-slate-700 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSaving || !friendlyNameInput.trim()}
                      className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-lg shadow-sky-950/50"
                    >
                      {isSaving ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : saveSuccess ? (
                        <Check className="w-4 h-4 text-emerald-300" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>{saveSuccess ? 'Saved!' : 'Save Name'}</span>
                    </button>
                  </div>

                  {/* Preset Quick Chips */}
                  <div>
                    <div className="text-xs font-medium text-slate-400 mb-2">
                      Suggested Room Presets:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {presets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => selectPreset(preset)}
                          className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                            friendlyNameInput === preset
                              ? 'bg-sky-950 border-sky-500 text-sky-300 font-semibold'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </form>

                {saveSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-950/80 border border-emerald-800/80 text-emerald-300 text-xs flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Device friendly name successfully updated and broadcast to all controlling apps!</span>
                  </div>
                )}
              </div>

              {/* Hardware & Instance Metadata */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/70">
                  <span className="text-slate-500 block">Device Identifier</span>
                  <span className="font-mono text-slate-200 font-semibold">{device.id}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/70">
                  <span className="text-slate-500 block">OS / Engine</span>
                  <span className="text-slate-200 font-semibold">{device.model}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/70">
                  <span className="text-slate-500 block">Network Address</span>
                  <span className="font-mono text-slate-200 font-semibold">{device.ipAddress}:{device.port}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/70">
                  <span className="text-slate-500 block">Remote Control Port</span>
                  <span className="font-mono text-emerald-400 font-semibold">Port 3000 (Active)</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'network' && (
            <div className="space-y-4">
              <div className="bg-slate-950/60 border border-slate-800/90 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm flex items-center gap-2">
                    <Radio className="w-4 h-4 text-sky-400" />
                    Remote Control REST API
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800">
                    Listening
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Controlling apps can query <code className="text-sky-300 font-mono bg-slate-900 px-1 py-0.5 rounded">GET /api/devices</code> to discover all TVs and send commands like <code className="text-sky-300 font-mono bg-slate-900 px-1 py-0.5 rounded">POST /api/control/channel</code> to switch channels.
                </p>

                <div className="p-3 rounded-lg bg-slate-900/90 font-mono text-xs text-slate-300 space-y-1 border border-slate-800">
                  <div className="text-slate-500"># Tune to channel 103 on this specific device:</div>
                  <div className="text-emerald-400 select-all">
                    curl -X POST /api/control/channel \<br />
                    &nbsp;&nbsp;-H "Content-Type: application/json" \<br />
                    &nbsp;&nbsp;-d '{`{"targetDevice": "${device.friendlyName}", "channelNumber": 103}`}'
                  </div>
                </div>
              </div>

              {/* Multi-Room Discovered Devices */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-sky-400" />
                    AerioTV Instances on Local Network ({allDevices.length})
                  </h4>
                  <button
                    onClick={onRefreshDevices}
                    className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Scan
                  </button>
                </div>

                <div className="space-y-2">
                  {allDevices.map((d) => (
                    <div
                      key={d.id}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        d.id === device.id
                          ? 'bg-sky-950/40 border-sky-500/50 text-white'
                          : 'bg-slate-950/30 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-sm">
                          {d.currentChannel?.logo || '📺'}
                        </div>
                        <div>
                          <div className="font-semibold flex items-center gap-1.5">
                            <span>{d.friendlyName}</span>
                            {d.id === device.id && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-600 text-white font-mono">
                                THIS INSTANCE
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {d.ipAddress} · Ch {d.currentChannel?.number} ({d.currentChannel?.name})
                          </div>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${d.status === 'streaming' ? 'text-emerald-400 bg-emerald-950/60' : 'text-slate-400 bg-slate-900'}`}>
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sources' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Layers className="w-4 h-4 text-sky-400" />
                  IPTV & EPG Provider Integration
                </div>
                <p className="text-slate-400 leading-relaxed">
                  AerioTV connects with Dispatcharr API, Xtream Codes XC endpoints, and remote M3U playlist feeds.
                </p>
                <div className="space-y-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-200">Dispatcharr Primary Feed</div>
                      <div className="text-[11px] text-slate-500">8 Channels · Realtime EPG Sync Active</div>
                    </div>
                    <span className="text-emerald-400 text-[11px] font-mono">Connected</span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-sky-950/30 border border-sky-800/40 text-slate-300">
                <span className="font-semibold text-sky-300">Tip: </span>
                External controlling apps can also issue direct stream URLs using the <code className="font-mono text-sky-200">streamUrl</code> parameter in the control endpoint.
              </div>
            </div>
          )}

          {activeTab === 'apk' && (
            <div className="space-y-5 text-xs">
              {/* Direct Download Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-950/80 to-slate-900 border border-sky-600/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-600 text-white font-bold">
                      MODIFIED NATIVE CODEBASE
                    </span>
                    <span className="text-slate-400">Complete Android Project</span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Download AerioTV Android Project (.ZIP)
                  </h3>
                  <p className="text-xs text-slate-300 max-w-md mt-1">
                    Includes all modified Kotlin/Compose source files, Gradle build scripts, embedded Ktor REST API, and friendly device name settings.
                  </p>
                </div>
                <a
                  href="/api/download/android-project.zip"
                  download="aeriotv-android-remote.zip"
                  className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-950/50 transition-all shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .ZIP</span>
                </a>
              </div>

              {/* Step by Step CLI Build Instructions */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-sky-400" />
                    How to Build the APK on your Command Line
                  </span>
                  <button
                    onClick={() => {
                      const cli = `unzip aeriotv-android-remote.zip -d aeriotv-android\ncd aeriotv-android\n./gradlew assembleGithubDebug\nadb install -r app/build/outputs/apk/github/debug/app-github-debug.apk`;
                      navigator.clipboard.writeText(cli);
                      setCopiedCli(true);
                      setTimeout(() => setCopiedCli(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
                  >
                    {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCli ? 'Copied' : 'Copy Commands'}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/90 font-mono text-xs text-slate-200 border border-slate-800 space-y-2 leading-relaxed">
                  <div className="text-slate-500"># 1. Unzip and enter directory:</div>
                  <div className="text-sky-300">unzip aeriotv-android-remote.zip -d aeriotv-android</div>
                  <div className="text-sky-300">cd aeriotv-android</div>
                  <div className="text-slate-500 pt-1"># 2. Build the Android TV debug APK (with GitHub/sideload flavor):</div>
                  <div className="text-emerald-400">./gradlew assembleGithubDebug</div>
                  <div className="text-slate-500 pt-1"># 3. APK is generated at:</div>
                  <div className="text-amber-300">app/build/outputs/apk/github/debug/app-github-debug.apk</div>
                  <div className="text-slate-500 pt-1"># 4. Sideload onto Android TV box via ADB (enable Network Debugging in TV Developer Options):</div>
                  <div className="text-sky-300">adb connect &lt;your-android-tv-ip&gt;:5555</div>
                  <div className="text-sky-300">adb install -r app/build/outputs/apk/github/debug/app-github-debug.apk</div>
                </div>
              </div>

              {/* Android Studio GUI Instructions */}
              <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 space-y-2">
                <div className="font-bold text-slate-200 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-sky-400" />
                  Building in Android Studio GUI
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-400 leading-relaxed pl-1">
                  <li>Open Android Studio, select <strong className="text-white">File &gt; Open...</strong>, and choose the unzipped project folder.</li>
                  <li>In the <strong className="text-white">Build Variants</strong> window (bottom left), choose <strong className="text-white">githubDebug</strong>.</li>
                  <li>Click <strong className="text-white">Build &gt; Build Bundle(s) / APK(s) &gt; Build APK(s)</strong>.</li>
                  <li>When finished, click the <strong className="text-white">locate</strong> link in the pop-up notification to get your <strong className="text-white">app-github-debug.apk</strong> file.</li>
                  <li>Copy it to a USB flash drive or use the <strong className="text-white">"Send Files to TV"</strong> app from Google Play to transfer and install it directly on your Android TV box!</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>AerioTV Core Client 2.4.0-r</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
