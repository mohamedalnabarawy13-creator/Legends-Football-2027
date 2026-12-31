import React from 'react';
import { Award, CheckCircle2, ClipboardList, Coins, Dumbbell, Trophy, User, Volume2, X } from 'lucide-react';
import { audioEngine } from '../game/audioEngine';
import type { CareerMode, SaveState } from '../game/types';
import type { HubSubModal } from './CareerHubPlayer';

interface SubPagesModalProps {
  active: Exclude<HubSubModal, null>;
  career: CareerMode;
  save: SaveState;
  onClaimMission: (missionId: string) => void;
  onTrainAttribute: (attr: 'shootingAttr' | 'passingAttr' | 'speedAttr' | 'dribblingAttr' | 'gkAttr' | 'staminaAttr' | 'fitness') => void;
  onClose: () => void;
}

export const SubPagesModal: React.FC<SubPagesModalProps> = ({
  active,
  career,
  save,
  onClaimMission,
  onTrainAttribute,
  onClose,
}) => {
  const isAr = save.settings.language === 'ar';

  const titleMap: Record<Exclude<HubSubModal, null>, { ar: string; en: string }> = {
    training: { ar: career === 'referee' ? 'تدريب الحكم وأنماط الصفارة' : 'التدريب وتطوير المهارات', en: career === 'referee' ? 'Referee Drills & Whistle Guide' : 'Training & Skill Upgrades' },
    stats: { ar: 'الإحصائيات التفصيلية', en: 'Career Statistics' },
    profile: { ar: 'الملف الشخصي', en: 'Player Profile' },
    missions: { ar: 'المهام والتحديات', en: 'Missions & Challenges' },
    decisions: { ar: 'سجل القرارات التحكيمية', en: 'Referee Decision Log' },
    ratings: { ar: 'لوحة التقييم واللجنة الفنية', en: 'Rating Board & Federation' },
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center safe-pad">
      <div className="w-full max-w-2xl max-h-[86vh] fl-panel-dark rounded-2xl border border-white/20 flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
            {active === 'training' && <Dumbbell className="w-5 h-5 text-[#38bdf8]" />}
            {active === 'missions' && <Trophy className="w-5 h-5 text-[#f4c430]" />}
            {active === 'decisions' && <ClipboardList className="w-5 h-5 text-[#d8ff1c]" />}
            {active === 'ratings' && <Award className="w-5 h-5 text-[#f4c430]" />}
            {active === 'profile' && <User className="w-5 h-5 text-[#63c5ff]" />}
            <span>{isAr ? titleMap[active].ar : titleMap[active].en}</span>
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto fl-scroll text-xs space-y-3">
          {/* TRAINING */}
          {active === 'training' && career === 'player' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { k: 'shootingAttr', ar: 'التسديد والقوة', en: 'Shooting Power', v: save.playerStats.shootingAttr },
                  { k: 'passingAttr', ar: 'دقة التمرير', en: 'Passing Accuracy', v: save.playerStats.passingAttr },
                  { k: 'dribblingAttr', ar: 'المراوغة والتحكم', en: 'Dribbling & Control', v: save.playerStats.dribblingAttr },
                  { k: 'speedAttr', ar: 'السرعة والتسارع', en: 'Pace & Sprint', v: save.playerStats.speedAttr },
                  { k: 'gkAttr', ar: 'حراسة المرمى والارتماء', en: 'Goalkeeping & Diving', v: save.playerStats.gkAttr },
                  { k: 'staminaAttr', ar: 'التحمل البدني', en: 'Stamina & Engine', v: save.playerStats.staminaAttr },
                ] as const
              ).map((item) => (
                <div key={item.k} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-white">{isAr ? item.ar : item.en}</div>
                    <div className="font-num text-lg font-extrabold text-[#38bdf8]">{item.v}</div>
                  </div>
                  <button
                    disabled={save.coins < 300 || item.v >= 99}
                    onClick={() => onTrainAttribute(item.k)}
                    className="px-3 py-2 rounded-lg bg-[#22a7ff] hover:bg-[#38bdf8] text-[#041022] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>+1 (300)</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {active === 'training' && career === 'referee' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white/5 border border-[#d8ff1c]/30">
                <div className="font-bold text-[#d8ff1c] mb-2">
                  {isAr ? 'دليل أنماط الصفارة التفاعلي (اضغط للاستماع)' : 'Interactive Whistle Pattern Guide (Tap to Hear)'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'short', ar: 'صفارة قصيرة', en: 'Short', hintAr: 'إيقاف / مخالفة', hintEn: 'Stop / Foul' },
                      { id: 'double_short', ar: 'صفارتان قصيرتان', en: 'Double Short', hintAr: 'تنبيه اللاعبين', hintEn: 'Alert Players' },
                      { id: 'long', ar: 'صفارة طويلة', en: 'Long', hintAr: 'قرار حاسم', hintEn: 'Major Stop' },
                      { id: 'full_time', ar: 'تسلسل النهاية', en: 'Full Time', hintAr: 'نهاية المباراة', hintEn: 'End Match' },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.id}
                      onClick={() => audioEngine.playWhistle(w.id)}
                      className="p-3 rounded-xl bg-[#0b162b] border border-white/15 hover:border-[#f4c430] flex flex-col items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-5 h-5 text-[#f4c430]" />
                      <span className="font-bold text-white">{isAr ? w.ar : w.en}</span>
                      <span className="text-[10px] text-[#94a3b8]">{isAr ? w.hintAr : w.hintEn}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white">{isAr ? 'تطوير اللياقة والتمركز' : 'Upgrade Fitness & Positioning'}</div>
                  <div className="font-num text-[#d8ff1c] font-bold">
                    {save.refereeStats.fitnessRating} / {save.refereeStats.positioningRating}
                  </div>
                </div>
                <button
                  disabled={save.coins < 300}
                  onClick={() => onTrainAttribute('fitness')}
                  className="px-4 py-2 rounded-lg bg-[#d8ff1c] text-[#0b1204] font-extrabold cursor-pointer disabled:opacity-40"
                >
                  +2 (300)
                </button>
              </div>
            </div>
          )}

          {/* MISSIONS */}
          {active === 'missions' && (
            <div className="space-y-2.5">
              {save.missions
                .filter((m) => m.career === career)
                .map((m) => {
                  const done = m.progress >= m.target;
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-white/5 border border-white/15 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-white">{isAr ? m.titleAr : m.titleEn}</div>
                        <div className="text-[11px] text-[#94a3b8]">{isAr ? m.descAr : m.descEn}</div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden max-w-xs">
                          <div
                            className="h-full bg-[#f4c430]"
                            style={{ width: `${Math.min(100, (m.progress / m.target) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-num text-xs text-[#cbd5e1]">
                          {Math.min(m.progress, m.target)}/{m.target}
                        </span>
                        {m.claimed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#22c55e]" />
                        ) : (
                          <button
                            disabled={!done}
                            onClick={() => onClaimMission(m.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#f4c430] text-[#1a1302] font-extrabold cursor-pointer disabled:opacity-35"
                          >
                            {m.rewardCoins}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* STATS */}
          {active === 'stats' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              {(career === 'player'
                ? [
                    { l: isAr ? 'المباريات' : 'Matches', v: save.playerStats.matches },
                    { l: isAr ? 'الفوز' : 'Wins', v: save.playerStats.wins },
                    { l: isAr ? 'الأهداف' : 'Goals', v: save.playerStats.goals },
                    { l: isAr ? 'الصناعة' : 'Assists', v: save.playerStats.assists },
                    { l: isAr ? 'التمريرات' : 'Passes', v: save.playerStats.passesCompleted },
                    { l: isAr ? 'تصديات الحارس' : 'GK Saves', v: save.playerStats.saves },
                  ]
                : [
                    { l: isAr ? 'مباريات محكّمة' : 'Matches', v: save.refereeStats.matchesOfficiated },
                    { l: isAr ? 'قرارات صحيحة' : 'Correct Calls', v: save.refereeStats.correctCalls },
                    { l: isAr ? 'بطاقات صفراء' : 'Yellow Cards', v: save.refereeStats.yellowCards },
                    { l: isAr ? 'بطاقات حمراء' : 'Red Cards', v: save.refereeStats.redCards },
                    { l: isAr ? 'ركلات جزاء' : 'Penalties', v: save.refereeStats.penaltiesAwarded },
                    { l: isAr ? 'مراجعات VAR' : 'VAR Reviews', v: save.refereeStats.varReviews },
                  ]
              ).map((stat, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="font-num text-2xl font-extrabold text-[#38bdf8]">{stat.v}</div>
                  <div className="text-[11px] text-[#94a3b8] mt-0.5">{stat.l}</div>
                </div>
              ))}
            </div>
          )}

          {/* PROFILE */}
          {active === 'profile' && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/15 flex items-center justify-between gap-4">
              <div>
                <div className="text-xl font-extrabold text-white">{save.playerName || 'Legend'}</div>
                <div className="text-[#63c5ff] font-semibold mt-0.5">
                  {isAr ? 'مهاجم / صانع ألعاب · حارس · حكم دولي' : 'Playmaker / Goalkeeper / International Official'}
                </div>
                <div className="mt-2 text-[#94a3b8]">
                  {isAr ? `العملات: ${save.coins.toLocaleString()} · المستوى: ${save.playerStats.level}` : `Coins: ${save.coins.toLocaleString()} · Level: ${save.playerStats.level}`}
                </div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-[#0e2a5c] border border-[#f4c430]/70 text-center">
                <div className="font-num text-3xl font-extrabold text-[#f4c430]">{save.playerStats.overallRating}</div>
                <div className="text-[10px] text-white">OVR</div>
              </div>
            </div>
          )}

          {/* REFEREE DECISION LOG */}
          {active === 'decisions' && (
            <div className="space-y-2">
              {save.decisionLog.length === 0 ? (
                <div className="text-center py-8 text-[#94a3b8]">
                  {isAr ? 'لا توجد قرارات مسجّلة بعد. ابدأ إدارة مباراة لتسجيل قراراتك هنا.' : 'No recorded calls yet. Start officiating to log decisions.'}
                </div>
              ) : (
                save.decisionLog.slice(0, 20).map((d) => (
                  <div key={d.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="font-num text-[#f4c430] font-bold">{d.minute}'</span>{' '}
                      <span className="font-bold text-white uppercase">{d.decision.replace('_', ' ')}</span>
                      {d.varUsed && <span className="ml-2 text-[#38bdf8] font-bold">· VAR</span>}
                      <div className="text-[10px] text-[#94a3b8]">{isAr ? d.noteAr : d.noteEn}</div>
                    </div>
                    <span className={`font-bold ${d.correct ? 'text-[#22c55e]' : 'text-red-400'}`}>
                      {d.correct ? (isAr ? 'صحيح ✓' : 'Correct') : isAr ? 'ملاحظة' : 'Review'}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* RATINGS & FEDERATION BOARD */}
          {active === 'ratings' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-white/5 border border-[#f4c430]/35 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white">{isAr ? 'تصنيف الاتحاد العام للحكام' : 'Federation Official Standing'}</div>
                  <div className="text-[11px] text-[#94a3b8]">
                    {save.refereeStats.suspensionMatches > 0
                      ? isAr ? `إيقاف مؤقت: ${save.refereeStats.suspensionMatches} مباراة` : `Suspended: ${save.refereeStats.suspensionMatches} matches`
                      : isAr ? 'الحالة: مؤهل لإدارة قمم الدوري' : 'Status: Cleared for Marquee Fixtures'}
                  </div>
                </div>
                <div className="font-num text-3xl font-extrabold text-[#d8ff1c]">
                  {save.refereeStats.avgScore.toFixed(1)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[#94a3b8]">{isAr ? 'اللياقة' : 'Fitness'}</div>
                  <div className="font-num text-lg font-bold text-white">{save.refereeStats.fitnessRating}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[#94a3b8]">{isAr ? 'التمركز' : 'Positioning'}</div>
                  <div className="font-num text-lg font-bold text-white">{save.refereeStats.positioningRating}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
