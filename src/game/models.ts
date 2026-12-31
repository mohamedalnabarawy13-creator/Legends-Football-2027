import * as THREE from 'three';
import { createJerseyBackTexture } from './textures';
import type { PlayerProfile } from './types';

export type AnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'kick'
  | 'tackle'
  | 'dive_left'
  | 'dive_right'
  | 'dive_up'
  | 'celebrate'
  | 'protest'
  | 'whistle'
  | 'card_yellow'
  | 'card_red';

export interface ArticulatedPlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  mouth: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  marker?: THREE.Mesh;
  yellowCardMesh?: THREE.Mesh;
  redCardMesh?: THREE.Mesh;
  contactShadow: THREE.Mesh;
  dispose: () => void;
}

// Shared primitive geometries to minimize GPU memory across 22 players + referee
let sharedGeos: {
  torso: THREE.BoxGeometry;
  shorts: THREE.BoxGeometry;
  head: THREE.SphereGeometry;
  hair: THREE.SphereGeometry;
  eye: THREE.SphereGeometry;
  mouth: THREE.BoxGeometry;
  upperArm: THREE.CylinderGeometry;
  foreArm: THREE.CylinderGeometry;
  thigh: THREE.CylinderGeometry;
  calf: THREE.CylinderGeometry;
  boot: THREE.BoxGeometry;
  glove: THREE.BoxGeometry;
  card: THREE.BoxGeometry;
  marker: THREE.ConeGeometry;
  shadowPlane: THREE.PlaneGeometry;
} | null = null;

