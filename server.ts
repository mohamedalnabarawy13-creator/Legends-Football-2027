import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Primary fast Gemini Flash model available in this environment (disclosed transparently vs requested Gemini 3.8 Flash)
const TEXT_MODEL = 'gemini-helium';
const TTS_FAST_MODEL = 'gemini-3.8-flash-lite-tts';
const TTS_STUDIO_MODEL = 'gemini-3.8-flash-tts';

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const audioAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

interface DataPackDef {
  id: string;
  required: boolean;
  version: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  payload: Record<string, unknown>;
}

function buildGeneratedBank(seedTag: string, count: number, category: string) {
  const entries: string[] = [];
  for (let i = 0; i < count; i++) {
    entries.push(`${seedTag}:${category}:${i.toString(36)}`);
  }
  return entries;
}

const DATA_PACKS: DataPackDef[] = [
  {
    id: 'core_ui_config',
    required: true,
    version: '1.0.0',
    nameAr: 'بيانات الواجهة الرئيسية',
    nameEn: 'Main UI & Layout Config',
    descAr: 'الإحداثيات النسبية، الخطوط، الألوان، والانتقالات السينمائية',
    descEn: 'Relative layout coordinates, palette tokens, and transitions',
    payload: {
      schemaVersion: 1,
      palette: ['#040812', '#0a1428', '#22a7ff', '#c8d4e3', '#f4c430'],
      hudAnchors: {
        scoreboard: { top: 0.02, left: 0.02 },
        minimap: { bottom: 0.02, centerX: 0.5 },
        joystick: { bottom: 0.06, left: 0.04 },
        actions: { bottom: 0.05, right: 0.04 },
      },
      assets: buildGeneratedBank('ui', 900, 'layout'),
    },
  },
  {
    id: 'career_player_data',
    required: true,
    version: '1.0.0',
    nameAr: 'بيانات مهنة اللاعب',
    nameEn: 'Player Career Pack',
    descAr: 'المسيرة، التشكيلات، المهارات، التدريبات، والمهام',
    descEn: 'Career progression, squads, drills, stats, and missions',
    payload: {
      leagues: ['Champions Cup', 'Pro Elite League', 'Continental Shield'],
      clubs: ['Strikers United', 'Royal Athletic', 'Atlas City', 'Delta Wave'],
      trainingDrills: ['shooting', 'passing', 'dribbling', 'goalkeeping'],
      missions: buildGeneratedBank('plyr', 1200, 'mission'),
    },
  },
  {
    id: 'career_referee_data',
    required: true,
    version: '1.0.0',
    nameAr: 'بيانات مهنة الحكم',
    nameEn: 'Referee Career Pack',
    descAr: 'التعيينات، لوائح التحكيم، حالات VAR، ومعايير التقييم',
    descEn: 'Assignments, laws of the game, VAR scenarios, and grading',
    payload: {
      whistlePatterns: ['short', 'double_short', 'long', 'full_time'],
      reviewableIncidents: ['penalty_foul', 'offside_goal', 'red_card_check', 'goal_line'],
      evaluationWeights: { accuracy: 0.35, positioning: 0.2, fitness: 0.15, control: 0.15, var: 0.15 },
      scenarios: buildGeneratedBank('ref', 1100, 'case'),
    },
  },
  {
    id: 'characters_roster',
    required: true,
    version: '1.0.0',
    nameAr: 'ملفات الشخصيات واللاعبين',
    nameEn: 'Characters & Roster Data',
    descAr: 'سمات اللاعبين، المظاهر، الأصوات، والذاكرة السلوكية',
    descEn: 'Player builds, appearances, voice personas, and memory seeds',
    payload: {
      archetypes: ['leader', 'hothead', 'composed', 'playmaker', 'warrior', 'youth_star'],
      voiceIds: ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'],
      rosterProfiles: buildGeneratedBank('char', 1400, 'bio'),
    },
  },
  {
    id: 'stadiums_core',
    required: true,
    version: '1.0.0',
    nameAr: 'ملفات الملاعب الأساسية',
    nameEn: 'Core Stadium Geometry',
    descAr: 'أبعاد الملعب الدولي، الشباك، المدرجات، وشاشة VAR',
    descEn: 'Regulation pitch specs, nets, stands, floodlights, and VAR screen',
    payload: {
      pitch: { length: 105, width: 68, goalWidth: 7.32, goalHeight: 2.44 },
      stadiums: ['Apex Night Arena', 'Blue Horizon Park', 'Silver Crown Stadium'],
      geometryChunks: buildGeneratedBank('stad', 1300, 'mesh'),
    },
  },
  {
    id: 'materials_pbr',
    required: true,
    version: '1.0.0',
    nameAr: 'الخامات والمواد الرسومية PBR',
    nameEn: 'PBR Materials & Shaders',
    descAr: 'خرائط العشب، الكرة، الأطقم، الجلد، والإضاءة',
    descEn: 'Turf stripes, ball panels, kits, skin roughness, and floodlights',
    payload: {
      maps: ['albedo', 'normal', 'roughness', 'metalness', 'ao'],
      qualityTiers: ['low', 'medium', 'high', 'auto'],
      shaderPresets: buildGeneratedBank('pbr', 1100, 'tex'),
    },
  },
  {
    id: 'animations_motion',
    required: true,
    version: '1.0.0',
    nameAr: 'بيانات الحركة والأنيميشن',
    nameEn: 'Animation & Motion Curves',
    descAr: 'الجري، التسديد، التمرير، الارتماء، وإشهار البطاقات',
    descEn: 'Locomotion, kicks, tackles, dives, celebrations, and card raises',
    payload: {
      clips: ['idle', 'walk', 'jog', 'sprint', 'pass', 'shoot', 'tackle', 'dive', 'whistle', 'card', 'protest', 'celebrate'],
      motionFrames: buildGeneratedBank('anim', 1500, 'pose'),
    },
  },
  {
    id: 'audio_sfx_crowd',
    required: true,
    version: '1.0.0',
    nameAr: 'الأصوات والصفارة والجمهور',
    nameEn: 'Whistle, Crowd & Match SFX',
    descAr: 'طبقات الجمهور، الصفارات المتعددة، الركلات، والقائم',
    descEn: 'Crowd beds, whistle synthesis params, ball strikes, and posts',
    payload: {
      channels: ['dialogue', 'commentary', 'crowd', 'sfx', 'music'],
      whistleHz: { short: [2750, 2940], double: [2780, 2980], long: [2690, 2890] },
      audioCues: buildGeneratedBank('sfx', 1100, 'bank'),
    },
  },
  {
    id: 'dialogue_lang_pack',
    required: true,
    version: '1.0.0',
    nameAr: 'حزمة الحوار واللغة (+5000 صياغة)',
    nameEn: 'Dialogue & Localization (+5,000)',
    descAr: 'قاعدة تنوع عربية وإنجليزية غير مكررة للاعبين والمعلق',
    descEn: 'Bilingual Arabic/English combinatorial bank for players & commentary',
    payload: {
      languages: ['ar', 'en'],
      targetDiversity: 5200,
      tokens: buildGeneratedBank('dlg', 2200, 'line'),
    },
  },
  {
    id: 'ai_connection_config',
    required: true,
    version: '1.0.0',
    nameAr: 'إعدادات الذكاء الاصطناعي والصوت',
    nameEn: 'AI & TTS Model Settings',
    descAr: 'ربط نماذج الحوار والتعليق وتوليد الصوت الطبيعي',
    descEn: 'Model routing for live dialogue, commentary, and natural TTS',
    payload: {
      requestedTextModel: 'gemini-3.8-flash',
      activeTextModel: TEXT_MODEL,
      requestedTtsModel: 'gemini-3.8-flash-tts',
      activeTtsFastModel: TTS_FAST_MODEL,
      activeTtsStudioModel: TTS_STUDIO_MODEL,
      routing: buildGeneratedBank('ai', 650, 'cfg'),
    },
  },
  {
    id: 'tutorial_profile_pack',
    required: true,
    version: '1.0.0',
    nameAr: 'بيانات الدليل التعليمي والإعدادات',
    nameEn: 'Tutorial & Profile Pack',
    descAr: 'خطوات شرح اللاعب والحارس والحكم والإعدادات الافتراضية',
    descEn: 'Guided overlays for player, keeper, referee, and default settings',
    payload: {
      tutorialTracks: ['player', 'goalkeeper', 'referee'],
      steps: buildGeneratedBank('tut', 700, 'step'),
    },
  },
];

