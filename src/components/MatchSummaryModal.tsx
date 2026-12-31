import React from 'react';
import { Award, Coins, Home, RotateCcw } from 'lucide-react';
import type { Language, MatchSummaryData } from '../game/types';

interface MatchSummaryModalProps {
  language: Language;
  summary: MatchSummaryData;
  onPlayAgain: () => void;
  onReturnHub: () => void;
}

export const MatchSummaryModal: React.FC<MatchSummaryModalProps> = ({
  language,
  summary,
  onPlayAgain,
  onReturnHub,
}) => {
  const isAr = language === 'ar';
  const isRef = summary.career === 'referee';

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center safe-pad">
      <div className="w-full max-w-xl fl-panel-dark rounded-2xl border-2 border-[#f4c430]/60 p-6 animate-fl-fade">
        <div className="text-center">
          <div className="text-xs font-bold text-[#38bdf8] tracking-wide">
            {isRef ? (isAr ? 'تقرير لجنة الحكام الرسمي' : 'Official Referee Evaluation') : isAr ? 'صافرة النهاية' : 'Full-Time Whistle'}
          </div>
          <div className="mt-2 font-display text-4xl sm:text-5xl font-extrabold text-white tracking-wide" dir="ltr">
            {summary.homeCode} <span className="text-[#f4c430]">{summary.homeScore} - {summary.awayScore}</span> {summary.awayCode}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <Award className="w-4 h-4 text-[#f4c430] mx-auto mb-1" />
            <div className="font-num text-2xl font-extrabold text-white">{summary.rating}</div>
            <div className="text-[10px] text-[#94a3b8]">{isAr ? 'التقييم' : 'Rating'}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <Coins className="w-4 h-4 text-[#f4c430] mx-auto mb-1" />
            <div className="font-num text-2xl font-extrabold text-[#f4c430]">+{summary.coinsEarned}</div>
            <div className="text-[10px] text-[#94a3b8]">{isAr ? 'العملات' : 'Coins'}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="font-num text-2xl font-extrabold text-[#38bdf8]">+{summary.xpEarned}</div>
            <div className="text-[10px] text-[#94a3b8]">XP</div>
          </div>
        </div>

        {isRef ? (
          <div className="mt-4 p-3.5 rounded-xl bg-white/5 border border-[#d8ff1c]/30 text-xs space-y-2">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="font-num font-bold text-[#d8ff1c]">{summary.refAccuracy}%</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'الدقة' : 'Accuracy'}</div>
              </div>
              <div>
                <div className="font-num font-bold text-white">{summary.refPositioning}%</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'التمركز' : 'Positioning'}</div>
              </div>
              <div>
                <div className="font-num font-bold text-white">{summary.refFitness}%</div>
                <div className="text-[10px] text-[#94a3b8]">{isAr ? 'اللياقة' : 'Fitness'}</div>
              </div>
              <div>
                <div className="font-num font-bold text-[#38bdf8]">{summary.refVarScore}%</div>
                <div className="text-[10px] text-[#94a3b8]">VAR</div>
              </div>
            </div>
            <div className="pt-2 border-t border-white/10 text-[#e2e8f0] text-center">
              {isAr ? summary.refVerdictAr : summary.refVerdictEn}
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs bg-white/5 rounded-xl p-3 border border-white/10">
            <div>
              <div className="font-num text-lg font-bold text-white">{summary.userGoals}</div>
              <div className="text-[10px] text-[#94a3b8]">{isAr ? 'أهداف' : 'Goals'}</div>
            </div>
            <div>
              <div className="font-num text-lg font-bold text-white">{summary.userAssists}</div>
              <div className="text-[10px] text-[#94a3b8]">{isAr ? 'صناعة' : 'Assists'}</div>
            </div>
            <div>
              <div className="font-num text-lg font-bold text-white">{summary.userPasses}</div>
              <div className="text-[10px] text-[#94a3b8]">{isAr ? 'تمريرات' : 'Passes'}</div>
            </div>
            <div>
              <div className="font-num text-lg font-bold text-[#b7f51b]">{summary.userSaves}</div>
              <div className="text-[10px] text-[#94a3b8]">{isAr ? 'تصديات' : 'Saves'}</div>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-3">
          <button
            onClick={onReturnHub}
            className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{isAr ? 'العودة إلى المسيرة' : 'Career Hub'}</span>
          </button>
          <button
            onClick={onPlayAgain}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#1b72e8] to-[#22a7ff] text-white font-bold text-sm fl-gold-ring flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isAr ? 'مباراة جديدة' : 'Play Again'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
