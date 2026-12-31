import React from 'react';
import {
  Camera,
  Flag,
  HeartPulse,
  Pause,
  Play,
  RefreshCw,
  Send,
  Shield,
  Target,
  Video,
  Volume2,
  Zap,
} from 'lucide-react';
import { VirtualJoystick } from './VirtualJoystick';
import type { CareerMode, HudSnapshot, Language, PlayerRoleMode, RefereeDecisionType } from '../game/types';

interface MatchHUDProps {
  hud: HudSnapshot;
  career: CareerMode;
  playerRole: PlayerRoleMode;
  language: Language;
  onJoystick: (x: number, y: number) => void;
  onSprint: (held: boolean) => void;
  onPass: () => void;
  onThroughBall: () => void;
  onShoot: () => void;
  onSwitchPlayer: () => void;
  onRequestSub: () => void;
  onRequestCoolingBreak: () => void;
  onGkDive: () => void;
  onWhistleDown: () => void;
  onWhistleUp: () => void;
  onDecision: (d: RefereeDecisionType) => void;
  onSetDecisionTeam: (t: 'home' | 'away') => void;
  onTriggerVar: () => void;
  onToggleCamera: () => void;
  onTogglePause: () => void;
}

export const MatchHUD: React.FC<MatchHUDProps> = ({
  hud,
  career,
  playerRole,
  language,
  onJoystick,
  onSprint,
  onPass,
  onThroughBall,
  onShoot,
  onSwitchPlayer,
  onRequestSub,
  onRequestCoolingBreak,
  onGkDive,
  onWhistleDown,
  onWhistleUp,
  onDecision,
  onSetDecisionTeam,
  onTriggerVar,
  onToggleCamera,
  onTogglePause,
}) => {
  const isAr = language === 'ar';
  const isGk = career === 'player' && playerRole === 'goalkeeper';
  const isRef = career === 'referee';

  return (
    <div dir="ltr" className="fixed inset-0 z-20 pointer-events-none safe-pad flex flex-col justify-between overflow-hidden">
      {/* === TOP ROW: Scoreboard + Clock + Camera (Top Left) & Contextual Controls (Top Right) === */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-left scoreboard cluster matching ALL reference screenshots (NO minimap here!) */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            onClick={onTogglePause}
            className="w-9 h-9 rounded-lg bg-[#050b18]/90 border border-white/20 flex items-center justify-center text-white hover:border-[#38bdf8] cursor-pointer"
            aria-label="Pause"
          >
            {hud.paused ? <Play className="w-4 h-4 fill-white" /> : <Pause className="w-4 h-4 fill-white" />}
          </button>

          <div className="flex items-center rounded-lg overflow-hidden border border-white/20 bg-[#050b18]/92">
            <div className="px-2.5 py-1 flex items-center gap-1.5 text-xs font-display font-extrabold text-white">
              <span className="w-2.5 h-2.5 rounded-full border border-white/40" style={{ backgroundColor: hud.homeColor }} />
              <span>{hud.homeCode}</span>
            </div>
            <div className="px-2.5 py-1 bg-white text-[#040812] font-num font-extrabold text-sm leading-none">
              {hud.homeScore} - {hud.awayScore}
            </div>
            <div className="px-2.5 py-1 flex items-center gap-1.5 text-xs font-display font-extrabold text-white">
              <span>{hud.awayCode}</span>
              <span className="w-2.5 h-2.5 rounded-full border border-white/40" style={{ backgroundColor: hud.awayColor }} />
            </div>
          </div>

          <div className="px-2.5 py-1.5 rounded-lg bg-[#050b18]/90 border border-white/20 flex items-center gap-2 font-num text-xs font-bold text-white">
            <span>{hud.refWatchTime}</span>
            <span className="text-[#38bdf8]">{hud.half === 1 ? '1st' : '2nd'}</span>
          </div>

          {!isRef && (
            <button
              onClick={onToggleCamera}
              className="w-9 h-9 rounded-lg bg-[#050b18]/90 border border-white/20 flex items-center justify-center text-white hover:border-[#f4c430] cursor-pointer"
              title={isAr ? 'تغيير الكاميرا' : 'Switch Camera'}
            >
              <Camera className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Center Top: Subtle Event Banner OR Commentary ticker (never blocks center playfield) */}
        <div className="hidden md:flex flex-col items-center max-w-[40vw] text-center">
          {hud.eventBanner ? (
            <div
              className={`px-4 py-1.5 rounded-xl border text-xs font-extrabold shadow-lg ${
                hud.eventBanner.tone === 'gold'
                  ? 'bg-[#2a2104]/95 border-[#f4c430] text-[#f4c430]'
                  : hud.eventBanner.tone === 'red'
                  ? 'bg-[#320808]/95 border-red-500 text-red-200'
                  : hud.eventBanner.tone === 'volt'
                  ? 'bg-[#1d2606]/95 border-[#d8ff1c] text-[#d8ff1c]'
                  : 'bg-[#081d3d]/95 border-[#38bdf8] text-[#63c5ff]'
              }`}
            >
              <div>{isAr ? hud.eventBanner.titleAr : hud.eventBanner.titleEn}</div>
              {(hud.eventBanner.subAr || hud.eventBanner.subEn) && (
                <div className="text-[10px] text-white/90 font-normal">
                  {isAr ? hud.eventBanner.subAr : hud.eventBanner.subEn}
                </div>
              )}
            </div>
          ) : hud.commentaryText ? (
            <div className="px-3 py-1 rounded-lg bg-[#040812]/80 border border-white/10 text-[11px] text-[#e2e8f0] truncate max-w-full flex items-center gap-1.5">
              <Volume2 className="w-3 h-3 text-[#38bdf8] shrink-0" />
              <span className="truncate">{hud.commentaryText}</span>
            </div>
          ) : null}
        </div>

        {/* Top-Right: Mode-specific controls matching reference screenshots! */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          {!isRef ? (
            <>
              <button
                onClick={onRequestSub}
                disabled={hud.subRequestState !== 'none'}
                className="px-3 py-1.5 rounded-lg bg-[#050b18]/90 border border-white/25 hover:border-[#38bdf8] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-65"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#22c55e]" />
                <span>
                  {hud.subRequestState === 'pending'
                    ? isAr ? 'جاري الرد...' : 'Pending...'
                    : hud.subRequestState === 'accepted'
                    ? isAr ? 'تم قبول التبديل' : 'Sub Approved'
                    : hud.subRequestState === 'rejected'
                    ? isAr ? 'رُفض التبديل' : 'Sub Denied'
                    : isAr ? 'طلب التبديل' : 'Sub Request'}
                </span>
              </button>

              <button
                onClick={onRequestCoolingBreak}
                disabled={hud.coolingBreakState !== 'none'}
                className="px-3 py-1.5 rounded-lg bg-[#050b18]/90 border border-white/25 hover:border-[#38bdf8] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-65"
              >
                {/* Exact double-bar II Cooling Break symbol requested in spec */}
                <span className="font-num font-extrabold text-[#63c5ff]">Ⅱ</span>
                <span>
                  {hud.coolingBreakState === 'pending'
                    ? isAr ? 'قيد القرار...' : 'Checking...'
                    : hud.coolingBreakState === 'accepted'
                    ? isAr ? 'استراحة مفعلة' : 'Break Granted'
                    : hud.coolingBreakState === 'rejected'
                    ? isAr ? 'رُفضت الاستراحة' : 'Break Denied'
                    : isAr ? 'طلب كولنج بريك' : 'Cooling Break'}
                </span>
              </button>
            </>
          ) : (
            /* === REFEREE TOP-RIGHT: Whistle Header + 3s Countdown + Decision Drawer === */
            <div className="flex flex-col items-end gap-1.5 w-[190px]">
              <div className="w-full px-3 py-1.5 rounded-lg bg-[#080d16]/95 border-2 border-[#f4c430] flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#f4c430]">
                  {isAr ? 'صفارة الحكم' : 'WHISTLE'}
                </span>
                <span className="font-num text-xs text-white font-bold">{hud.refWatchTime}</span>
              </div>

              {/* 3-second countdown badge right after whistle release */}
              {hud.phase === 'whistle_stop' && !hud.showDecisionPanel && hud.decisionCountdown > 0 && (
                <div className="w-10 h-10 rounded-full bg-[#050b18]/95 border-2 border-[#f4c430] flex items-center justify-center font-num text-base font-extrabold text-white shadow-lg">
                  {Math.ceil(hud.decisionCountdown)}
                </div>
              )}

              {/* Contextual VAR button — appears ONLY when a reviewable incident is active! */}
              {hud.varAvailable && (
                <button
                  onClick={onTriggerVar}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b3b8c] border-2 border-[#63c5ff] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110"
                >
                  <Video className="w-4 h-4 text-[#63c5ff]" />
                  <span>{isAr ? 'مراجعة VAR الآن' : 'Review VAR'}</span>
                </button>
              )}

              {/* Decision Menu — top-right ONLY (never center!) */}
              {hud.showDecisionPanel && (
                <div
                  dir={isAr ? 'rtl' : 'ltr'}
                  className="w-full rounded-xl bg-[#050b18]/96 border border-white/25 overflow-hidden shadow-2xl"
                >
                  <div className="px-2.5 py-1.5 bg-white/10 text-[11px] font-bold text-[#cbd5e1] flex items-center justify-between">
                    <span>{isAr ? 'قرار الحكم:' : 'Referee Call:'}</span>
                    {hud.nearestOffenderName && (
                      <span className="text-[#f4c430] truncate max-w-[80px]">{hud.nearestOffenderName}</span>
                    )}
                  </div>

                  {/* Team selector */}
                  <div className="grid grid-cols-2 border-b border-white/10 text-[10px] font-bold">
                    <button
                      onClick={() => onSetDecisionTeam('home')}
                      className={`py-1 cursor-pointer ${
                        hud.selectedTeamForCall === 'home' ? 'bg-[#22a7ff]/30 text-white' : 'text-[#94a3b8]'
                      }`}
                    >
                      {hud.homeCode}
                    </button>
                    <button
                      onClick={() => onSetDecisionTeam('away')}
                      className={`py-1 cursor-pointer ${
                        hud.selectedTeamForCall === 'away' ? 'bg-[#22a7ff]/30 text-white' : 'text-[#94a3b8]'
                      }`}
                    >
                      {hud.awayCode}
                    </button>
                  </div>

                  <div className="divide-y divide-white/10 text-xs font-bold">
                    {(
                      [
                        { id: 'foul', ar: 'فاول', en: 'Foul', color: 'text-white' },
                        { id: 'penalty', ar: 'ركلة جزاء', en: 'Penalty', color: 'text-[#f4c430]' },
                        { id: 'yellow_card', ar: 'بطاقة صفراء', en: 'Yellow Card', color: 'text-[#facc15]' },
                        { id: 'red_card', ar: 'بطاقة حمراء', en: 'Red Card', color: 'text-[#ef4444]' },
                        { id: 'warning', ar: 'تحذير شفهي', en: 'Verbal Warning', color: 'text-[#63c5ff]' },
                        { id: 'corner', ar: 'ركنية', en: 'Corner', color: 'text-white' },
                        { id: 'throw_in', ar: 'رمية تماس', en: 'Throw-in', color: 'text-white' },
                        { id: 'play_on', ar: 'استمرار اللعب', en: 'Play On', color: 'text-[#22c55e]' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => onDecision(item.id)}
                        className={`w-full px-3 py-1.5 text-start hover:bg-white/10 flex items-center justify-between cursor-pointer ${item.color}`}
                      >
                        <span>{isAr ? item.ar : item.en}</span>
                        {item.id === 'yellow_card' && <span className="w-2.5 h-3.5 rounded-[2px] bg-[#facc15]" />}
                        {item.id === 'red_card' && <span className="w-2.5 h-3.5 rounded-[2px] bg-[#ef4444]" />}
                        {item.id === 'corner' && <Flag className="w-3 h-3" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Short Protest Reply Box (top-right only!) */}
              {hud.protestActive && hud.showDecisionPanel && (
                <div
                  dir={isAr ? 'rtl' : 'ltr'}
                  className="w-full rounded-xl bg-[#291306]/95 border border-[#f59e0b]/60 p-2 text-[11px]"
                >
                  <div className="font-bold text-[#f4c430]">{hud.protestSpeaker}:</div>
                  <div className="text-white leading-snug mt-0.5">
                    {isAr ? hud.protestQuestionAr : hud.protestQuestionEn}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* === LIVE SPEAKER SUBTITLE (non-blocking bottom-left above joystick) === */}
      {hud.activeSpeech && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="self-start mb-auto mt-2 max-w-[280px] px-3 py-1.5 rounded-xl bg-[#050b18]/90 border border-[#38bdf8]/45 text-xs"
        >
          <span className="font-bold text-[#63c5ff]">{hud.activeSpeech.speakerName}: </span>
          <span className="text-white">{hud.activeSpeech.text}</span>
        </div>
      )}

      {/* === BOTTOM ROW: Joystick + Status (Left) | Single Minimap (Center) | Action Buttons (Right) === */}
      <div className="flex items-end justify-between gap-2">
        {/* Bottom-Left: Joystick + Player/Referee Status Card */}
        <div className="flex flex-col items-start gap-2 pointer-events-auto">
          <div className="pl-2">
            <VirtualJoystick onMove={onJoystick} size={108} />
          </div>

          {/* Player / GK / Ref status bar matching reference bottom-left */}
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#050b18]/92 border border-white/20 min-w-[205px]"
          >
            <div className="w-7 h-7 rounded-lg bg-[#0d2445] border border-[#38bdf8]/40 flex items-center justify-center font-num font-extrabold text-xs text-[#f4c430] shrink-0">
              {isRef ? 'REF' : hud.userNumber}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-white leading-tight">
                <span className="truncate">{isRef ? (isAr ? 'الحكم' : 'Referee') : hud.userName}</span>
                {hud.injuryRemaining > 0 && (
                  <span className="text-[10px] font-num text-red-400 flex items-center gap-0.5 shrink-0">
                    <HeartPulse className="w-3 h-3" />
                    00:{String(hud.injuryRemaining).padStart(2, '0')}
                  </span>
                )}
              </div>

              <div className="mt-1 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    (isRef ? hud.refFitness : hud.userStamina) > 40 ? 'bg-[#22c55e]' : 'bg-[#f4c430]'
                  }`}
                  style={{ width: `${isRef ? hud.refFitness : hud.userStamina}%` }}
                />
              </div>

              <div className="mt-1 flex items-center justify-between text-[9px] text-[#cbd5e1] font-semibold">
                {isRef ? (
                  <>
                    <span>{isAr ? `اللياقة ${hud.refFitness}%` : `Fit ${hud.refFitness}%`}</span>
                    <span className="text-[#d8ff1c]">{isAr ? `التركيز ${hud.refFocus}%` : `Focus ${hud.refFocus}%`}</span>
                  </>
                ) : (
                  <>
                    <span>{isAr ? (hud.userFatigue > 50 ? 'إرهاق' : 'طاقة جيدة') : hud.userFatigue > 50 ? 'Fatigue' : 'Good'}</span>
                    <span className={hud.injuryRemaining > 0 ? 'text-red-400' : 'text-[#22c55e]'}>
                      {hud.injuryRemaining > 0
                        ? isAr ? 'إصابة طفيفة' : 'Minor Knock'
                        : isAr ? 'لا إصابة' : 'Healthy'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Center: SINGLE Tactical Minimap (matching ALL reference screenshots!) */}
        <div className="flex flex-col items-center gap-1">
          <div className="relative w-[164px] sm:w-[192px] h-[94px] sm:h-[106px] rounded-md bg-[#040a16]/82 border border-white/55 overflow-hidden">
            {/* Pitch markings SVG */}
            <svg viewBox="0 0 200 110" className="w-full h-full opacity-75">
              <line x1="100" y1="0" x2="100" y2="110" stroke="white" strokeWidth="1.2" />
              <circle cx="100" cy="55" r="16" fill="none" stroke="white" strokeWidth="1.2" />
              <rect x="0" y="24" width="24" height="62" fill="none" stroke="white" strokeWidth="1.2" />
              <rect x="176" y="24" width="24" height="62" fill="none" stroke="white" strokeWidth="1.2" />
              <rect x="0" y="38" width="9" height="34" fill="none" stroke="white" strokeWidth="1.2" />
              <rect x="191" y="38" width="9" height="34" fill="none" stroke="white" strokeWidth="1.2" />
            </svg>

            {/* Live player dots */}
            {hud.minimapDots.map((dot, idx) => {
              const leftPct = (dot.x + 1) * 50;
              const topPct = (dot.z + 1) * 50;
              const bg =
                dot.team === 'ball'
                  ? '#ffffff'
                  : dot.team === 'ref'
                  ? '#d8ff1c'
                  : dot.isUser
                  ? '#38d9ff'
                  : dot.team === 'home'
                  ? '#22a7ff'
                  : '#f8fafc';
              const sz = dot.team === 'ball' ? 5 : dot.isUser ? 7.5 : 5.5;
              return (
                <span
                  key={idx}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: sz,
                    height: sz,
                    backgroundColor: bg,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute rounded-full ${dot.isUser ? 'ring-2 ring-white/80 z-10' : ''}`}
                />
              );
            })}
          </div>
        </div>

        {/* Bottom-Right: Action Controls (unique per role!) */}
        <div className="flex items-end gap-2 pointer-events-auto pb-1 pr-1">
          {isRef ? (
            /* === REFEREE: Big yellow-ringed WHISTLE button matching reference screenshots === */
            <button
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onWhistleDown();
              }}
              onPointerUp={onWhistleUp}
              onPointerCancel={onWhistleUp}
              className={`w-[96px] h-[96px] rounded-full bg-[#090d14]/92 border-[3px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform ${
                hud.whistleActive
                  ? 'border-[#d8ff1c] scale-95 shadow-[0_0_26px_rgba(216,255,28,0.45)]'
                  : 'border-[#f4c430] shadow-[0_0_20px_rgba(244,196,48,0.28)]'
              }`}
            >
              <Volume2 className="w-8 h-8 text-white" />
              <span className="text-xs font-extrabold text-white">{isAr ? 'صفارة' : 'WHISTLE'}</span>
            </button>
          ) : isGk ? (
            /* === GOALKEEPER: Single big DIVE button (direction STRICTLY from joystick!) === */
            <button
              onPointerDown={onGkDive}
              className={`w-[100px] h-[100px] rounded-full bg-[#061826]/92 border-[3px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:scale-95 ${
                hud.gkDiveReady
                  ? 'border-[#38d9ff] shadow-[0_0_24px_rgba(56,217,255,0.35)]'
                  : 'border-white/30 opacity-60'
              }`}
            >
              <Shield className="w-8 h-8 text-white" />
              <span className="text-xs font-extrabold text-white">{isAr ? 'ارتماء' : 'DIVE'}</span>
            </button>
          ) : (
            /* === OUTFIELD PLAYER: Exact 4-button arc matching reference screenshot 5 === */
            <div className="relative w-[176px] h-[156px]">
              {/* Switch player small button */}
              <button
                onClick={onSwitchPlayer}
                className="absolute left-0 top-0 w-10 h-10 rounded-full bg-[#050b18]/90 border border-white/35 flex items-center justify-center text-white active:scale-95 cursor-pointer"
                title={isAr ? 'تبديل اللاعب' : 'Switch Player'}
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              {/* Shoot (top-right, gold ring) */}
              <button
                onPointerDown={onShoot}
                className="absolute right-1 top-1 w-[62px] h-[62px] rounded-full bg-[#0a1428]/90 border-2 border-[#f4c430] flex flex-col items-center justify-center text-white active:scale-95 cursor-pointer shadow-lg"
              >
                <Target className="w-5 h-5 text-[#f4c430]" />
                <span className="text-[10px] font-bold">{isAr ? 'تسديد' : 'SHOOT'}</span>
              </button>

              {/* Through Ball (middle-left) */}
              <button
                onPointerDown={onThroughBall}
                className="absolute left-5 top-[44px] w-[58px] h-[58px] rounded-full bg-[#0a1428]/90 border-2 border-[#f4c430]/80 flex flex-col items-center justify-center text-white active:scale-95 cursor-pointer shadow-lg"
              >
                <Send className="w-4 h-4 text-[#63c5ff]" />
                <span className="text-[10px] font-bold">{isAr ? 'بينية' : 'THROUGH'}</span>
              </button>

              {/* Pass (bottom-left) */}
              <button
                onPointerDown={onPass}
                className="absolute left-0 bottom-0 w-[62px] h-[62px] rounded-full bg-[#0a1428]/90 border-2 border-[#f4c430]/85 flex flex-col items-center justify-center text-white active:scale-95 cursor-pointer shadow-lg"
              >
                <Play className="w-5 h-5 text-white" />
                <span className="text-[10px] font-bold">{isAr ? 'تمرير' : 'PASS'}</span>
              </button>

              {/* Sprint (bottom-right, biggest) */}
              <button
                onPointerDown={() => onSprint(true)}
                onPointerUp={() => onSprint(false)}
                onPointerCancel={() => onSprint(false)}
                onPointerLeave={() => onSprint(false)}
                className="absolute right-0 bottom-0 w-[74px] h-[74px] rounded-full bg-[#0b1933]/92 border-[3px] border-[#f4c430] flex flex-col items-center justify-center text-white active:scale-95 cursor-pointer shadow-xl"
              >
                <Zap className="w-6 h-6 text-[#f4c430]" />
                <span className="text-[11px] font-bold">{isAr ? 'جري' : 'SPRINT'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
