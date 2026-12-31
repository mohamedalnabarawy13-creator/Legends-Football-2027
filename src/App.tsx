/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCw, Settings } from 'lucide-react';
import { CareerHubPlayer, type HubSubModal } from './components/CareerHubPlayer';
import { CareerHubReferee } from './components/CareerHubReferee';
import { DataDownloadScreen } from './components/DataDownloadScreen';
import { MatchHUD } from './components/MatchHUD';
import { MatchSummaryModal } from './components/MatchSummaryModal';
import { LanguageScreen, NameScreen, TermsScreen } from './components/OnboardingFlow';
import { SettingsModal } from './components/SettingsModal';
import { SplashIntro } from './components/SplashIntro';
import { SubPagesModal } from './components/SubPagesModal';
import { TutorialOverlay, type TutorialTrack } from './components/TutorialOverlay';
import { audioEngine } from './game/audioEngine';
import { FootballEngine } from './game/footballEngine';
import { loadSave, persistSave } from './game/persistence';
import type {
  AppScreen,
  AudioVolumes,
  CareerMode,
  DecisionLogEntry,
  DownloadedPackMeta,
  GameSettings,
  HudSnapshot,
  Language,
  MatchSummaryData,
  PlayerRoleMode,
  SaveState,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<SaveState>(() => loadSave());
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [activeCareer, setActiveCareer] = useState<CareerMode>(save.lastCareer);
  const [playerRole, setPlayerRole] = useState<PlayerRoleMode>('outfield');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [summary, setSummary] = useState<MatchSummaryData | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [subModal, setSubModal] = useState<HubSubModal>(null);
  const [activeTutorial, setActiveTutorial] = useState<TutorialTrack | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [resumeRequested, setResumeRequested] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);

  const updateSave = useCallback((updater: (prev: SaveState) => SaveState) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  // Keep HTML dir/lang synced with chosen language
  useEffect(() => {
    document.documentElement.dir = save.settings.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = save.settings.language;
    audioEngine.setVolumes(save.settings.volumes);
  }, [save.settings.language, save.settings.volumes]);

  // Landscape orientation check & attempt screen lock where supported
  useEffect(() => {
    const check = () => {
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 760);
    };
    check();
    window.addEventListener('resize', check);
    try {
      const o = screenOrientationApi();
      if (o && typeof o.lock === 'function') {
        void o.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore desktop browser restriction
    }
    return () => window.removeEventListener('resize', check);
  }, []);

  // Save safe mid-match snapshot on unexpected exit/hide (never marks as win/loss!)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (engineRef.current && screen === 'match') {
        const snap = engineRef.current.getSnapshotForSave();
        updateSave((prev) => ({ ...prev, savedMatch: snap }));
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [screen, updateSave]);

  const handleDecisionLogged = useCallback(
    (entry: DecisionLogEntry) => {
      updateSave((prev) => ({
        ...prev,
        decisionLog: [entry, ...prev.decisionLog].slice(0, 60),
      }));
    },
    [updateSave]
  );

  const handleEventProgress = useCallback(
    (evt: 'goal' | 'pass' | 'save' | 'ref_call' | 'var') => {
      updateSave((prev) => ({
        ...prev,
        missions: prev.missions.map((m) => {
          if (evt === 'goal' && m.id === 'm_p_score') return { ...m, progress: m.progress + 1 };
          if (evt === 'pass' && m.id === 'm_p_pass') return { ...m, progress: m.progress + 1 };
          if (evt === 'save' && m.id === 'm_p_gk') return { ...m, progress: m.progress + 1 };
          if (evt === 'ref_call' && m.id === 'm_r_calls') return { ...m, progress: m.progress + 1 };
          if (evt === 'var' && m.id === 'm_r_var') return { ...m, progress: m.progress + 1 };
          return m;
        }),
      }));
    },
    [updateSave]
  );

  const handleMatchEnd = useCallback(
    (data: MatchSummaryData) => {
      setSummary(data);
      setScreen('summary');
      updateSave((prev) => {
        if (data.career === 'referee') {
          const nextMatches = prev.refereeStats.matchesOfficiated + 1;
          const newAvg = (prev.refereeStats.avgScore * prev.refereeStats.matchesOfficiated + data.rating) / nextMatches;
          return {
            ...prev,
            coins: prev.coins + data.coinsEarned,
            savedMatch: null,
            refereeStats: {
              ...prev.refereeStats,
              matchesOfficiated: nextMatches,
              xp: prev.refereeStats.xp + data.xpEarned,
              correctCalls: prev.refereeStats.correctCalls + (data.correctCount || 0),
              totalCalls: prev.refereeStats.totalCalls + (data.decisionsCount || 0),
              yellowCards: prev.refereeStats.yellowCards + (data.yellows || 0),
              redCards: prev.refereeStats.redCards + (data.reds || 0),
              avgScore: Number(newAvg.toFixed(1)),
              warningsCount: data.rating < 6.0 ? prev.refereeStats.warningsCount + 1 : prev.refereeStats.warningsCount,
            },
            missions: prev.missions.map((m) => (m.id === 'm_r_match' ? { ...m, progress: m.progress + 1 } : m)),
          };
        }

        const nextMatches = prev.playerStats.matches + 1;
        const won = data.homeScore > data.awayScore;
        const draw = data.homeScore === data.awayScore;
        const newXp = prev.playerStats.xp + data.xpEarned;
        const newLevel = 1 + Math.floor(newXp / 500);
        return {
          ...prev,
          coins: prev.coins + data.coinsEarned,
          savedMatch: null,
          playerStats: {
            ...prev.playerStats,
            matches: nextMatches,
            wins: prev.playerStats.wins + (won ? 1 : 0),
            draws: prev.playerStats.draws + (draw ? 1 : 0),
            losses: prev.playerStats.losses + (!won && !draw ? 1 : 0),
            goals: prev.playerStats.goals + data.userGoals,
            assists: prev.playerStats.assists + data.userAssists,
            passesCompleted: prev.playerStats.passesCompleted + data.userPasses,
            saves: prev.playerStats.saves + data.userSaves,
            xp: newXp,
            level: newLevel,
            overallRating: Math.min(99, 75 + newLevel),
          },
        };
      });
    },
    [updateSave]
  );

  // Mount isolated 3D FootballEngine strictly while on 'match' screen
  useEffect(() => {
    if (screen !== 'match' || !canvasMountRef.current) return;

    const resumeSnap = resumeRequested && save.savedMatch ? save.savedMatch : null;
    const engine = new FootballEngine(
      canvasMountRef.current,
      {
        career: activeCareer,
        playerRole,
        homeClubId: 'STR',
        awayClubId: activeCareer === 'referee' ? 'ATL' : 'ROY',
        userName: save.playerName || (save.settings.language === 'ar' ? 'محمود' : 'Legend'),
        language: save.settings.language,
        camera: save.settings.camera,
        graphics: save.settings.graphics,
        vibration: save.settings.vibration,
        aiLiveDialogue: save.settings.aiLiveDialogue,
        aiLiveTts: save.settings.aiLiveTts,
        initialHomeScore: resumeSnap?.homeScore,
        initialAwayScore: resumeSnap?.awayScore,
        initialClockSeconds: resumeSnap?.clockSeconds,
        initialHalf: resumeSnap?.half,
      },
      {
        onHudUpdate: (snap) => setHud(snap),
        onMatchEnd: handleMatchEnd,
        onDecisionLogged: handleDecisionLogged,
        onEventProgress: handleEventProgress,
      }
    );

    engineRef.current = engine;
    setResumeRequested(false);

    // Show tailored interactive tutorial the first time the user enters each role!
    if (activeCareer === 'referee' && !save.tutorialDoneReferee) {
      setActiveTutorial('referee');
    } else if (activeCareer === 'player' && playerRole === 'goalkeeper' && !save.tutorialDoneGk) {
      setActiveTutorial('goalkeeper');
    } else if (activeCareer === 'player' && playerRole === 'outfield' && !save.tutorialDonePlayer) {
      setActiveTutorial('player');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
      setHud(null);
    };
    // Intentionally keyed only on entering/exiting match or switching career/role
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, activeCareer, playerRole]);

  const startMatch = (career: CareerMode, role: PlayerRoleMode = 'outfield', resume = false) => {
    audioEngine.stopMenuPulse();
    audioEngine.playUiClick();
    setActiveCareer(career);
    setPlayerRole(role);
    setResumeRequested(resume);
    updateSave((prev) => ({ ...prev, lastCareer: career }));
    setScreen('match');
  };

  const exitMatchToHub = () => {
    if (engineRef.current) {
      const snap = engineRef.current.getSnapshotForSave();
      updateSave((prev) => ({ ...prev, savedMatch: snap }));
    }
    setActiveTutorial(null);
    setScreen(activeCareer === 'referee' ? 'hub_referee' : 'hub_player');
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    updateSave((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    if (engineRef.current) {
      if (patch.language) engineRef.current.setLanguage(patch.language);
      engineRef.current.updateSettings({
        vibration: patch.vibration,
        aiLiveDialogue: patch.aiLiveDialogue,
        aiLiveTts: patch.aiLiveTts,
      });
    }
  };

  const handleUpdateVolume = (channel: keyof AudioVolumes, val: number) => {
    updateSave((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        volumes: { ...prev.settings.volumes, [channel]: val },
      },
    }));
  };

  const handlePackCompleted = useCallback(
    (meta: DownloadedPackMeta) => {
      updateSave((prev) => ({
        ...prev,
        downloadedPacks: { ...prev.downloadedPacks, [meta.id]: meta },
      }));
    },
    [updateSave]
  );

  const handleAllPacksReady = useCallback(() => {
    if (!save.onboardingCompleted) {
      setScreen('language');
    } else {
      setScreen(save.lastCareer === 'referee' ? 'hub_referee' : 'hub_player');
    }
  }, [save.onboardingCompleted, save.lastCareer]);

  const handleClaimMission = (missionId: string) => {
    updateSave((prev) => {
      const target = prev.missions.find((m) => m.id === missionId);
      if (!target || target.claimed || target.progress < target.target) return prev;
      audioEngine.playUiClick();
      return {
        ...prev,
        coins: prev.coins + target.rewardCoins,
        missions: prev.missions.map((m) => (m.id === missionId ? { ...m, claimed: true } : m)),
      };
    });
  };

  const handleTrainAttribute = (
    attr: 'shootingAttr' | 'passingAttr' | 'speedAttr' | 'dribblingAttr' | 'gkAttr' | 'staminaAttr' | 'fitness'
  ) => {
    updateSave((prev) => {
      if (prev.coins < 300) return prev;
      audioEngine.playUiClick();
      if (attr === 'fitness') {
        return {
          ...prev,
          coins: prev.coins - 300,
          refereeStats: {
            ...prev.refereeStats,
            fitnessRating: Math.min(99, prev.refereeStats.fitnessRating + 2),
            positioningRating: Math.min(99, prev.refereeStats.positioningRating + 2),
          },
        };
      }
      return {
        ...prev,
        coins: prev.coins - 300,
        playerStats: {
          ...prev.playerStats,
          [attr]: Math.min(99, prev.playerStats[attr] + 1),
          overallRating: Math.min(99, prev.playerStats.overallRating + (Math.random() < 0.35 ? 1 : 0)),
        },
      };
    });
  };

  const isAr = save.settings.language === 'ar';

  return (
    <div className="relative w-full h-full bg-[#040812] overflow-hidden">
      {/* Landscape enforcement prompt on narrow portrait mobile screens */}
      {isPortrait && (
        <div className="fixed inset-0 z-[100] bg-[#040812] text-white flex flex-col items-center justify-center p-6 text-center">
          <RotateCw className="w-12 h-12 text-[#38bdf8] mb-4" />
          <h2 className="text-xl font-extrabold">{isAr ? 'يُرجى تدوير الهاتف أفقيًا' : 'Please Rotate to Landscape'}</h2>
          <p className="mt-2 text-sm text-[#94a3b8]">
            {isAr
              ? 'صُممت لعبة Football Legends للعمل بالوضع الأفقي الكامل فقط.'
              : 'Football Legends is designed exclusively for full-screen landscape play.'}
          </p>
        </div>
      )}

      {/* 1. Cinematic Splash */}
      {screen === 'splash' && <SplashIntro onComplete={() => setScreen('download')} />}

      {/* 2. Real Data Pack Downloader & Integrity Verification */}
      {screen === 'download' && (
        <DataDownloadScreen
          language={save.settings.language}
          existingPacks={save.downloadedPacks}
          wifiOnly={save.settings.wifiOnlyDownloads}
          onToggleWifiOnly={(v) => handleUpdateSettings({ wifiOnlyDownloads: v })}
          onPackCompleted={handlePackCompleted}
          onAllReady={handleAllPacksReady}
        />
      )}

      {/* 3. Language Selection */}
      {screen === 'language' && (
        <LanguageScreen
          selected={save.settings.language}
          onSelect={(lang: Language) => {
            audioEngine.playUiClick();
            handleUpdateSettings({ language: lang });
            setScreen('name');
          }}
        />
      )}

      {/* 4. Player Name */}
      {screen === 'name' && (
        <NameScreen
          language={save.settings.language}
          initialName={save.playerName}
          onBack={() => setScreen('language')}
          onConfirm={(name) => {
            audioEngine.playUiClick();
            updateSave((prev) => ({ ...prev, playerName: name }));
            setScreen('terms');
          }}
        />
      )}

      {/* 5. Terms & Privacy */}
      {screen === 'terms' && (
        <TermsScreen
          language={save.settings.language}
          onAccept={() => {
            audioEngine.playUiClick();
            updateSave((prev) => ({ ...prev, termsAccepted: true, onboardingCompleted: true }));
            setActiveCareer('player');
            setScreen('hub_player');
          }}
        />
      )}

      {/* 6. Dedicated Player Career Hub */}
      {screen === 'hub_player' && (
        <CareerHubPlayer
          save={save}
          onStartMatch={(role) => startMatch('player', role, false)}
          onResumeMatch={() => startMatch('player', save.savedMatch?.playerRole || 'outfield', true)}
          onSwitchToReferee={() => {
            audioEngine.playUiClick();
            setActiveCareer('referee');
            updateSave((prev) => ({ ...prev, lastCareer: 'referee' }));
            setScreen('hub_referee');
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenSub={(sub) => setSubModal(sub)}
        />
      )}

      {/* 7. Dedicated Referee Career Hub */}
      {screen === 'hub_referee' && (
        <CareerHubReferee
          save={save}
          onStartMatch={() => startMatch('referee', 'outfield', false)}
          onResumeMatch={() => startMatch('referee', 'outfield', true)}
          onSwitchToPlayer={() => {
            audioEngine.playUiClick();
            setActiveCareer('player');
            updateSave((prev) => ({ ...prev, lastCareer: 'player' }));
            setScreen('hub_player');
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenSub={(sub) => setSubModal(sub)}
        />
      )}

      {/* 8. Isolated 3D Live Match Canvas + HUD */}
      {screen === 'match' && (
        <div className="fixed inset-0 bg-[#040812]">
          <div ref={canvasMountRef} className="w-full h-full" />

          {hud && (
            <MatchHUD
              hud={hud}
              career={activeCareer}
              playerRole={playerRole}
              language={save.settings.language}
              onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
              onSprint={(held) => engineRef.current?.setSprint(held)}
              onPass={() => engineRef.current?.actionPass()}
              onThroughBall={() => engineRef.current?.actionThroughBall()}
              onShoot={() => engineRef.current?.actionShoot()}
              onSwitchPlayer={() => engineRef.current?.actionSwitchPlayer()}
              onRequestSub={() => engineRef.current?.actionRequestSub()}
              onRequestCoolingBreak={() => engineRef.current?.actionRequestCoolingBreak()}
              onGkDive={() => engineRef.current?.actionGkDive()}
              onWhistleDown={() => engineRef.current?.actionWhistleDown()}
              onWhistleUp={() => engineRef.current?.actionWhistleUp()}
              onDecision={(d) => engineRef.current?.actionRefereeDecision(d)}
              onSetDecisionTeam={(t) => engineRef.current?.setDecisionTeam(t)}
              onTriggerVar={() => engineRef.current?.actionTriggerVar()}
              onToggleCamera={() => engineRef.current?.toggleCamera()}
              onTogglePause={() => engineRef.current?.togglePause()}
            />
          )}

          {/* Interactive step-by-step Tutorial overlay */}
          {activeTutorial && (
            <TutorialOverlay
              language={save.settings.language}
              track={activeTutorial}
              onSkip={() => {
                setActiveTutorial(null);
                updateSave((prev) => ({
                  ...prev,
                  tutorialDonePlayer: activeTutorial === 'player' ? true : prev.tutorialDonePlayer,
                  tutorialDoneGk: activeTutorial === 'goalkeeper' ? true : prev.tutorialDoneGk,
                  tutorialDoneReferee: activeTutorial === 'referee' ? true : prev.tutorialDoneReferee,
                }));
              }}
              onFinish={() => {
                setActiveTutorial(null);
                updateSave((prev) => ({
                  ...prev,
                  tutorialDonePlayer: activeTutorial === 'player' ? true : prev.tutorialDonePlayer,
                  tutorialDoneGk: activeTutorial === 'goalkeeper' ? true : prev.tutorialDoneGk,
                  tutorialDoneReferee: activeTutorial === 'referee' ? true : prev.tutorialDoneReferee,
                }));
              }}
            />
          )}

          {/* Pause Menu Overlay */}
          {hud?.paused && (
            <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center">
              <div className="w-[min(340px,90vw)] fl-panel-dark rounded-2xl border border-white/20 p-5 text-center space-y-2.5">
                <h2 className="text-xl font-extrabold text-white">{isAr ? 'المباراة متوقفة' : 'Match Paused'}</h2>
                <button
                  onClick={() => engineRef.current?.togglePause(false)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1b72e8] to-[#22a7ff] text-white font-bold text-sm fl-gold-ring flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{isAr ? 'متابعة المباراة' : 'Resume Match'}</span>
                </button>
                <button
                  onClick={() => setSettingsOpen(true)}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>{isAr ? 'الإعدادات والصوت' : 'Settings & Audio'}</span>
                </button>
                <button
                  onClick={exitMatchToHub}
                  className="w-full py-2.5 rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-500/40 text-red-100 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>{isAr ? 'حفظ آمن والخروج للمسيرة' : 'Save & Return to Hub'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 9. Post-Match Summary */}
      {screen === 'summary' && summary && (
        <MatchSummaryModal
          language={save.settings.language}
          summary={summary}
          onPlayAgain={() => startMatch(activeCareer, playerRole, false)}
          onReturnHub={() => setScreen(activeCareer === 'referee' ? 'hub_referee' : 'hub_player')}
        />
      )}

      {/* Sub-pages Modal (Training, Stats, Profile, Missions, Decisions, Ratings) */}
      {subModal && (
        <SubPagesModal
          active={subModal}
          career={activeCareer}
          save={save}
          onClaimMission={handleClaimMission}
          onTrainAttribute={handleTrainAttribute}
          onClose={() => setSubModal(null)}
        />
      )}

      {/* Global Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={save.settings}
          onUpdate={handleUpdateSettings}
          onUpdateVolume={handleUpdateVolume}
          onReplayTutorial={(track) => {
            setSettingsOpen(false);
            if (track === 'referee') {
              updateSave((prev) => ({ ...prev, tutorialDoneReferee: false }));
              startMatch('referee', 'outfield', false);
            } else if (track === 'goalkeeper') {
              updateSave((prev) => ({ ...prev, tutorialDoneGk: false }));
              startMatch('player', 'goalkeeper', false);
            } else {
              updateSave((prev) => ({ ...prev, tutorialDonePlayer: false }));
              startMatch('player', 'outfield', false);
            }
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

function screenOrientationApi(): { lock?: (o: string) => Promise<void> } | null {
  if (typeof window !== 'undefined' && window.screen && 'orientation' in window.screen) {
    return (window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> }) || null;
  }
  return null;
}
