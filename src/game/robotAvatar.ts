import * as THREE from 'three';

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  tailRibbonPivot: THREE.Group;
  aiEyeGroup: THREE.Group;
  aiEarGroup: THREE.Group;
  aiGuideGroup: THREE.Group;
  setAiEyeEquipped: (equipped: boolean, alertLevel?: 'none' | 'warn' | 'danger') => void;
  setAiEarEquipped: (equipped: boolean, signal?: 'none' | 'safe' | 'danger') => void;
  setAiGuideEquipped: (equipped: boolean) => void;
  dispose: () => void;
}

export interface HeroAnimState {
  speedRatio: number;
  grounded: boolean;
  verticalVel: number;
  time: number;
  landSquash: number;
}

function createToonGradientTexture(): THREE.DataTexture {
  const colors = new Uint8Array([115, 195, 255]);
  const gradientMap = new THREE.DataTexture(colors, 3, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

function createAnimeFaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm anime skin base
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(0, 0, size, size);

  // Subtle top forehead shadow under headband
  ctx.fillStyle = 'rgba(234, 88, 12, 0.12)';
  ctx.fillRect(0, 0, size, 48);

  const drawEye = (cx: number, flip: number) => {
    ctx.save();
    ctx.translate(cx, 126);

    // Eyebrow (determined anime slant)
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26 * flip, -34);
    ctx.lineTo(24 * flip, -24);
    ctx.stroke();

    // Eye white sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thick anime upper eyelash outline
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 18, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // Vivid cobalt blue iris
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(0, 1, 13, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright blue ring
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 3, 8, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 1, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp anime catchlight highlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5, -5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(5, 5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawEye(82, 1);
  drawEye(174, -1);

  // Small anime nose shading
  ctx.strokeStyle = '#c2410c';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 152);
  ctx.lineTo(124, 165);
  ctx.lineTo(131, 167);
  ctx.stroke();

  // Iconic 3 cheek whisker marks on each side
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const y = 156 + i * 13;
    // Left cheek
    ctx.beginPath();
    ctx.moveTo(28, y - 3);
    ctx.lineTo(64, y + 2);
    ctx.stroke();
    // Right cheek
    ctx.beginPath();
    ctx.moveTo(228, y - 3);
    ctx.lineTo(192, y + 2);
    ctx.stroke();
  }

  // Confident anime smile
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(106, 196);
  ctx.quadraticCurveTo(130, 210, 154, 193);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeadbandPlateTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Brushed silver metal gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#e2e8f0');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Corner rivets
  ctx.fillStyle = '#475569';
  const rivets = [
    [22, 24],
    [22, h - 24],
    [w - 22, 24],
    [w - 22, h - 24],
  ];
  rivets.forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Engraved shinobi swirl emblem
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t < Math.PI * 4.2; t += 0.15) {
    const r = 3.2 * t;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Tail flourish
  ctx.beginPath();
  ctx.moveTo(24, -10);
  ctx.lineTo(44, -22);
  ctx.lineTo(36, -34);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAnimeHero(): HeroRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const gradientMap = createToonGradientTexture();
  const faceTex = createAnimeFaceTexture();
  const plateTex = createHeadbandPlateTexture();
  textures.push(gradientMap, faceTex, plateTex);

  // Anime cel-shaded toon materials
  const jacketBlackMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap }),
  );
  const jacketOrangeMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0xf97316, gradientMap }),
  );
  const skinMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0xfed7aa, gradientMap }),
  );
  const hairGoldMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0xfde047, gradientMap }),
  );
  const sandalBlueMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0x1d4ed8, gradientMap }),
  );
  const wrapWhiteMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap }),
  );
  const zipperSilverMat = trackMat(
    new THREE.MeshToonMaterial({ color: 0xcbd5e1, gradientMap }),
  );
  const faceMat = trackMat(
    new THREE.MeshToonMaterial({ map: faceTex, gradientMap }),
  );
  const plateMat = trackMat(
    new THREE.MeshToonMaterial({ map: plateTex, gradientMap }),
  );

  // 1. Legs & Ninja Sandals (hip pivot at y=0.62)
  const legGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.36, 0.25));
  const wrapGeo = trackGeo(new THREE.BoxGeometry(0.255, 0.1, 0.265));
  const sandalGeo = trackGeo(new THREE.BoxGeometry(0.27, 0.16, 0.36));

  const makeLeg = (xSign: number) => {
    const hip = new THREE.Group();
    hip.position.set(xSign * 0.2, 0.62, 0);

    const pants = new THREE.Mesh(legGeo, jacketBlackMat);
    pants.position.set(0, -0.18, 0);
    pants.castShadow = true;
    hip.add(pants);

    const wrap = new THREE.Mesh(wrapGeo, wrapWhiteMat);
    wrap.position.set(0, -0.4, 0);
    hip.add(wrap);

    const sandal = new THREE.Mesh(sandalGeo, sandalBlueMat);
    sandal.position.set(0, -0.54, 0.04);
    sandal.castShadow = true;
    hip.add(sandal);

    return hip;
  };

  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // 2. Torso: Black & Orange High-Collar Shinobi Jacket (y: 0.62 .. 1.32)
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.66, 0.46));
  const torsoMesh = new THREE.Mesh(torsoGeo, jacketBlackMat);
  torsoMesh.position.set(0, 0.96, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(torsoMesh);

  // Orange chest/shoulder accent panels matching the reference image
  const orangePanelGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.46, 0.48));
  const panelL = new THREE.Mesh(orangePanelGeo, jacketOrangeMat);
  panelL.position.set(-0.22, 0.96, 0.01);
  const panelR = new THREE.Mesh(orangePanelGeo, jacketOrangeMat);
  panelR.position.set(0.22, 0.96, 0.01);
  bodyPivot.add(panelL, panelR);

  // Center silver zipper line
  const zipperGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.64, 0.04));
  const zipper = new THREE.Mesh(zipperGeo, zipperSilverMat);
  zipper.position.set(0, 0.97, 0.24);
  bodyPivot.add(zipper);

  // Orange waist hem & back ninja pouch
  const beltGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.12, 0.5));
  const belt = new THREE.Mesh(beltGeo, jacketOrangeMat);
  belt.position.set(0, 0.67, 0);
  bodyPivot.add(belt);

  const pouchGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.18));
  const pouch = new THREE.Mesh(pouchGeo, wrapWhiteMat);
  pouch.position.set(0, 0.72, -0.3);
  bodyPivot.add(pouch);

  // High ribbed jacket collar around neck
  const collarGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.32, 0.18, 12, 1, false));
  const collar = new THREE.Mesh(collarGeo, jacketBlackMat);
  collar.position.set(0, 1.33, 0);
  bodyPivot.add(collar);

  // 3. Arms & Hands (shoulder pivot at y=1.2)
  const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.13, 10, 8));
  const sleeveGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.34, 0.2));
  const cuffGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.22));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.18));

  const makeArm = (xSign: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xSign * 0.48, 1.2, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, jacketOrangeMat);
    pivot.add(shoulder);

    const sleeve = new THREE.Mesh(sleeveGeo, jacketBlackMat);
    sleeve.position.set(0, -0.2, 0);
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const cuff = new THREE.Mesh(cuffGeo, jacketOrangeMat);
    cuff.position.set(0, -0.38, 0);
    pivot.add(cuff);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.49, 0);
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  };

  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // 4. Anime Head, Face, Headband & Spiky Blonde Hair (y: 1.36 .. 2.15)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.36, 0);
  bodyPivot.add(headGroup);

  const headGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.72, 0.72));
  const headMesh = new THREE.Mesh(headGeo, [
    skinMat,
    skinMat,
    hairGoldMat,
    skinMat,
    faceMat, // +Z front face with anime eyes, eyebrows & whiskers!
    hairGoldMat,
  ]);
  headMesh.position.set(0, 0.38, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Black cloth shinobi headband wrapping forehead
  const bandGeo = trackGeo(new THREE.BoxGeometry(0.81, 0.2, 0.77));
  const band = new THREE.Mesh(bandGeo, jacketBlackMat);
  band.position.set(0, 0.57, 0);
  headGroup.add(band);

  // Silver metal forehead protector plate
  const plateGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.17, 0.06));
  const plateMesh = new THREE.Mesh(plateGeo, [
    zipperSilverMat,
    zipperSilverMat,
    zipperSilverMat,
    zipperSilverMat,
    plateMat,
    zipperSilverMat,
  ]);
  plateMesh.position.set(0, 0.57, 0.39);
  headGroup.add(plateMesh);

  // Trailing headband ribbon tails at back (-Z)
  const tailRibbonPivot = new THREE.Group();
  tailRibbonPivot.position.set(0, 0.57, -0.39);
  headGroup.add(tailRibbonPivot);

  const ribbonGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.05, 0.34));
  const ribbonL = new THREE.Mesh(ribbonGeo, jacketBlackMat);
  ribbonL.position.set(-0.08, -0.05, -0.15);
  ribbonL.rotation.y = 0.25;
  ribbonL.rotation.x = 0.3;
  const ribbonR = new THREE.Mesh(ribbonGeo, jacketBlackMat);
  ribbonR.position.set(0.08, -0.05, -0.15);
  ribbonR.rotation.y = -0.25;
  ribbonR.rotation.x = 0.3;
  tailRibbonPivot.add(ribbonL, ribbonR);

  // Spiky Blonde Hair Crown & Side/Back Spikes
  const hairCapGeo = trackGeo(new THREE.BoxGeometry(0.8, 0.2, 0.76));
  const hairCap = new THREE.Mesh(hairCapGeo, hairGoldMat);
  hairCap.position.set(0, 0.74, -0.01);
  headGroup.add(hairCap);

  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.44, 5));
  const spikePlacements: { pos: [number, number, number]; rot: [number, number, number]; scale?: number }[] = [
    // Top crown spikes
    { pos: [0, 0.96, 0.08], rot: [0.22, 0, 0], scale: 1.15 },
    { pos: [-0.24, 0.93, 0.14], rot: [0.3, 0, 0.42], scale: 1.05 },
    { pos: [0.24, 0.93, 0.14], rot: [0.3, 0, -0.42], scale: 1.05 },
    { pos: [-0.14, 0.94, -0.14], rot: [-0.35, 0, 0.25], scale: 1.0 },
    { pos: [0.14, 0.94, -0.14], rot: [-0.35, 0, -0.25], scale: 1.0 },
    // Front bangs peeking under headband
    { pos: [-0.26, 0.45, 0.37], rot: [2.7, 0, 0.25], scale: 0.65 },
    { pos: [0.26, 0.45, 0.37], rot: [2.7, 0, -0.25], scale: 0.65 },
    // Side spikes
    { pos: [-0.46, 0.76, 0.04], rot: [0, 0, 0.95], scale: 0.95 },
    { pos: [0.46, 0.76, 0.04], rot: [0, 0, -0.95], scale: 0.95 },
    { pos: [-0.44, 0.68, -0.2], rot: [-0.2, 0, 1.1], scale: 0.85 },
    { pos: [0.44, 0.68, -0.2], rot: [-0.2, 0, -1.1], scale: 0.85 },
    // Back spikes
    { pos: [0, 0.74, -0.46], rot: [-1.1, 0, 0], scale: 1.0 },
    { pos: [-0.22, 0.72, -0.42], rot: [-1.05, 0, 0.38], scale: 0.9 },
    { pos: [0.22, 0.72, -0.42], rot: [-1.05, 0, -0.38], scale: 0.9 },
  ];

  spikePlacements.forEach((sp) => {
    const spike = new THREE.Mesh(spikeGeo, hairGoldMat);
    spike.position.set(...sp.pos);
    spike.rotation.set(...sp.rot);
    if (sp.scale) spike.scale.setScalar(sp.scale);
    spike.castShadow = true;
    headGroup.add(spike);
  });

  // 5. 'AI 눈' 도구 (Smart Camera clipped on right side of headband)
  const aiEyeGroup = new THREE.Group();
  aiEyeGroup.position.set(0.32, 0.58, 0.42);
  aiEyeGroup.visible = false;
  headGroup.add(aiEyeGroup);

  const camMountGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.22));
  const camMount = new THREE.Mesh(camMountGeo, jacketBlackMat);
  aiEyeGroup.add(camMount);

  const camBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 12));
  camBarrelGeo.rotateX(Math.PI / 2);
  const camBarrel = new THREE.Mesh(camBarrelGeo, wrapWhiteMat);
  camBarrel.position.set(0, 0, 0.12);
  aiEyeGroup.add(camBarrel);

  const aiEyeLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );
  const camLensGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12));
  camLensGeo.rotateX(Math.PI / 2);
  const camLens = new THREE.Mesh(camLensGeo, aiEyeLensMat);
  camLens.position.set(0, 0, 0.18);
  aiEyeGroup.add(camLens);

  const aiEyeLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.0,
    }),
  );
  const camLedGeo = trackGeo(new THREE.SphereGeometry(0.038, 8, 8));
  const camLed = new THREE.Mesh(camLedGeo, aiEyeLedMat);
  camLed.position.set(0.11, 0.07, 0.09);
  aiEyeGroup.add(camLed);

  // 6. 'AI 귀' 도구 (Smart Sensor Headphones on sides of head)
  const aiEarGroup = new THREE.Group();
  aiEarGroup.position.set(0, 0.36, 0);
  aiEarGroup.visible = false;
  headGroup.add(aiEarGroup);

  const earCupGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14));
  earCupGeo.rotateZ(Math.PI / 2);
  const earCupL = new THREE.Mesh(earCupGeo, jacketBlackMat);
  earCupL.position.set(-0.42, 0, 0);
  const earCupR = new THREE.Mesh(earCupGeo, jacketBlackMat);
  earCupR.position.set(0.42, 0, 0);
  aiEarGroup.add(earCupL, earCupR);

  const aiEarLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );
  const earRingGeo = trackGeo(new THREE.TorusGeometry(0.13, 0.032, 8, 16));
  earRingGeo.rotateY(Math.PI / 2);
  const earRingL = new THREE.Mesh(earRingGeo, aiEarLedMat);
  earRingL.position.set(-0.47, 0, 0);
  const earRingR = new THREE.Mesh(earRingGeo, aiEarLedMat);
  earRingR.position.set(0.47, 0, 0);
  aiEarGroup.add(earRingL, earRingR);

  // 7. 'AI 길잡이' 도구 (Floating Holo-Compass Drone over left shoulder)
  const aiGuideGroup = new THREE.Group();
  aiGuideGroup.position.set(-0.58, 1.56, 0.12);
  aiGuideGroup.visible = false;
  bodyPivot.add(aiGuideGroup);

  const guideHaloGeo = trackGeo(new THREE.TorusGeometry(0.2, 0.035, 8, 18));
  guideHaloGeo.rotateX(Math.PI / 2);
  const aiGuideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
  const guideHalo = new THREE.Mesh(guideHaloGeo, aiGuideMat);
  aiGuideGroup.add(guideHalo);

  const guideArrowGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.28, 4));
  guideArrowGeo.rotateX(Math.PI / 2);
  const guideArrow = new THREE.Mesh(guideArrowGeo, hairGoldMat);
  guideArrow.position.set(0, 0.03, 0.04);
  aiGuideGroup.add(guideArrow);

  const setAiEyeEquipped = (
    equipped: boolean,
    alertLevel: 'none' | 'warn' | 'danger' = 'none',
  ) => {
    aiEyeGroup.visible = equipped;
    if (!equipped) return;
    if (alertLevel === 'danger') {
      aiEyeLedMat.color.setHex(0xef4444);
      aiEyeLedMat.emissive.setHex(0xef4444);
      aiEyeLensMat.emissive.setHex(0xef4444);
    } else if (alertLevel === 'warn') {
      aiEyeLedMat.color.setHex(0xfacc15);
      aiEyeLedMat.emissive.setHex(0xf59e0b);
      aiEyeLensMat.emissive.setHex(0xfacc15);
    } else {
      aiEyeLedMat.color.setHex(0x22d3ee);
      aiEyeLedMat.emissive.setHex(0x06b6d4);
      aiEyeLensMat.emissive.setHex(0x0ea5e9);
    }
  };

  const setAiEarEquipped = (
    equipped: boolean,
    signal: 'none' | 'safe' | 'danger' = 'none',
  ) => {
    aiEarGroup.visible = equipped;
    if (!equipped) return;
    if (signal === 'danger') {
      aiEarLedMat.color.setHex(0xef4444);
      aiEarLedMat.emissive.setHex(0xdc2626);
    } else if (signal === 'safe') {
      aiEarLedMat.color.setHex(0x22c55e);
      aiEarLedMat.emissive.setHex(0x16a34a);
    } else {
      aiEarLedMat.color.setHex(0x38bdf8);
      aiEarLedMat.emissive.setHex(0x0284c7);
    }
  };

  const setAiGuideEquipped = (equipped: boolean) => {
    aiGuideGroup.visible = equipped;
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    tailRibbonPivot,
    aiEyeGroup,
    aiEarGroup,
    aiGuideGroup,
    setAiEyeEquipped,
    setAiEarEquipped,
    setAiGuideEquipped,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export function updateHeroAnimation(rig: HeroRig, state: HeroAnimState, dt: number): void {
  const { speedRatio, grounded, verticalVel, time, landSquash } = state;

  let scaleY = 1;
  let scaleXZ = 1;
  if (landSquash > 0.01) {
    scaleY = 1 - landSquash * 0.18;
    scaleXZ = 1 + landSquash * 0.12;
  } else if (!grounded && verticalVel > 2) {
    scaleY = 1.07;
    scaleXZ = 0.95;
  }

  rig.bodyPivot.scale.x = THREE.MathUtils.damp(rig.bodyPivot.scale.x, scaleXZ, 14, dt);
  rig.bodyPivot.scale.y = THREE.MathUtils.damp(rig.bodyPivot.scale.y, scaleY, 14, dt);
  rig.bodyPivot.scale.z = THREE.MathUtils.damp(rig.bodyPivot.scale.z, scaleXZ, 14, dt);

  if (!grounded) {
    // Dynamic anime jump pose
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, -1.7, 12, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, 0.85, 12, dt);
    rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(rig.leftArmPivot.rotation.z, -0.35, 12, dt);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0.35, 12, dt);

    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, -0.5, 10, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0.4, 10, dt);
    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.08, 10, dt);
    rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0, 12, dt);
  } else if (speedRatio > 0.08) {
    // Energetic anime ninja sprint (slight forward lean + sweeping arms!)
    const freq = 11.5;
    const swing = Math.sin(time * freq) * 0.9 * speedRatio;
    const bob = Math.abs(Math.sin(time * freq)) * 0.08 * speedRatio;

    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;

    // Classic anime ninja run when sprinting near max speed
    const ninjaArmBack = 0.95 * speedRatio;
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(
      rig.leftArmPivot.rotation.x,
      ninjaArmBack - swing * 0.25,
      12,
      dt,
    );
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(
      rig.rightArmPivot.rotation.x,
      ninjaArmBack + swing * 0.25,
      12,
      dt,
    );
    rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(rig.leftArmPivot.rotation.z, -0.25, 10, dt);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0.25, 10, dt);

    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0.16 * speedRatio, 10, dt);
    rig.bodyPivot.position.y = bob;
  } else {
    // Calm idle stance
    const breath = Math.sin(time * 2.5);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 12, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 12, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, breath * 0.05, 10, dt);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -breath * 0.05, 10, dt);
    rig.leftArmPivot.rotation.z = THREE.MathUtils.damp(rig.leftArmPivot.rotation.z, -0.08, 10, dt);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.damp(rig.rightArmPivot.rotation.z, 0.08, 10, dt);

    rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, 0, 10, dt);
    rig.bodyPivot.position.y = breath * 0.02;
  }

  // Fluttering headband ribbons
  rig.tailRibbonPivot.rotation.x = 0.2 + speedRatio * 0.65 + Math.sin(time * 7.5) * 0.16;
  rig.tailRibbonPivot.rotation.y = Math.cos(time * 5.2) * 0.14;

  // Floating AI Guide compass hover
  if (rig.aiGuideGroup.visible) {
    rig.aiGuideGroup.position.y = 1.56 + Math.sin(time * 3.4) * 0.08;
    rig.aiGuideGroup.rotation.y = Math.sin(time * 1.8) * 0.3;
  }
}
