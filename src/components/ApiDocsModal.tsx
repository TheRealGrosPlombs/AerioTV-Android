import React, { useState } from 'react';
import { Terminal, Copy, Check, ExternalLink, Code2, Server, Play, Radio } from 'lucide-react';

interface ApiDocsModalProps {
  deviceFriendlyName: string;
}

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ deviceFriendlyName }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const endpoints = [
    {
      method: 'POST',
      path: '/api/control/channel',
      title: 'Choose Channel to Stream (Primary Remote Control Endpoint)',
      description: 'Instructs the target AerioTV instance to immediately switch to a channel. Can target by friendly name, channel ID, channel number, name search, or direct stream URL.',
      curl: `curl -X POST ${baseUrl}/api/control/channel \\
  -H "Content-Type: application/json" \\
  -d '{
    "targetDevice": "${deviceFriendlyName}",
    "channelNumber": 101
  }'`,
      response: `{
  "success": true,
  "message": "Now streaming Channel 101 (NASA TV Live) on [${deviceFriendlyName}]",
  "targetDevice": "${deviceFriendlyName}",
  "channel": { "id": "ch-101", "number": 101, "name": "NASA TV Live" }
}`,
    },
    {
      method: 'GET',
      path: '/api/devices',
      title: 'Discover All Network Instances & Friendly Names',
      description: 'Used by controlling apps to scan the local network and enumerate all available AerioTV instances (e.g. "Living Room TV", "Bedroom TV") along with what they are currently streaming.',
      curl: `curl ${baseUrl}/api/devices`,
      response: `{
  "success": true,
  "count": 3,
  "devices": [
    {
      "id": "aerio-tv-primary",
      "friendlyName": "${deviceFriendlyName}",
      "status": "streaming",
      "currentChannel": { "number": 101, "name": "NASA TV Live" }
    },
    {
      "id": "aerio-tv-bedroom",
      "friendlyName": "Bedroom TV",
      "status": "streaming",
      "currentChannel": { "number": 102, "name": "Bloomberg Global TV" }
    }
  ]
}`,
    },
    {
      method: 'POST',
      path: '/api/device/name',
      title: 'Assign / Update Friendly Device Name',
      description: 'Allows remote setup or programmatic renaming of this specific device instance.',
      curl: `curl -X POST ${baseUrl}/api/device/name \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Master Bedroom TV"
  }'`,
      response: `{
  "success": true,
  "message": "AerioTV device friendly name set to \\"Master Bedroom TV\\"",
  "device": { "friendlyName": "Master Bedroom TV" }
}`,
    },
    {
      method: 'GET',
      path: '/api/channels',
      title: 'Get Channel Guide & EPG Data',
      description: 'Retrieves the complete lineup of TV channels with current airing programs, logos, and streams.',
      curl: `curl ${baseUrl}/api/channels`,
      response: `{
  "success": true,
  "count": 8,
  "channels": [ ... ]
}`,
    },
    {
      method: 'POST',
      path: '/api/control/playback',
      title: 'Playback & Volume Control',
      description: 'Send play, pause, toggle, volume, mute, or channel_up/down actions to any instance.',
      curl: `curl -X POST ${baseUrl}/api/control/playback \\
  -H "Content-Type: application/json" \\
  -d '{
    "targetDevice": "${deviceFriendlyName}",
    "action": "volume",
    "volume": 70
  }'`,
      response: `{
  "success": true,
  "message": "Set volume to 70%",
  "playbackState": "playing",
  "volume": 70
}`,
    },
    {
      method: 'POST',
      path: '/api/control/navigation',
      title: 'Virtual D-Pad Navigation Keys',
      description: 'Sends directional or UI commands (up, down, left, right, select, back, home, guide).',
      curl: `curl -X POST ${baseUrl}/api/control/navigation \\
  -H "Content-Type: application/json" \\
  -d '{
    "targetDevice": "${deviceFriendlyName}",
    "key": "guide"
  }'`,
      response: `{
  "success": true,
  "message": "Sent key [GUIDE] to [${deviceFriendlyName}]"
}`,
    },
    {
      method: 'GET',
      path: '/api/control/events',
      title: 'Server-Sent Events (SSE) Realtime Stream',
      description: 'Connect via EventSource to receive instant push notifications whenever a channel is chosen, volume is modified, or friendly name changes.',
      curl: `curl -N ${baseUrl}/api/control/events`,
      response: `event: channel_changed
data: {"friendlyName":"${deviceFriendlyName}","channel":{"number":101}}`,
    },
  ];

  const copyCode = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="flex-1 bg-slate-950 flex flex-col overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-sky-950/70 to-slate-900 border border-sky-800/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-sky-900 text-sky-300 font-bold">
              OPEN REST API
            </span>
            <span className="text-xs text-slate-400">· Ready for Home Automation & Remote Apps</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            AerioTV Remote API Documentation
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            Control channel streaming, volume, and friendly device discovery from Home Assistant, Stream Deck, Python scripts, Node-RED, or custom mobile controllers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
            Base URL: <span className="text-emerald-400">{baseUrl}</span>
          </div>
        </div>
      </div>

      {/* Endpoints List */}
      <div className="space-y-6">
        {endpoints.map((ep, idx) => (
          <div
            key={ep.path + ep.method}
            className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                    ep.method === 'POST' ? 'bg-sky-600 text-white' : 'bg-emerald-600 text-white'
                  }`}
                >
                  {ep.method}
                </span>
                <span className="font-mono text-sm font-bold text-white">{ep.path}</span>
              </div>
              <span className="text-xs font-semibold text-slate-300">{ep.title}</span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">{ep.description}</p>

            {/* Curl Command Box */}
            <div className="relative group">
              <div className="p-3.5 rounded-xl bg-slate-950 font-mono text-xs text-sky-300 border border-slate-800 overflow-x-auto whitespace-pre leading-relaxed">
                {ep.curl}
              </div>
              <button
                onClick={() => copyCode(ep.curl, idx)}
                className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors shadow"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy cURL</span>
                  </>
                )}
              </button>
            </div>

            {/* Response preview */}
            <details className="text-xs">
              <summary className="text-slate-400 hover:text-slate-200 cursor-pointer font-medium py-1">
                View Sample 200 OK Response
              </summary>
              <pre className="mt-2 p-3 rounded-lg bg-slate-950/80 font-mono text-[11px] text-slate-400 border border-slate-800/80 overflow-x-auto">
                {ep.response}
              </pre>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
};
