import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_CHANNELS } from './src/data/channels.ts';
import { DeviceState, Channel, ApiCommandLog } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// Enable CORS so external apps, home automation, or mobile apps can control this AerioTV instance
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

// SSE Event subscribers
interface SSEClient {
  id: string;
  res: Response;
}
let sseClients: SSEClient[] = [];

function broadcastEvent(eventType: string, data: unknown) {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.res.write(payload);
    } catch {
      // client disconnected
    }
  });
}

// In-memory devices store
// Default primary device has friendly name "Living Room TV"
const devices: Map<string, DeviceState> = new Map();

const defaultPrimaryChannel = INITIAL_CHANNELS[0];
const defaultPrimaryDevice: DeviceState = {
  id: 'aerio-tv-primary',
  friendlyName: 'Living Room TV',
  model: 'AerioTV Android TV 14 / Google TV (Leanback)',
  ipAddress: '192.168.1.145',
  port: PORT,
  status: 'streaming',
  currentChannelId: defaultPrimaryChannel.id,
  currentChannel: defaultPrimaryChannel,
  currentProgram: defaultPrimaryChannel.epg[0],
  playbackState: 'playing',
  volume: 75,
  isMuted: false,
  lastCommand: {
    action: 'SYSTEM_BOOT',
    source: 'Local Service',
    timestamp: Date.now(),
    details: 'AerioTV Remote API service initialized',
  },
  activePlaylistName: 'Dispatcharr Primary Live M3U',
  registeredAt: Date.now(),
  lastHeartbeat: Date.now(),
};

devices.set(defaultPrimaryDevice.id, defaultPrimaryDevice);

// Seed a secondary instance ("Bedroom TV") to showcase multi-room discovery & friendly-name selection
const defaultBedroomChannel = INITIAL_CHANNELS[1];
const bedroomDevice: DeviceState = {
  id: 'aerio-tv-bedroom',
  friendlyName: 'Bedroom TV',
  model: 'AerioTV Sony Bravia Google TV',
  ipAddress: '192.168.1.182',
  port: PORT,
  status: 'streaming',
  currentChannelId: defaultBedroomChannel.id,
  currentChannel: defaultBedroomChannel,
  currentProgram: defaultBedroomChannel.epg[0],
  playbackState: 'playing',
  volume: 45,
  isMuted: false,
  lastCommand: {
    action: 'INIT',
    source: 'Auto-Discovery',
    timestamp: Date.now() - 3600000,
    details: 'Bedroom TV instance connected',
  },
  activePlaylistName: 'Dispatcharr Primary Live M3U',
  registeredAt: Date.now() - 3600000,
  lastHeartbeat: Date.now(),
};

devices.set(bedroomDevice.id, bedroomDevice);

// Seed a third instance ("Basement Den TV")
const defaultDenChannel = INITIAL_CHANNELS[2];
const denDevice: DeviceState = {
  id: 'aerio-tv-den',
  friendlyName: 'Basement Den',
  model: 'AerioTV NVIDIA Shield Pro',
  ipAddress: '192.168.1.199',
  port: PORT,
  status: 'standby',
  currentChannelId: defaultDenChannel.id,
  currentChannel: defaultDenChannel,
  currentProgram: defaultDenChannel.epg[0],
  playbackState: 'paused',
  volume: 80,
  isMuted: false,
  lastCommand: {
    action: 'STANDBY',
    source: 'Power Timer',
    timestamp: Date.now() - 1800000,
    details: 'Device entered idle standby',
  },
  activePlaylistName: 'Dispatcharr Primary Live M3U',
  registeredAt: Date.now() - 7200000,
  lastHeartbeat: Date.now(),
};

devices.set(denDevice.id, denDevice);

const commandLogs: ApiCommandLog[] = [];