function getSharedGeos() {
  if (sharedGeos) return sharedGeos;
  sharedGeos = {
    torso: new THREE.BoxGeometry(0.46, 0.56, 0.25),
    shorts: new THREE.BoxGeometry(0.44, 0.24, 0.26),
    head: new THREE.SphereGeometry(0.145, 14, 12),
    hair: new THREE.SphereGeometry(0.152, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    eye: new THREE.SphereGeometry(0.018, 6, 6),
    mouth: new THREE.BoxGeometry(0.055, 0.018, 0.02),
    upperArm: new THREE.CylinderGeometry(0.062, 0.052, 0.30, 8),
    foreArm: new THREE.CylinderGeometry(0.048, 0.040, 0.28, 8),
    thigh: new THREE.CylinderGeometry(0.09, 0.072, 0.38, 8),
    calf: new THREE.CylinderGeometry(0.068, 0.052, 0.38, 8),
    boot: new THREE.BoxGeometry(0.11, 0.07, 0.24),
    glove: new THREE.BoxGeometry(0.095, 0.12, 0.07),
    card: new THREE.BoxGeometry(0.11, 0.15, 0.012),
    marker: new THREE.ConeGeometry(0.16, 0.28, 4),
    shadowPlane: new THREE.PlaneGeometry(1.15, 1.15),
  };
  return sharedGeos;
}

export function createArticulatedCharacter(opts: {
  profile: PlayerProfile;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  isReferee?: boolean;
  isGoalkeeper?: boolean;
  shadowTexture: THREE.Texture;
  maxAniso: number;
}): ArticulatedPlayerRig {
  const { profile, primaryColor, secondaryColor, trimColor, isReferee, isGoalkeeper, shadowTexture, maxAniso } = opts;
  const g = getSharedGeos();
  const root = new THREE.Group();
  const heightScale = profile.height / 1.80;
  const widthScale = profile.build;

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.set(widthScale, heightScale, widthScale);
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: profile.skinTone, roughness: 0.68, metalness: 0.04 });
  const shirtColor = isReferee ? '#d8ff1c' : primaryColor;
  const shortColor = isReferee ? '#0c0f16' : secondaryColor;
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.82, metalness: 0.02 });
  const shortMat = new THREE.MeshStandardMaterial({ color: shortColor, roughness: 0.80, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: isReferee ? '#111827' : trimColor, roughness: 0.55, metalness: 0.18 });
  const hairMat = new THREE.MeshStandardMaterial({ color: profile.hairColor, roughness: 0.85, metalness: 0.02 });
  const bootMat = new THREE.MeshStandardMaterial({
    color: isReferee ? '#111318' : profile.team === 'home' ? '#f8fafc' : '#22a7ff',
    roughness: 0.35,
    metalness: 0.25,
  });

  // Grounded contact shadow disc sitting flush above pitch (y = 0.03 to prevent Z-fighting)
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(g.shadowPlane, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Back jersey texture with name & number (faces -Z since character faces +Z in local space!)
  const backTex = createJerseyBackTexture(
    shirtColor,
    isReferee ? '#0c0f16' : trimColor,
    isReferee ? 'REF' : profile.name.split(' ')[0],
    isReferee ? 0 : profile.number,
    maxAniso
  );
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.80,
    metalness: 0.02,
  });

  // Hip/torso anchor
  const torso = new THREE.Group();
  torso.position.y = 1.04;
  bodyGroup.add(torso);

  const shortsMesh = new THREE.Mesh(g.shorts, shortMat);
  shortsMesh.position.y = -0.14;
  shortsMesh.castShadow = true;
  torso.add(shortsMesh);

  const torsoMesh = new THREE.Mesh(g.torso, [
    shirtMat,
    shirtMat,
    shirtMat,
    shirtMat,
    shirtMat, // +Z front
    backMat, // -Z back (visible to behind-player camera!)
  ]);
  torsoMesh.position.y = 0.22;
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  // Subtle collar accent
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.51, 0);
  torso.add(collar);

  // Head + face + animated mouth + hairstyle variation
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  torso.add(head);

  const headMesh = new THREE.Mesh(g.head, skinMat);
  headMesh.castShadow = true;
  head.add(headMesh);

  const hairMesh = new THREE.Mesh(g.hair, hairMat);
  hairMesh.position.y = profile.hairStyle === 'curly' ? 0.03 : 0.015;
  if (profile.hairStyle === 'curly') hairMesh.scale.set(1.08, 1.15, 1.08);
  if (profile.hairStyle === 'buzz') hairMesh.scale.set(1.01, 0.82, 1.01);
  head.add(hairMesh);

  const eyeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2 });
  const eyeL = new THREE.Mesh(g.eye, eyeMat);
  eyeL.position.set(-0.048, 0.015, 0.13);
  const eyeR = new THREE.Mesh(g.eye, eyeMat);
  eyeR.position.set(0.048, 0.015, 0.13);
  head.add(eyeL, eyeR);

  const mouthMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.7 });
  const mouth = new THREE.Mesh(g.mouth, mouthMat);
  mouth.position.set(0, -0.055, 0.134);
  head.add(mouth);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.29, 0.44, 0);
    const sleeve = new THREE.Mesh(g.upperArm, isReferee ? shirtMat : skinMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.15, 8), shirtMat);
    upperSleeve.position.y = -0.04;
    pivot.add(upperSleeve);

    const fore = new THREE.Mesh(g.foreArm, isGoalkeeper ? shirtMat : skinMat);
    fore.position.set(0, -0.37, 0.02);
    pivot.add(fore);

    if (isGoalkeeper) {
      const gloveMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, metalness: 0.05 });
      const glove = new THREE.Mesh(g.glove, gloveMat);
      glove.position.set(0, -0.52, 0.03);
      pivot.add(glove);
    }

    // Referee smartwatch on left wrist
    if (isReferee && side === -1) {
      const watch = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.04, 0.065),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.8 })
      );
      watch.position.set(0, -0.45, 0.025);
      pivot.add(watch);
    }

    torso.add(pivot);
    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Referee red & yellow cards attached to right hand (hidden until raised!)
  let yellowCardMesh: THREE.Mesh | undefined;
  let redCardMesh: THREE.Mesh | undefined;
  if (isReferee) {
    yellowCardMesh = new THREE.Mesh(
      g.card,
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.35, roughness: 0.35 })
    );
    yellowCardMesh.position.set(0, -0.56, 0.06);
    yellowCardMesh.visible = false;
    rightArm.add(yellowCardMesh);

    redCardMesh = new THREE.Mesh(
      g.card,
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#b91c1c', emissiveIntensity: 0.35, roughness: 0.35 })
    );
    redCardMesh.position.set(0, -0.56, 0.06);
    redCardMesh.visible = false;
    rightArm.add(redCardMesh);
  }

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.125, 0.82, 0);
    const thigh = new THREE.Mesh(g.thigh, skinMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    pivot.add(thigh);

    const sockMat = new THREE.MeshStandardMaterial({
      color: isReferee ? '#0c0f16' : primaryColor,
      roughness: 0.78,
    });
    const calf = new THREE.Mesh(g.calf, sockMat);
    calf.position.y = -0.52;
    calf.castShadow = true;
    pivot.add(calf);

    const boot = new THREE.Mesh(g.boot, bootMat);
    boot.position.set(0, -0.74, 0.055);
    boot.castShadow = true;
    pivot.add(boot);

    bodyGroup.add(pivot);
    return pivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Captain armband
  if (profile.isCaptain && !isReferee) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.078, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 })
    );
    band.position.set(0, -0.09, 0);
    leftArm.add(band);
  }

  // Cyan diamond indicator over user-controlled player (matching reference screenshots!)
  let marker: THREE.Mesh | undefined;
  if (profile.isUserControlled) {
    const markerMat = new THREE.MeshBasicMaterial({ color: '#38d9ff' });
    marker = new THREE.Mesh(g.marker, markerMat);
    marker.rotation.x = Math.PI;
    marker.position.set(0, 2.38, 0);
    root.add(marker);
  }

  const dispose = () => {
    backTex.dispose();
    [skinMat, shirtMat, shortMat, trimMat, hairMat, bootMat, contactShadowMat, backMat, eyeMat, mouthMat].forEach((m) =>
      m.dispose()
    );
  };

  return {
    root,
    bodyGroup,
    torso,
    head,
    mouth,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    marker,
    yellowCardMesh,
    redCardMesh,
    contactShadow,
    dispose,
  };
}

