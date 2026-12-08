import React, { useState } from 'react';
import { Channel } from '../types';
import { Volume2, VolumeX, Maximize2, Radio } from 'lucide-react';

interface MultiviewProps {
  channels: Channel[];
  onSelectPrimaryChannel: (channel: Channel) => void;
  deviceFriendlyName: string;
}

export const Multiview: React.FC<MultiviewProps> = ({
  channels,
  onSelectPrimaryChannel,
  deviceFriendlyName,
}) => {
  // 4 channels in the grid
  const [activeChannels, setActiveChannels] = useState<Channel[]>(
    channels.slice(0, 4)
  );
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const swapChannel = (slotIndex: number, newChannelId: string) => {
    const found = channels.find((c) => c.id === newChannelId);
    if (!found) return;
    const next = [...activeChannels];
    next[slotIndex] = found;
    setActiveChannels(next);
  };

  return (
    <div className="flex-1 bg-slate-950 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <span>AerioTV Quad Multiview</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800">
              4 Streams Active
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Playing on {deviceFriendlyName} · Click any frame to focus audio or expand
          </p>
        </div>
      </div>

      {/* 2x2 Grid */}
      <div className="flex-1 p-4 grid grid-cols-2 gap-4">
        {activeChannels.map((ch, idx) => {
          const isFocused = focusedIndex === idx;
          return (
            <div
              key={`${ch.id}-${idx}`}
              onClick={() => setFocusedIndex(idx)}
              className={`relative bg-black rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between group cursor-pointer ${
                isFocused ? 'border-sky-500 shadow-xl shadow-sky-950/60 ring-2 ring-sky-500/20' : 'border-slate-800'
              }`}
            >
              {/* Video Feed */}
              <video
                src={ch.streamUrl}
                autoPlay
                playsInline
                loop
                muted={!isFocused}
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Top Frame Overlay */}
              <div className="relative z-10 p-3 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-sky-600 text-white font-mono font-bold text-xs">
                    CH {ch.number}
                  </span>
                  <span className="font-bold text-white text-xs drop-shadow truncate">
                    {ch.name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                    isFocused ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-black/60 text-slate-400'
                  }`}>
                    {isFocused ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                    <span>{isFocused ? 'Audio Focus' : 'Muted'}</span>
                  </span>
                </div>
              </div>

              {/* Bottom Frame Overlay */}
              <div className="relative z-10 p-3 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent">
                <div className="text-[11px] text-slate-300 font-medium truncate max-w-[200px]">
                  {ch.epg[0]?.title}
                </div>

                <div className="flex items-center gap-2">
                  {/* Channel Switcher Dropdown */}
                  <select
                    value={ch.id}
                    onChange={(e) => {
                      e.stopPropagation();
                      swapChannel(idx, e.target.value);
                    }}
                    className="bg-black/80 border border-slate-700 text-white text-[10px] rounded px-2 py-1 outline-none"
                  >
                    {channels.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.number}: {c.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPrimaryChannel(ch);
                    }}
                    className="p-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors"
                    title="Expand to Fullscreen Single Player"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