function logApiCommand(
  endpoint: string,
  method: string,
  payload: Record<string, unknown>,
  targetDevice: string,
  status: 'success' | 'error',
  responseMessage: string
) {
  const log: ApiCommandLog = {
    id: 'cmd_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    timestamp: new Date().toLocaleTimeString(),
    endpoint,
    method,
    payload,
    targetDevice,
    status,
    responseMessage,
  };
  commandLogs.unshift(log);
  if (commandLogs.length > 50) {
    commandLogs.pop();
  }
  broadcastEvent('command_log', log);
}

// Find device helper: accepts either exact device ID or matching friendly name (case-insensitive)
function findDevice(target?: string): DeviceState {
  if (!target) {
    return devices.get('aerio-tv-primary')!;
  }
  const cleanTarget = target.trim().toLowerCase();
  for (const dev of devices.values()) {
    if (dev.id.toLowerCase() === cleanTarget || dev.friendlyName.toLowerCase() === cleanTarget) {
      return dev;
    }
  }
  // Fallback to primary if target not found
  return devices.get('aerio-tv-primary')!;
}

// ==========================================
// API ROUTES
// ==========================================

// Download the full Android TV native project zip
app.get('/api/download/android-project.zip', (_req: Request, res: Response) => {
  const zipPath = path.join(__dirname, 'aeriotv-android-project.zip');
  res.download(zipPath, 'aeriotv-android-remote.zip', (err) => {
    if (err) {
      res.status(500).json({ success: false, error: 'Could not generate download file' });
    }
  });
});

// 1. GET /api/devices - List all discovered AerioTV instances with their friendly names
app.get('/api/devices', (_req: Request, res: Response) => {
  const list = Array.from(devices.values()).map((dev) => ({
    id: dev.id,
    friendlyName: dev.friendlyName,
    model: dev.model,
    ipAddress: dev.ipAddress,
    port: dev.port,
    status: dev.status,
    currentChannel: {
      id: dev.currentChannel.id,
      number: dev.currentChannel.number,
      name: dev.currentChannel.name,
      category: dev.currentChannel.category,
      logo: dev.currentChannel.logo,
      resolution: dev.currentChannel.resolution,
    },
    currentProgram: dev.currentProgram ? {
      title: dev.currentProgram.title,
      startTime: dev.currentProgram.startTime,
      endTime: dev.currentProgram.endTime,
    } : null,
    playbackState: dev.playbackState,
    volume: dev.volume,
    isMuted: dev.isMuted,
    lastCommand: dev.lastCommand,
  }));
  res.json({
    success: true,
    count: list.length,
    devices: list,
  });
});

// 2. GET /api/device - Get active primary instance details
app.get('/api/device', (req: Request, res: Response) => {
  const target = req.query.target as string | undefined;
  const dev = findDevice(target);
  res.json({
    success: true,
    device: dev,
  });
});

// 3. POST /api/device/name - Rename / Assign friendly name for this specific device
app.post('/api/device/name', (req: Request, res: Response) => {
  const { name, deviceId } = req.body;
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    res.status(400).json({ success: false, error: 'A valid friendly name string is required' });
    return;
  }

  const dev = findDevice(deviceId);
  const oldName = dev.friendlyName;
  dev.friendlyName = name.trim();
  dev.lastCommand = {
    action: 'RENAME_DEVICE',
    source: req.ip || 'Remote API',
    timestamp: Date.now(),
    details: `Friendly name updated from "${oldName}" to "${dev.friendlyName}"`,
  };

  logApiCommand(
    '/api/device/name',
    'POST',
    { name: dev.friendlyName, deviceId: dev.id },
    dev.friendlyName,
    'success',
    `Renamed device to ${dev.friendlyName}`
  );

  broadcastEvent('device_updated', dev);

  res.json({
    success: true,
    message: `AerioTV device friendly name set to "${dev.friendlyName}"`,
    device: dev,
  });
});

// 4. GET /api/channels - List all available streaming channels with EPG info
app.get('/api/channels', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: INITIAL_CHANNELS.length,
    channels: INITIAL_CHANNELS,
  });
});

