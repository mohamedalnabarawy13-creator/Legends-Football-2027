import React, { useEffect, useState } from 'react';
import { BookOpen, Cpu, Sliders, Volume2, X } from 'lucide-react';
import { fetchAiStatus, type AiStatusInfo } from '../game/aiService';
import { getTotalBankDiversityCount } from '../game/dialogueBank';
import type { AudioVolumes, CameraPerspective, GameSettings, GraphicsQuality, Language } from '../game/types';
import type { TutorialTrack } from './TutorialOverlay';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onUpdateVolume: (channel: keyof AudioVolumes, val: number) => void;
  onReplayTutorial: (track: TutorialTrack) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onUpdateVolume,
  onReplayTutorial,
  onClose,
}) => {
  const isAr = settings.language === 'ar';
  const [aiStatus, setAiStatus] = useState<AiStatusInfo | null>(null);

  useEffect(() => {
    void fetchAiStatus().then(setAiStatus);
  }, []);

  const channels: Array<{ key: keyof AudioVolumes; ar: string; en: string }> = [
    { key: 'dialogue', ar: 'حوار اللاعبين والحكم', en: 'Player & Ref Dialogue' },
    { key: 'commentary', ar: 'التعليق الصوتي', en: 'Commentary' },
    { key: 'crowd', ar: 'صوت الجمهور', en: 'Stadium Crowd' },
    { key: 'sfx', ar: 'المؤثرات والصفارة', en: 'SFX & Whistle' },
    { key: 'music', ar: 'الموسيقى الافتتاحية', en: 'Menu Atmosphere' },
  ];

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center safe-pad">
      <div className="w-full max-w-2xl max-h-[88vh] fl-panel-dark rounded-2xl border border-white/20 flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#38bdf8]" />
            <h2 className="text-lg font-extrabold text-white">{isAr ? 'الإعدادات' : 'Settings'}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto fl-scroll grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Audio channels */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 font-bold text-[#63c5ff]">
              <Volume2 className="w-4 h-4" />
              <span>{isAr ? 'قنوات الصوت المستقلة' : 'Independent Audio Channels'}</span>
            </div>
            {channels.map((ch) => (
              <div key={ch.key} className="space-y-1">
                <div className="flex items-center justify-between text-[#cbd5e1]">
                  <span>{isAr ? ch.ar : ch.en}</span>
                  <span className="font-num text-white">{Math.round(settings.volumes[ch.key] * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volumes[ch.key]}
                  onChange={(e) => onUpdateVolume(ch.key, Number(e.target.value))}
                  className="w-full accent-[#22a7ff] cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* Controls, graphics, language & AI transparency */}
          <div className="space-y-3.5">
            <div>
              <label className="block font-bold text-[#cbd5e1] mb-1.5">{isAr ? 'اللغة' : 'Language'}</label>
              <div className="grid grid-cols-2 gap-2">
                {(['ar', 'en'] as Language[]).map((lng) => (
                  <button
                    key={lng}
                    onClick={() => onUpdate({ language: lng })}
                    className={`py-2 rounded-lg border font-bold cursor-pointer ${
                      settings.language === lng
                        ? 'bg-[#22a7ff]/25 border-[#38bdf8] text-white'
                        : 'bg-white/5 border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    {lng === 'ar' ? 'العربية (RTL)' : 'English (LTR)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#cbd5e1] mb-1.5">
                {isAr ? 'جودة الرسوميات ثلاثية الأبعاد' : '3D Graphics Quality'}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['auto', 'low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => onUpdate({ graphics: q })}
                    className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                      settings.graphics === q
                        ? 'bg-[#22a7ff]/25 border-[#38bdf8] text-white'
                        : 'bg-white/5 border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    {q === 'auto'
                      ? isAr ? 'تلقائي' : 'Auto'
                      : q === 'low'
                      ? isAr ? 'منخفضة' : 'Low'
                      : q === 'medium'
                      ? isAr ? 'متوسطة' : 'Med'
                      : isAr ? 'عالية' : 'High'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#cbd5e1] mb-1.5">
                {isAr ? 'منظور كاميرا اللاعب' : 'Player Camera'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['immersive', 'follow'] as CameraPerspective[]).map((cam) => (
                  <button
                    key={cam}
                    onClick={() => onUpdate({ camera: cam })}
                    className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                      settings.camera === cam
                        ? 'bg-[#22a7ff]/25 border-[#38bdf8] text-white'
                        : 'bg-white/5 border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    {cam === 'immersive' ? (isAr ? 'غَمر قريب' : 'Immersive Close') : isAr ? 'متابعة' : 'Broadcast Follow'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onUpdate({ vibration: !settings.vibration })}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  settings.vibration ? 'bg-[#22c55e]/20 border-[#22c55e]/60 text-white' : 'bg-white/5 border-white/15 text-[#94a3b8]'
                }`}
              >
                {isAr ? 'اهتزاز الهاتف' : 'Haptics'}: {settings.vibration ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => onUpdate({ aiLiveDialogue: !settings.aiLiveDialogue })}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  settings.aiLiveDialogue ? 'bg-[#22a7ff]/20 border-[#38bdf8]/60 text-white' : 'bg-white/5 border-white/15 text-[#94a3b8]'
                }`}
              >
                {isAr ? 'حوار AI مباشر' : 'Live AI Dialogue'}: {settings.aiLiveDialogue ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => onUpdate({ aiLiveTts: !settings.aiLiveTts })}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  settings.aiLiveTts ? 'bg-[#22a7ff]/20 border-[#38bdf8]/60 text-white' : 'bg-white/5 border-white/15 text-[#94a3b8]'
                }`}
              >
                {isAr ? 'صوت TTS طبيعي' : 'AI Voices'}: {settings.aiLiveTts ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Replay Tutorials */}
            <div className="pt-2 border-t border-white/10">
              <div className="flex items-center gap-1.5 font-bold text-[#f4c430] mb-1.5">
                <BookOpen className="w-4 h-4" />
                <span>{isAr ? 'إعادة الدليل التعليمي' : 'Replay Interactive Tutorial'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => onReplayTutorial('player')}
                  className="py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 font-bold cursor-pointer"
                >
                  {isAr ? 'اللاعب' : 'Player'}
                </button>
                <button
                  onClick={() => onReplayTutorial('goalkeeper')}
                  className="py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 font-bold cursor-pointer"
                >
                  {isAr ? 'الحارس' : 'GK'}
                </button>
                <button
                  onClick={() => onReplayTutorial('referee')}
                  className="py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 font-bold cursor-pointer"
                >
                  {isAr ? 'الحكم' : 'Referee'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* AI Model Transparency Footer (honest disclosure!) */}
        <div className="px-5 py-2.5 bg-[#040a16] border-t border-white/10 text-[11px] text-[#94a3b8] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
            <span>
              {aiStatus
                ? isAr
                  ? aiStatus.textModelNoteAr
                  : aiStatus.textModelNoteEn
                : isAr
                ? 'جاري فحص حالة نماذج الذكاء الاصطناعي...'
                : 'Checking AI model availability...'}
            </span>
          </div>
          <span className="font-num text-[#63c5ff]">
            TTS: gemini-3.8-flash-tts · Bank: {getTotalBankDiversityCount().toLocaleString()}+
          </span>
        </div>
      </div>
    </div>
  );
};
