import React from 'react';
import { Tv, Calendar, LayoutGrid, Radio, Settings, Terminal, Wifi, Download } from 'lucide-react';

interface NavigationRailProps {
  currentTab: 'live' | 'guide' | 'multiview' | 'remote' | 'docs';
  onSelectTab: (tab: 'live' | 'guide' | 'multiview' | 'remote' | 'docs') => void;
  onOpenSettings: () => void;
  deviceFriendlyName: string;
  isStreaming: boolean;
}

export const NavigationRail: React.FC<NavigationRailProps> = ({
  currentTab,
  onSelectTab,
  onOpenSettings,
  deviceFriendlyName,
  isStreaming,
}) => {
  const navItems = [
    { id: 'live' as const, label: 'Live TV', icon: Tv },
    { id: 'guide' as const, label: 'EPG Guide', icon: Calendar },
    { id: 'multiview' as const, label: 'Multiview', icon: LayoutGrid },
    { id: 'remote' as const, label: 'Remote Control', icon: Radio },
    { id: 'docs' as const, label: 'API & cURL', icon: Terminal },
  ];

  return (
    <aside className="w-64 bg-slate-950/90 border-r border-slate-800/80 flex flex-col justify-between shrink-0 select-none z-30 backdrop-blur-md">
      <div>
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-950/50">
              <Tv className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-white text-base">AerioTV</span>
              <span className="block text-[11px] text-sky-400 font-medium">Android TV Client</span>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-950/60 text-sky-300 border border-sky-800/50">
            API v1.2
          </span>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1.5" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-150 text-left ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-lg shadow-sky-900/40 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.id === 'remote' && (
                  <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/50">
                    Live
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Device Name & Settings Bottom Box */}
      <div className="p-3 border-t border-slate-800/70 space-y-2">
        {/* Device Identity Card */}
        <div 
          onClick={onOpenSettings}
          className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-sky-500/50 cursor-pointer transition-all duration-150 group"
          role="button"
          tabIndex={0}
          title="Click to edit device friendly name and settings"
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Wifi className="w-3 h-3 text-sky-400" />
              This Device
            </span>
            <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${isStreaming ? 'text-emerald-400' : 'text-amber-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              {isStreaming ? 'Streaming' : 'Idle'}
            </span>
          </div>
          <div className="font-semibold text-white text-sm truncate group-hover:text-sky-300 transition-colors">
            {deviceFriendlyName}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
            <span>Remote API: Port 3000</span>
            <span className="text-sky-400 group-hover:underline text-[10px]">Edit</span>
          </div>
        </div>

        {/* Download Android TV Project for local build */}
        <a
          href="/api/download/android-project.zip"
          download="aeriotv-android-remote.zip"
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-sky-300 bg-sky-950/70 border border-sky-800/60 hover:bg-sky-900/80 transition-colors"
          title="Download the modified Android TV Studio project to build the APK"
        >
          <div className="flex items-center gap-2">
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>Download Project (.ZIP)</span>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-900 text-sky-200">
            APK Source
          </span>
        </a>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900/80 transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Device Settings & Name</span>
        </button>
      </div>
    </aside>
  );
};