// 5. POST /api/control/channel (or /api/control/stream) - Choose which channel to stream via remote API!
app.post(['/api/control/channel', '/api/control/stream'], (req: Request, res: Response) => {
  const { targetDevice, channelId, channelNumber, channelName, streamUrl } = req.body;

  const dev = findDevice(targetDevice);

  let matchedChannel: Channel | undefined;

  if (channelId) {
    matchedChannel = INITIAL_CHANNELS.find((c) => c.id.toLowerCase() === String(channelId).toLowerCase());
  } else if (channelNumber !== undefined && channelNumber !== null) {
    const num = parseInt(String(channelNumber), 10);
    matchedChannel = INITIAL_CHANNELS.find((c) => c.number === num);
  } else if (channelName) {
    const query = String(channelName).toLowerCase();
    matchedChannel = INITIAL_CHANNELS.find(
      (c) => c.name.toLowerCase().includes(query) || c.category.toLowerCase() === query
    );
  } else if (streamUrl) {
    // Custom direct stream URL
    matchedChannel = {
      id: 'custom-' + Date.now(),
      number: 999,
      name: 'Custom Remote Stream',
      category: 'News',
      logo: '📡',
      streamUrl: streamUrl,
      resolution: '1080p',
      fps: 30,
      codec: 'H.264',
      bitrate: 'Adaptive',
      epg: [
        {
          id: 'custom-epg-1',
          title: 'Remote Injected Stream Feed',
          synopsis: `Streaming source: ${streamUrl}`,
          startTime: 'Now',
          endTime: 'Live',
          durationMinutes: 60,
          genre: 'Direct Stream',
          isLive: true,
        },
      ],
    };
  }

  if (!matchedChannel) {
    logApiCommand(
      '/api/control/channel',
      'POST',
      req.body,
      dev.friendlyName,
      'error',
      `Channel not found matching params: ${JSON.stringify(req.body)}`
    );
    res.status(404).json({
      success: false,
      error: 'Channel not found. Provide a valid channelId, channelNumber, channelName, or streamUrl.',
      availableChannels: INITIAL_CHANNELS.map((c) => ({ id: c.id, number: c.number, name: c.name })),
    });
    return;
  }

  // Update target device state
  dev.currentChannelId = matchedChannel.id;
  dev.currentChannel = matchedChannel;
  dev.currentProgram = matchedChannel.epg[0];
  dev.status = 'streaming';
  dev.playbackState = 'playing';
  dev.lastCommand = {
    action: 'TUNE_CHANNEL',
    source: req.ip || 'Remote Controller API',
    timestamp: Date.now(),
    details: `Tuned to Ch ${matchedChannel.number} - ${matchedChannel.name}`,
  };

  logApiCommand(
    '/api/control/channel',
    'POST',
    req.body,
    dev.friendlyName,
    'success',
    `Streaming Ch ${matchedChannel.number}: ${matchedChannel.name} on ${dev.friendlyName}`
  );

  broadcastEvent('channel_changed', {
    deviceId: dev.id,
    friendlyName: dev.friendlyName,
    channel: matchedChannel,
    playbackState: dev.playbackState,
    command: dev.lastCommand,
  });
  broadcastEvent('device_updated', dev);

  res.json({
    success: true,
    message: `Now streaming Channel ${matchedChannel.number} (${matchedChannel.name}) on [${dev.friendlyName}]`,
    targetDevice: dev.friendlyName,
    channel: matchedChannel,
  });
});