// Smooth procedural animation update (zero GC allocations)
export function animateCharacterRig(
  rig: ArticulatedPlayerRig,
  state: AnimState,
  phase: number,
  speedRatio: number,
  dt: number,
  isSpeaking: boolean
): void {
  const k = 1 - Math.exp(-12 * dt);

  let targetTorsoX = 0;
  let targetTorsoZ = 0;
  let targetBodyY = 0;
  let targetBodyZRot = 0;
  let lLegX = 0;
  let rLegX = 0;
  let lArmX = 0;
  let rArmX = 0;
  let lArmZ = -0.14;
  let rArmZ = 0.14;

  if (state === 'idle') {
    targetBodyY = Math.sin(phase * 2.5) * 0.02;
    targetTorsoX = 0.04;
    lArmX = Math.sin(phase * 2.2) * 0.06;
    rArmX = -lArmX;
  } else if (state === 'walk' || state === 'run' || state === 'sprint') {
    const amp = state === 'sprint' ? 0.95 : state === 'run' ? 0.68 : 0.38;
    const freq = state === 'sprint' ? 14 : state === 'run' ? 10 : 6;
    const s = Math.sin(phase * freq);
    lLegX = s * amp;
    rLegX = -s * amp;
    lArmX = -s * amp * 0.78;
    rArmX = s * amp * 0.78;
    targetTorsoX = 0.08 + speedRatio * 0.22;
    targetBodyY = Math.abs(Math.cos(phase * freq)) * (state === 'sprint' ? 0.09 : 0.045);
  } else if (state === 'kick') {
    rLegX = -1.15;
    lLegX = 0.38;
    targetTorsoX = -0.18;
    lArmZ = -0.65;
    rArmZ = 0.65;
  } else if (state === 'tackle') {
    targetBodyY = -0.58;
    targetTorsoX = -0.85;
    rLegX = -0.6;
    lLegX = 0.55;
  } else if (state === 'dive_left' || state === 'dive_right' || state === 'dive_up') {
    const dir = state === 'dive_left' ? -1 : state === 'dive_right' ? 1 : 0;
    targetBodyY = state === 'dive_up' ? 0.85 : 0.32;
    targetBodyZRot = dir * 1.28;
    lArmX = -2.2;
    rArmX = -2.2;
    lArmZ = -0.25;
    rArmZ = 0.25;
    lLegX = 0.25;
    rLegX = -0.25;
  } else if (state === 'celebrate') {
    targetBodyY = Math.abs(Math.sin(phase * 8)) * 0.16;
    lArmX = -2.5;
    rArmX = -2.5;
    lArmZ = -0.45;
    rArmZ = 0.45;
    lLegX = Math.sin(phase * 8) * 0.25;
    rLegX = -lLegX;
  } else if (state === 'protest') {
    lArmX = -1.15;
    rArmX = -1.05;
    lArmZ = -0.75 + Math.sin(phase * 7) * 0.15;
    rArmZ = 0.75 - Math.sin(phase * 7) * 0.15;
    targetTorsoX = 0.12;
  } else if (state === 'whistle') {
    rArmX = -2.1;
    rArmZ = -0.35;
    lArmX = -0.3;
    targetTorsoX = 0.08;
  } else if (state === 'card_yellow' || state === 'card_red') {
    rArmX = -2.75;
    rArmZ = 0.18;
    lArmX = -0.15;
    targetTorsoX = -0.05;
  }

  rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, targetBodyY, k);
  rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, targetBodyZRot, k);
  rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, targetTorsoX, k);
  rig.torso.rotation.z = THREE.MathUtils.lerp(rig.torso.rotation.z, targetTorsoZ, k);
  rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, lLegX, k);
  rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, rLegX, k);
  rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, lArmX, k);
  rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, rArmX, k);
  rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, lArmZ, k);
  rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, rArmZ, k);

  if (rig.yellowCardMesh) rig.yellowCardMesh.visible = state === 'card_yellow';
  if (rig.redCardMesh) rig.redCardMesh.visible = state === 'card_red';

  // Sync mouth scale while speaking
  const mouthTarget = isSpeaking ? 1.8 + Math.abs(Math.sin(phase * 18)) * 1.4 : 0.7;
  rig.mouth.scale.y = THREE.MathUtils.lerp(rig.mouth.scale.y, mouthTarget, k);

  if (rig.marker) {
    rig.marker.position.y = 2.38 + Math.sin(phase * 4.5) * 0.08;
    rig.marker.rotation.y += dt * 1.8;
  }
}