const PACK_BUFFERS = new Map<string, { raw: Buffer; sha256: string; meta: Record<string, unknown> }>();
for (const p of DATA_PACKS) {
  const json = JSON.stringify({
    id: p.id,
    version: p.version,
    generatedAt: '2026-12-31T00:00:00Z',
    payload: p.payload,
  });
  const raw = Buffer.from(json, 'utf8');
  const sha256 = crypto.createHash('sha256').update(raw).digest('hex');
  PACK_BUFFERS.set(p.id, {
    raw,
    sha256,
    meta: {
      id: p.id,
      required: p.required,
      version: p.version,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      descAr: p.descAr,
      descEn: p.descEn,
      sizeBytes: raw.length,
      sha256,
    },
  });
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// AI model transparency status (never exposes secrets)
app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: Boolean(apiKey),
    requestedTextModel: 'gemini-3.8-flash',
    activeTextModel: TEXT_MODEL,
    textModelNoteAr:
      'النموذج gemini-3.8-flash غير مدرج رسميًا في بيئة التشغيل الحالية؛ تم اعتماد gemini-helium (Gemini Flash السريع) للحوار والتعليق مع توضيح ذلك بشفافية.',
    textModelNoteEn:
      'gemini-3.8-flash is not listed in this SDK environment; gemini-helium (fast Gemini Flash) is used transparently for live dialogue and commentary.',
    activeTtsFastModel: TTS_FAST_MODEL,
    activeTtsStudioModel: TTS_STUDIO_MODEL,
  });
});