// 6. POST /api/control/playback - Control playback (play, pause, stop, volume, mute)
app.post('/api/control/playback', (req: Request, res: Response) => {
  const { targetDevice, action, volume } = req.body;
  const dev = findDevice(targetDevice);

  let detailMsg = '';

  switch (action) {
    case 'play':
      dev.playbackState = 'playing';
      detailMsg = 'Resumed video stream';
      break;
    case 'pause':
      dev.playbackState = 'paused';
      detailMsg = 'Paused video stream';
      break;
    case 'toggle':
      dev.playbackState = dev.playbackState === 'playing' ? 'paused' : 'playing';
      detailMsg = `Toggled playback to ${dev.playbackState}`;
      break;
    case 'stop':
      dev.playbackState = 'stopped';
      dev.status = 'standby';
      detailMsg = 'Stopped playback, entered standby';
      break;
    case 'mute':
      dev.isMuted = true;
      detailMsg = 'Muted audio';
      break;
    case 'unmute':
      dev.isMuted = false;
      detailMsg = 'Unmuted audio';
      break;
    case 'volume':
      if (typeof volume === 'number') {
        dev.volume = Math.max(0, Math.min(100, Math.round(volume)));
        dev.isMuted = false;
        detailMsg = `Set volume to ${dev.volume}%`;
      }
      break;
    case 'channel_up': {
      const idx = INITIAL_CHANNELS.findIndex((c) => c.id === dev.currentChannelId);
      const nextIdx = (idx + 1) % INITIAL_CHANNELS.length;
      dev.currentChannel = INITIAL_CHANNELS[nextIdx];
      dev.currentChannelId = dev.currentChannel.id;
      dev.currentProgram = dev.currentChannel.epg[0];
      detailMsg = `Channel Up -> Ch ${dev.currentChannel.number} (${dev.currentChannel.name})`;
      break;
    }
    case 'channel_down': {
      const idx = INITIAL_CHANNELS.findIndex((c) => c.id === dev.currentChannelId);
      const prevIdx = (idx - 1 + INITIAL_CHANNELS.length) % INITIAL_CHANNELS.length;
      dev.currentChannel = INITIAL_CHANNELS[prevIdx];
      dev.currentChannelId = dev.currentChannel.id;
      dev.currentProgram = dev.currentChannel.epg[0];
      detailMsg = `Channel Down -> Ch ${dev.currentChannel.number} (${dev.currentChannel.name})`;
      break;
    }
    default:
      res.status(400).json({ success: false, error: `Unsupported playback action: ${action}` });
      return;
  }

  dev.lastCommand = {
    action: `PLAYBACK_${action.toUpperCase()}`,
    source: req.ip || 'Remote Controller API',
    timestamp: Date.now(),
    details: detailMsg,
  };

  logApiCommand('/api/control/playback', 'POST', req.body, dev.friendlyName, 'success', detailMsg);

  broadcastEvent('device_updated', dev);

  res.json({
    success: true,
    message: detailMsg,
    targetDevice: dev.friendlyName,
    playbackState: dev.playbackState,
    volume: dev.volume,
    isMuted: dev.isMuted,
  });
});

// 7. POST /api/control/navigation - D-Pad & TV Navigation keys (Up, Down, Left, Right, Select, Back, Home, Guide, Settings)
app.post('/api/control/navigation', (req: Request, res: Response) => {
  const { targetDevice, key } = req.body;
  const dev = findDevice(targetDevice);

  const validKeys = ['up', 'down', 'left', 'right', 'select', 'back', 'home', 'guide', 'settings', 'menu'];
  if (!key || !validKeys.includes(String(key).toLowerCase())) {
    res.status(400).json({
      success: false,
      error: `Invalid navigation key. Valid keys: ${validKeys.join(', ')}`,
    });
    return;
  }

  const cleanKey = String(key).toLowerCase();
  dev.lastCommand = {
    action: `KEY_${cleanKey.toUpperCase()}`,
    source: req.ip || 'Remote D-Pad',
    timestamp: Date.now(),
    details: `Pressed Remote Button: [${cleanKey.toUpperCase()}]`,
  };

  logApiCommand(
    '/api/control/navigation',
    'POST',
    req.body,
    dev.friendlyName,
    'success',
    `Remote D-Pad: [${cleanKey.toUpperCase()}] on ${dev.friendlyName}`
  );

  broadcastEvent('remote_key', {
    deviceId: dev.id,
    friendlyName: dev.friendlyName,
    key: cleanKey,
    timestamp: Date.now(),
  });
  broadcastEvent('device_updated', dev);

  res.json({
    success: true,
    message: `Sent key [${cleanKey.toUpperCase()}] to [${dev.friendlyName}]`,
    targetDevice: dev.friendlyName,
    key: cleanKey,
  });
});

