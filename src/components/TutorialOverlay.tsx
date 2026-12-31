import React, { useState } from 'react';
import { ArrowDownLeft, ArrowDownRight, ArrowUpLeft, ArrowUpRight, SkipForward, CheckCircle2 } from 'lucide-react';
import type { Language } from '../game/types';

export type TutorialTrack = 'player' | 'goalkeeper' | 'referee';

interface TutorialStep {
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  anchor: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'bottom-center';
}

const TRACK_STEPS: Record<TutorialTrack, TutorialStep[]> = {
  player: [
    {
      titleAr: 'جويستيك الحركة والتحكم',
      titleEn: 'Movement Joystick',
      bodyAr: 'استخدم الجويستيك أسفل اليسار (أو مفاتيح WASD) لتحريك لاعبك وتوجيه المراوغة والتمرير.',
      bodyEn: 'Use the bottom-left joystick (or WASD) to move, dribble, and aim your passes.',
      anchor: 'bottom-left',
    },
    {
      titleAr: 'التمرير، البينية، والتسديد',
      titleEn: 'Pass, Through Ball & Shoot',
      bodyAr: 'الأزرار أسفل اليمين تمنحك تحكمًا مباشرًا: تمرير دقيق، بينية خلف الدفاع، تسديد قوي، وجري سريع.',
      bodyEn: 'Bottom-right buttons give direct control: Pass, Through Ball, Power Shoot, and Sprint.',
      anchor: 'bottom-right',
    },
    {
      titleAr: 'طلب التبديل والاستراحة (II)',
      titleEn: 'Sub Request & Cooling Break (II)',
      bodyAr: 'أعلى اليمين يمكنك طلب تبديل أو Cooling Break. القرار يتأخر قليلًا ويكون واقعيًا دون إيقاف المباراة.',
      bodyEn: 'Top-right lets you request a Sub or Cooling Break. Coach/Ref verdicts arrive dynamically without freezing play.',
      anchor: 'top-right',
    },
    {
      titleAr: 'الخريطة المصغرة الوحيدة',
      titleEn: 'Single Tactical Minimap',
      bodyAr: 'خريطة واحدة فقط أسفل المنتصف تعرض موقعك (سماوي) وزملاءك والخصوم والحكم والكرة.',
      bodyEn: 'One clean minimap at bottom-center tracks you (cyan), teammates, opponents, ref, and ball.',
      anchor: 'bottom-center',
    },
  ],
  goalkeeper: [
    {
      titleAr: 'منظور خلف الشبكة',
      titleEn: 'Behind-the-Net Camera',
      bodyAr: 'شاهد المهاجمين والكرة عبر شبكة المرمى لتحديد زاوية التسديدة مبكرًا.',
      bodyEn: 'Read strikers and incoming shots straight through the goal net.',
      anchor: 'bottom-center',
    },
    {
      titleAr: 'تحريك الحارس والارتماء اليدوي',
      titleEn: 'Move & Direct Dive Control',
      bodyAr: 'وجّه الجويستيك نحو اليمين أو اليسار أو الأعلى ثم اضغط «ارتماء». اتجاه الارتماء يتبع تحكمك فقط!',
      bodyEn: 'Point the joystick left, right, or forward then tap DIVE. Direction always strictly follows your input!',
      anchor: 'bottom-right',
    },
  ],
  referee: [
    {
      titleAr: 'التحرك وسط اللاعبين',
      titleEn: 'Ref Positioning',
      bodyAr: 'استخدم الجويستيك للركض ومتابعة الكرة من زاوية رؤية واضحة كحكم الساحة.',
      bodyEn: 'Use the joystick to stay close to play and track challenges with clear sightlines.',
      anchor: 'bottom-left',
    },
    {
      titleAr: 'زر الصفارة والقرار (3 ثوانٍ)',
      titleEn: 'Whistle & 3-Second Decision Menu',
      bodyAr: 'اضغط زر الصفارة (قصيرة/طويلة/متتالية). بعد 3 ثوانٍ من ترك الزر تظهر القرارات أعلى اليمين فقط.',
      bodyEn: 'Press Whistle (short/long/double). 3 seconds after release, decision choices appear top-right only.',
      anchor: 'bottom-right',
    },
    {
      titleAr: 'البطاقات والاعتراضات وVAR',
      titleEn: 'Cards, Protests & VAR',
      bodyAr: 'أخرج البطاقة الصفراء أو الحمراء بحركة حقيقية. زر VAR يظهر فقط عند وجود لقطة قابلة للمراجعة!',
      bodyEn: 'Raise yellow/red cards physically. The VAR button appears ONLY when a reviewable incident occurs!',
      anchor: 'top-right',
    },
  ],
};

interface TutorialOverlayProps {
  language: Language;
  track: TutorialTrack;
  onFinish: () => void;
  onSkip: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ language, track, onFinish, onSkip }) => {
  const isAr = language === 'ar';
  const steps = TRACK_STEPS[track];
  const [idx, setIdx] = useState(0);
  const step = steps[idx];

  const posClass =
    step.anchor === 'bottom-left'
      ? 'bottom-[24%] left-[4%]'
      : step.anchor === 'bottom-right'
      ? 'bottom-[24%] right-[4%]'
      : step.anchor === 'top-right'
      ? 'top-[18%] right-[4%]'
      : step.anchor === 'top-left'
      ? 'top-[18%] left-[4%]'
      : 'bottom-[22%] left-1/2 -translate-x-1/2';

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 pointer-events-none">
      {/* Subtle perimeter highlight card that never covers the center pitch */}
      <div
        className={`absolute ${posClass} pointer-events-auto w-[min(320px,84vw)] fl-panel-dark rounded-2xl p-3.5 border border-[#f4c430]/75 shadow-[0_12px_40px_rgba(0,0,0,0.65)] animate-fl-fade`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 text-[#f4c430] text-xs font-bold">
            {step.anchor === 'bottom-left' && <ArrowDownLeft className="w-4 h-4" />}
            {step.anchor === 'bottom-right' && <ArrowDownRight className="w-4 h-4" />}
            {step.anchor === 'top-right' && <ArrowUpRight className="w-4 h-4" />}
            {step.anchor === 'top-left' && <ArrowUpLeft className="w-4 h-4" />}
            {step.anchor === 'bottom-center' && <CheckCircle2 className="w-4 h-4" />}
            <span>
              {isAr ? `الخطوة ${idx + 1} من ${steps.length}` : `Step ${idx + 1} of ${steps.length}`}
            </span>
          </div>
          <button
            onClick={onSkip}
            className="text-[11px] text-[#94a3b8] hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>{isAr ? 'تخطي' : 'Skip'}</span>
          </button>
        </div>

        <h3 className="text-sm font-extrabold text-white">{isAr ? step.titleAr : step.titleEn}</h3>
        <p className="mt-1 text-xs text-[#cbd5e1] leading-relaxed">{isAr ? step.bodyAr : step.bodyEn}</p>

        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            onClick={() => {
              if (idx + 1 < steps.length) setIdx(idx + 1);
              else onFinish();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#22a7ff] hover:bg-[#38bdf8] text-[#041022] font-extrabold text-xs cursor-pointer"
          >
            {idx + 1 < steps.length ? (isAr ? 'فهمت · التالي' : 'Got it · Next') : isAr ? 'ابدأ اللعب' : 'Start Playing'}
          </button>
        </div>
      </div>
    </div>
  );
};
