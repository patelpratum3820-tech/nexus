import React, { useEffect, useState } from 'react';
import { AudioLines, Mic, MicOff, Settings, Sparkles, Square, Volume2 } from 'lucide-react';
import { api } from '../../services/api';
import { usePushToTalk } from '../../hooks/usePushToTalk';
import { VoiceStatus } from '../../types';
import { LiquidAcousticRibbon } from './LiquidAcousticRibbon';

interface VoiceStudioViewProps {
  onSendToChat: (text: string) => void;
  onOpenSettings: () => void;
}

export const VoiceStudioView: React.FC<VoiceStudioViewProps> = ({
  onSendToChat,
  onOpenSettings,
}) => {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [transcript, setTranscript] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    let mounted = true;
    api.voice
      .status()
      .then((res) => {
        if (mounted) setVoiceStatus(res);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const ptt = usePushToTalk({
    onTranscript: (text) => {
      setStatusError(null);
      setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
    },
    onError: (err) => {
      setStatusError(err);
    },
  });

  const handleTestSpeak = async () => {
    const sample = transcript.trim() || 'NexusBlob local offline voice engine is ready.';
    setStatusError(null);
    setSpeaking(true);
    try {
      const res = await api.voice.speak(sample, 'main_chat', true);
      if (!res.started) {
        setSpeaking(false);
        setStatusError(res.reason || 'TTS playback was not started.');
      } else {
        setTimeout(() => setSpeaking(false), 6000);
      }
    } catch (err) {
      setSpeaking(false);
      setStatusError(err instanceof Error ? err.message : 'TTS playback unavailable');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="glass-card rounded-[24px] p-6 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2 text-spatial-ink">
                <AudioLines className="w-5 h-5 text-spatial-teal" />
                <h2 className="text-lg font-semibold">Voice Studio</h2>
              </div>
              <p className="text-xs text-spatial-muted mt-0.5">
                Push-to-Talk offline transcription and local TTS playback. Double-click MINI BLOB or press{' '}
                <span className="font-mono">Alt+Shift+V</span> anywhere.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3.5 py-1.5 rounded-full vision-field text-xs font-medium text-spatial-ink hover:opacity-80 inline-flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Voice Profiles &amp; Settings</span>
            </button>
          </div>

          <div className="rounded-[24px] vision-field p-7 flex flex-col items-center justify-center gap-5 min-h-[250px]">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full vision-pill text-[11px] font-medium text-spatial-ink">
              <span
                className={`w-2 h-2 rounded-full ${
                  ptt.isRecording
                    ? 'bg-spatial-red-fill animate-pulse'
                    : ptt.isTranscribing
                    ? 'bg-spatial-amber'
                    : voiceStatus?.voice_enabled
                    ? 'bg-spatial-green'
                    : 'bg-spatial-muted'
                }`}
              />
              <span>
                {ptt.isRecording
                  ? 'Recording Push-to-Talk (16 kHz)...'
                  : ptt.isTranscribing
                  ? 'Transcribing offline...'
                  : voiceStatus?.voice_enabled
                  ? `Voice Ready · ${voiceStatus.settings?.voice_profile || 'default'}`
                  : 'Voice is OFF (Enable in Settings or click Record)'}
              </span>
            </div>

            <LiquidAcousticRibbon
              size="studio"
              variant="light"
              active={ptt.isRecording || speaking}
              useLiveMic={ptt.isRecording}
            />

            {statusError && (
              <div className="text-xs text-spatial-amber text-center max-w-md">{statusError}</div>
            )}

            <div className="flex items-center gap-3 flex-wrap justify-center">
              <button
                type="button"
                onClick={ptt.toggleRecording}
                disabled={ptt.isTranscribing}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-opacity ${
                  ptt.isRecording
                    ? 'bg-spatial-red-fill text-white'
                    : 'bg-spatial-ink text-spatial-inv hover:opacity-90'
                }`}
              >
                {ptt.isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{ptt.isRecording ? 'Stop & Transcribe' : 'Push to Talk'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleTestSpeak()}
                className="px-4 py-2.5 rounded-full vision-pill text-spatial-ink text-xs font-medium flex items-center gap-1.5 hover:opacity-85"
              >
                <Volume2 className="w-3.5 h-3.5 text-spatial-teal" />
                <span>{speaking ? 'Speaking...' : 'Read Aloud'}</span>
              </button>

              {speaking && (
                <button
                  type="button"
                  onClick={() => {
                    void api.voice.stop().catch(() => {});
                    setSpeaking(false);
                  }}
                  className="px-4 py-2.5 rounded-full vision-pill text-spatial-red text-xs font-medium flex items-center gap-1.5"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop Audio</span>
                </button>
              )}

              <button
                type="button"
                disabled={!transcript.trim()}
                onClick={() => {
                  const text = transcript.trim();
                  if (!text) return;
                  setTranscript('');
                  onSendToChat(text);
                }}
                className="px-4 py-2.5 rounded-full vision-pill text-spatial-ink text-xs font-medium flex items-center gap-1.5 disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5 text-spatial-teal" />
                <span>Send to Chat</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-spatial-ink">Transcript</label>
            <textarea
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Captured speech or text to read aloud offline appears here..."
              className="w-full rounded-2xl vision-field p-3.5 text-sm text-spatial-ink placeholder:text-spatial-muted focus:outline-none resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
