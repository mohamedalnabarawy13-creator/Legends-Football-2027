export type Language = 'ar' | 'en';
export type CareerMode = 'player' | 'referee';
export type PlayerRoleMode = 'outfield' | 'goalkeeper';
export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type CameraPerspective = 'immersive' | 'follow';
export type WhistlePattern = 'short' | 'double_short' | 'long' | 'full_time';

export type AppScreen =
  | 'splash'
  | 'download'
  | 'language'
  | 'name'
  | 'terms'
  | 'tutorial'
  | 'hub_player'
  | 'hub_referee'
  | 'match'
  | 'summary';

export type RefereeDecisionType =
  | 'foul'
  | 'penalty'
  | 'corner'
  | 'throw_in'
  | 'play_on'
  | 'yellow_card'
  | 'red_card'
  | 'warning';

export type TeamSide = 'home' | 'away';

export interface ClubInfo {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  gkColor: string;
}

export type PersonalityArchetype =
  | 'leader'
  | 'hothead'
  | 'composed'
  | 'playmaker'
  | 'warrior'
  | 'youth_star';

export type VoiceId = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type PlayerPosition =
  | 'GK'
  | 'LB'
  | 'CB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'ST';

export interface PlayerProfile {
  id: string;
  name: string;
  nameAr: string;
  number: number;
  team: TeamSide;
  position: PlayerPosition;
  isUserControlled?: boolean;
  isCaptain?: boolean;
  personality: PersonalityArchetype;
  voice: VoiceId;
  height: number; // 1.70 - 1.98
  build: number; // 0.90 - 1.12
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'curly' | 'buzz' | 'swept';
  speed: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  gkSkill: number;
}

export interface AudioVolumes {
  dialogue: number;
  commentary: number;
  crowd: number;
  sfx: number;
  music: number;
}

export interface GameSettings {
  language: Language;
  camera: CameraPerspective;
  graphics: GraphicsQuality;
  vibration: boolean;
  aiLiveDialogue: boolean;
  aiLiveTts: boolean;
  wifiOnlyDownloads: boolean;
  volumes: AudioVolumes;
}

export interface MissionItem {
  id: string;
  career: CareerMode;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface DecisionLogEntry {
  id: string;
  matchLabel: string;
  minute: number;
  decision: RefereeDecisionType;
  team?: TeamSide;
  playerName?: string;
  correct: boolean;
  varUsed: boolean;
  noteAr: string;
  noteEn: string;
}

export interface PlayerCareerStats {
  level: number;
  xp: number;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
  passesCompleted: number;
  shotsOnTarget: number;
  saves: number;
  overallRating: number;
  avgMatchRating: number;
  shootingAttr: number;
  passingAttr: number;
  speedAttr: number;
  dribblingAttr: number;
  gkAttr: number;
  staminaAttr: number;
}

export interface RefereeCareerStats {
  rank: number;
  xp: number;
  matchesOfficiated: number;
  correctCalls: number;
  totalCalls: number;
  yellowCards: number;
  redCards: number;
  penaltiesAwarded: number;
  varReviews: number;
  protestsHandled: number;
  avgScore: number;
  fitnessRating: number;
  positioningRating: number;
  suspensionMatches: number;
  warningsCount: number;
}

export interface DownloadedPackMeta {
  id: string;
  version: string;
  sha256: string;
  sizeBytes: number;
  downloadedAt: string;
}

export interface SavedMatchSnapshot {
  career: CareerMode;
  playerRole: PlayerRoleMode;
  homeScore: number;
  awayScore: number;
  clockSeconds: number;
  half: 1 | 2;
  savedAt: string;
}

export interface SaveState {
  version: number;
  playerName: string;
  termsAccepted: boolean;
  tutorialDonePlayer: boolean;
  tutorialDoneGk: boolean;
  tutorialDoneReferee: boolean;
  onboardingCompleted: boolean;
  lastCareer: CareerMode;
  coins: number;
  settings: GameSettings;
  playerStats: PlayerCareerStats;
  refereeStats: RefereeCareerStats;
  decisionLog: DecisionLogEntry[];
  missions: MissionItem[];
  downloadedPacks: Record<string, DownloadedPackMeta>;
  savedMatch: SavedMatchSnapshot | null;
}

export interface VarIncident {
  id: string;
  type: 'penalty_foul' | 'offside_goal' | 'red_card_check' | 'goal_line';
  minute: number;
  teamInvolved: TeamSide;
  playerId: string;
  playerName: string;
  recommendedCall: RefereeDecisionType;
  position: { x: number; z: number };
  summaryAr: string;
  summaryEn: string;
}

export interface ActiveSpeech {
  id: string;
  speakerName: string;
  role: 'player' | 'captain' | 'opponent' | 'referee' | 'commentator' | 'coach';
  text: string;
  team?: TeamSide;
  timestamp: number;
  isAi: boolean;
}

export interface MinimapDot {
  x: number; // -1..1 normalized pitch length
  z: number; // -1..1 normalized pitch width
  team: TeamSide | 'ref' | 'ball';
  isUser?: boolean;
}

export interface HudSnapshot {
  homeCode: string;
  awayCode: string;
  homeColor: string;
  awayColor: string;
  homeScore: number;
  awayScore: number;
  clockSeconds: number;
  addedMinutes: number;
  half: 1 | 2;
  paused: boolean;
  phase: 'kickoff' | 'play' | 'goal_celebration' | 'whistle_stop' | 'var_review' | 'halftime' | 'fulltime';
  userName: string;
  userNumber: number;
  userStamina: number; // 0..100
  userEnergy: number; // 0..100
  userFatigue: number; // 0..100
  injuryRemaining: number; // seconds
  hasBall: boolean;
  gkDiveReady: boolean;
  subRequestState: 'none' | 'pending' | 'accepted' | 'rejected';
  coolingBreakState: 'none' | 'pending' | 'accepted' | 'rejected';
  cameraMode: CameraPerspective;
  whistleActive: boolean;
  decisionCountdown: number; // 3..0
  showDecisionPanel: boolean;
  selectedTeamForCall: TeamSide;
  nearestOffenderName: string;
  nearestOffenderId: string;
  protestActive: boolean;
  protestQuestionAr: string;
  protestQuestionEn: string;
  protestSpeaker: string;
  varAvailable: VarIncident | null;
  varReviewActive: boolean;
  refFitness: number;
  refFocus: number;
  refWatchTime: string;
  refCorrectCalls: number;
  refTotalCalls: number;
  userGoals: number;
  userAssists: number;
  userSaves: number;
  userPasses: number;
  userShots: number;
  fps: number;
  qualityTier: 'low' | 'medium' | 'high';
  minimapDots: MinimapDot[];
  activeSpeech: ActiveSpeech | null;
  commentaryText: string;
  eventBanner: { titleAr: string; titleEn: string; subAr: string; subEn: string; tone: 'gold' | 'blue' | 'red' | 'volt' } | null;
}

export interface MatchSummaryData {
  career: CareerMode;
  playerRole: PlayerRoleMode;
  homeCode: string;
  awayCode: string;
  homeScore: number;
  awayScore: number;
  userGoals: number;
  userAssists: number;
  userPasses: number;
  userShots: number;
  userSaves: number;
  rating: number;
  coinsEarned: number;
  xpEarned: number;
  refAccuracy?: number;
  refPositioning?: number;
  refFitness?: number;
  refControl?: number;
  refVarScore?: number;
  refVerdictAr?: string;
  refVerdictEn?: string;
  decisionsCount?: number;
  correctCount?: number;
  yellows?: number;
  reds?: number;
}