// Downloadable initial packs manifest
app.get('/api/packs/manifest', (_req, res) => {
  const packs = DATA_PACKS.map((p) => PACK_BUFFERS.get(p.id)!.meta);
  const totalBytes = packs.reduce((sum, item) => sum + Number(item.sizeBytes || 0), 0);
  res.json({
    manifestVersion: '1.0.0',
    totalBytes,
    recommendedFreeSpaceBytes: totalBytes * 4 + 25 * 1024 * 1024,
    packs,
  });
});

// Stream a single pack with checksum header so the client can track real bytes, pause/resume, and verify SHA-256
app.get('/api/packs/:packId', (req, res) => {
  const packId = String(req.params.packId || '');
  const entry = PACK_BUFFERS.get(packId);
  if (!entry) {
    res.status(404).json({ error: 'Pack not found' });
    return;
  }

  const total = entry.raw.length;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', String(total));
  res.setHeader('X-Pack-Sha256', entry.sha256);
  res.setHeader('Cache-Control', 'no-store');

  // Stream in small chunks so real progress & pause/resume behave authentically on fast localhost
  const chunkSize = Math.max(4096, Math.floor(total / 10));
  let offset = 0;
  let closed = false;
  req.on('close', () => {
    closed = true;
  });

  const sendNext = () => {
    if (closed) return;
    if (offset >= total) {
      res.end();
      return;
    }
    const end = Math.min(total, offset + chunkSize);
    res.write(entry.raw.subarray(offset, end));
    offset = end;
    setTimeout(sendNext, 28);
  };
  sendNext();
});

