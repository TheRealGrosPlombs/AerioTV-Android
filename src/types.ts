export interface Program {
  id: string;
  title: string;
  synopsis: string;
  startTime: string; // ISO or "14:00"
  endTime: string;   // ISO or "15:00"
  durationMinutes: number;
  rating?: string;
  genre: string;
  isLive?: boolean;
}

export interface Channel {
  id: string;
  number: number;
  name: string;
  category: 'News' | 'Sports' | 'Movies' | 'Science' | 'Kids' | 'Music';
  logo: string;
  streamUrl: string;
  fallbackUrl?: string;
  resolution: string;
  fps: number;
  codec: string;
  bitrate: string;
  epg: Program[];
}

export interface DeviceState {
  id: string;
  friendlyName: string;
  model: string;
  ipAddress: string;
  port: number;
  status: 'streaming' | 'standby' | 'buffering';
  currentChannelId: string;
  currentChannel: Channel;
  currentProgram: Program;
  playbackState: 'playing' | 'paused' | 'stopped';
  volume: number; // 0 - 100
  isMuted: boolean;
  lastCommand?: {
    action: string;
    source: string;
    timestamp: number;
    details: string;
  };
  activePlaylistName: string;
  registeredAt: number;
  lastHeartbeat: number;
}

export interface RemoteCommandRequest {
  targetDevice?: string; // friendlyName or id
  channelId?: string;
  channelNumber?: number;
  channelName?: string;
  streamUrl?: string;
}

export interface PlaybackCommandRequest {
  targetDevice?: string;
  action: 'play' | 'pause' | 'stop' | 'toggle' | 'volume' | 'mute' | 'unmute' | 'channel_up' | 'channel_down';
  volume?: number;
}

export interface NavigationCommandRequest {
  targetDevice?: string;
  key: 'up' | 'down' | 'left' | 'right' | 'select' | 'back' | 'home' | 'guide' | 'settings' | 'menu';
}

export interface ApiCommandLog {
  id: string;
  timestamp: string;
  endpoint: string;
  method: string;
  payload: Record<string, unknown>;
  targetDevice: string;
  status: 'success' | 'error';
  responseMessage: string;
}
