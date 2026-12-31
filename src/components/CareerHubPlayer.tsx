import React from 'react';
import {
  BarChart3,
  Coins,
  Dumbbell,
  Play,
  RefreshCw,
  Settings,
  Shield,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { BrandCrest } from './BrandCrest';
import type { PlayerRoleMode, SaveState } from '../game/types';

export type HubSubModal = 'training' | 'stats' | 'profile' | 'missions' | 'decisions' | 'ratings' | null;

interface CareerHubPlayerProps {
  save: SaveState;
  onStartMatch: (role: PlayerRoleMode) => void;
  onResumeMatch: () => void;
  onSwitchToReferee: () => void;
  onOpenSettings: () => void;
  onOpenSub: (sub: HubSubModal) => void;
}

export const CareerHubPlayer: React.FC<CareerHubPlayerProps> = ({
  save,
  onStartMatch,
  onResumeMatch,
  onSwitchToReferee,
  onOpenSettings,
  onOpenSub,
}) => {
  const isAr = save.settings.language === 'ar';
  const canResume = save.savedMatch && save.savedMatch.career === 'player';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 bg-[#040812] text-white overflow-hidden safe-pad flex flex-col justify-between"
    >
      {/* Dramatic stadium backdrop matching Player Career right panel of reference mockup */}
      <img
        src="/src/assets/images/hero_stadium_night_1798712645676.jpg"
        alt="Stadium"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-75 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-l from-[#040812]/95 via-[#071836]/70 to-[#040812]/35 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#040812] via-[#040812]/60 to-transparent pointer-events-none" />

      {/* Top bar matching reference coins/trophy/settings header */}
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
            title={isAr ? 'المهام والتحديات' : 'Missions'}
          >
            <Trophy className="w-4 h-4 text-[#f4c430]" />
          </button>
          <button
            onClick={() => onOpenSub('profile')}
            className="p-2 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#38bdf8] transition cursor-pointer"
            title={isAr ? 'الملف الشخصي' : 'Profile'}
          >
            <User className="w-4 h-4 text-[#63c5ff]" />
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

      {/* Main split layout: showcase card on one side, action stack on the other */}
      <div className="relative z-10 flex-1 grid grid-cols-12 items-center gap-4 my-2 min-h-0">
        {/* Player showcase column */}
        <div className="col-span-6 lg:col-span-7 flex flex-col justify-end h-full pb-2">
          <div className="max-w-md fl-panel rounded-2xl p-4 border border-[#38bdf8]/30">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#63c5ff]">
                  {isAr ? 'أنت النجم .. فأثبت نفسك' : 'You are the star · Prove yourself'}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
                  {save.playerName || (isAr ? 'محمود' : 'Legend')}
                </div>
              </div>
              <div className="text-center px-3 py-1.5 rounded-xl bg-[#0e2a5c] border border-[#38bdf8]/50">
                <div className="font-num text-2xl font-extrabold text-[#f4c430] leading-none">
                  {save.playerStats.overallRating}
                </div>
                <div className="text-[10px] text-[#cbd5e1]">OVR</div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 text-center border-t border-white/10 pt-2.5">
              <div>
                <div className="font-num text-base font-bold text-white">{save.playerStats.goals}</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'الأهداف' : 'Goals'}</div>
              </div>
              <div>
                <div className="font-num text-base font-bold text-white">{save.playerStats.assists}</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'الصناعة' : 'Assists'}</div>
              </div>
              <div>
                <div className="font-num text-base font-bold text-white">{save.playerStats.saves}</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'التصديات' : 'Saves'}</div>
              </div>
              <div>
                <div className="font-num text-base font-bold text-[#38bdf8]">LV.{save.playerStats.level}</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'المستوى' : 'Level'}</div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#cbd5e1] bg-white/5 rounded-xl px-3 py-2">
              <span className="font-semibold">{isAr ? 'أحدث البطولات: كأس النخبة للأندية' : 'Featured: Elite Champions Cup'}</span>
              <span className="font-num text-[#f4c430]">STR vs ROY</span>
            </div>
          </div>
        </div>

        {/* Dedicated Player Career Action Menu (matching reference mockup) */}
        <div className="col-span-6 lg:col-span-5 flex flex-col items-stretch justify-center gap-2 max-w-sm w-full justify-self-end">
          <div className="text-center mb-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-none">
              {isAr ? 'مهنة' : 'Player'} <span className="text-[#22a7ff]">{isAr ? 'اللاعب' : 'Career'}</span>
            </h1>
            <p className="text-xs text-[#cbd5e1] mt-1">
              {isAr ? 'حقق المجد .. واصنع أسطورتك' : 'Chase glory · Build your legend'}
            </p>
          </div>

          <button
            onClick={() => onStartMatch('outfield')}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0e2a5c] to-[#1b4b9c] text-white font-bold text-sm fl-gold-ring flex items-center justify-between cursor-pointer hover:brightness-110 transition"
          >
            <span className="flex items-center gap-2.5">
              <Play className="w-4 h-4 text-[#f4c430] fill-[#f4c430]" />
              <span>{isAr ? 'بدء مباراة (لاعب وسط / هجوم)' : 'Play Match (Outfield)'}</span>
            </span>
            <span className="text-xs font-num text-[#f4c430]">#10</span>
          </button>

          <button
            onClick={() => onStartMatch('goalkeeper')}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0a1830]/92 border border-[#38bdf8]/45 hover:border-[#38bdf8] text-white font-bold text-sm flex items-center justify-between cursor-pointer transition"
          >
            <span className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-[#b7f51b]" />
              <span>{isAr ? 'اللعب كحارس مرمى' : 'Play as Goalkeeper'}</span>
            </span>
            <span className="text-xs font-num text-[#b7f51b]">#1</span>
          </button>

          {canResume && (
            <button
              onClick={onResumeMatch}
              className="w-full py-2 px-4 rounded-xl bg-[#22a7ff]/20 border border-[#38bdf8] text-[#63c5ff] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? `استكمال المباراة (${save.savedMatch!.homeScore}-${save.savedMatch!.awayScore})`
                  : `Resume Match (${save.savedMatch!.homeScore}-${save.savedMatch!.awayScore})`}
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onOpenSub('training')}
              className="py-2 px-3 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#38bdf8] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Dumbbell className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>{isAr ? 'التدريب والتطوير' : 'Training'}</span>
            </button>
            <button
              onClick={() => onOpenSub('stats')}
              className="py-2 px-3 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#38bdf8] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>{isAr ? 'الإحصائيات' : 'Statistics'}</span>
            </button>
            <button
              onClick={() => onOpenSub('missions')}
              className="py-2 px-3 rounded-xl bg-[#071226]/90 border border-white/15 hover:border-[#f4c430] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-[#f4c430]" />
              <span>{isAr ? 'تحقيق الأهداف' : 'Missions'}</span>
            </button>
            <button
              onClick={onSwitchToReferee}
              className="py-2 px-3 rounded-xl bg-[#1a2208]/90 border border-[#d8ff1c]/50 hover:border-[#d8ff1c] text-[#d8ff1c] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'مهنة الحكم' : 'Referee Mode'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
