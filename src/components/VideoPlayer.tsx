import React, { useEffect, useRef, useState } from 'react';
import { Channel, Program } from '../types';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Radio, 
  Tv, 
  ChevronLeft, 
  ChevronRight,
  Info
} from 'lucide-react';

interface VideoPlayerProps {
  channel: Channel;
  currentProgram?: Program;
  deviceFriendlyName: string;
  playbackState: 'playing' | 'paused' | 'stopped';
  volume: number;
  isMuted: boolean;
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  onTogglePlayback: () => void;
  onToggleMute: () => void;
  onVolumeChange: (vol: number) => void;
  remoteCommandNotice?: string | null;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  currentProgram,
  deviceFriendlyName,
  playbackState,
  volume,
  isMuted,
  channels,
  onSelectChannel,
  onTogglePlayback,
  onToggleMute,
  onVolumeChange,
  remoteCommandNotice,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [showChannelDrawer, setShowChannelDrawer] = useState<boolean>(false);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync playback state with video element
  useEffect(() => {
    if (!videoRef.current) return;
    if (playbackState === 'playing') {
      videoRef.current.play().catch(() => {
        // Autoplay policy fallback: mute and play
        if (videoRef.current) {
          videoRef.current.muted = true;
          videoRef.current.play().catch(() => {});
        }
      });
    } else if (playbackState === 'paused' || playbackState === 'stopped') {
      videoRef.current.pause();
    }
  }, [playbackState, channel]);

  // Sync volume & mute
  useEffect(() => {
    if (!videoRef.current) return;
    videoRef.current.volume = volume / 100;
    videoRef.current.muted = isMuted;
  }, [volume, isMuted]);

  // Reset video error on channel switch
  useEffect(() => {
    setVideoError(false);
    triggerControlsDisplay();
  }, [channel]);

