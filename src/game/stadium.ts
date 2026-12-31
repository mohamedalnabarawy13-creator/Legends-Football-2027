import * as THREE from 'three';
import {
  createGoalNetTexture,
  createLedBoardTexture,
  createPitchTexture,
  createScoreboardTexture,
  createVarScreenTexture,
} from './textures';

export interface StadiumRefs {
  group: THREE.Group;
  crowdMesh: THREE.InstancedMesh;
  crowdCount: number;
  crowdBasePositions: Float32Array;
  scoreboardMat: THREE.MeshBasicMaterial;
  ledTexture: THREE.CanvasTexture;
  updateScoreboard: (homeCode: string, awayCode: string, h: number, a: number, clock: string) => void;
  updateCrowd: (time: number, excitement: number) => void;
  dispose: () => void;
}

export const PITCH_HALF_L = 52.5; // 105m total along X
export const PITCH_HALF_W = 34.0; // 68m total along Z
export const GOAL_HALF_W = 4.2; // slightly generous visual frame for crisp mobile shooting
export const GOAL_HEIGHT = 2.85;
export const GOAL_DEPTH = 2.4;

export function buildStadium(maxAniso: number, quality: 'low' | 'medium' | 'high'): StadiumRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Pitch surface with PBR stripes, wear, and bump relief
  const { albedo: pitchAlbedo, bump: pitchBump } = createPitchTexture(maxAniso);
  disposables.push(pitchAlbedo, pitchBump);

  const pitchGeo = new THREE.PlaneGeometry(118, 82);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchAlbedo,
    bumpMap: pitchBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.0,
  });
  const pitch = new THREE.Mesh(pitchGeo, pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  group.add(pitch);
  disposables.push(pitchGeo, pitchMat);

  // Outer dark apron floor extending toward horizon so no void edges show
  const outerGeo = new THREE.PlaneGeometry(360, 320);
  const outerMat = new THREE.MeshStandardMaterial({ color: '#071220', roughness: 0.96, metalness: 0.0 });
  const outerFloor = new THREE.Mesh(outerGeo, outerMat);
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.05;
  group.add(outerFloor);
  disposables.push(outerGeo, outerMat);

  // 2. Goals & cross-hatched mesh nets (left home goal at -52.5, right away goal at +52.5)
  const netTex = createGoalNetTexture();
  disposables.push(netTex);
  const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.35 });
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(postMat, netMat);

  const buildGoal = (side: -1 | 1) => {
    const g = new THREE.Group();
    const gx = side * PITCH_HALF_L;
    g.position.set(gx, 0, 0);

    const postGeo = new THREE.CylinderGeometry(0.085, 0.085, GOAL_HEIGHT, 10);
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(0, GOAL_HEIGHT / 2, -GOAL_HALF_W);
    leftPost.castShadow = true;

    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(0, GOAL_HEIGHT / 2, GOAL_HALF_W);
    rightPost.castShadow = true;

    const barGeo = new THREE.CylinderGeometry(0.085, 0.085, GOAL_HALF_W * 2 + 0.16, 10);
    const bar = new THREE.Mesh(barGeo, postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, GOAL_HEIGHT, 0);
    bar.castShadow = true;

    // Back stanchions
    const backPostGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_HEIGHT, 8);
    const bpL = new THREE.Mesh(backPostGeo, postMat);
    bpL.position.set(side * GOAL_DEPTH, GOAL_HEIGHT / 2, -GOAL_HALF_W);
    const bpR = new THREE.Mesh(backPostGeo, postMat);
    bpR.position.set(side * GOAL_DEPTH, GOAL_HEIGHT / 2, GOAL_HALF_W);

    // Netting planes (back, top, left side, right side) — crisp through behind-the-net GK camera!
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_HEIGHT), netMat);
    backNet.position.set(side * GOAL_DEPTH, GOAL_HEIGHT / 2, 0);
    backNet.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

    const topNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HALF_W * 2), netMat);
    topNet.position.set(side * (GOAL_DEPTH / 2), GOAL_HEIGHT, 0);
    topNet.rotation.x = Math.PI / 2;

    const sideGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT);
    const sideL = new THREE.Mesh(sideGeo, netMat);
    sideL.position.set(side * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, -GOAL_HALF_W);
    const sideR = new THREE.Mesh(sideGeo, netMat);
    sideR.position.set(side * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, GOAL_HALF_W);

    g.add(leftPost, rightPost, bar, bpL, bpR, backNet, topNet, sideL, sideR);
    group.add(g);
  };
  buildGoal(-1);
  buildGoal(1);

  // Corner flags
  const flagPoleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6);
  const flagGeo = new THREE.PlaneGeometry(0.42, 0.3);
  const flagMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', side: THREE.DoubleSide, roughness: 0.6 });
  [
    [-PITCH_HALF_L, -PITCH_HALF_W],
    [PITCH_HALF_L, -PITCH_HALF_W],
    [-PITCH_HALF_L, PITCH_HALF_W],
    [PITCH_HALF_L, PITCH_HALF_W],
  ].forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(flagPoleGeo, postMat);
    pole.position.set(cx, 0.75, cz);
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(cx + (cx < 0 ? 0.21 : -0.21), 1.32, cz);
    group.add(pole, flag);
  });

  // 3. LED advertising boards around perimeter
  const ledTex = createLedBoardTexture(maxAniso);
  disposables.push(ledTex);
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });
  disposables.push(ledMat);

  const ledLongGeo = new THREE.BoxGeometry(108, 1.15, 0.35);
  const ledN = new THREE.Mesh(ledLongGeo, ledMat);
  ledN.position.set(0, 0.58, -37.2);
  const ledS = new THREE.Mesh(ledLongGeo, ledMat);
  ledS.position.set(0, 0.58, 37.2);

  const ledShortGeo = new THREE.BoxGeometry(0.35, 1.15, 72);
  const ledW = new THREE.Mesh(ledShortGeo, ledMat);
  ledW.position.set(-57.2, 0.58, 0);
  const ledE = new THREE.Mesh(ledShortGeo, ledMat);
  ledE.position.set(57.2, 0.58, 0);
  group.add(ledN, ledS, ledW, ledE);

  // 4. Pitch-side VAR Review Monitor (used in Referee Career Mode!)
  const varGroup = new THREE.Group();
  varGroup.position.set(0, 0, -39.2);
  const varStand = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.3, 0.6),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.6 })
  );
  varStand.position.y = 0.65;
  const varTex = createVarScreenTexture('REVIEW AREA');
  disposables.push(varTex);
  const varScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.92),
    new THREE.MeshBasicMaterial({ map: varTex })
  );
  varScreen.position.set(0, 1.65, 0.32);
  const varBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.0, 0.14),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.7 })
  );
  varBack.position.set(0, 1.65, 0.24);
  varGroup.add(varStand, varBack, varScreen);
  group.add(varGroup);

  // 5. Multi-tier stadium stands encircling the pitch
  const standMat = new THREE.MeshStandardMaterial({ color: '#0f1a30', roughness: 0.85, metalness: 0.15 });
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: '#1e69d2',
    emissive: '#10499c',
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.3,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#1b273b', roughness: 0.5, metalness: 0.65 });
  disposables.push(standMat, fasciaMat, roofMat);

  const buildStandSide = (x: number, z: number, len: number, rotY: number) => {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    s.rotation.y = rotY;
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(len, 10, 14), standMat);
    tier1.position.set(0, 5, -9);
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(len, 12, 16), standMat);
    tier2.position.set(0, 14, -18);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(len, 1.2, 0.8), fasciaMat);
    fascia.position.set(0, 10.6, -2.5);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 6, 1.2, 24), roofMat);
    roof.position.set(0, 22.5, -14);
    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.45, 0.9),
      new THREE.MeshBasicMaterial({ color: '#d8eeff' })
    );
    lightStrip.position.set(0, 21.8, -3.5);
    s.add(tier1, tier2, fascia, roof, lightStrip);
    group.add(s);
  };
  buildStandSide(0, -41, 128, 0);
  buildStandSide(0, 41, 128, Math.PI);
  buildStandSide(-60, 0, 86, Math.PI / 2);
  buildStandSide(60, 0, 86, -Math.PI / 2);

  // 6. Floodlight towers in 4 corners (dramatic glowing white/blue arrays)
  const towerMat = new THREE.MeshStandardMaterial({ color: '#263449', roughness: 0.45, metalness: 0.75 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#eef7ff' });
  [
    [-64, -46],
    [64, -46],
    [-64, 46],
    [64, 46],
  ].forEach(([tx, tz]) => {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(1.8, 30, 1.8), towerMat);
    pole.position.set(tx, 15, tz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(9.5, 4.2, 1.8), towerMat);
    head.position.set(tx, 30, tz);
    head.lookAt(0, 0, 0);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 3.2), lampMat);
    glow.position.set(0, 0, 0.95);
    head.add(glow);
    group.add(pole, head);
  });

  // 7. Giant Stadium Scoreboard above North/East stand (live-updated texture!)
  const sbTex = createScoreboardTexture('STR', 'ROY', 0, 0, '00:00');
  disposables.push(sbTex);
  const scoreboardMat = new THREE.MeshBasicMaterial({ map: sbTex });
  const sbMesh = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), scoreboardMat);
  sbMesh.position.set(57.8, 16.5, 0);
  sbMesh.rotation.y = -Math.PI / 2;
  group.add(sbMesh);

  const sbMeshW = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), scoreboardMat);
  sbMeshW.position.set(-57.8, 16.5, 0);
  sbMeshW.rotation.y = Math.PI / 2;
  group.add(sbMeshW);

  // 8. Instanced Animated Crowd Spectators (color varied + reacts to goals!)
  const crowdPerSide = quality === 'low' ? 120 : quality === 'medium' ? 220 : 320;
  const crowdCount = crowdPerSide * 4;
  const crowdGeo = new THREE.BoxGeometry(0.65, 1.15, 0.55);
  const crowdMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
  crowdMesh.frustumCulled = false;

  const crowdBasePositions = new Float32Array(crowdCount * 3);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const palette = ['#0f172a', '#e2e8f0', '#2563eb', '#f4c430', '#475569', '#38bdf8', '#991b1b', '#f8fafc'];

  let idx = 0;
  const populateStand = (axis: 'x' | 'z', side: -1 | 1, count: number) => {
    for (let i = 0; i < count; i++) {
      const row = i % 6;
      const u = ((i / count) * 2 - 1) * (axis === 'x' ? 54 : 34);
      const depth = (axis === 'x' ? 42 : 61) + row * 2.2;
      const y = 3.2 + row * 1.95;
      const px = axis === 'x' ? u + (Math.random() - 0.5) * 1.6 : side * depth;
      const pz = axis === 'x' ? side * depth : u + (Math.random() - 0.5) * 1.6;
      crowdBasePositions[idx * 3] = px;
      crowdBasePositions[idx * 3 + 1] = y;
      crowdBasePositions[idx * 3 + 2] = pz;

      dummy.position.set(px, y, pz);
      const sc = 0.85 + Math.random() * 0.3;
      dummy.scale.set(sc, sc, sc);
      dummy.lookAt(0, y, 0);
      dummy.updateMatrix();
      crowdMesh.setMatrixAt(idx, dummy.matrix);
      cColor.set(palette[Math.floor(Math.random() * palette.length)]);
      crowdMesh.setColorAt(idx, cColor);
      idx++;
    }
  };
  populateStand('x', -1, crowdPerSide);
  populateStand('x', 1, crowdPerSide);
  populateStand('z', -1, crowdPerSide);
  populateStand('z', 1, crowdPerSide);
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  group.add(crowdMesh);
  disposables.push(crowdGeo, crowdMat);

  let activeSbTex = sbTex;
  const updateScoreboard = (homeCode: string, awayCode: string, h: number, a: number, clock: string) => {
    const next = createScoreboardTexture(homeCode, awayCode, h, a, clock);
    scoreboardMat.map = next;
    scoreboardMat.needsUpdate = true;
    activeSbTex.dispose();
    activeSbTex = next;
  };

  const _d = new THREE.Object3D();
  const updateCrowd = (time: number, excitement: number) => {
    ledTex.offset.x = (time * 0.04) % 1;
    // Animate vertical jump gently (fast lightweight update)
    const step = excitement > 0.3 ? 1 : 4;
    for (let i = 0; i < crowdCount; i += step) {
      const bx = crowdBasePositions[i * 3];
      const by = crowdBasePositions[i * 3 + 1];
      const bz = crowdBasePositions[i * 3 + 2];
      const bounce = Math.max(0, Math.sin(time * (3.5 + excitement * 7) + i * 0.7)) * (0.12 + excitement * 0.55);
      _d.position.set(bx, by + bounce, bz);
      _d.lookAt(0, by, 0);
      _d.scale.set(1, 1, 1);
      _d.updateMatrix();
      crowdMesh.setMatrixAt(i, _d.matrix);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    crowdMesh,
    crowdCount,
    crowdBasePositions,
    scoreboardMat,
    ledTexture: ledTex,
    updateScoreboard,
    updateCrowd,
    dispose: () => {
      activeSbTex.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
