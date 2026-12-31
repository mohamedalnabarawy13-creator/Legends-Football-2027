import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioEngine } from './audioEngine';
import { generateContextualSpeech } from './aiService';
import { animateCharacterRig, createArticulatedCharacter, type AnimState, type ArticulatedPlayerRig } from './models';
import { buildMatchSquads, CLUBS, FORMATION_AWAY, FORMATION_HOME } from './roster';
import { buildStadium, GOAL_DEPTH, GOAL_HALF_W, GOAL_HEIGHT, PITCH_HALF_L, PITCH_HALF_W, type StadiumRefs } from './stadium';
import { createContactShadowTexture, createSoccerBallTexture } from './textures';
import type {
  ActiveSpeech,
  CameraPerspective,
  CareerMode,
  DecisionLogEntry,
  GraphicsQuality,
  HudSnapshot,
  Language,
  MatchSummaryData,
  MinimapDot,
  PlayerProfile,
  PlayerRoleMode,
  RefereeDecisionType,
  TeamSide,
  VarIncident,
  WhistlePattern,
} from './types';

interface SimActor {
  profile: PlayerProfile;
  rig: ArticulatedPlayerRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  homeX: number;
  homeZ: number;
  animState: AnimState;
  animPhase: number;
  actionTimer: number;
  stamina: number;
  fatigue: number;
  yellowCards: number;
  sentOff: boolean;
  speakingUntil: number;
  decisionCooldown: number;
  lastTackleAt: number;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchEnd: (summary: MatchSummaryData) => void;
  onDecisionLogged: (entry: DecisionLogEntry) => void;
  onEventProgress: (event: 'goal' | 'pass' | 'save' | 'ref_call' | 'var') => void;
}

export interface EngineConfig {
  career: CareerMode;
  playerRole: PlayerRoleMode;
  homeClubId: string;
  awayClubId: string;
  userName: string;
  language: Language;
  camera: CameraPerspective;
  graphics: GraphicsQuality;
  vibration: boolean;
  aiLiveDialogue: boolean;
  aiLiveTts: boolean;
  initialHomeScore?: number;
  initialAwayScore?: number;
  initialClockSeconds?: number;
  initialHalf?: 1 | 2;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Reusable math objects (zero GC in loop)
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();

export class FootballEngine {
  private container: HTMLElement;
  private cfg: EngineConfig;
  private cb: EngineCallbacks;
  private isSoftwareGl: boolean;
  private qualityTier: 'low' | 'medium' | 'high';

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private stadium: StadiumRefs;
  private shadowTex: THREE.CanvasTexture;
  private ballMesh: THREE.Mesh;
  private ballShadow: THREE.Mesh;
  private ballTex: THREE.CanvasTexture;

  private actors: SimActor[] = [];
  private refActor!: SimActor;
  private userActor!: SimActor;

  // Ball physics
  private bx = 0;
  private by = 0.24;
  private bz = 0;
  private bvx = 0;
  private bvy = 0;
  private bvz = 0;
  private bSpin = 0;
  private lastTouchActor: SimActor | null = null;
  private ballOwner: SimActor | null = null;
  private kickCooldown = 0;

  // Input state (kept outside React!)
  private joyX = 0;
  private joyY = 0;
  private sprintHeld = false;
  private keyState = new Set<string>();

  // Match flow state
  private homeScore = 0;
  private awayScore = 0;
  private clockSeconds = 0;
  private half: 1 | 2 = 1;
  private addedMinutes = 2;
  private readonly halfLengthSec = 95; // crisp ~3 minute playable matches showing 00:00 -> 45:00 -> 90:00!
  private paused = false;
  private phase: HudSnapshot['phase'] = 'play';
  private phaseTimer = 0;
  private goalExcitement = 0;
  private shakeIntensity = 0;

  // Player Career telemetry
  private userGoals = 0;
  private userAssists = 0;
  private userPasses = 0;
  private userShots = 0;
  private userSaves = 0;
  private lastPasserId = '';
  private injuryRemaining = 0;
  private gkDiveCooldown = 0;
  private gkAttackTimer = 4.2;
  private subRequestState: HudSnapshot['subRequestState'] = 'none';
  private subRequestTimer = 0;
  private coolingBreakState: HudSnapshot['coolingBreakState'] = 'none';
  private coolingBreakTimer = 0;
  private cameraMode: CameraPerspective;

  // Referee state
  private whistleActive = false;
  private whistleReleaseCountdown = 0; // 3 -> 0
  private showDecisionPanel = false;
  private selectedTeamForCall: TeamSide = 'home';
  private protestActive = false;
  private protestQuestionAr = '';
  private protestQuestionEn = '';
  private protestSpeaker = '';
  private activeIncident: VarIncident | null = null;
  private varReviewActive = false;
  private varReviewTimer = 0;
  private refCorrectCalls = 0;
  private refTotalCalls = 0;
  private refYellows = 0;
  private refReds = 0;
  private refVarCount = 0;
  private refProtestsHandled = 0;
  private refPenalties = 0;
  private refFitness = 96;
  private refFocus = 92;
  private incidentTimer = 9;
  private activeWhistleFoulLegit = false;

  // Speech & HUD emission
  private activeSpeech: ActiveSpeech | null = null;
  private commentaryText = '';
  private eventBanner: HudSnapshot['eventBanner'] = null;
  private eventBannerTimer = 0;
  private lastHudEmit = 0;
  private lastSbUpdateSec = -1;

  // Pooled particles (grass turf spray & goal confetti)
  private particles: ParticleItem[] = [];
  private particleGroup = new THREE.Group();

  // Loop & performance tracking
  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private simTime = 0;
  private whistleHoldStart = 0;
  private whistleTapCount = 0;
  private whistleTapReset = 0;

  constructor(container: HTMLElement, cfg: EngineConfig, cb: EngineCallbacks) {
    this.container = container;
    this.cfg = cfg;
    this.cb = cb;
    this.cameraMode = cfg.camera;
    this.homeScore = cfg.initialHomeScore ?? 0;
    this.awayScore = cfg.initialAwayScore ?? 0;
    this.clockSeconds = cfg.initialClockSeconds ?? 0;
    this.half = cfg.initialHalf ?? 1;

    this.isSoftwareGl = detectSoftwareGl();
    this.qualityTier =
      cfg.graphics === 'auto' ? (this.isSoftwareGl ? 'low' : 'high') : cfg.graphics;

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(200, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.qualityTier !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const maxPr = this.qualityTier === 'high' ? 2 : this.qualityTier === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxPr));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.qualityTier !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#071225');
    this.scene.fog = new THREE.FogExp2('#071225', 0.0068);

    // Studio IBL environment for realistic metallic/gloss specular reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm/cool floodlit stadium lighting rig
    const hemi = new THREE.HemisphereLight('#8ec5ff', '#1e4220', 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff6e5', 1.65);
    keyLight.position.set(28, 48, 26);
    keyLight.castShadow = this.renderer.shadowMap.enabled;
    keyLight.shadow.mapSize.width = this.qualityTier === 'high' ? 2048 : 1024;
    keyLight.shadow.mapSize.height = this.qualityTier === 'high' ? 2048 : 1024;
    keyLight.shadow.camera.left = -60;
    keyLight.shadow.camera.right = 60;
    keyLight.shadow.camera.top = 45;
    keyLight.shadow.camera.bottom = -45;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 120;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#4baeff', 0.75);
    rimLight.position.set(-36, 30, -34);
    this.scene.add(rimLight);

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 280);

    // Build Stadium
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.stadium = buildStadium(maxAniso, this.qualityTier);
    this.scene.add(this.stadium.group);

    // Shared contact shadow
    this.shadowTex = createContactShadowTexture();

    // Soccer ball
    this.ballTex = createSoccerBallTexture(maxAniso);
    const ballGeo = new THREE.SphereGeometry(0.24, 18, 16);
    const ballMat = new THREE.MeshStandardMaterial({
      map: this.ballTex,
      roughness: 0.36,
      metalness: 0.08,
    });
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.scene.add(this.ballMesh);

    const bsMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.ballShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), bsMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.035;
    this.scene.add(this.ballShadow);

    // Build 11v11 players + Referee
    this.spawnActors(maxAniso);