  // Auto-hide controls after inactivity
  const triggerControlsDisplay = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 4500);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Keyboard channel zapping
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept typing in inputs
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        const idx = channels.findIndex((c) => c.id === channel.id);
        const prev = (idx - 1 + channels.length) % channels.length;
        onSelectChannel(channels[prev]);
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        const idx = channels.findIndex((c) => c.id === channel.id);
        const next = (idx + 1) % channels.length;
        onSelectChannel(channels[next]);
      } else if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        onTogglePlayback();
      } else if (e.key === 'm') {
        onToggleMute();
      } else if (e.key === 'f') {
        toggleFullscreen();
      }
      triggerControlsDisplay();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [channel, channels, onSelectChannel, onTogglePlayback, onToggleMute]);

  const activeProgram = currentProgram || channel.epg[0];

  return (
    <div
      ref={containerRef}
      onMouseMove={triggerControlsDisplay}
      className="relative flex-1 bg-black flex flex-col justify-center items-center overflow-hidden select-none group"
    >
      {/* Real Video Element */}
      <video
        ref={videoRef}
        key={channel.id}
        src={channel.streamUrl}
        autoPlay
        playsInline
        loop
        muted={isMuted}
        onError={() => setVideoError(true)}
        className="w-full h-full object-cover"
      />

      {/* Fallback Graphic if video stream encounters error or format issue */}
      {videoError && (
        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-center p-6 z-10">
          <div className="w-16 h-16 rounded-2xl bg-sky-950/70 border border-sky-800/60 flex items-center justify-center text-3xl mb-4">
            {channel.logo}
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{channel.name}</h3>
          <p className="text-sm text-slate-400 max-w-md mb-6">
            Connecting to external IPTV stream feed ({channel.streamUrl}). Standby while stream reconnects.
          </p>
          <button
            onClick={() => {
              setVideoError(false);
              if (videoRef.current) videoRef.current.load();
            }}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-sm font-semibold transition-colors"
          >
            Retry Stream Connection
          </button>
        </div>
      )}

      {/* Top Device Watermark & Remote Control API Status */}
      <div
        className={`absolute top-4 left-6 right-6 flex items-center justify-between z-20 transition-opacity duration-300 pointer-events-none ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-black/60 border border-slate-700/60 backdrop-blur-md flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
            <span className="text-xs font-semibold text-white tracking-wide">{deviceFriendlyName}</span>
            <span className="text-[10px] text-slate-400 font-mono">· Remote API Online</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {isMuted && (
            <button
              onClick={onToggleMute}
              className="px-3 py-1.5 rounded-lg bg-amber-500/90 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-950/40 hover:bg-amber-400 transition-colors"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Tap to Unmute Audio</span>
            </button>
          )}
          <button
            onClick={() => setShowChannelDrawer(!showChannelDrawer)}
            className="px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 border border-slate-700/60 text-slate-200 text-xs font-medium flex items-center gap-1.5 backdrop-blur-md transition-colors"
          >
            <Tv className="w-3.5 h-3.5 text-sky-400" />
            <span>Channels ({channels.length})</span>
          </button>
        </div>
      </div>

      {/* Remote Command HUD Notification (Pops up when a command arrives from remote API or controller) */}
      {remoteCommandNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 animate-bounce">
          <div className="px-5 py-3 rounded-2xl bg-sky-950/90 border border-sky-400/80 shadow-2xl shadow-sky-950/80 backdrop-blur-lg flex items-center gap-3 text-white">
            <div className="w-8 h-8 rounded-full bg-sky-500/30 flex items-center justify-center text-sky-300">
              <Radio className="w-4 h-4 animate-spin" />
            </div>
            <div>
              <div className="text-[11px] text-sky-300 font-mono uppercase tracking-wider">Remote API Command Executed</div>
              <div className="text-sm font-bold text-white">{remoteCommandNotice}</div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom On-Screen Display (OSD) Bar */}
      <div
        className={`absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/95 via-black/80 to-transparent z-20 transition-all duration-300 ${
          showControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Main Channel & Program Meta */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded bg-sky-600 text-white font-mono font-bold text-sm">
                  CH {channel.number}
                </span>
                <span className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>{channel.logo}</span>
                  {channel.name}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                  {channel.category}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-800/60">
                  LIVE
                </span>
              </div>

              {activeProgram && (
                <div>
                  <div className="text-lg font-bold text-slate-100 flex items-center gap-2">
                    <span>{activeProgram.title}</span>
                    {activeProgram.rating && (
                      <span className="text-xs px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                        {activeProgram.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 max-w-2xl line-clamp-1 mt-0.5">
                    {activeProgram.synopsis}
                  </p>
                </div>
              )}
            </div>

            {/* Technical Stream Specs */}
            <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-sky-300">
                  {channel.resolution}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                  {channel.codec}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-400">
                  {channel.bitrate}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Airing {activeProgram?.startTime} – {activeProgram?.endTime}
              </div>
            </div>
          </div>

          {/* Broadcast Progress Bar */}
          <div className="w-full bg-slate-800/80 h-1 rounded-full overflow-hidden">
            <div className="bg-sky-500 h-full w-2/5 rounded-full"></div>
          </div>

          {/* Interactive Player Controls Row */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3">
              {/* Play / Pause */}
              <button
                onClick={onTogglePlayback}
                className="w-10 h-10 rounded-xl bg-white text-slate-950 hover:bg-slate-200 flex items-center justify-center font-bold transition-transform active:scale-95"
                title={playbackState === 'playing' ? 'Pause' : 'Play'}
              >
                {playbackState === 'playing' ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              {/* Volume / Mute */}
              <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800">
                <button onClick={onToggleMute} className="text-slate-300 hover:text-white">
                  {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="w-20 accent-sky-500 cursor-pointer h-1"
                />
                <span className="text-[11px] font-mono text-slate-400 w-6 text-right">
                  {isMuted ? '0%' : `${volume}%`}
                </span>
              </div>

              {/* Prev / Next Channel */}
              <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => {
                    const idx = channels.findIndex((c) => c.id === channel.id);
                    const prev = (idx - 1 + channels.length) % channels.length;
                    onSelectChannel(channels[prev]);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs"
                  title="Previous Channel (Up Arrow)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev CH</span>
                </button>
                <button
                  onClick={() => {
                    const idx = channels.findIndex((c) => c.id === channel.id);
                    const next = (idx + 1) % channels.length;
                    onSelectChannel(channels[next]);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs"
                  title="Next Channel (Down Arrow)"
                >
                  <span>Next CH</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleFullscreen}
                className="w-9 h-9 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 flex items-center justify-center transition-colors"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-out Quick Channel Drawer */}
      {showChannelDrawer && (
        <div className="absolute top-0 right-0 bottom-0 w-80 bg-slate-950/95 border-l border-slate-800/80 z-30 p-5 overflow-y-auto backdrop-blur-xl animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
            <h4 className="font-bold text-white text-base flex items-center gap-2">
              <Tv className="w-4 h-4 text-sky-400" />
              Channel Lineup
            </h4>
            <button
              onClick={() => setShowChannelDrawer(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="space-y-2">
            {channels.map((ch) => {
              const isSelected = ch.id === channel.id;
              return (
                <div
                  key={ch.id}
                  onClick={() => {
                    onSelectChannel(ch);
                    setShowChannelDrawer(false);
                  }}
                  className={`p-3 rounded-xl cursor-pointer transition-all border flex items-center gap-3 ${
                    isSelected
                      ? 'bg-sky-950/80 border-sky-500 text-white'
                      : 'bg-slate-900/50 border-slate-800/70 text-slate-300 hover:bg-slate-900 hover:border-slate-700'
                  }`}
                >
                  <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-slate-800 text-sky-400 shrink-0">
                    {ch.number}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-lg shrink-0">
                    {ch.logo}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{ch.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{ch.epg[0]?.title}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