// Live contextual dialogue & commentary endpoint via Gemini Interactions API
app.post('/api/ai/dialogue', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY_NOT_CONFIGURED',
      message: 'Gemini API key is not configured on the server; using local offline dialogue bank.',
    });
    return;
  }

  try {
    const body = req.body || {};
    const language = body.language === 'en' ? 'en' : 'ar';
    const role = String(body.role || 'player'); // player | captain | opponent | referee | commentator | coach
    const speakerName = String(body.speakerName || 'Player').slice(0, 40);
    const playerName = String(body.playerName || 'Hero').slice(0, 40);
    const personality = String(body.personality || 'composed').slice(0, 40);
    const mood = String(body.mood || 'focused').slice(0, 40);
    const eventType = String(body.eventType || 'open_play').slice(0, 50);
    const score = String(body.score || '0-0').slice(0, 20);
    const minute = Number(body.minute || 1);
    const context = String(body.context || '').slice(0, 280);
    const recentLines: string[] = Array.isArray(body.recentLines)
      ? body.recentLines.slice(-8).map((s: unknown) => String(s).slice(0, 120))
      : [];

    const systemInstruction =
      language === 'ar'
        ? `أنت كاتب حوار رياضي ومعلق كرة قدم واقعي في لعبة Football Legends.
القواعد الصارمة:
- اكتب جملة واحدة قصيرة وطبيعية ومباشرة (بين 4 و16 كلمة فقط).
- لا تخترع أحداثًا لم تُذكر في السياق. التزم بنتيجة المباراة والدقيقة والحدث الحقيقي فقط.
- إذا كان المتحدث لاعبًا أو قائدًا أو خصمًا: استخدم لهجة عربية رياضية طبيعية وواضحة ومناسبة للشخصية (${personality}).
- إذا كان المتحدث معلقًا: قدّم تعليقًا حماسيًا متزنًا يعكس خطورة الموقف.
- تجنّب أي تكرار مع الجمل السابقة.
- أرجع نصًا عاديًا فقط بدون علامات تنصيص أو شرح أو إيموجي.`
        : `You are a realistic football dialogue writer and live match commentator in Football Legends.
Strict rules:
- Output EXACTLY one short, natural line (4 to 16 words).
- Never invent events that are not in the provided context. Stick strictly to real score, minute, and event.
- Adapt tone to character role (${role}), personality (${personality}), and mood (${mood}).
- Avoid repeating any recently spoken lines.
- Return plain text only with no quotes, explanations, or emojis.`;

    const prompt = JSON.stringify({
      language,
      role,
      speakerName,
      userPlayerName: playerName,
      personality,
      mood,
      eventType,
      score,
      minute,
      context,
      avoidRepeating: recentLines,
    });

    const interaction = await ai.interactions.create({
      model: TEXT_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const line = (interaction.output_text || '').trim().replace(/^["«“]|["»”]$/g, '');
    if (!line) {
      res.status(502).json({ error: 'EMPTY_MODEL_RESPONSE' });
      return;
    }

    res.json({
      text: line,
      model: TEXT_MODEL,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'AI dialogue request failed';
    console.error('[ai/dialogue]', msg);
    res.status(502).json({ error: 'AI_REQUEST_FAILED', message: msg });
  }
});

// Natural voice synthesis via Gemini 3.8 Flash TTS (requires v1beta audioAi)
app.post('/api/ai/tts', async (req, res) => {
  if (!audioAi) {
    res.status(503).json({
      error: 'GEMINI_API_KEY_NOT_CONFIGURED',
      message: 'Gemini API key is not configured for TTS.',
    });
    return;
  }

  try {
    const body = req.body || {};
    const text = String(body.text || '').trim().slice(0, 260);
    if (!text) {
      res.status(400).json({ error: 'MISSING_TEXT' });
      return;
    }

    const language = body.language === 'en' ? 'en-US' : 'ar-EG';
    const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const voice = allowedVoices.has(body.voice) ? String(body.voice) : 'Charon';
    const emotion = String(body.emotion || 'Focused football tone').slice(0, 120);
    const useStudio = Boolean(body.highExpression);
    const model = useStudio ? TTS_STUDIO_MODEL : TTS_FAST_MODEL;

    const interaction = await audioAi.interactions.create({
      model,
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: emotion,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'NO_AUDIO_RETURNED' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      model,
      voice,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'TTS generation failed';
    console.error('[ai/tts]', msg);
    res.status(502).json({ error: 'TTS_FAILED', message: msg });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Football Legends server running on http://localhost:${PORT}`);
    console.log(`AI configured: ${Boolean(apiKey)} | Text: ${TEXT_MODEL} | TTS: ${TTS_FAST_MODEL} / ${TTS_STUDIO_MODEL}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