    // Build pooled particle burst items
    this.scene.add(this.particleGroup);
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < 64; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#4ade80' : '#f4c430' });
      const m = new THREE.Mesh(pGeo, pMat);
      m.visible = false;
      this.particleGroup.add(m);
      this.particles.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, active: false });
    }

    // Reset positions & kickoff
    this.resetKickoff('home');
    if (cfg.career === 'player' && cfg.playerRole === 'goalkeeper') {
      // Position incoming attack slightly forward for immediate goalkeeper engagement!
      this.bx = -22;
      this.bz = 3;
      this.userActor.x = -50.2;
      this.userActor.z = 0;
    }

    this.setupCameraInstant();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Events
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    audioEngine.startAmbientCrowd();
    audioEngine.playWhistle('short');
    void this.emitAiSpeech('kickoff', 'commentator', 'commentator', 'المعلق', 'Commentator', 'excited');

    this.emitHud(true);
    this.startLoop();
  }

  private spawnActors(maxAniso: number): void {
    const homeClub = CLUBS[this.cfg.homeClubId] || CLUBS.STR;
    const awayClub = CLUBS[this.cfg.awayClubId] || CLUBS.ROY;
    const isRefMode = this.cfg.career === 'referee';
    const profiles = buildMatchSquads(this.cfg.userName, this.cfg.playerRole, isRefMode);

    profiles.forEach((profile) => {
      const club = profile.team === 'home' ? homeClub : awayClub;
      const isGk = profile.position === 'GK';
      const rig = createArticulatedCharacter({
        profile,
        primaryColor: isGk ? club.gkColor : club.primaryColor,
        secondaryColor: isGk ? club.gkColor : club.secondaryColor,
        trimColor: club.trimColor,
        isGoalkeeper: isGk,
        shadowTexture: this.shadowTex,
        maxAniso,
      });
      this.scene.add(rig.root);

      const posMap = profile.team === 'home' ? FORMATION_HOME : FORMATION_AWAY;
      const base = posMap[profile.id] || { x: profile.team === 'home' ? -15 : 15, z: 0 };

      const actor: SimActor = {
        profile,
        rig,
        x: base.x,
        z: base.z,
        vx: 0,
        vz: 0,
        rotY: profile.team === 'home' ? Math.PI / 2 : -Math.PI / 2,
        homeX: base.x,
        homeZ: base.z,
        animState: 'idle',
        animPhase: Math.random() * Math.PI * 2,
        actionTimer: 0,
        stamina: 100,
        fatigue: 0,
        yellowCards: 0,
        sentOff: false,
        speakingUntil: 0,
        decisionCooldown: Math.random() * 0.5,
        lastTackleAt: 0,
      };
      this.actors.push(actor);
      if (profile.isUserControlled) {
        this.userActor = actor;
      }
    });

    // Referee actor (user-controlled in Referee Career, smart AI tracker in Player Career!)
    const refProfile: PlayerProfile = {
      id: 'referee',
      name: this.cfg.userName || 'Referee',
      nameAr: this.cfg.userName || 'الحكم',
      number: 0,
      team: 'home',
      position: 'CM',
      isUserControlled: isRefMode,
      personality: 'leader',
      voice: 'Charon',
      height: 1.83,
      build: 1.0,
      skinTone: '#d4a37d',
      hairColor: '#1f2328',
      hairStyle: 'short',
      speed: 82,
      shooting: 10,
      passing: 10,
      dribbling: 10,
      defending: 10,
      gkSkill: 10,
    };

    const refRig = createArticulatedCharacter({
      profile: refProfile,
      primaryColor: '#d8ff1c',
      secondaryColor: '#0c0f16',
      trimColor: '#0c0f16',
      isReferee: true,
      shadowTexture: this.shadowTex,
      maxAniso,
    });
    this.scene.add(refRig.root);

    this.refActor = {
      profile: refProfile,
      rig: refRig,
      x: -4,
      z: -10,
      vx: 0,
      vz: 0,
      rotY: 0.4,
      homeX: 0,
      homeZ: -10,
      animState: 'idle',
      animPhase: 0,
      actionTimer: 0,
      stamina: 100,
      fatigue: 0,
      yellowCards: 0,
      sentOff: false,
      speakingUntil: 0,
      decisionCooldown: 0,
      lastTackleAt: 0,
    };

    if (isRefMode) {
      this.userActor = this.refActor;
    } else if (!this.userActor) {
      this.userActor = this.actors.find((a) => a.profile.id === 'h_cam') || this.actors[0];
    }
  }

  private resetKickoff(kickoffTeam: TeamSide): void {
    this.bx = 0;
    this.by = 0.24;
    this.bz = 0;
    this.bvx = 0;
    this.bvy = 0;
    this.bvz = 0;
    this.bSpin = 0;
    this.ballOwner = null;
    this.kickCooldown = 0.5;

    for (const a of this.actors) {
      if (a.sentOff) continue;
      a.x = a.homeX;
      a.z = a.homeZ;
      a.vx = 0;
      a.vz = 0;
      a.rotY = a.profile.team === 'home' ? Math.PI / 2 : -Math.PI / 2;
      a.animState = 'idle';
      a.actionTimer = 0;
    }
    this.refActor.x = -6;
    this.refActor.z = -9;
    this.refActor.vx = 0;
    this.refActor.vz = 0;

    // Give kickoff ball close to attacking midfielder / user
    const starter =
      this.cfg.career === 'player' && this.cfg.playerRole === 'outfield' && kickoffTeam === 'home'
        ? this.userActor
        : this.actors.find((a) => a.profile.team === kickoffTeam && a.profile.position === 'ST');
    if (starter && !starter.sentOff) {
      starter.x = kickoffTeam === 'home' ? -1.4 : 1.4;
      starter.z = 0;
    }
  }

  private spawnBurst(x: number, y: number, z: number, count: number, colorHex: string, speed: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.55;
      p.mesh.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      p.vx = Math.cos(ang) * spd;
      p.vy = 2.0 + Math.random() * 4.5;
      p.vz = Math.sin(ang) * spd;
      (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  // Public Controls called cleanly from HUD buttons/joystick without re-rendering Three.js
  public setJoystick(x: number, y: number): void {
    this.joyX = Math.max(-1, Math.min(1, x));
    this.joyY = Math.max(-1, Math.min(1, y));
  }

  public setSprint(held: boolean): void {
    this.sprintHeld = held;
  }

  public togglePause(force?: boolean): void {
    this.paused = force !== undefined ? force : !this.paused;
    this.emitHud(true);
  }

  public toggleCamera(): void {
    this.cameraMode = this.cameraMode === 'immersive' ? 'follow' : 'immersive';
    audioEngine.playUiClick();
    this.emitHud(true);
  }

  public setLanguage(lang: Language): void {
    this.cfg.language = lang;
    this.emitHud(true);
  }

  public updateSettings(patch: Partial<Pick<EngineConfig, 'vibration' | 'aiLiveDialogue' | 'aiLiveTts'>>): void {
    Object.assign(this.cfg, patch);
  }

  public getSnapshotForSave() {
    return {
      career: this.cfg.career,
      playerRole: this.cfg.playerRole,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      clockSeconds: this.clockSeconds,
      half: this.half,
      savedAt: new Date().toISOString(),
    };
  }

  // Player actions
  public actionPass(): void {
    if (this.paused || this.cfg.career !== 'player' || this.cfg.playerRole !== 'outfield') return;
    const dist = Math.hypot(this.bx - this.userActor.x, this.bz - this.userActor.z);
    if (dist > 3.2) {
      // Call for ball if teammate has it!
      const owner = this.ballOwner;
      if (owner && owner.profile.team === 'home') {
        void this.emitAiSpeech(
          'call_for_ball',
          'player',
          this.userActor.profile.id,
          this.userActor.profile.nameAr,
          this.userActor.profile.name,
          'urgent'
        );
        this.kickBallFromActor(owner, this.userActor.x, this.userActor.z, 19, 0.08, false);
        this.ballOwner = null;
      }
      return;
    }

    const target = this.findSmartPassTarget(this.userActor, false);
    const tx = target ? target.x : this.userActor.x + Math.sin(this.userActor.rotY) * 14;
    const tz = target ? target.z : this.userActor.z + Math.cos(this.userActor.rotY) * 14;
    this.kickBallFromActor(this.userActor, tx, tz, 22, 0.06, false);
    this.userPasses++;
    this.lastPasserId = this.userActor.profile.id;
    this.cb.onEventProgress('pass');
    audioEngine.playKick(0.65, 0);
    if (this.cfg.vibration) audioEngine.triggerHaptic(18);
    if (Math.random() < 0.22) {
      void this.emitAiSpeech('pass_good', 'commentator', 'commentator', 'المعلق', 'Commentator', 'engaged');
    }
  }

  public actionThroughBall(): void {
    if (this.paused || this.cfg.career !== 'player' || this.cfg.playerRole !== 'outfield') return;
    const dist = Math.hypot(this.bx - this.userActor.x, this.bz - this.userActor.z);
    if (dist > 3.2) return;
    const target = this.findSmartPassTarget(this.userActor, true);
    const tx = target ? target.x + 8 : this.userActor.x + 20;
    const tz = target ? target.z : this.userActor.z;
    this.kickBallFromActor(this.userActor, tx, tz, 27, 0.14, false);
    this.userPasses++;
    this.lastPasserId = this.userActor.profile.id;
    this.cb.onEventProgress('pass');
    audioEngine.playKick(0.78, 0);
    if (this.cfg.vibration) audioEngine.triggerHaptic(22);
    void this.emitAiSpeech('pass_good', 'commentator', 'commentator', 'المعلق', 'Commentator', 'excited');
  }

  public actionShoot(): void {
    if (this.paused || this.cfg.career !== 'player' || this.cfg.playerRole !== 'outfield') return;
    const dist = Math.hypot(this.bx - this.userActor.x, this.bz - this.userActor.z);
    if (dist > 3.6) return;
    // Aim toward opposite (+X) goal corner biased slightly by joystick!
    const aimZ = THREE.MathUtils.clamp(this.joyX * 4.4 + (Math.random() - 0.5) * 1.4, -GOAL_HALF_W + 0.4, GOAL_HALF_W - 0.4);
    const targetX = PITCH_HALF_L;
    this.kickBallFromActor(this.userActor, targetX, aimZ, 34, 0.24, true);
    this.bSpin = THREE.MathUtils.clamp(this.joyX * 4.5, -5, 5);
    this.userShots++;
    audioEngine.playKick(1.0, 0);
    this.shakeIntensity = 0.24;
    if (this.cfg.vibration) audioEngine.triggerHaptic(35);
    this.spawnBurst(this.bx, 0.12, this.bz, 10, '#4ade80', 4.2);
  }

  public actionSwitchPlayer(): void {
    if (this.cfg.career !== 'player' || this.cfg.playerRole !== 'outfield') return;
    let best: SimActor | null = null;
    let bestD = Infinity;
    for (const a of this.actors) {
      if (a.profile.team !== 'home' || a.profile.position === 'GK' || a === this.userActor || a.sentOff) continue;
      const d = Math.hypot(a.x - this.bx, a.z - this.bz);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    if (best) {
      if (this.userActor.rig.marker) this.userActor.rig.marker.visible = false;
      this.userActor = best;
      if (!this.userActor.rig.marker) {
        const markerMat = new THREE.MeshBasicMaterial({ color: '#38d9ff' });
        const marker = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 4), markerMat);
        marker.rotation.x = Math.PI;
        marker.position.set(0, 2.38, 0);
        this.userActor.rig.root.add(marker);
        this.userActor.rig.marker = marker;
      } else {
        this.userActor.rig.marker.visible = true;
      }
      audioEngine.playUiClick();
      this.emitHud(true);
    }
  }

  public actionRequestSub(): void {
    if (this.subRequestState !== 'none') return;
    this.subRequestState = 'pending';
    this.subRequestTimer = 4.2; // realistic delayed decision — never instant, never pauses match!
    audioEngine.playUiClick();
    this.emitHud(true);
  }

  public actionRequestCoolingBreak(): void {
    if (this.coolingBreakState !== 'none') return;
    this.coolingBreakState = 'pending';
    this.coolingBreakTimer = 3.2;
    audioEngine.playUiClick();
    this.emitHud(true);
  }

  // Goalkeeper Dive — STRICTLY obeys user's chosen joystick direction (NEVER overridden by AI!)
  public actionGkDive(): void {
    if (this.paused || this.cfg.career !== 'player' || this.cfg.playerRole !== 'goalkeeper') return;
    if (this.gkDiveCooldown > 0) return;

    this.gkDiveCooldown = 1.15;
    // Behind-net camera looks along +X, so screen-right = +Z, screen-left = -Z!
    if (Math.abs(this.joyX) < 0.22 && this.joyY < -0.25) {
      this.userActor.animState = 'dive_up';
      this.userActor.vx = 2.0;
    } else if (this.joyX >= 0) {
      this.userActor.animState = 'dive_right';
      this.userActor.vz = 11.5;
    } else {
      this.userActor.animState = 'dive_left';
      this.userActor.vz = -11.5;
    }
    this.userActor.actionTimer = 0.72;
    audioEngine.playKick(0.35, 0);
    if (this.cfg.vibration) audioEngine.triggerHaptic(25);
    this.emitHud(true);
  }

  // Referee Whistle hold & release (3 seconds after releasing, top-right decision menu appears!)
  public actionWhistleDown(): void {
    if (this.cfg.career !== 'referee') return;
    this.whistleActive = true;
    this.whistleHoldStart = performance.now();
    this.refActor.animState = 'whistle';
    this.refActor.actionTimer = 0.65;
    if (performance.now() - this.whistleTapReset < 750) {
      this.whistleTapCount++;
    } else {
      this.whistleTapCount = 1;
    }
    this.whistleTapReset = performance.now();
    this.emitHud(true);
  }

  public actionWhistleUp(): void {
    if (this.cfg.career !== 'referee' || !this.whistleActive) return;
    this.whistleActive = false;
    const heldMs = performance.now() - this.whistleHoldStart;

    let pattern: WhistlePattern = 'short';
    if (this.clockSeconds >= this.halfLengthSec * 2 - 2 && this.half === 2) {
      pattern = 'full_time';
    } else if (heldMs > 620) {
      pattern = 'long';
    } else if (this.whistleTapCount >= 2) {
      pattern = 'double_short';
      this.whistleTapCount = 0;
    }
    audioEngine.playWhistle(pattern);
    if (this.cfg.vibration) audioEngine.triggerHaptic(32);

    // Pause open play & start exact 3-second countdown before decision drawer appears!
    this.phase = 'whistle_stop';
    this.whistleReleaseCountdown = 3.0;
    this.showDecisionPanel = false;
    this.activeWhistleFoulLegit = Boolean(this.activeIncident) || Math.random() < 0.42;

    if (pattern === 'full_time') {
      this.finishMatch();
      return;
    }

    // If user whistled without an obvious foul, players converge and protest!
    if (!this.activeWhistleFoulLegit) {
      this.triggerPlayerProtest();
    } else {
      this.showBanner('صافرة حكم اللقاء', 'Whistle Blown', 'انتظر ظهور خيارات القرار (3 ثوانٍ)', 'Decision panel opening in 3s', 'volt');
    }
    this.emitHud(true);
  }

  private triggerPlayerProtest(): void {
    const protester = this.findNearestOutfieldActor(this.refActor.x, this.refActor.z);
    if (protester) {
      protester.animState = 'protest';
      protester.actionTimer = 4.5;
      this.protestActive = true;
      this.protestSpeaker = this.cfg.language === 'ar' ? protester.profile.nameAr : protester.profile.name;
      this.protestQuestionAr = 'إيه اللي حصل يا كابتن؟ والله لعبت على الكرة!';
      this.protestQuestionEn = 'What was that, ref?! I won the ball cleanly!';
      void this.emitAiSpeech(
        protester.profile.isCaptain ? 'captain_protest' : 'foul_protest',
        protester.profile.isCaptain ? 'captain' : 'opponent',
        protester.profile.id,
        protester.profile.nameAr,
        protester.profile.name,
        'angry'
      );
    }
  }

  public setDecisionTeam(team: TeamSide): void {
    this.selectedTeamForCall = team;
    audioEngine.playUiClick();
    this.emitHud(true);
  }

  public actionRefereeDecision(decision: RefereeDecisionType): void {
    if (this.cfg.career !== 'referee') return;
    const offender = this.findNearestOutfieldActor(this.refActor.x, this.refActor.z);
    const minute = this.getDisplayMinute();

    let correct = false;
    if (this.activeIncident) {
      correct = decision === this.activeIncident.recommendedCall;
    } else if (this.activeWhistleFoulLegit) {
      correct = decision !== 'play_on';
    } else {
      correct = decision === 'play_on' || decision === 'warning';
    }

    this.refTotalCalls++;
    if (correct) this.refCorrectCalls++;
    if (this.protestActive) this.refProtestsHandled++;

    if (decision === 'yellow_card') {
      this.refYellows++;
      this.refActor.animState = 'card_yellow';
      this.refActor.actionTimer = 1.65;
      audioEngine.playCardSnap(false);
      if (offender) {
        offender.yellowCards++;
        if (offender.yellowCards >= 2) {
          offender.sentOff = true;
          offender.rig.root.visible = false;
          this.refReds++;
        }
      }
      this.showBanner('بطاقة صفراء', 'Yellow Card', offender ? offender.profile.name : '', '', 'gold');
      void this.emitAiSpeech('yellow_card', 'commentator', 'commentator', 'المعلق', 'Commentator', 'serious');
    } else if (decision === 'red_card') {
      this.refReds++;
      this.refActor.animState = 'card_red';
      this.refActor.actionTimer = 1.85;
      audioEngine.playCardSnap(true);
      if (offender) {
        offender.sentOff = true;
        offender.rig.root.visible = false;
      }
      this.showBanner('بطاقة حمراء', 'Red Card', offender ? offender.profile.name : '', '', 'red');
      void this.emitAiSpeech('red_card', 'commentator', 'commentator', 'المعلق', 'Commentator', 'shocked');
    } else if (decision === 'penalty') {
      this.refPenalties++;
      this.showBanner('ركلة جزاء!', 'Penalty Kick!', '', '', 'gold');
      this.bx = this.selectedTeamForCall === 'home' ? 41.5 : -41.5;
      this.bz = 0;
    } else if (decision === 'warning') {
      this.showBanner('تحذير شفهي', 'Verbal Warning', 'استمر اللعب بهدوء', 'Play resumes calmly', 'blue');
      void this.emitAiSpeech('ref_warning', 'referee', 'referee', 'الحكم', 'Referee', 'firm');
    } else {
      this.showBanner(
        decision === 'play_on' ? 'استمرار اللعب' : decision === 'corner' ? 'ركنية' : decision === 'throw_in' ? 'رمية تماس' : 'مخالفة',
        decision.replace('_', ' ').toUpperCase(),
        correct ? 'قرار صائب' : 'قرار مثير للجدل',
        correct ? 'Accurate Call' : 'Controversial Call',
        correct ? 'blue' : 'gold'
      );
    }

    const entry: DecisionLogEntry = {
      id: `dec_${Date.now()}`,
      matchLabel: `${this.cfg.homeClubId} vs ${this.cfg.awayClubId}`,
      minute,
      decision,
      team: this.selectedTeamForCall,
      playerName: offender?.profile.name,
      correct,
      varUsed: this.varReviewActive,
      noteAr: correct ? 'تقدير دقيق متوافق مع الحالة' : 'يحتاج لمراجعة زاوية التمركز',
      noteEn: correct ? 'Accurate verdict matching incident' : 'Positioning angle could improve',
    };
    this.cb.onDecisionLogged(entry);
    this.cb.onEventProgress('ref_call');

    // Resume play cleanly
    this.showDecisionPanel = false;
    this.protestActive = false;
    this.activeIncident = null;
    this.varReviewActive = false;
    this.whistleReleaseCountdown = 0;
    this.phase = 'play';
    this.emitHud(true);
  }

  public actionTriggerVar(): void {
    if (this.cfg.career !== 'referee' || !this.activeIncident) return;
    this.varReviewActive = true;
    this.varReviewTimer = 5.5;
    this.refVarCount++;
    this.phase = 'var_review';
    this.showDecisionPanel = true;
    this.whistleReleaseCountdown = 0;
    this.cb.onEventProgress('var');
    audioEngine.playWhistle('double_short');
    this.showBanner('مراجعة VAR', 'VAR Review', this.activeIncident.summaryAr, this.activeIncident.summaryEn, 'blue');
    void this.emitAiSpeech('var_review', 'commentator', 'commentator', 'المعلق', 'Commentator', 'tense');
    this.emitHud(true);
  }

  private findSmartPassTarget(passer: SimActor, isThrough: boolean): SimActor | null {
    const dirX = Math.abs(this.joyX) + Math.abs(this.joyY) > 0.2 ? -this.joyY : Math.sin(passer.rotY);
    const dirZ = Math.abs(this.joyX) + Math.abs(this.joyY) > 0.2 ? this.joyX : Math.cos(passer.rotY);
    const mag = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / mag;
    const nz = dirZ / mag;

    let best: SimActor | null = null;
    let bestScore = -999;

    for (const a of this.actors) {
      if (a.profile.team !== passer.profile.team || a === passer || a.sentOff) continue;
      const dx = a.x - passer.x;
      const dz = a.z - passer.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 3 || dist > 45) continue;
      const align = (dx * nx + dz * nz) / dist;
      const forwardBonus = isThrough ? dx * 0.04 : 0;
      const score = align * 2.2 - dist * 0.025 + forwardBonus;
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best;
  }

  private kickBallFromActor(
    actor: SimActor,
    tx: number,
    tz: number,
    power: number,
    loft: number,
    isShot: boolean
  ): void {
    const dx = tx - this.bx;
    const dz = tz - this.bz;
    const dist = Math.hypot(dx, dz) || 1;
    const spread = isShot ? (100 - actor.profile.shooting) * 0.0025 : (100 - actor.profile.passing) * 0.0018;
    const angle = Math.atan2(dz, dx) + (Math.random() - 0.5) * spread;
    this.bvx = Math.cos(angle) * power;
    this.bvz = Math.sin(angle) * power;
    this.bvy = power * loft + (isShot ? 2.4 : 0.8);
    this.ballOwner = null;
    this.lastTouchActor = actor;
    this.kickCooldown = 0.28;
    actor.animState = 'kick';
    actor.actionTimer = 0.34;
    actor.rotY = Math.atan2(dx, dz);
  }

  private findNearestOutfieldActor(x: number, z: number): SimActor | null {
    let best: SimActor | null = null;
    let bestD = Infinity;
    for (const a of this.actors) {
      if (a.sentOff) continue;
      const d = Math.hypot(a.x - x, a.z - z);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  private showBanner(
    titleAr: string,
    titleEn: string,
    subAr: string,
    subEn: string,
    tone: 'gold' | 'blue' | 'red' | 'volt'
  ): void {
    this.eventBanner = { titleAr, titleEn, subAr, subEn, tone };
    this.eventBannerTimer = 2.6;
  }

  private getDisplayMinute(): number {
    const ratio = this.clockSeconds / this.halfLengthSec;
    const base = this.half === 1 ? 0 : 45;
    return Math.min(90 + this.addedMinutes, base + Math.floor(ratio * 45));
  }

  private getFormattedClock(): string {
    const totalGameSec = (this.half === 1 ? 0 : 45 * 60) + (this.clockSeconds / this.halfLengthSec) * 45 * 60;
    const m = Math.floor(totalGameSec / 60);
    const s = Math.floor(totalGameSec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  private async emitAiSpeech(
    eventType: Parameters<typeof generateContextualSpeech>[0]['eventType'],
    role: ActiveSpeech['role'],
    speakerId: string,
    speakerNameAr: string,
    speakerNameEn: string,
    mood: string
  ): Promise<void> {
    const sp = await generateContextualSpeech({
      eventType,
      language: this.cfg.language,
      speakerId,
      speakerName: this.cfg.language === 'ar' ? speakerNameAr : speakerNameEn,
      role,
      personality: role === 'captain' ? 'leader' : role === 'opponent' ? 'hothead' : 'playmaker',
      voice: role === 'commentator' ? 'Fenrir' : role === 'captain' ? 'Charon' : role === 'opponent' ? 'Puck' : 'Zephyr',
      mood,
      score: `${this.homeScore}-${this.awayScore}`,
      minute: this.getDisplayMinute(),
      playerName: this.cfg.userName || 'Legend',
      context: `Match ${this.cfg.homeClubId} ${this.homeScore}-${this.awayScore} ${this.cfg.awayClubId}, min ${this.getDisplayMinute()}`,
      allowLiveAi: this.cfg.aiLiveDialogue,
      allowLiveTts: this.cfg.aiLiveTts,
      highExpression: eventType === 'goal_scored' || eventType === 'red_card',
    });

    if (this.disposed) return;
    if (role === 'commentator') {
      this.commentaryText = sp.text;
    } else {
      this.activeSpeech = sp;
      const actor = this.actors.find((a) => a.profile.id === speakerId);
      if (actor) actor.speakingUntil = this.simTime + 3.2;
    }
    this.emitHud(true);
  }

  private startLoop(): void {
    this.lastFrameTime = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      // FPS tracker
      const instFps = Math.min(120, Math.round(1 / Math.max(0.008, rawDt)));
      this.fpsSamples.push(instFps);
      if (this.fpsSamples.length > 25) this.fpsSamples.shift();
      this.currentFps = Math.round(this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length);

      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);

      if (now - this.lastHudEmit > 85) {
        this.emitHud(false);
        this.lastHudEmit = now;
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  // Software WebGL pacing per threejs skill guidelines
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    this.goalExcitement = Math.max(0, this.goalExcitement - dt * 0.28);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    this.gkDiveCooldown = Math.max(0, this.gkDiveCooldown - dt);

    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) this.eventBanner = null;
    }

    // Delayed Coach Substitution response (never pauses match!)
    if (this.subRequestState === 'pending') {
      this.subRequestTimer -= dt;
      if (this.subRequestTimer <= 0) {
        const accept = this.userActor.fatigue > 45 || this.injuryRemaining > 0 || Math.random() < 0.48;
        this.subRequestState = accept ? 'accepted' : 'rejected';
        void this.emitAiSpeech(accept ? 'sub_accepted' : 'sub_rejected', 'coach', 'coach', 'المدرب', 'Coach', accept ? 'supportive' : 'firm');
        this.showBanner(
          accept ? 'تم قبول التبديل' : 'رُفض طلب التبديل',
          accept ? 'Substitution Approved' : 'Substitution Rejected',
          accept ? 'البديل يستعد عند الخط' : 'المدرب يطلب بقاءك في الملعب',
          accept ? 'Sub warming up' : 'Stay on the pitch',
          accept ? 'blue' : 'gold'
        );
      }
    }

    // Delayed Contextual Cooling Break response
    if (this.coolingBreakState === 'pending') {
      this.coolingBreakTimer -= dt;
      if (this.coolingBreakTimer <= 0) {
        const accept = this.clockSeconds > 28 && Math.random() < 0.56;
        this.coolingBreakState = accept ? 'accepted' : 'rejected';
        if (accept) {
          this.userActor.stamina = Math.min(100, this.userActor.stamina + 35);
          this.userActor.fatigue = Math.max(0, this.userActor.fatigue - 28);
        }
        void this.emitAiSpeech(accept ? 'cooling_accepted' : 'cooling_rejected', 'referee', 'referee', 'الحكم', 'Referee', 'firm');
      }
    }

    // Referee post-whistle 3s countdown!
    if (this.phase === 'whistle_stop' && !this.showDecisionPanel) {
      this.whistleReleaseCountdown = Math.max(0, this.whistleReleaseCountdown - dt);
      if (this.whistleReleaseCountdown <= 0) {
        this.showDecisionPanel = true;
        this.emitHud(true);
      }
    }

    // VAR review replay timer
    if (this.phase === 'var_review') {
      this.varReviewTimer = Math.max(0, this.varReviewTimer - dt);
      this.updateCrowdAndParticles(dt);
      return;
    }

    // Goal celebration pause
    if (this.phase === 'goal_celebration') {
      this.phaseTimer -= dt;
      for (const a of this.actors) {
        if (a.profile.team === (this.bx > 0 ? 'home' : 'away')) {
          a.animState = 'celebrate';
        }
        animateCharacterRig(a.rig, a.animState, this.simTime, 0, dt, this.simTime < a.speakingUntil);
      }
      this.updateCrowdAndParticles(dt);
      if (this.phaseTimer <= 0) {
        this.phase = 'play';
        this.resetKickoff(this.bx > 0 ? 'away' : 'home');
      }
      return;
    }

    // Halftime transition
    if (this.phase === 'halftime') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.half = 2;
        this.clockSeconds = 0;
        this.phase = 'play';
        this.resetKickoff('away');
        audioEngine.playWhistle('short');
      }
      return;
    }

    if (this.phase !== 'play') {
      animateCharacterRig(this.refActor.rig, this.refActor.animState, this.simTime, 0, dt, false);
      this.updateCrowdAndParticles(dt);
      return;
    }

    // Advance match clock
    this.clockSeconds += dt;
    const sbSec = Math.floor(this.clockSeconds);
    if (sbSec !== this.lastSbUpdateSec && sbSec % 4 === 0) {
      this.lastSbUpdateSec = sbSec;
      this.stadium.updateScoreboard(
        this.cfg.homeClubId,
        this.cfg.awayClubId,
        this.homeScore,
        this.awayScore,
        this.getFormattedClock()
      );
    }

    if (this.clockSeconds >= this.halfLengthSec) {
      if (this.half === 1) {
        this.phase = 'halftime';
        this.phaseTimer = 2.6;
        audioEngine.playWhistle('double_short');
        this.showBanner('نهاية الشوط الأول', 'Halftime', 'استراحة قصيرة', 'Short break', 'blue');
        void this.emitAiSpeech('halftime', 'commentator', 'commentator', 'المعلق', 'Commentator', 'calm');
        return;
      } else if (this.cfg.career !== 'referee') {
        audioEngine.playWhistle('full_time');
        this.finishMatch();
        return;
      }
    }

    // Injury timer
    if (this.injuryRemaining > 0) {
      this.injuryRemaining = Math.max(0, this.injuryRemaining - dt);
    }

    // Generate occasional authentic reviewable incidents in Referee Career!
    if (this.cfg.career === 'referee' && !this.activeIncident) {
      this.incidentTimer -= dt;
      if (this.incidentTimer <= 0) {
        this.incidentTimer = 16 + Math.random() * 14;
        this.spawnReviewableIncident();
      }
    }

    // In Goalkeeper mode, launch realistic shots at the user's goal periodically!
    if (this.cfg.career === 'player' && this.cfg.playerRole === 'goalkeeper') {
      this.gkAttackTimer -= dt;
      if (this.gkAttackTimer <= 0) {
        this.gkAttackTimer = 5.0 + Math.random() * 3.0;
        const striker = this.actors.find((a) => a.profile.team === 'away' && a.profile.position === 'ST');
        if (striker) {
          striker.x = -24 + Math.random() * 6;
          striker.z = (Math.random() - 0.5) * 14;
          this.bx = striker.x + 0.8;
          this.bz = striker.z;
          this.by = 0.25;
          const aimZ = (Math.random() - 0.5) * (GOAL_HALF_W * 1.75);
          this.kickBallFromActor(striker, -PITCH_HALF_L, aimZ, 26 + Math.random() * 6, 0.14, true);
          audioEngine.playKick(0.95, 0);
          void this.emitAiSpeech('call_for_ball', 'commentator', 'commentator', 'المعلق', 'Commentator', 'excited');
        }
      }
    }

    this.updateUserInput(dt);
    this.updateAiActors(dt);
    this.updateBallPhysics(dt);
    this.updateCrowdAndParticles(dt);
  }

  private spawnReviewableIncident(): void {
    const team: TeamSide = Math.random() < 0.5 ? 'home' : 'away';
    const boxX = team === 'away' ? -42 : 42;
    const z = (Math.random() - 0.5) * 14;
    const player = this.actors.find((a) => a.profile.team === team && a.profile.position !== 'GK') || this.actors[0];
    const roll = Math.random();
    const type: VarIncident['type'] =
      roll < 0.45 ? 'penalty_foul' : roll < 0.72 ? 'red_card_check' : roll < 0.9 ? 'offside_goal' : 'goal_line';
    const recommendedCall: RefereeDecisionType =
      type === 'penalty_foul' ? 'penalty' : type === 'red_card_check' ? 'red_card' : 'play_on';

    this.activeIncident = {
      id: `var_${Date.now()}`,
      type,
      minute: this.getDisplayMinute(),
      teamInvolved: team,
      playerId: player.profile.id,
      playerName: player.profile.name,
      recommendedCall,
      position: { x: boxX, z },
      summaryAr:
        type === 'penalty_foul'
          ? 'اشتباه عرقلة داخل منطقة الجزاء'
          : type === 'red_card_check'
          ? 'تدخل خشن يستوجب التحقق من الطرد'
          : 'فحص تسلل محتمل قبل الهجمة',
      summaryEn:
        type === 'penalty_foul'
          ? 'Possible foul inside penalty box'
          : type === 'red_card_check'
          ? 'Serious foul play check'
          : 'Tight offside review',
    };

    this.showBanner('حالة VAR قابلة للمراجعة', 'VAR Check Available', this.activeIncident.summaryAr, this.activeIncident.summaryEn, 'blue');
    void this.emitAiSpeech('foul_committed', 'commentator', 'commentator', 'المعلق', 'Commentator', 'tense');
  }

  private getCombinedMoveInput(): { x: number; y: number; sprint: boolean } {
    let mx = this.joyX;
    let my = this.joyY;
    if (this.keyState.has('KeyA') || this.keyState.has('ArrowLeft')) mx -= 1;
    if (this.keyState.has('KeyD') || this.keyState.has('ArrowRight')) mx += 1;
    if (this.keyState.has('KeyW') || this.keyState.has('ArrowUp')) my -= 1;
    if (this.keyState.has('KeyS') || this.keyState.has('ArrowDown')) my += 1;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    const sprint = this.sprintHeld || this.keyState.has('ShiftLeft') || this.keyState.has('ShiftRight');
    return { x: mx, y: my, sprint };
  }

  private updateUserInput(dt: number): void {
    const inp = this.getCombinedMoveInput();
    const u = this.userActor;
    if (!u || u.sentOff) return;

    // If diving/kicking keep action briefly
    if (u.actionTimer > 0) {
      u.actionTimer -= dt;
      if (this.cfg.career === 'player' && this.cfg.playerRole === 'goalkeeper') {
        u.x = THREE.MathUtils.clamp(u.x + u.vx * dt, -PITCH_HALF_L + 0.6, -PITCH_HALF_L + 14);
        u.z = THREE.MathUtils.clamp(u.z + u.vz * dt, -GOAL_HALF_W - 2.5, GOAL_HALF_W + 2.5);
        u.vx *= 0.88;
        u.vz *= 0.90;
      }
      u.rig.root.position.set(u.x, 0, u.z);
      u.rig.root.rotation.y = u.rotY;
      animateCharacterRig(u.rig, u.animState, this.simTime, 0, dt, this.simTime < u.speakingUntil);
      return;
    }

    const injuryFactor = this.injuryRemaining > 0 ? 0.68 : 1.0;
    const fatigueFactor = 1 - u.fatigue * 0.0022;
    const baseSpeed = this.cfg.career === 'player' && this.cfg.playerRole === 'goalkeeper' ? 6.8 : 7.6;
    const maxSpeed = (inp.sprint && u.stamina > 8 ? baseSpeed * 1.44 : baseSpeed) * injuryFactor * fatigueFactor;

    // Facing +X downfield for Home/GK: joystick Up (my < 0) moves +X; joystick Right (mx > 0) moves +Z!
    const worldVx = -inp.y * maxSpeed;
    const worldVz = inp.x * maxSpeed;

    u.vx = THREE.MathUtils.lerp(u.vx, worldVx, 1 - Math.exp(-12 * dt));
    u.vz = THREE.MathUtils.lerp(u.vz, worldVz, 1 - Math.exp(-12 * dt));

    u.x += u.vx * dt;
    u.z += u.vz * dt;

    if (this.cfg.career === 'player' && this.cfg.playerRole === 'goalkeeper') {
      u.x = THREE.MathUtils.clamp(u.x, -PITCH_HALF_L + 0.5, -PITCH_HALF_L + 13);
      u.z = THREE.MathUtils.clamp(u.z, -GOAL_HALF_W - 3.0, GOAL_HALF_W + 3.0);
      u.rotY = Math.PI / 2;
    } else {
      u.x = THREE.MathUtils.clamp(u.x, -PITCH_HALF_L + 0.5, PITCH_HALF_L - 0.5);
      u.z = THREE.MathUtils.clamp(u.z, -PITCH_HALF_W + 0.5, PITCH_HALF_W - 0.5);
    }

    const speed = Math.hypot(u.vx, u.vz);
    if (speed > 0.35) {
      if (!(this.cfg.career === 'player' && this.cfg.playerRole === 'goalkeeper')) {
        const targetRot = Math.atan2(u.vx, u.vz);
        u.rotY = lerpAngle(u.rotY, targetRot, 1 - Math.exp(-10 * dt));
      }
      u.animState = inp.sprint && speed > 7.5 ? 'sprint' : speed > 3.5 ? 'run' : 'walk';
      u.animPhase += dt * (speed / 5.5);

      if (inp.sprint) {
        u.stamina = Math.max(0, u.stamina - dt * 11.5);
        u.fatigue = Math.min(100, u.fatigue + dt * 2.4);
        if (this.cfg.career === 'referee') {
          this.refFitness = Math.max(55, this.refFitness - dt * 0.25);
        }
        // Occasional minor knock when sprinting exhausted
        if (u.stamina < 8 && this.injuryRemaining <= 0 && this.cfg.career === 'player' && Math.random() < dt * 0.08) {
          this.injuryRemaining = 12;
          void this.emitAiSpeech('injury', 'player', u.profile.id, u.profile.nameAr, u.profile.name, 'pain');
        }
      } else {
        u.stamina = Math.min(100, u.stamina + dt * 5.0);
      }
    } else {
      u.animState = 'idle';
      u.animPhase += dt;
      u.stamina = Math.min(100, u.stamina + dt * 7.5);
    }

    u.rig.root.position.set(u.x, 0, u.z);
    u.rig.root.rotation.y = u.rotY;
    animateCharacterRig(u.rig, u.animState, u.animPhase, speed / 10, dt, this.simTime < u.speakingUntil);
  }

  private updateAiActors(dt: number): void {
    const allActors = this.cfg.career === 'referee' ? this.actors : [...this.actors, this.refActor];

    for (const a of allActors) {
      if (a === this.userActor || a.sentOff) continue;

      if (a.actionTimer > 0) {
        a.actionTimer -= dt;
        animateCharacterRig(a.rig, a.animState, this.simTime, 0, dt, this.simTime < a.speakingUntil);
        continue;
      }

      if (a === this.refActor) {
        // AI Referee smoothly tracks play near ball from optimal diagonal angle
        const tx = THREE.MathUtils.clamp(this.bx - 6, -44, 44);
        const tz = THREE.MathUtils.clamp(this.bz - 10, -28, 28);
        this.moveActorToward(a, tx, tz, 6.2, dt);
        continue;
      }

      const isHome = a.profile.team === 'home';
      const dir = isHome ? 1 : -1;

      if (a.profile.position === 'GK') {
        const goalX = isHome ? -PITCH_HALF_L + 1.8 : PITCH_HALF_L - 1.8;
        const targetZ = THREE.MathUtils.clamp(this.bz * 0.45, -GOAL_HALF_W + 0.8, GOAL_HALF_W - 0.8);
        this.moveActorToward(a, goalX, targetZ, 5.8, dt);
        a.rotY = isHome ? Math.PI / 2 : -Math.PI / 2;
        a.rig.root.rotation.y = a.rotY;
        continue;
      }

      const distToBall = Math.hypot(this.bx - a.x, this.bz - a.z);
      const isClosestTeammate = this.isClosestOfTeam(a);
      const hasBall = this.ballOwner === a;

      if (hasBall) {
        const goalX = dir * PITCH_HALF_L;
        const distGoal = Math.hypot(goalX - a.x, -a.z);
        if (distGoal < 24) {
          this.kickBallFromActor(a, goalX, (Math.random() - 0.5) * (GOAL_HALF_W * 1.5), 29, 0.16, true);
          audioEngine.playKick(0.85, Math.max(-1, Math.min(1, a.z / 30)));
        } else if (Math.random() < dt * 0.55) {
          // Smart AI pass forward
          const target = this.actors.find(
            (t) => t.profile.team === a.profile.team && t !== a && !t.sentOff && (t.x - a.x) * dir > 3
          );
          if (target) {
            this.kickBallFromActor(a, target.x, target.z, 20, 0.05, false);
            audioEngine.playKick(0.55, 0);
          }
        } else {
          this.moveActorToward(a, goalX, a.z * 0.8, 6.2 + (a.profile.speed - 70) * 0.06, dt);
        }
      } else if (isClosestTeammate && distToBall < 28) {
        this.moveActorToward(a, this.bx, this.bz, 6.8 + (a.profile.speed - 70) * 0.06, dt);
      } else {
        // Role-based tactical shifting following ball X smoothly
        const shiftX = this.bx * (a.profile.position.includes('B') ? 0.35 : 0.58);
        const shiftZ = this.bz * 0.32;
        const tx = THREE.MathUtils.clamp(a.homeX + shiftX * 0.55, -PITCH_HALF_L + 4, PITCH_HALF_L - 4);
        const tz = THREE.MathUtils.clamp(a.homeZ + shiftZ * 0.45, -PITCH_HALF_W + 3, PITCH_HALF_W - 3);
        this.moveActorToward(a, tx, tz, 5.2, dt);
      }
    }
  }

  private isClosestOfTeam(actor: SimActor): boolean {
    const myD = Math.hypot(actor.x - this.bx, actor.z - this.bz);
    for (const other of this.actors) {
      if (other.profile.team !== actor.profile.team || other === actor || other.sentOff || other.profile.position === 'GK') continue;
      if (Math.hypot(other.x - this.bx, other.z - this.bz) < myD - 0.8) {
        return false;
      }
    }
    return true;
  }

  private moveActorToward(a: SimActor, tx: number, tz: number, speed: number, dt: number): void {
    const dx = tx - a.x;
    const dz = tz - a.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.6) {
      const vx = (dx / d) * speed;
      const vz = (dz / d) * speed;
      a.vx = THREE.MathUtils.lerp(a.vx, vx, 1 - Math.exp(-8 * dt));
      a.vz = THREE.MathUtils.lerp(a.vz, vz, 1 - Math.exp(-8 * dt));
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      a.rotY = lerpAngle(a.rotY, Math.atan2(a.vx, a.vz), 1 - Math.exp(-8 * dt));
      a.animState = speed > 6.4 ? 'run' : 'walk';
      a.animPhase += dt * (speed / 5.2);
    } else {
      a.vx *= 0.8;
      a.vz *= 0.8;
      a.animState = 'idle';
      a.animPhase += dt;
    }
    a.rig.root.position.set(a.x, 0, a.z);
    a.rig.root.rotation.y = a.rotY;
    animateCharacterRig(a.rig, a.animState, a.animPhase, Math.hypot(a.vx, a.vz) / 10, dt, this.simTime < a.speakingUntil);
  }

  private updateBallPhysics(dt: number): void {
    // Check player/ball interaction & dribbling control
    if (this.kickCooldown <= 0) {
      for (const a of this.actors) {
        if (a.sentOff) continue;
        const reach = a.profile.position === 'GK' ? (a.actionTimer > 0 ? 2.6 : 1.55) : 1.15;
        const d = Math.hypot(this.bx - a.x, this.bz - a.z);
        if (d < reach && this.by < (a.profile.position === 'GK' ? 2.5 : 1.65)) {
          // Goalkeeper save!
          if (a.profile.position === 'GK' && Math.hypot(this.bvx, this.bvz) > 10) {
            this.bvx = -this.bvx * 0.45;
            this.bvz = this.bvz * 0.5 + (Math.random() - 0.5) * 4;
            this.bvy = 3.2;
            this.kickCooldown = 0.45;
            this.goalExcitement = 0.9;
            audioEngine.playKick(0.85, 0);
            audioEngine.swellCrowd(0.85, 2.0);
            if (a === this.userActor) {
              this.userSaves++;
              this.cb.onEventProgress('save');
              this.showBanner('تصدٍ رائع!', 'Brilliant Save!', '', '', 'blue');
            }
            void this.emitAiSpeech('shot_saved', 'commentator', 'commentator', 'المعلق', 'Commentator', 'excited');
            break;
          }

          if (!this.ballOwner || this.ballOwner === a || Math.random() < 0.25) {
            this.ballOwner = a;
            this.lastTouchActor = a;
          }
          break;
        }
      }
    }

    if (this.ballOwner) {
      const o = this.ballOwner;
      const dist = Math.hypot(o.vx, o.vz);
      const offset = 0.68 + (dist > 4 ? 0.28 : 0);
      const targetBx = o.x + Math.sin(o.rotY) * offset;
      const targetBz = o.z + Math.cos(o.rotY) * offset;
      this.bx = THREE.MathUtils.lerp(this.bx, targetBx, 1 - Math.exp(-16 * dt));
      this.bz = THREE.MathUtils.lerp(this.bz, targetBz, 1 - Math.exp(-16 * dt));
      this.by = 0.24;
      this.bvx = o.vx;
      this.bvz = o.vz;
      this.bvy = 0;
      this.ballMesh.rotation.x += dist * dt * 2.5;
    } else {
      // Free flight physics with gravity, air drag, turf friction & Magnus curve!
      const drag = this.by > 0.28 ? 0.992 : 0.972;
      this.bvx *= Math.pow(drag, dt * 60);
      this.bvz *= Math.pow(drag, dt * 60);

      // Magnus curve from side spin
      if (Math.abs(this.bSpin) > 0.05) {
        const sp = Math.hypot(this.bvx, this.bvz);
        this.bvz += this.bSpin * (sp * 0.015) * dt;
        this.bSpin *= 0.985;
      }

      this.bvy -= 18.5 * dt; // Gravity
      this.bx += this.bvx * dt;
      this.by += this.bvy * dt;
      this.bz += this.bvz * dt;

      // Ground restitution bounce
      if (this.by <= 0.24) {
        this.by = 0.24;
        if (this.bvy < -2.2) {
          this.bvy = -this.bvy * 0.54;
          audioEngine.playKick(Math.min(0.45, Math.abs(this.bvy) * 0.05), 0);
          this.spawnBurst(this.bx, 0.05, this.bz, 4, '#4ade80', 2.0);
        } else {
          this.bvy = 0;
        }
      }

      this.ballMesh.rotation.x += this.bvx * dt * 2.1;
      this.ballMesh.rotation.z -= this.bvz * dt * 2.1;
    }

    // Check goal line crossing (ENTIRE ball past line & inside posts/crossbar!)
    const insideGoalWidth = Math.abs(this.bz) < GOAL_HALF_W - 0.15;
    const underBar = this.by < GOAL_HEIGHT - 0.15;

    if (Math.abs(this.bx) > PITCH_HALF_L - 0.24 && Math.abs(this.bx) < PITCH_HALF_L + 0.5 && Math.abs(Math.abs(this.bz) - GOAL_HALF_W) < 0.35 && underBar) {
      // Post clang!
      this.bvx = -this.bvx * 0.72;
      this.bvz = (this.bz > 0 ? 1 : -1) * Math.abs(this.bvz + 4);
      audioEngine.playPostClang();
      this.shakeIntensity = 0.32;
      this.showBanner('في القائم!', 'Off the Post!', '', '', 'gold');
    } else if (Math.abs(this.bx) > PITCH_HALF_L + 0.24 && insideGoalWidth && underBar) {
      const scoringSide: TeamSide = this.bx > 0 ? 'home' : 'away';
      this.handleGoalScored(scoringSide);
    } else {
      // Keep ball bounded smoothly in pitch/net
      if (Math.abs(this.bx) > PITCH_HALF_L + GOAL_DEPTH) {
        this.bx = Math.sign(this.bx) * (PITCH_HALF_L + GOAL_DEPTH);
        this.bvx = -this.bvx * 0.3;
      }
      if (Math.abs(this.bx) > PITCH_HALF_L + 0.5 && !insideGoalWidth) {
        this.bx = Math.sign(this.bx) * (PITCH_HALF_L - 1.5);
        this.bvx = -this.bvx * 0.4;
        this.bvz *= 0.5;
        if (Math.abs(this.bvx) > 6) {
          void this.emitAiSpeech('shot_wide', 'commentator', 'commentator', 'المعلق', 'Commentator', 'disappointed');
        }
      }
      if (Math.abs(this.bz) > PITCH_HALF_W + 0.4) {
        this.bz = Math.sign(this.bz) * (PITCH_HALF_W - 0.5);
        this.bvz = -this.bvz * 0.5;
      }
    }

    this.ballMesh.position.set(this.bx, this.by, this.bz);
    this.ballShadow.position.set(this.bx, 0.035, this.bz);
    const sScale = Math.max(0.45, 1 - (this.by - 0.24) * 0.12);
    this.ballShadow.scale.set(sScale, sScale, 1);
  }

  private handleGoalScored(scoringTeam: TeamSide): void {
    if (this.phase === 'goal_celebration') return;
    if (scoringTeam === 'home') this.homeScore++;
    else this.awayScore++;

    if (scoringTeam === 'home' && this.lastTouchActor === this.userActor && this.cfg.career === 'player') {
      this.userGoals++;
      this.cb.onEventProgress('goal');
    } else if (scoringTeam === 'home' && this.lastPasserId === this.userActor.profile.id && this.cfg.career === 'player') {
      this.userAssists++;
    }

    this.phase = 'goal_celebration';
    this.phaseTimer = 3.2;
    this.goalExcitement = 1.6;
    this.shakeIntensity = 0.45;
    audioEngine.playGoalCelebration();

    // Confetti explosion at goal
    this.spawnBurst(this.bx, 1.8, this.bz, 28, '#f4c430', 7.2);
    this.spawnBurst(this.bx, 2.2, this.bz, 18, '#38bdf8', 6.5);

    this.stadium.updateScoreboard(
      this.cfg.homeClubId,
      this.cfg.awayClubId,
      this.homeScore,
      this.awayScore,
      this.getFormattedClock()
    );

    const scorerName = this.lastTouchActor?.profile.name || (scoringTeam === 'home' ? this.cfg.homeClubId : this.cfg.awayClubId);
    this.showBanner('جووووول!', 'GOAL!', scorerName, `${this.homeScore} - ${this.awayScore}`, 'gold');
    void this.emitAiSpeech(
      scoringTeam === 'home' ? 'goal_scored' : 'goal_conceded',
      'commentator',
      'commentator',
      'المعلق',
      'Commentator',
      'ecstatic'
    );
    this.emitHud(true);
  }

  private finishMatch(): void {
    this.phase = 'fulltime';
    const isRef = this.cfg.career === 'referee';

    const homeWon = this.homeScore > this.awayScore;
    const isDraw = this.homeScore === this.awayScore;

    void this.emitAiSpeech(
      homeWon ? 'fulltime_win' : isDraw ? 'fulltime_draw' : 'fulltime_loss',
      'commentator',
      'commentator',
      'المعلق',
      'Commentator',
      homeWon ? 'celebratory' : 'calm'
    );

    if (isRef) {
      const accuracy = this.refTotalCalls > 0 ? Math.round((this.refCorrectCalls / this.refTotalCalls) * 100) : 85;
      const positioning = Math.round(Math.min(98, 76 + (this.refFitness - 55) * 0.45));
      const fitness = Math.round(this.refFitness);
      const control = Math.round(Math.min(98, 78 + this.refProtestsHandled * 5));
      const varScore = this.refVarCount > 0 ? 92 : 80;
      const overall = Number(((accuracy * 0.35 + positioning * 0.2 + fitness * 0.15 + control * 0.15 + varScore * 0.15) / 10).toFixed(1));
      const coinsEarned = Math.round(450 + overall * 120);
      this.cb.onMatchEnd({
        career: 'referee',
        playerRole: 'outfield',
        homeCode: this.cfg.homeClubId,
        awayCode: this.cfg.awayClubId,
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        userGoals: 0,
        userAssists: 0,
        userPasses: 0,
        userShots: 0,
        userSaves: 0,
        rating: overall,
        coinsEarned,
        xpEarned: Math.round(180 + overall * 35),
        refAccuracy: accuracy,
        refPositioning: positioning,
        refFitness: fitness,
        refControl: control,
        refVarScore: varScore,
        decisionsCount: this.refTotalCalls,
        correctCount: this.refCorrectCalls,
        yellows: this.refYellows,
        reds: this.refReds,
        refVerdictAr: overall >= 7.5 ? 'أداء تحكيمي متميز — ترقية وتعيين قادم في قمة الدوري.' : overall >= 6.0 ? 'أداء مقبول مع بعض الملاحظات الفنية.' : 'تقييم منخفض — تحذير رسمي من لجنة الحكام.',
        refVerdictEn: overall >= 7.5 ? 'Elite officiating — promoted for next marquee fixture.' : overall >= 6.0 ? 'Acceptable display with minor notes.' : 'Low score — official warning issued by committee.',
      });
    } else {
      const rating = Number(
        Math.min(
          10,
          6.5 + this.userGoals * 1.1 + this.userAssists * 0.7 + this.userPasses * 0.08 + this.userSaves * 0.65 + (homeWon ? 0.6 : 0)
        ).toFixed(1)
      );
      const coinsEarned = Math.round(350 + this.userGoals * 250 + this.userSaves * 180 + (homeWon ? 400 : 120));
      this.cb.onMatchEnd({
        career: 'player',
        playerRole: this.cfg.playerRole,
        homeCode: this.cfg.homeClubId,
        awayCode: this.cfg.awayClubId,
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        userGoals: this.userGoals,
        userAssists: this.userAssists,
        userPasses: this.userPasses,
        userShots: this.userShots,
        userSaves: this.userSaves,
        rating,
        coinsEarned,
        xpEarned: Math.round(160 + rating * 30),
      });
    }
  }

  private updateCrowdAndParticles(dt: number): void {
    this.stadium.updateCrowd(this.simTime, this.goalExcitement);

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
    }
  }

  private setupCameraInstant(): void {
    this.computeDesiredCamera();
    this.camera.position.copy(_camPosTarget);
    _camLookCurrent.copy(_camLookTarget);
    this.camera.lookAt(_camLookCurrent);
  }

  private computeDesiredCamera(): void {
    const u = this.userActor;

    // Dramatic VAR replay orbit around incident spot!
    if (this.phase === 'var_review' && this.activeIncident) {
      const ix = this.activeIncident.position.x;
      const iz = this.activeIncident.position.z;
      const a = this.simTime * 0.7;
      _camPosTarget.set(ix + Math.cos(a) * 11, 5.2, iz + Math.sin(a) * 11);
      _camLookTarget.set(ix, 1.0, iz);
      return;
    }

    // Iconic behind-the-net Goalkeeper camera (matching reference screenshot 4!)
    if (this.cfg.career === 'player' && this.cfg.playerRole === 'goalkeeper') {
      _camPosTarget.set(-PITCH_HALF_L - GOAL_DEPTH - 1.3, 2.35, u.z * 0.48);
      _camLookTarget.set(this.bx * 0.5 + 4, 1.15, this.bz * 0.45);
      return;
    }

    // Referee close behind-shoulder camera (matching reference screenshots 1 & 3!)
    if (this.cfg.career === 'referee') {
      const angle = Math.atan2(this.bx - u.x, this.bz - u.z);
      const backX = u.x - Math.sin(angle) * 4.4;
      const backZ = u.z - Math.cos(angle) * 4.4;
      _camPosTarget.set(backX, 2.65, backZ);
      _camLookTarget.set(this.bx * 0.5 + u.x * 0.5, 1.25, this.bz * 0.5 + u.z * 0.5);
      return;
    }

    // Player Career: 2 selectable cameras (Immersive Close & Tactical Follow)
    if (this.cameraMode === 'immersive') {
      const lookX = this.bx * 0.35 + (u.x + 8) * 0.65;
      const lookZ = this.bz * 0.35 + u.z * 0.65;
      _camPosTarget.set(u.x - 5.2, 2.55, u.z * 0.92);
      _camLookTarget.set(lookX, 1.15, lookZ);
    } else {
      const lookX = this.bx * 0.55 + u.x * 0.45;
      const lookZ = this.bz * 0.5 + u.z * 0.5;
      _camPosTarget.set(u.x - 13.5, 7.2, u.z * 0.72 + 2.5);
      _camLookTarget.set(lookX, 0.9, lookZ);
    }
  }

  private updateCamera(dt: number): void {
    this.computeDesiredCamera();
    const k = 1 - Math.exp(-6.5 * dt);
    this.camera.position.lerp(_camPosTarget, k);
    _camLookCurrent.lerp(_camLookTarget, k);

    if (this.shakeIntensity > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.6;
    }

    this.camera.lookAt(_camLookCurrent);

    // Subtle dynamic FOV boost when sprinting
    const targetFov = this.sprintHeld && this.phase === 'play' ? 62 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, k);
      this.camera.updateProjectionMatrix();
    }
    void _tmpVec;
  }

  private emitHud(force: boolean): void {
    void force;
    const minimapDots: MinimapDot[] = this.actors
      .filter((a) => !a.sentOff)
      .map((a) => ({
        x: THREE.MathUtils.clamp(a.x / PITCH_HALF_L, -1, 1),
        z: THREE.MathUtils.clamp(a.z / PITCH_HALF_W, -1, 1),
        team: a.profile.team,
        isUser: a === this.userActor,
      }));
    minimapDots.push({
      x: THREE.MathUtils.clamp(this.refActor.x / PITCH_HALF_L, -1, 1),
      z: THREE.MathUtils.clamp(this.refActor.z / PITCH_HALF_W, -1, 1),
      team: 'ref',
      isUser: this.cfg.career === 'referee',
    });
    minimapDots.push({
      x: THREE.MathUtils.clamp(this.bx / PITCH_HALF_L, -1, 1),
      z: THREE.MathUtils.clamp(this.bz / PITCH_HALF_W, -1, 1),
      team: 'ball',
    });

    const offender = this.findNearestOutfieldActor(this.refActor.x, this.refActor.z);
    const hasBall =
      this.cfg.career === 'player' &&
      this.cfg.playerRole === 'outfield' &&
      Math.hypot(this.bx - this.userActor.x, this.bz - this.userActor.z) < 3.4;

    this.cb.onHudUpdate({
      homeCode: this.cfg.homeClubId,
      awayCode: this.cfg.awayClubId,
      homeColor: (CLUBS[this.cfg.homeClubId] || CLUBS.STR).primaryColor,
      awayColor: (CLUBS[this.cfg.awayClubId] || CLUBS.ROY).primaryColor,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      clockSeconds: this.clockSeconds,
      addedMinutes: this.addedMinutes,
      half: this.half,
      paused: this.paused,
      phase: this.phase,
      userName: this.cfg.language === 'ar' ? this.userActor.profile.nameAr : this.userActor.profile.name,
      userNumber: this.userActor.profile.number,
      userStamina: Math.round(this.userActor.stamina),
      userEnergy: Math.round(Math.max(15, 100 - this.userActor.fatigue)),
      userFatigue: Math.round(this.userActor.fatigue),
      injuryRemaining: Math.ceil(this.injuryRemaining),
      hasBall,
      gkDiveReady: this.gkDiveCooldown <= 0,
      subRequestState: this.subRequestState,
      coolingBreakState: this.coolingBreakState,
      cameraMode: this.cameraMode,
      whistleActive: this.whistleActive,
      decisionCountdown: this.whistleReleaseCountdown,
      showDecisionPanel: this.showDecisionPanel,
      selectedTeamForCall: this.selectedTeamForCall,
      nearestOffenderName: offender ? (this.cfg.language === 'ar' ? offender.profile.nameAr : offender.profile.name) : '',
      nearestOffenderId: offender?.profile.id || '',
      protestActive: this.protestActive,
      protestQuestionAr: this.protestQuestionAr,
      protestQuestionEn: this.protestQuestionEn,
      protestSpeaker: this.protestSpeaker,
      varAvailable: this.activeIncident,
      varReviewActive: this.varReviewActive,
      refFitness: Math.round(this.refFitness),
      refFocus: Math.round(this.refFocus),
      refWatchTime: this.getFormattedClock(),
      refCorrectCalls: this.refCorrectCalls,
      refTotalCalls: this.refTotalCalls,
      userGoals: this.userGoals,
      userAssists: this.userAssists,
      userSaves: this.userSaves,
      userPasses: this.userPasses,
      userShots: this.userShots,
      fps: this.currentFps,
      qualityTier: this.qualityTier,
      minimapDots,
      activeSpeech: this.activeSpeech && Date.now() - this.activeSpeech.timestamp < 5200 ? this.activeSpeech : null,
      commentaryText: this.commentaryText,
      eventBanner: this.eventBanner,
    });
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(200, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keyState.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      if (this.cfg.career === 'referee') this.actionWhistleDown();
      else if (this.cfg.playerRole === 'goalkeeper') this.actionGkDive();
      else this.actionShoot();
    } else if (e.code === 'KeyE' || e.code === 'KeyJ') {
      this.actionPass();
    } else if (e.code === 'KeyQ' || e.code === 'KeyK') {
      this.actionThroughBall();
    } else if (e.code === 'KeyC') {
      this.toggleCamera();
    } else if (e.code === 'Escape') {
      this.togglePause();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keyState.delete(e.code);
    if (e.code === 'Space' && this.cfg.career === 'referee') {
      this.actionWhistleUp();
    }
  };

  private handleBlur = (): void => {
    this.keyState.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.sprintHeld = false;
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    audioEngine.stopAmbientCrowd();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.actors.forEach((a) => a.rig.dispose());
    this.refActor.rig.dispose();
    this.stadium.dispose();
    this.shadowTex.dispose();
    this.ballTex.dispose();
    this.ballMesh.geometry.dispose();
    (this.ballMesh.material as THREE.Material).dispose();
    this.ballShadow.geometry.dispose();
    (this.ballShadow.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}
