import React, { useState } from 'react';
import { Channel, Program } from '../types';
import { Calendar, Clock, Tv, Play, Radio, Info } from 'lucide-react';

interface EpgGuideProps {
  channels: Channel[];
  currentChannel: Channel;
  onSelectChannel: (channel: Channel) => void;
  deviceFriendlyName: string;
}

export const EpgGuide: React.FC<EpgGuideProps> = ({
  channels,
  currentChannel,
  onSelectChannel,
  deviceFriendlyName,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedProgram, setSelectedProgram] = useState<{ channel: Channel; program: Program } | null>(null);

  const categories = ['All', 'News', 'Sports', 'Movies', 'Science', 'Music', 'Kids'];
  const timeSlots = ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

  const filteredChannels = selectedCategory === 'All'
    ? channels
    : channels.filter((c) => c.category === selectedCategory);

  return (
    <div className="flex-1 bg-slate-950 flex flex-col overflow-hidden">
      {/* Top Header */}
      <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-sky-400" />
            Electronic Program Guide (EPG)
          </h2>
          <p className="text-xs text-slate-400">
            Browse schedule and choose live broadcast streams on {deviceFriendlyName}
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid Schedule */}
      <div className="flex-1 overflow-auto p-6">
        <div className="min-w-[850px] border border-slate-800/80 rounded-2xl overflow-hidden bg-slate-900/40">
          {/* Time Header Row */}
          <div className="grid grid-cols-12 bg-slate-900/90 border-b border-slate-800 text-xs font-mono text-slate-400 py-3 px-4">
            <div className="col-span-3 font-sans font-bold text-slate-300">
              Channel Lineup
            </div>
            <div className="col-span-9 flex justify-between pr-4">
              {timeSlots.map((time) => (
                <span key={time} className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-sky-400" />
                  {time}
                </span>
              ))}
            </div>
          </div>

          {/* Channels & Program Schedule Rows */}
          <div className="divide-y divide-slate-800/60">
            {filteredChannels.map((channel) => {
              const isCurrent = channel.id === currentChannel.id;
              return (
                <div
                  key={channel.id}
                  className={`grid grid-cols-12 items-center p-3 transition-colors ${
                    isCurrent ? 'bg-sky-950/30' : 'hover:bg-slate-900/60'
                  }`}
                >
                  {/* Channel Meta */}
                  <div
                    onClick={() => onSelectChannel(channel)}
                    className="col-span-3 flex items-center gap-3 pr-4 cursor-pointer group"
                  >
                    <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-slate-800 text-sky-400">
                      {channel.number}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-lg shrink-0">
                      {channel.logo}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate group-hover:text-sky-300 transition-colors">
                        {channel.name}
                      </div>
                      <div className="text-[10px] text-slate-500 uppercase">{channel.category}</div>
                    </div>
                  </div>

                  {/* Program Cards */}
                  <div className="col-span-9 flex gap-2 overflow-x-auto py-1">
                    {channel.epg.map((prog, idx) => (
                      <div
                        key={prog.id}
                        onClick={() => {
                          onSelectChannel(channel);
                          setSelectedProgram({ channel, program: prog });
                        }}
                        className={`flex-1 min-w-[200px] p-2.5 rounded-xl border cursor-pointer transition-all ${
                          idx === 0
                            ? 'bg-sky-950/50 border-sky-600/60 hover:border-sky-400'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                          <span className="font-mono text-sky-300">
                            {prog.startTime} – {prog.endTime}
                          </span>
                          {idx === 0 && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 font-bold border border-emerald-800/60">
                              ON AIR
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-xs text-white truncate">
                          {prog.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {prog.genre}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Program Detail Drawer/Modal */}
      {selectedProgram && (
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-2xl">
              {selectedProgram.channel.logo}
            </div>
            <div>
              <div className="text-xs text-sky-400 font-mono">
                CH {selectedProgram.channel.number} · {selectedProgram.program.startTime} - {selectedProgram.program.endTime}
              </div>
              <h4 className="font-bold text-white text-sm">{selectedProgram.program.title}</h4>
              <p className="text-xs text-slate-400 max-w-3xl line-clamp-1">{selectedProgram.program.synopsis}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onSelectChannel(selectedProgram.channel)}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Watch Now</span>
            </button>
            <button
              onClick={() => setSelectedProgram(null)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
