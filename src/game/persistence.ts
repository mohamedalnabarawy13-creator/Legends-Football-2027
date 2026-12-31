import type { MissionItem, SaveState } from './types';

const STORAGE_KEY = 'football_legends_save_v1';

export function createDefaultMissions(): MissionItem[] {
  return [
    {
      id: 'm_p_score',
      career: 'player',
      titleAr: 'قناص الشباك',
      titleEn: 'Clinical Finisher',
      descAr: 'سجّل هدفين في مسيرة اللاعب',
      descEn: 'Score 2 goals in Player Career',
      target: 2,
      progress: 0,
      rewardCoins: 1000,
      claimed: false,
    },
    {
      id: 'm_p_pass',
      career: 'player',
      titleAr: 'مهندس التمريرات',
      titleEn: 'Playmaker Vision',
      descAr: 'أكمل 12 تمريرة ناجحة',
      descEn: 'Complete 12 successful passes',
      target: 12,
      progress: 0,
      rewardCoins: 650,
      claimed: false,
    },
    {
      id: 'm_p_gk',
      career: 'player',
      titleAr: 'جدار المرمى',
      titleEn: 'Brick Wall',
      descAr: 'تصدَّ لـ 3 تسديدات في وضع حارس المرمى',
      descEn: 'Make 3 saves in Goalkeeper mode',
      target: 3,
      progress: 0,
      rewardCoins: 1200,
      claimed: false,
    },
    {
      id: 'm_r_match',
      career: 'referee',
      titleAr: 'حكم المواجهات الكبرى',
      titleEn: 'Big Match Official',
      descAr: 'أدر مباراة حاسمة في الدوري بنجاح',
      descEn: 'Officiate a decisive league match',
      target: 1,
      progress: 0,
      rewardCoins: 1000,
      claimed: false,
    },
    {
      id: 'm_r_calls',
      career: 'referee',
      titleAr: 'عين الصقر',
      titleEn: 'Eagle Eye',
      descAr: 'اتخذ 5 قرارات تحكيمية صحيحة',
      descEn: 'Make 5 correct referee calls',
      target: 5,
      progress: 0,
      rewardCoins: 900,
      claimed: false,
    },
    {
      id: 'm_r_var',
      career: 'referee',
      titleAr: 'إدارة التقنية',
      titleEn: 'VAR Precision',
      descAr: 'استخدم مراجعة VAR مرة واحدة على الأقل',
      descEn: 'Complete at least 1 VAR review',
      target: 1,
      progress: 0,
      rewardCoins: 800,
      claimed: false,
    },
  ];
}

export function createDefaultSave(): SaveState {
  return {
    version: 1,
    playerName: '',
    termsAccepted: false,
    tutorialDonePlayer: false,
    tutorialDoneGk: false,
    tutorialDoneReferee: false,
    onboardingCompleted: false,
    lastCareer: 'player',
    coins: 2500,
    settings: {
      language: 'ar',
      camera: 'immersive',
      graphics: 'auto',
      vibration: true,
      aiLiveDialogue: true,
      aiLiveTts: true,
      wifiOnlyDownloads: false,
      volumes: {
        dialogue: 0.9,
        commentary: 0.85,
        crowd: 0.55,
        sfx: 0.85,
        music: 0.4,
      },
    },
    playerStats: {
      level: 1,
      xp: 120,
      matches: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goals: 0,
      assists: 0,
      passesCompleted: 0,
      shotsOnTarget: 0,
      saves: 0,
      overallRating: 76,
      avgMatchRating: 7.0,
      shootingAttr: 77,
      passingAttr: 75,
      speedAttr: 79,
      dribblingAttr: 78,
      gkAttr: 74,
      staminaAttr: 76,
    },
    refereeStats: {
      rank: 1,
      xp: 80,
      matchesOfficiated: 0,
      correctCalls: 0,
      totalCalls: 0,
      yellowCards: 0,
      redCards: 0,
      penaltiesAwarded: 0,
      varReviews: 0,
      protestsHandled: 0,
      avgScore: 8.0,
      fitnessRating: 82,
      positioningRating: 80,
      suspensionMatches: 0,
      warningsCount: 0,
    },
    decisionLog: [],
    missions: createDefaultMissions(),
    downloadedPacks: {},
    savedMatch: null,
  };
}

export function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = createDefaultSave();
    return {
      ...base,
      ...parsed,
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
        volumes: {
          ...base.settings.volumes,
          ...(parsed.settings?.volumes || {}),
        },
      },
      playerStats: {
        ...base.playerStats,
        ...(parsed.playerStats || {}),
      },
      refereeStats: {
        ...base.refereeStats,
        ...(parsed.refereeStats || {}),
      },
      downloadedPacks: parsed.downloadedPacks || {},
      decisionLog: Array.isArray(parsed.decisionLog) ? parsed.decisionLog : [],
      missions:
        Array.isArray(parsed.missions) && parsed.missions.length > 0
          ? parsed.missions
          : createDefaultMissions(),
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota guard
  }
}

export function areRequiredPacksComplete(state: SaveState, requiredIds: string[]): boolean {
  return requiredIds.every((id) => Boolean(state.downloadedPacks[id]));
}
