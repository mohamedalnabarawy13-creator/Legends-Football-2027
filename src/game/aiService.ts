import {
  getRecentLines,
  pickLocalDialogueLine,
  recordSpokenLine,
  type DialogueEventType,
} from './dialogueBank';
import { audioEngine } from './audioEngine';
import type { ActiveSpeech, Language, PersonalityArchetype, TeamSide, VoiceId } from './types';

export interface AiStatusInfo {
  configured: boolean;
  requestedTextModel: string;
  activeTextModel: string;
  textModelNoteAr: string;
  textModelNoteEn: string;
  activeTtsFastModel: string;
  activeTtsStudioModel: string;
}

let cachedStatus: AiStatusInfo | null = null;
let lastAiDialogueAt = 0;
let lastTtsAt = 0;

export async function fetchAiStatus(): Promise<AiStatusInfo> {
  if (cachedStatus) return cachedStatus;
  try {
    const res = await fetch('/api/ai/status');
    if (res.ok) {
      cachedStatus = (await res.json()) as AiStatusInfo;
      return cachedStatus;
    }
  } catch {
    // offline
  }
  return {
    configured: false,
    requestedTextModel: 'gemini-3.8-flash',
    activeTextModel: 'gemini-helium',
    textModelNoteAr: 'لا يوجد اتصال بالخادم حاليًا؛ تعمل اللعبة بقاعدة الحوار المحلية (+6000 صياغة).',
    textModelNoteEn: 'Server offline; game is running with the local dialogue bank (6,000+ variations).',
    activeTtsFastModel: 'gemini-3.8-flash-lite-tts',
    activeTtsStudioModel: 'gemini-3.8-flash-tts',
  };
}

export interface SpeechRequest {
  eventType: DialogueEventType;
  language: Language;
  speakerId: string;
  speakerName: string;
  role: ActiveSpeech['role'];
  personality: PersonalityArchetype;
  voice: VoiceId;
  mood: string;
  score: string;
  minute: number;
  playerName: string;
  context: string;
  team?: TeamSide;
  allowLiveAi: boolean;
  allowLiveTts: boolean;
  highExpression?: boolean;
}

export async function generateContextualSpeech(req: SpeechRequest): Promise<ActiveSpeech> {
  const fallbackText = pickLocalDialogueLine(req.eventType, req.language, req.speakerId, req.personality);
  let finalText = fallbackText;
  let isAi = false;

  const now = Date.now();
  const canCallAi = req.allowLiveAi && navigator.onLine && now - lastAiDialogueAt > 3600;

  if (canCallAi) {
    lastAiDialogueAt = now;
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/ai/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          language: req.language,
          role: req.role,
          speakerName: req.speakerName,
          playerName: req.playerName,
          personality: req.personality,
          mood: req.mood,
          eventType: req.eventType,
          score: req.score,
          minute: req.minute,
          context: req.context,
          recentLines: getRecentLines(req.speakerId),
        }),
      });
      window.clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as { text?: string };
        if (data.text && data.text.length >= 4) {
          finalText = data.text;
          recordSpokenLine(req.speakerId, finalText);
          isAi = true;
        }
      }
    } catch {
      // Fall through cleanly to local 6,250+ bank
    }
  }

  // Synthesize spoken audio via Gemini 3.8 Flash TTS when enabled & rate-limited nicely
  const ttsNow = Date.now();
  if (req.allowLiveTts && navigator.onLine && ttsNow - lastTtsAt > 4800) {
    lastTtsAt = ttsNow;
    void fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: finalText,
        language: req.language,
        voice: req.voice,
        emotion: `${req.mood} football ${req.role}`,
        highExpression: Boolean(req.highExpression),
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('TTS unavailable');
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          audioEngine.playBase64Wav(data.audioBase64, data.mimeType || 'audio/wav', req.role === 'commentator');
        }
      })
      .catch(() => {
        // Fallback speech synthesis if offline or TTS quota hit
        audioEngine.speakFallback(finalText, req.language, req.role === 'commentator');
      });
  }

  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    speakerName: req.speakerName,
    role: req.role,
    text: finalText,
    team: req.team,
    timestamp: Date.now(),
    isAi,
  };
}
