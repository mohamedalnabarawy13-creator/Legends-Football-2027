import React from 'react';
import {
  Award,
  BarChart3,
  ClipboardList,
  Coins,
  Cone,
  Play,
  RefreshCw,
  Settings,
  Trophy,
} from 'lucide-react';
import { BrandCrest } from './BrandCrest';
import type { SaveState } from '../game/types';
import type { HubSubModal } from './CareerHubPlayer';

interface CareerHubRefereeProps {
  save: SaveState;
  onStartMatch: () => void;
  onResumeMatch: () => void;
  onSwitchToPlayer: () => void;
  onOpenSettings: () => void;
  onOpenSub: (sub: HubSubModal) => void;
}

export const CareerHubReferee: React.FC<CareerHubRefereeProps> = ({
  save,
  onStartMatch,
  onResumeMatch,
  onSwitchToPlayer,
  onOpenSettings,
  onOpenSub,
}) => {
  const isAr = save.settings.language === 'ar';
  const canResume = save.savedMatch && save.savedMatch.career === 'referee';
  const acc =
    save.refereeStats.totalCalls > 0
      ? Math.round((save.refereeStats.correctCalls / save.refereeStats.totalCalls) * 100)
      : 100;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-[#040812] text-white overflow-hidden safe-pad flex flex-col justify-between"
    >
      {/* Original generated Referee key-art backdrop matching left panel of reference mockup! */}
      <img
        src="/src/assets/images/career_referee_art_1798712646046.jpg"
        alt="Referee"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-top opacity-70 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-l from-[#040812]/96 via-[#050d1e]/72 to-[#040812]/40 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#040812] via-[#040812]/55 to-transparent pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <BrandCrest size={38} />
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-[#071226]/90 border border-white/15 flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#f4c430]" />
            <span className="font-num font-bold text-sm text-white">{save.coins.toLocaleString()}</span>
          </div>
          <button
            onClick={() => onOpenSub('missions')}
            className="p-2 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#f4c430] transition cursor-pointer"
            title={isAr ? 'المهام' : 'Missions'}
          >
            <Trophy className="w-4 h-4 text-[#f4c430]" />
          </button>
          <button
            onClick={() => onOpenSub('decisions')}
            className="p-2 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#d8ff1c] transition cursor-pointer"
            title={isAr ? 'سجل القرارات' : 'Decision Log'}
          >
            <ClipboardList className="w-4 h-4 text-[#d8ff1c]" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-white/40 transition cursor-pointer"
            title={isAr ? 'الإعدادات' : 'Settings'}
          >
            <Settings className="w-4 h-4 text-white" />
          </button>
        </div>
      </header>

      {/* Main split */}
      <div className="relative z-10 flex-1 grid grid-cols-12 items-center gap-4 my-2 min-h-0">
        {/* Left referee latest challenge card */}
        <div className="col-span-6 lg:col-span-7 flex flex-col justify-end h-full pb-2">
          <div className="max-w-md fl-panel rounded-2xl p-4 border border-[#d8ff1c]/30">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-[#d8ff1c]">
                  {isAr ? 'أحدث التحديات التحكيمية' : 'Latest Officiating Assignment'}
                </div>
                <div className="text-lg font-extrabold text-white">
                  {isAr ? 'أدر مباراة حاسمة في الدوري' : 'Officiate a Decisive League Derby'}
                </div>
              </div>
              <div className="text-center px-3 py-1.5 rounded-xl bg-[#1a2208] border border-[#d8ff1c]/50">
                <div className="font-num text-xl font-extrabold text-[#d8ff1c] leading-none">{acc}%</div>
                <div className="text-[10px] text-[#cbd5e1]">{isAr ? 'الدقة' : 'ACC'}</div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center border-t border-white/10 pt-2.5">
              <div>
                <div className="font-num text-base font-bold text-white">{save.refereeStats.matchesOfficiated}</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'مباريات' : 'Matches'}</div>
              </div>
              <div>
                <div className="font-num text-base font-bold text-[#f4c430]">{save.refereeStats.varReviews}</div>
                <div className="text-[10px] text-[#94a3b8]">VAR</div>
              </div>
              <div>
                <div className="font-num text-base font-bold text-[#38bdf8]">{save.refereeStats.avgScore.toFixed(1)}</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'التقييم' : 'Rating'}</div>
              </div>
            </div>

            <div className="mt-2.5 text-[11px] text-[#f4c430] font-semibold">
              {isAr ? 'المكافأة: 1,000 عملة · شارة تحكيم النخبة' : 'Reward: 1,000 Coins · Elite Official Badge'}
            </div>
          </div>
        </div>

        {/* Dedicated Referee Career Menu */}
        <div className="col-span-6 lg:col-span-5 flex flex-col items-stretch justify-center gap-2 max-w-sm w-full justify-self-end">
          <div className="text-center mb-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-none">
              {isAr ? 'مهنة' : 'Referee'} <span className="text-[#22a7ff]">{isAr ? 'الحكم' : 'Career'}</span>
            </h1>
            <p className="text-xs text-[#cbd5e1] mt-1">
              {isAr ? 'إدارة المباريات .. واتخاذ القرارات' : 'Command the pitch · Decide every call'}
            </p>
          </div>

          <button
            onClick={onStartMatch}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#182208] to-[#2e3d0d] text-white font-bold text-sm fl-gold-ring flex items-center justify-between cursor-pointer hover:brightness-110 transition"
          >
            <span className="flex items-center gap-2.5">
              <Play className="w-4 h-4 text-[#d8ff1c] fill-[#d8ff1c]" />
              <span>{isAr ? 'بدء إدارة المباراة' : 'Start Assignment'}</span>
            </span>
            <span className="text-xs font-num text-[#d8ff1c]">VAR</span>
          </button>

          {canResume && (
            <button
              onClick={onResumeMatch}
              className="w-full py-2 px-4 rounded-xl bg-[#d8ff1c]/15 border border-[#d8ff1c]/70 text-[#d8ff1c] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'استكمال المباراة الحالية' : 'Resume Officiating'}</span>
            </button>
          )}

          <button
            onClick={() => onOpenSub('training')}
            className="w-full py-2 px-4 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#d8ff1c] text-white font-bold text-xs flex items-center gap-2.5 cursor-pointer"
          >
            <Cone className="w-4 h-4 text-[#d8ff1c]" />
            <span>{isAr ? 'تدريب الحكم وأنماط الصفارة' : 'Referee Drills & Whistle Guide'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onOpenSub('stats')}
              className="py-2 px-3 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#38bdf8] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>{isAr ? 'الإحصائيات' : 'Stats'}</span>
            </button>
            <button
              onClick={() => onOpenSub('ratings')}
              className="py-2 px-3 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#f4c430] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-[#f4c430]" />
              <span>{isAr ? 'لوحة التقييم' : 'Rating Board'}</span>
            </button>
            <button
              onClick={() => onOpenSub('decisions')}
              className="py-2 px-3 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#d8ff1c] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#d8ff1c]" />
              <span>{isAr ? 'سجل القرارات' : 'Decisions'}</span>
            </button>
            <button
              onClick={onSwitchToPlayer}
              className="py-2 px-3 rounded-xl bg-[#0d2445]/90 border border-[#38bdf8]/60 hover:border-[#38bdf8] text-[#63c5ff] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'مهنة اللاعب' : 'Player Career'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