// 8. GET /api/control/logs - Get recent remote API command logs
app.get('/api/control/logs', (_req: Request, res: Response) => {
  res.json({
    success: true,
    logs: commandLogs,
  });
});

// 9. GET /api/control/events - SSE endpoint for live updates
app.get('/api/control/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const clientId = 'client_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
  const client: SSEClient = { id: clientId, res };
  sseClients.push(client);

  // Send initial device status
  const primaryDev = devices.get('aerio-tv-primary')!;
  client.res.write(`event: initial_state\ndata: ${JSON.stringify({ devices: Array.from(devices.values()), primary: primaryDev })}\n\n`);

  req.on('close', () => {
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// 10. GET /api/docs - Developer API Documentation & Curl examples
app.get('/api/docs', (req: Request, res: Response) => {
  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol;
  const baseUrl = `${protocol}://${host}`;

  res.json({
    title: 'AerioTV Remote Control REST API',
    description: 'Control AerioTV playback, channel selection, and friendly device names remotely via HTTP JSON commands.',
    baseUrl,
    endpoints: [
      {
        path: '/api/devices',
        method: 'GET',
        description: 'Discover all AerioTV instances on the network with their friendly names and current streaming states.',
        curlExample: `curl ${baseUrl}/api/devices`,
      },
      {
        path: '/api/device',
        method: 'GET',
        description: 'Get status of the primary or targeted AerioTV instance.',
        curlExample: `curl "${baseUrl}/api/device?target=Living%20Room%20TV"`,
      },
      {
        path: '/api/device/name',
        method: 'POST',
        description: 'Assign or update the friendly name of this AerioTV instance (e.g. "Living Room", "Bedroom").',
        curlExample: `curl -X POST ${baseUrl}/api/device/name -H "Content-Type: application/json" -d '{"name": "Master Bedroom TV"}'`,
      },
      {
        path: '/api/channels',
        method: 'GET',
        description: 'Get all available TV channels with logos, stream URLs, and electronic program guide (EPG) schedules.',
        curlExample: `curl ${baseUrl}/api/channels`,
      },
      {
        path: '/api/control/channel',
        method: 'POST',
        description: 'Choose which channel to stream on a specific device instance (by channelId, channelNumber, channelName, or streamUrl).',
        curlExample: `curl -X POST ${baseUrl}/api/control/channel -H "Content-Type: application/json" -d '{"targetDevice": "Living Room TV", "channelNumber": 103}'`,
      },
      {
        path: '/api/control/playback',
        method: 'POST',
        description: 'Control media playback (play, pause, toggle, volume, mute, channel_up, channel_down).',
        curlExample: `curl -X POST ${baseUrl}/api/control/playback -H "Content-Type: application/json" -d '{"targetDevice": "Living Room TV", "action": "volume", "volume": 60}'`,
      },
      {
        path: '/api/control/navigation',
        method: 'POST',
        description: 'Send virtual D-Pad buttons to navigate the TV UI remotely (up, down, left, right, select, back, guide, settings).',
        curlExample: `curl -X POST ${baseUrl}/api/control/navigation -H "Content-Type: application/json" -d '{"targetDevice": "Living Room TV", "key": "guide"}'`,
      },
    ],
  });
});

// Setup Vite middleware in dev or static serving in production
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AerioTV] Server running on http://0.0.0.0:${PORT}`);
    console.log(`[AerioTV] Remote Control API endpoints active at /api/control/*`);
  });
}

startServer().catch((err) => {
  console.error('[AerioTV] Failed to start server:', err);
});
