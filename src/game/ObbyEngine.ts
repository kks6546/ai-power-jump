import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCourseWorld, CourseWorld } from './courseData';
import { createGameMaterials, GameMaterials } from './materials';
import { createAnimeHero, HeroRig, updateHeroAnimation } from './robotAvatar';
import { sound } from './sound';
import { HudState, PlatformRuntime, CraneKeyframe } from './types';

// Reusable scratch math objects (zero GC in animation loop)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _deltaPlatform = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _pColor = new THREE.Color();
const _tipWorld = new THREE.Vector3();
const _skyNormalColor = new THREE.Color(0x9ac6e6);
const _skyFogColor = new THREE.Color(0xc2d6e5);

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: number;
  scale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (state: HudState) => void;
  onWebGLContextLost?: () => void;
}

export class ObbyEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private sceneFog: THREE.Fog;
  private camera: THREE.PerspectiveCamera;
  private dirLight: THREE.DirectionalLight;
  private materials: GameMaterials;
  private course: CourseWorld;
  private hero: HeroRig;
  private dropShadow: THREE.Mesh;
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];

  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  // Player physics state
  private playerPos = new THREE.Vector3(0, 0.9, 4.0);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerFacingYaw = Math.PI;
  private grounded = false;
  private groundedPlatform: PlatformRuntime | null = null;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private landSquash = 0;
  private knockbackTimer = 0;
  private portalCooldown = 0;

  // Camera orbit state
  private camYaw = 0;
  private camPitch = 0.36;
  private camDistance = 9.8;
  private isDraggingCamera = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private joyX = 0;
  private joyY = 0;

  // Game progress state
  private hasStarted = false;
  private easyMode = false;
  private lastSafePos = new THREE.Vector3(0, 0.9, 4.0);
  private totalTime = 0;
  private runElapsedMs = 0;
  private timerRunning = false;
  private isVictory = false;
  private fireworksTimer = 0;
  private fireworksBurstCooldown = 0;
  private coinsCollected = 0;
  private currentCheckpointIdx = 0;
  private falls = 0;
  private bannerText: string | null = '점프를 연습하고 스테이지 1 포털로 들어가요!';
  private bannerTone: 'info' | 'success' | 'gold' = 'info';
  private bannerTimer = 4.5;
  private lastHudEmit = 0;
  private hudDirty = true;

  // Stage & Respawn smooth fade transition state
  private transitionPhase: 'idle' | 'fade-out' | 'fade-in' = 'idle';
  private transitionTimer = 0;
  private transitionFadeInDur = 0.45;
  private transitionDurationMs = 450;
  private transitionTitle: string | null = null;
  private transitionSubtitle: string | null = null;
  private transitionMidAction: (() => void) | null = null;
  private transitionKey = 0;

  // Adaptive quality monitor (auto-downgrade shadows & fog when FPS drops)
  private lowQuality = false;
  private fpsAccumTime = 0;
  private fpsAccumFrames = 0;
  private lowFpsStrikes = 0;

  // AI Eye & Fog Forest state
  private hasAiEye = false;
  private inFogZone = false;
  private obstacleWarning: string | null = null;
  private obstacleUrgency: 'none' | 'warn' | 'danger' = 'none';
  private lastBeepAt = 0;
  private lastWarnId = '';
  private showAiEyeCard = false;
  private aiEyeCardShown = false;

  // AI Ear & Quiet Factory state
  private hasAiEar = false;
  private inSilentZone = false;
  private aiEarSignal: 'none' | 'safe' | 'danger' = 'none';
  private aiEarCaption: string | null = null;
  private showAiEarCard = false;
  private aiEarCardShown = false;

  // AI Guide & Ramp City state
  private hasAiGuide = false;
  private inRampZone = false;
  private showAiGuideCard = false;
  private aiGuideCardShown = false;
  private hiddenRampFound = false;
  private lastJumpBlockedAt = 0;

  // Stage 4: 4-Axis Crane & Teach/Playback state
  private inCraneZone = false;
  private craneMode = false;
  private heldBlockIndex: number | null = null;
  private craneRecording = false;
  private craneRecordBuf: CraneKeyframe[] = [];
  private passiveRecordBuf: CraneKeyframe[] = [];
  private lastSuccessBuf: CraneKeyframe[] = [];
  private lastSuccessSaved = false;
  private craneSavedMotion: CraneKeyframe[] = [];
  private craneHasSavedMotion = false;
  private cranePlayingBack = false;
  private playbackIdx = 0;
  private playbackElapsed = 0;
  private playbackMode: 'raw' | 'adaptive' = 'raw';
  private playbackGrabIdx = -1;
  private playbackDropIdx = -1;
  private playbackOrigYawGrab = 0;
  private playbackOrigYawDrop = 0;
  private playbackTargetYawGrab = 0;
  private playbackTargetYawDrop = 0;
  private playbackGrabShoulder = 0.86;
  private playbackGrabElbow = -1.72;
  private playbackDropShoulder = 0.86;
  private playbackDropElbow = -1.72;
  private playbackPrevGripperOpen = true;
  private recordSampleAccum = 0;
  private craneAxisInput = { yaw: 0, shoulder: 0, elbow: 0 };
  private showCraneCard = false;
  private craneCardShown = false;
  private hasRobotArm = false;

  private cleanupFns: (() => void)[] = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = ObbyEngine.detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = _skyNormalColor.clone();
    this.sceneFog = new THREE.Fog(0x9ac6e6, 70, 215);
    this.scene.fog = this.sceneFog;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.1, 340);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.9);
    this.scene.add(hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff7e6, 1.45);
    this.dirLight.position.set(16, 28, 18);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.set(1024, 1024);
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 80;
      const d = 22;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.0005;
      this.dirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.materials = createGameMaterials(this.renderer);
    this.course = buildCourseWorld(this.renderer, this.materials);
    this.scene.add(this.course.group);

    this.hero = createAnimeHero();
    this.hero.root.position.copy(this.playerPos);
    this.hero.root.rotation.y = this.playerFacingYaw;
    this.scene.add(this.hero.root);

    const shadowGeo = new THREE.PlaneGeometry(1.25, 1.25);
    shadowGeo.rotateX(-Math.PI / 2);
    this.dropShadow = new THREE.Mesh(shadowGeo, this.materials.dropShadowMat);
    this.dropShadow.renderOrder = 2;
    this.scene.add(this.dropShadow);

    const partCount = 84;
    const partGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, partCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < partCount; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        color: 0xfacc15,
        scale: 1,
      });
      _dummy.position.set(0, -999, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _pColor.setHex(0xfacc15));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.snapCameraImmediate();
    this.bindEvents();
    this.emitHud(true);

    this.clock.start();
    this.tick();
  }

  private static detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      sound.unlock();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys[e.code]) {
        this.keys[e.code] = true;
        if (e.code === 'KeyF' && this.inCraneZone) {
          this.toggleCraneMode();
        } else if (e.code === 'Space') {
          if (this.craneMode) {
            this.toggleCraneGripper();
          } else {
            this.triggerJump();
          }
        } else if (e.code === 'KeyR' && !this.craneMode) {
          this.respawnAtCheckpoint(false);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      sound.unlock();
      if (this.dragPointerId !== null) return;
      this.isDraggingCamera = true;
      this.dragPointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDraggingCamera || e.pointerId !== this.dragPointerId) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      this.camYaw -= dx * 0.0065;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055, 0.08, 1.15);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === this.dragPointerId) {
        this.isDraggingCamera = false;
        this.dragPointerId = null;
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.006, 5.5, 16);
    };

    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebGLContextLost?.();
    };

    const onBlur = () => {
      this.keys = {};
      this.isDraggingCamera = false;
      this.dragPointerId = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost);

    this.cleanupFns.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
    });
  }

  public setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public startGame(easyMode: boolean): void {
    sound.unlock();
    this.easyMode = easyMode;
    this.hasStarted = true;
    this.timerRunning = true;
    this.lastSafePos.copy(this.playerPos);
    sound.startBgm();
    sound.playCheckpoint();
    this.showBanner(
      easyMode
        ? '쉬움 모드로 출발! 떨어져도 바로 그 자리에서 다시 시작해요!'
        : '모험 출발! 점프를 연습하고 스테이지 1 포털로 들어가요!',
      'info',
      3.8,
    );
    this.beginTransition({
      fadeOutSec: 0,
      fadeInSec: 0.55,
      title: '시작 섬',
      subtitle: '점프를 연습하고 스테이지 1 포털로 들어가요!',
    });
  }

  public setEasyMode(enabled: boolean): void {
    this.easyMode = enabled;
    if (this.hasStarted) {
      this.showBanner(
        enabled
          ? '쉬움 모드 켜짐! 떨어져도 바로 전 발판에서 다시 시작해요!'
          : '보통 모드로 바꿨어요! 체크포인트에서 다시 시작해요!',
        'info',
        2.8,
      );
    }
    this.emitHud(true);
  }

  public triggerJump(): void {
    sound.unlock();
    if (
      !this.hasStarted ||
      this.showAiEyeCard ||
      this.showAiEarCard ||
      this.showAiGuideCard ||
      this.showCraneCard ||
      this.craneMode ||
      this.transitionPhase === 'fade-out'
    ) {
      return;
    }
    if (this.inRampZone) {
      const now = performance.now();
      if (now - this.lastJumpBlockedAt > 1800) {
        this.lastJumpBlockedAt = now;
        this.showBanner('경사로 도시에서는 점프가 꺼져 있어요! 경사로와 엘리베이터를 이용해요!', 'info', 2.8);
      }
      return;
    }
    this.jumpBufferTimer = 0.13;
  }

  public toggleCraneMode(): void {
    sound.unlock();
    if (!this.inCraneZone) return;
    if (this.showAiEyeCard || this.showAiEarCard || this.showAiGuideCard || this.showCraneCard) {
      return;
    }
    this.craneMode = !this.craneMode;
    this.craneAxisInput.yaw = 0;
    this.craneAxisInput.shoulder = 0;
    this.craneAxisInput.elbow = 0;
    if (this.craneMode) {
      this.playerVel.set(0, 0, 0);
      sound.playCheckpoint();
      this.showBanner('로봇팔 조종 모드! Q/E 회전 · W/S 어깨 · A/D 팔꿈치 · 스페이스 집게', 'info', 4.5);
    } else {
      this.cranePlayingBack = false;
      this.showBanner('캐릭터 이동 모드로 돌아왔어요!', 'info', 2.4);
    }
    this.emitHud(true);
  }

  public setCraneAxisInput(axis: 'yaw' | 'shoulder' | 'elbow', dir: -1 | 0 | 1): void {
    this.craneAxisInput[axis] = dir;
  }

  public toggleCraneGripper(): void {
    sound.unlock();
    if (!this.craneMode || this.cranePlayingBack) return;
    this.setCraneGripper(!this.course.craneArm.gripperOpen);
  }

  public toggleCraneTeachRecord(): void {
    sound.unlock();
    if (!this.craneMode || this.cranePlayingBack) return;

    if (this.craneRecording) {
      this.craneRecording = false;
      if (this.craneRecordBuf.length >= 4) {
        this.craneSavedMotion = this.craneRecordBuf.map((kf) => ({ ...kf }));
        this.craneHasSavedMotion = true;
        this.lastSuccessSaved = true;
        sound.playAiPartPickup();
        this.showBanner('동작 기억 완료! [기억 재생] 버튼을 눌러 다시 실행해 보세요!', 'success', 3.6);
      } else {
        this.showBanner('움직임이 너무 짧아요! 로봇팔을 움직인 뒤 저장해 주세요.', 'info', 2.8);
      }
      this.emitHud(true);
      return;
    }

    // If the student already succeeded once before hitting Record, let 1 click save that motion!
    if (this.lastSuccessBuf.length >= 6 && !this.lastSuccessSaved) {
      this.craneSavedMotion = this.lastSuccessBuf.map((kf) => ({ ...kf }));
      this.craneHasSavedMotion = true;
      this.lastSuccessSaved = true;
      sound.playAiPartPickup();
      this.showBanner('방금 성공한 동작을 기억했어요! [기억 재생]을 눌러 보세요!', 'success', 3.6);
      this.emitHud(true);
      return;
    }

    // Start fresh live Teach recording
    this.craneRecording = true;
    this.craneRecordBuf = [];
    this.recordSampleAccum = 0;
    const crane = this.course.craneArm;
    this.craneRecordBuf.push({
      baseYaw: crane.baseYaw,
      shoulder: crane.shoulderAngle,
      elbow: crane.elbowAngle,
      gripperOpen: crane.gripperOpen,
      dt: 0.03,
    });
    sound.playCheckpoint();
    this.showBanner('동작 기억 시작! 블록을 옮긴 뒤 다시 [동작 기억]을 누르세요!', 'info', 3.8);
    this.emitHud(true);
  }

  public playCraneSavedMotion(): void {
    sound.unlock();
    if (!this.craneMode || !this.craneHasSavedMotion || this.craneSavedMotion.length < 2) return;
    if (this.craneRecording) {
      this.craneRecording = false;
    }

    const crane = this.course.craneArm;
    // Drop any currently held block back to supply before playback for safety
    if (this.heldBlockIndex !== null) {
      const held = crane.blocks[this.heldBlockIndex];
      held.currentPos.copy(held.supplyPos);
      held.mesh.position.copy(held.supplyPos);
      held.mesh.rotation.set(0, 0, 0);
      this.heldBlockIndex = null;
    }

    this.playbackIdx = 0;
    this.playbackElapsed = 0;
    this.playbackPrevGripperOpen = this.craneSavedMotion[0].gripperOpen;
    crane.gripperOpen = this.playbackPrevGripperOpen;

    // Detect grab & drop events in the taught motion for adaptive pick-and-place
    let grabIdx = -1;
    let dropIdx = -1;
    for (let i = 1; i < this.craneSavedMotion.length; i++) {
      const prev = this.craneSavedMotion[i - 1];
      const curr = this.craneSavedMotion[i];
      if (grabIdx === -1 && prev.gripperOpen && !curr.gripperOpen) {
        grabIdx = i;
      } else if (grabIdx !== -1 && !prev.gripperOpen && curr.gripperOpen) {
        dropIdx = i;
      }
    }

    const nextBlock = crane.blocks.find((b) => b.slotIndex === -1);
    const nextSlotIdx = crane.slotFilled.findIndex((f) => !f);

    if (grabIdx !== -1 && dropIdx > grabIdx && nextBlock && nextSlotIdx !== -1) {
      this.playbackMode = 'adaptive';
      this.playbackGrabIdx = grabIdx;
      this.playbackDropIdx = dropIdx;
      this.playbackOrigYawGrab = this.craneSavedMotion[grabIdx].baseYaw;
      this.playbackOrigYawDrop = this.craneSavedMotion[dropIdx].baseYaw;

      const basePos = crane.baseGroup.position;
      const bdx = nextBlock.supplyPos.x - basePos.x;
      const bdz = nextBlock.supplyPos.z - basePos.z;
      this.playbackTargetYawGrab = Math.atan2(-bdz, bdx);
      const bRad = Math.min(8.6, Math.max(3.6, Math.hypot(bdx, bdz)));
      const bAng = Math.acos(THREE.MathUtils.clamp(bRad / 9.2, 0.25, 0.96));
      this.playbackGrabShoulder = bAng;
      this.playbackGrabElbow = -2 * bAng;

      const slotPos = crane.slotCenters[nextSlotIdx];
      const sdx = slotPos.x - basePos.x;
      const sdz = slotPos.z - basePos.z;
      this.playbackTargetYawDrop = Math.atan2(-sdz, sdx);
      const sRad = Math.min(8.6, Math.max(3.6, Math.hypot(sdx, sdz)));
      const sAng = Math.acos(THREE.MathUtils.clamp(sRad / 9.2, 0.25, 0.96));
      this.playbackDropShoulder = sAng;
      this.playbackDropElbow = -2 * sAng;
    } else {
      this.playbackMode = 'raw';
      this.playbackGrabIdx = -1;
      this.playbackDropIdx = -1;
    }

    this.cranePlayingBack = true;
    sound.playPortal();
    this.showBanner('기억한 로봇팔 동작을 재생해요!', 'success', 3.0);
    this.emitHud(true);
  }

  private beginTransition(opts: {
    fadeOutSec: number;
    fadeInSec: number;
    title?: string | null;
    subtitle?: string | null;
    onMidpoint?: () => void;
  }): void {
    this.transitionKey += 1;
    this.transitionTitle = opts.title ?? null;
    this.transitionSubtitle = opts.subtitle ?? null;
    this.transitionFadeInDur = Math.max(0.15, opts.fadeInSec);
    if (opts.fadeOutSec > 0) {
      this.transitionPhase = 'fade-out';
      this.transitionTimer = opts.fadeOutSec;
      this.transitionDurationMs = Math.round(opts.fadeOutSec * 1000);
      this.transitionMidAction = opts.onMidpoint ?? null;
    } else {
      opts.onMidpoint?.();
      this.transitionPhase = 'fade-in';
      this.transitionTimer = this.transitionFadeInDur;
      this.transitionDurationMs = Math.round(this.transitionFadeInDur * 1000);
      this.transitionMidAction = null;
    }
    this.emitHud(true);
  }

  private updateTransition(dt: number): void {
    if (this.transitionPhase === 'idle') return;
    this.transitionTimer -= dt;
    if (this.transitionTimer <= 0) {
      if (this.transitionPhase === 'fade-out') {
        const action = this.transitionMidAction;
        this.transitionMidAction = null;
        action?.();
        this.transitionPhase = 'fade-in';
        this.transitionTimer = this.transitionFadeInDur;
        this.transitionDurationMs = Math.round(this.transitionFadeInDur * 1000);
        this.emitHud(true);
      } else {
        this.transitionPhase = 'idle';
        this.transitionTitle = null;
        this.transitionSubtitle = null;
        this.emitHud(true);
      }
    }
  }

  public dismissAiEyeCard(): void {
    if (this.transitionPhase === 'fade-out') return;
    this.beginTransition({
      fadeOutSec: 0.2,
      fadeInSec: 0.48,
      title: '스테이지 2 · 조용한 공장',
      subtitle: '소리가 꺼져 있어요! AI 귀 도구를 챙겨요!',
      onMidpoint: () => {
        this.showAiEyeCard = false;
        if (!this.isVictory && !this.showAiEarCard && !this.showAiGuideCard && !this.showCraneCard) {
          this.timerRunning = true;
        }
        this.showBanner('스테이지 2 조용한 공장! AI 귀 도구를 챙기세요!', 'info', 3.4);
      },
    });
  }

  public dismissAiEarCard(): void {
    if (this.transitionPhase === 'fade-out') return;
    this.beginTransition({
      fadeOutSec: 0.2,
      fadeInSec: 0.48,
      title: '스테이지 3 · 경사로 도시',
      subtitle: '점프가 꺼져 있어요! 경사로와 엘리베이터를 찾아요!',
      onMidpoint: () => {
        this.showAiEarCard = false;
        if (!this.isVictory && !this.showAiEyeCard && !this.showAiGuideCard && !this.showCraneCard) {
          this.timerRunning = true;
        }
        this.showBanner('스테이지 3 경사로 도시! 점프가 꺼져 있으니 AI 길잡이를 챙겨요!', 'info', 3.6);
      },
    });
  }

  public dismissAiGuideCard(): void {
    if (this.transitionPhase === 'fade-out') return;
    this.beginTransition({
      fadeOutSec: 0.2,
      fadeInSec: 0.48,
      title: '스테이지 4 · 로봇팔 다리 놓기',
      subtitle: '조종대 앞 [F]키로 블록 3개를 옮겨 다리를 완성해요!',
      onMidpoint: () => {
        this.showAiGuideCard = false;
        if (!this.isVictory && !this.showAiEyeCard && !this.showAiEarCard && !this.showCraneCard) {
          this.timerRunning = true;
        }
        this.showBanner('스테이지 4 로봇팔 다리 놓기! [F]키로 로봇팔을 조종해 다리를 놓아요!', 'info', 4.0);
      },
    });
  }

  public dismissCraneCard(): void {
    if (this.transitionPhase === 'fade-out') return;
    this.beginTransition({
      fadeOutSec: 0.2,
      fadeInSec: 0.48,
      title: '스테이지 5 · 하늘 계단',
      subtitle: '마지막 우승 섬을 향해 힘차게 올라가요!',
      onMidpoint: () => {
        this.showCraneCard = false;
        if (!this.isVictory && !this.showAiEyeCard && !this.showAiEarCard && !this.showAiGuideCard) {
          this.timerRunning = true;
        }
        this.showBanner('스테이지 5 하늘 계단! 이제 마지막 우승 섬으로 올라가요!', 'info', 3.6);
      },
    });
  }

  private performRespawnImmediate(countAsFall: boolean): void {
    if (countAsFall && this.easyMode) {
      this.playerPos.set(this.lastSafePos.x, this.lastSafePos.y + 0.35, this.lastSafePos.z);
      this.playerVel.set(0, 0, 0);
      this.grounded = false;
      this.groundedPlatform = null;
      this.knockbackTimer = 0;
      this.snapCameraImmediate();
      this.showBanner('쉬움 모드! 떨어지기 전 자리에서 바로 다시 출발해요!', 'info', 2.4);
      this.hudDirty = true;
      return;
    }

    const cp = this.course.checkpoints[this.currentCheckpointIdx] || this.course.checkpoints[0];
    const off = cp.def.spawnOffset || [0, 0.1, 0];
    this.playerPos.set(
      cp.def.position[0] + off[0],
      cp.def.position[1] + 0.15 + off[1],
      cp.def.position[2] + off[2],
    );
    this.lastSafePos.copy(this.playerPos);
    this.playerVel.set(0, 0, 0);
    this.grounded = false;
    this.groundedPlatform = null;
    this.knockbackTimer = 0;
    this.snapCameraImmediate();

    if (countAsFall) {
      this.showBanner('체크포인트에서 다시 출발!', 'info', 2.2);
    }
    this.hudDirty = true;
  }

  public respawnAtCheckpoint(countAsFall = false, immediate = false): void {
    if (immediate) {
      this.performRespawnImmediate(countAsFall);
      return;
    }
    if (this.transitionPhase === 'fade-out') return;

    if (countAsFall) {
      this.falls += 1;
      if (!this.inSilentZone) sound.playFall();
    } else {
      sound.playCheckpoint();
    }

    this.beginTransition({
      fadeOutSec: 0.17,
      fadeInSec: 0.28,
      onMidpoint: () => {
        this.performRespawnImmediate(countAsFall);
      },
    });
  }

  private performRestartImmediate(): void {
    this.runElapsedMs = 0;
    this.timerRunning = this.hasStarted;
    this.isVictory = false;
    this.fireworksTimer = 0;
    this.fireworksBurstCooldown = 0;
    this.course.finishTape.visible = true;
    this.coinsCollected = 0;
    this.falls = 0;
    this.currentCheckpointIdx = 0;
    this.camYaw = 0;
    this.camPitch = 0.36;

    // Reset AI Eye & AI Ear & Zones
    this.hasAiEye = false;
    this.inFogZone = false;
    this.obstacleWarning = null;
    this.obstacleUrgency = 'none';
    this.lastWarnId = '';
    this.showAiEyeCard = false;
    this.aiEyeCardShown = false;
    this.hero.setAiEyeEquipped(false, 'none');
    this.course.aiEyePickup.collected = false;
    this.course.aiEyePickup.group.visible = true;

    this.hasAiEar = false;
    this.inSilentZone = false;
    this.aiEarSignal = 'none';
    this.aiEarCaption = null;
    this.showAiEarCard = false;
    this.aiEarCardShown = false;
    this.hero.setAiEarEquipped(false, 'none');
    this.course.aiEarPickup.collected = false;
    this.course.aiEarPickup.group.visible = true;

    this.hasAiGuide = false;
    this.inRampZone = false;
    this.showAiGuideCard = false;
    this.aiGuideCardShown = false;
    this.hiddenRampFound = false;
    this.hero.setAiGuideEquipped(false);
    this.course.aiGuidePickup.collected = false;
    this.course.aiGuidePickup.group.visible = true;
    this.course.guideArrowGroup.visible = false;

    // Reset Stage 4 Crane, Blocks & Bridge Slots
    this.inCraneZone = false;
    this.craneMode = false;
    this.heldBlockIndex = null;
    this.craneRecording = false;
    this.craneRecordBuf = [];
    this.passiveRecordBuf = [];
    this.lastSuccessBuf = [];
    this.lastSuccessSaved = false;
    this.craneSavedMotion = [];
    this.craneHasSavedMotion = false;
    this.cranePlayingBack = false;
    this.craneAxisInput = { yaw: 0, shoulder: 0, elbow: 0 };
    this.showCraneCard = false;
    this.craneCardShown = false;
    this.hasRobotArm = false;

    const crane = this.course.craneArm;
    crane.baseYaw = -0.9;
    crane.shoulderAngle = 0.92;
    crane.elbowAngle = -1.65;
    crane.gripperOpen = true;
    crane.clawGap = 0.46;
    crane.yawGroup.rotation.y = crane.baseYaw;
    crane.shoulderGroup.rotation.z = crane.shoulderAngle;
    crane.elbowGroup.rotation.z = crane.elbowAngle;
    crane.wristGroup.rotation.z = -(crane.shoulderAngle + crane.elbowAngle);
    crane.clawLeft.position.x = -0.46;
    crane.clawRight.position.x = 0.46;
    crane.slotFilled = [false, false, false];
    crane.slotOutlines.forEach((outline) => {
      outline.visible = true;
    });
    crane.blocks.forEach((b) => {
      b.slotIndex = -1;
      b.currentPos.copy(b.supplyPos);
      b.mesh.position.copy(b.supplyPos);
      b.mesh.rotation.set(0, 0, 0);
      b.mesh.visible = true;
    });
    for (const p of this.course.platforms) {
      if (p.def.id.startsWith('s4-bridge-slot-')) {
        p.isSolid = false;
        p.mainBoxMesh.visible = false;
      }
    }

    this.sceneFog.near = this.lowQuality ? 42 : 75;
    this.sceneFog.far = this.lowQuality ? 125 : 220;
    this.sceneFog.color.copy(_skyNormalColor);
    (this.scene.background as THREE.Color).copy(_skyNormalColor);

    for (const coin of this.course.coins) {
      coin.collected = false;
      coin.mesh.visible = true;
    }

    this.course.checkpoints.forEach((cp, idx) => {
      const isStart = idx === 0;
      cp.activated = isStart;
      (cp.padMesh.material as THREE.MeshStandardMaterial).color.setHex(
        isStart ? 0x22c55e : 0x38bdf8,
      );
      (cp.padMesh.material as THREE.MeshStandardMaterial).emissive.setHex(
        isStart ? 0x16a34a : 0x000000,
      );
      (cp.flagMesh.material as THREE.MeshStandardMaterial).color.setHex(
        isStart ? 0x22c55e : 0xfacc15,
      );
    });

    this.playerFacingYaw = Math.PI;
    this.performRespawnImmediate(false);
    this.showBanner('새로운 도전 시작! 스테이지 1 포털로 가요!', 'info', 3.5);
  }

  public restartGame(): void {
    sound.playCheckpoint();
    this.beginTransition({
      fadeOutSec: 0.24,
      fadeInSec: 0.48,
      title: '시작 섬',
      subtitle: '새로운 도전! 스테이지 1 포털로 가요!',
      onMidpoint: () => {
        this.performRestartImmediate();
      },
    });
  }

  private showBanner(text: string, tone: 'info' | 'success' | 'gold', duration = 3.0): void {
    this.bannerText = text;
    this.bannerTone = tone;
    this.bannerTimer = duration;
    this.hudDirty = true;
  }

  private spawnBurst(origin: THREE.Vector3, colors: number[], count = 12, speed = 5.5): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin);
      const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
      const up = 2.5 + Math.random() * 4.5;
      const horiz = (0.4 + Math.random() * 0.8) * speed;
      p.vel.set(Math.cos(angle) * horiz, up, Math.sin(angle) * horiz);
      p.life = 0.55 + Math.random() * 0.35;
      p.maxLife = p.life;
      p.color = colors[spawned % colors.length];
      p.scale = 0.7 + Math.random() * 0.6;
      spawned++;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private monitorPerformance(rawDt: number): void {
    if (this.lowQuality || this.isSoftwareGl || typeof document !== 'undefined' && document.hidden) {
      return;
    }
    if (rawDt > 0.25) return; // Ignore initial tab wake spikes

    this.fpsAccumTime += rawDt;
    this.fpsAccumFrames += 1;

    if (this.fpsAccumTime >= 1.5) {
      const avgFps = this.fpsAccumFrames / this.fpsAccumTime;
      this.fpsAccumTime = 0;
      this.fpsAccumFrames = 0;

      if (avgFps < 28) {
        this.lowFpsStrikes += 1;
        if (this.lowFpsStrikes >= 2) {
          this.lowQuality = true;
          this.dirLight.castShadow = false;
          this.renderer.shadowMap.enabled = false;
          this.renderer.setPixelRatio(1);
          this.camera.far = 165;
          this.camera.updateProjectionMatrix();
        }
      } else {
        this.lowFpsStrikes = 0;
      }
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    this.monitorPerformance(rawDt);
    this.updateTransition(dt);

    const modalOpen =
      !this.hasStarted ||
      this.showAiEyeCard ||
      this.showAiEarCard ||
      this.showAiGuideCard ||
      this.showCraneCard ||
      this.transitionPhase === 'fade-out';
    this.updateWorld(dt);
    if (!modalOpen) {
      this.updateCrane(dt);
      this.updatePlayer(dt);
    }
    this.updateFogAndAiSensors(dt);
    this.updateDropShadow();
    this.updateParticles(dt);
    this.updateCameraAndLight(dt);

    this.renderer.render(this.scene, this.camera);
    this.emitHud(false);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateWorld(dt: number): void {
    this.totalTime += dt;
    if (
      this.hasStarted &&
      this.timerRunning &&
      !this.isVictory &&
      !this.showAiEyeCard &&
      !this.showAiEarCard &&
      !this.showAiGuideCard &&
      !this.showCraneCard
    ) {
      this.runElapsedMs += dt * 1000;
    }

    // Celebratory multi-wave fireworks on Victory Island
    if (this.fireworksTimer > 0) {
      this.fireworksTimer -= dt;
      this.fireworksBurstCooldown -= dt;
      if (this.fireworksBurstCooldown <= 0) {
        this.fireworksBurstCooldown = 0.42;
        const fx = (Math.random() - 0.5) * 9.5;
        const fy = 17.2 + Math.random() * 4.2;
        const fz = -280.5 + (Math.random() - 0.5) * 8.0;
        _pColor.setHex(0xffffff);
        _dummy.position.set(fx, fy, fz);
        this.spawnBurst(
          _dummy.position,
          [0xfacc15, 0x38bdf8, 0xf43f5e, 0x22c55e, 0xa855f7, 0xffffff],
          18,
          7.2,
        );
        sound.playFirework();
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.hudDirty = true;
      }
    }

    if (this.portalCooldown > 0) {
      this.portalCooldown -= dt;
    }

    // Moving & Disappearing Platforms
    for (const p of this.course.platforms) {
      p.prevPos.copy(p.currentPos);
      if (p.def.kind === 'moving' && p.def.moveAxis && p.def.moveAmplitude && p.def.moveSpeed) {
        const offset =
          Math.sin(this.totalTime * p.def.moveSpeed + (p.def.movePhase || 0)) *
          p.def.moveAmplitude;
        p.currentPos.copy(p.basePos);
        p.currentPos[p.def.moveAxis] += offset;
        p.mesh.position.copy(p.currentPos);
      } else if (p.def.kind === 'disappearing') {
        const cycle = p.def.disappearCycle || 5.4;
        const t = (this.totalTime + (p.def.disappearPhase || 0)) % cycle;
        const mat = p.mainBoxMesh.material as THREE.MeshStandardMaterial;
        const trimMat = p.trimMesh?.material as THREE.MeshStandardMaterial | undefined;

        if (t < cycle * 0.5) {
          // Solid safe phase
          p.disappearState = 'solid';
          p.isSolid = true;
          p.mesh.visible = true;
          mat.opacity = 1.0;
          if (trimMat) {
            trimMat.color.setHex(0x22c55e);
            trimMat.emissive.setHex(0x16a34a);
          }
        } else if (t < cycle * 0.72) {
          // Warning flicker before disappearing
          p.disappearState = 'warn';
          p.isSolid = true;
          p.mesh.visible = true;
          mat.opacity = 0.52 + 0.36 * Math.sin(t * 28);
          if (trimMat) {
            trimMat.color.setHex(0xef4444);
            trimMat.emissive.setHex(0xdc2626);
          }
        } else {
          // Gone phase
          p.disappearState = 'gone';
          p.isSolid = false;
          p.mesh.visible = false;
        }
      }
    }

    // Hydraulic Press Machines (Stage 2 Quiet Factory)
    for (const pm of this.course.pressMachines) {
      const cycle = pm.def.cycleDuration;
      const t = (this.totalTime + pm.def.phaseOffset) % cycle;
      const ratio = t / cycle;

      if (ratio < 0.45) {
        pm.phase = 'safe';
        pm.headY = 2.85;
        pm.beaconMat.color.setHex(0x22c55e);
        pm.beaconMat.emissive.setHex(0x16a34a);
      } else if (ratio < 0.68) {
        pm.phase = 'warn';
        pm.headY = 2.7 + Math.sin(this.totalTime * 42) * 0.08;
        pm.beaconMat.color.setHex(0xef4444);
        pm.beaconMat.emissive.setHex(0xdc2626);
      } else if (ratio < 0.88) {
        pm.phase = 'slam';
        const dropProgress = Math.min(1, (ratio - 0.68) / 0.06);
        pm.headY = THREE.MathUtils.lerp(2.7, 0.05, dropProgress);
        pm.beaconMat.color.setHex(0xef4444);
        pm.beaconMat.emissive.setHex(0xdc2626);
      } else {
        pm.phase = 'safe';
        const liftProgress = (ratio - 0.88) / 0.12;
        pm.headY = THREE.MathUtils.lerp(0.05, 2.85, liftProgress);
        pm.beaconMat.color.setHex(0x22c55e);
        pm.beaconMat.emissive.setHex(0x16a34a);
      }
      pm.headGroup.position.y = pm.headY;

      // Make press machine transparent after passing it so forward view stays clear
      const passedPress = this.playerPos.z < pm.def.position[2] - 1.1;
      const targetOpacity = passedPress ? 0.16 : 1.0;
      for (const mat of pm.fadeMaterials) {
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 10, dt);
        mat.depthWrite = mat.opacity > 0.85;
      }
    }

    // Moving forest obstacles (Stage 1)
    for (const obs of this.course.forestObstacles) {
      const offsetX =
        Math.sin(this.totalTime * obs.def.moveSpeed + obs.def.movePhase) * obs.def.moveAmplitude;
      obs.currentPos.set(
        obs.def.basePos[0] + offsetX,
        obs.def.basePos[1],
        obs.def.basePos[2],
      );
      obs.group.position.copy(obs.currentPos);
      if (obs.def.kind === 'rock') {
        obs.group.rotation.y = this.totalTime * 1.4;
      }
    }

    // AI Pickups float & spin
    if (!this.course.aiEyePickup.collected) {
      this.course.aiEyePickup.group.rotation.y = this.totalTime * 2.0;
      this.course.aiEyePickup.group.position.y =
        this.course.aiEyePickup.position.y + Math.sin(this.totalTime * 3.0) * 0.16;
    }
    if (!this.course.aiEarPickup.collected) {
      this.course.aiEarPickup.group.rotation.y = this.totalTime * 2.0;
      this.course.aiEarPickup.group.position.y =
        this.course.aiEarPickup.position.y + Math.sin(this.totalTime * 3.0) * 0.16;
    }
    if (!this.course.aiGuidePickup.collected) {
      this.course.aiGuidePickup.group.rotation.y = this.totalTime * 2.0;
      this.course.aiGuidePickup.group.position.y =
        this.course.aiGuidePickup.position.y + Math.sin(this.totalTime * 3.0) * 0.16;
    }
    if (this.hasAiGuide) {
      for (let i = 0; i < this.course.guideWaveMats.length; i++) {
        const wave = Math.max(0, Math.sin(this.totalTime * 5.2 - i * 1.15));
        this.course.guideWaveMats[i].emissiveIntensity = 0.35 + 1.05 * wave;
      }
    }

    for (const coin of this.course.coins) {
      if (!coin.collected) {
        coin.mesh.rotation.y = this.totalTime * 2.6;
        coin.mesh.position.y =
          coin.baseY + Math.sin(this.totalTime * 3.2 + coin.def.position[2]) * 0.16;
      }
    }

    this.course.portal.vortexMesh.rotation.z = -this.totalTime * 1.8;
    const pulseScale = 1 + Math.sin(this.totalTime * 3.5) * 0.04;
    this.course.portal.ringMesh.scale.setScalar(pulseScale);

    for (const spin of this.course.spinners) {
      spin.angle += spin.def.speed * dt;
      spin.group.rotation.y = spin.angle;
    }

    const star = this.course.group.getObjectByName('victory-star');
    if (star) {
      star.rotation.y = this.totalTime * 1.8;
      star.position.y = 2.0 + Math.sin(this.totalTime * 2.5) * 0.2;
    }

    const clouds = this.course.cloudInstanced;
    for (let i = 0; i < this.course.cloudMeta.length; i++) {
      const m = this.course.cloudMeta[i];
      const drift = Math.sin(this.totalTime * 0.18 * m.speed + i) * 2.4;
      _dummy.position.set(m.basePos.x + drift, m.basePos.y, m.basePos.z);
      _dummy.scale.set(m.scale * 1.6, m.scale * 0.72, m.scale * 1.15);
      _dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
      _dummy.updateMatrix();
      clouds.setMatrixAt(i, _dummy.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;
  }

  private updateFogAndAiSensors(dt: number): void {
    // 1. Stage 1 Fog Forest zone: Z from -18.5 to -67.5
    const insideFog = this.playerPos.z <= -18.5 && this.playerPos.z >= -67.5;
    if (insideFog !== this.inFogZone) {
      this.inFogZone = insideFog;
      this.hudDirty = true;
    }

    // 2. Stage 2 Quiet Factory zone: Z from -67.5 to -128.0
    const insideSilent = this.playerPos.z < -67.5 && this.playerPos.z >= -128.0;
    if (insideSilent !== this.inSilentZone) {
      this.inSilentZone = insideSilent;
      sound.setBgmDucked(insideSilent);
      this.hudDirty = true;
    }

    // 2b. Stage 3 Ramp City zone: Z from -127.5 to -198.5 (jump disabled!)
    const insideRamp = this.playerPos.z < -127.5 && this.playerPos.z >= -198.5;
    if (insideRamp !== this.inRampZone) {
      this.inRampZone = insideRamp;
      if (insideRamp) {
        this.jumpBufferTimer = 0;
      }
      this.hudDirty = true;
    }

    // 2c. Stage 4 Crane Bridge zone: Z from -198.5 to -221.5
    const insideCrane = this.playerPos.z < -198.5 && this.playerPos.z >= -221.5;
    if (insideCrane !== this.inCraneZone) {
      this.inCraneZone = insideCrane;
      if (!insideCrane && this.craneMode) {
        this.craneMode = false;
        this.cranePlayingBack = false;
      }
      this.hudDirty = true;
    }

    const normalNear = this.lowQuality ? 42 : 75;
    const normalFar = this.lowQuality ? 125 : 220;
    const forestFar = this.lowQuality ? 13.5 : 15.5;
    const targetNear = insideFog ? 3.5 : normalNear;
    const targetFar = insideFog ? forestFar : normalFar;
    const targetColor = insideFog ? _skyFogColor : _skyNormalColor;

    this.sceneFog.near = THREE.MathUtils.damp(this.sceneFog.near, targetNear, 4.5, dt);
    this.sceneFog.far = THREE.MathUtils.damp(this.sceneFog.far, targetFar, 4.5, dt);
    this.sceneFog.color.lerp(targetColor, 1 - Math.exp(-4.5 * dt));
    (this.scene.background as THREE.Color).copy(this.sceneFog.color);

    // 3. AI Eye obstacle scanning (voice + screen edge warning)
    let nextWarning: string | null = null;
    let nextUrgency: 'none' | 'warn' | 'danger' = 'none';
    let nearestDist = Infinity;
    let nearestId = '';

    if (
      this.hasAiEye &&
      !this.showAiEyeCard &&
      !this.showAiEarCard &&
      !this.showAiGuideCard &&
      !this.showCraneCard &&
      !insideSilent &&
      !insideRamp &&
      !insideCrane
    ) {
      for (const obs of this.course.forestObstacles) {
        const dz = this.playerPos.z - obs.currentPos.z;
        if (dz >= -1.2 && dz <= 12.0) {
          const dist = Math.hypot(this.playerPos.x - obs.currentPos.x, dz);
          if (dist < 12.0 && dist < nearestDist) {
            nearestDist = dist;
            nextWarning = obs.def.alertText;
            nearestId = obs.def.id;
            nextUrgency = dist < 5.6 ? 'danger' : 'warn';
          }
        }
      }

      if (!nextWarning) {
        for (const spin of this.course.spinners) {
          const dz = this.playerPos.z - spin.def.pivot[2];
          if (dz >= -1.5 && dz <= 10.5 && Math.abs(this.playerPos.y - spin.def.pivot[1]) < 3.0) {
            const dist = Math.hypot(this.playerPos.x - spin.def.pivot[0], dz);
            if (dist < 10.5 && dist < nearestDist) {
              nearestDist = dist;
              nextWarning = '앞에 회전 막대!';
              nearestId = spin.def.id;
              nextUrgency = dist < 5.2 ? 'danger' : 'warn';
            }
          }
        }
      }
    }

    if (nextWarning !== this.obstacleWarning || nextUrgency !== this.obstacleUrgency) {
      this.obstacleWarning = nextWarning;
      this.obstacleUrgency = nextUrgency;
      this.hero.setAiEyeEquipped(this.hasAiEye, nextUrgency);
      this.hudDirty = true;
    }

    if (nextWarning) {
      const now = performance.now();
      const forceSpeak = nearestId !== this.lastWarnId;
      if (forceSpeak) {
        this.lastWarnId = nearestId;
      }
      sound.speakKorean(nextWarning, 2300, forceSpeak);

      const beepGap = nextUrgency === 'danger' ? 480 : 900;
      if (now - this.lastBeepAt > beepGap) {
        this.lastBeepAt = now;
        sound.playAlertBeep(nextUrgency === 'danger');
      }
    } else {
      this.lastWarnId = '';
    }

    // 4. AI Ear sound-to-light & caption conversion in Quiet Factory
    let nextEarSignal: 'none' | 'safe' | 'danger' = 'none';
    let nextEarCaption: string | null = null;

    if (this.hasAiEar && insideSilent && !this.showAiEarCard) {
      // Check disappearing platform right under or ahead of player
      let urgentDisPlatform: PlatformRuntime | null = null;
      let bestDisDist = Infinity;

      for (const p of this.course.platforms) {
        if (p.def.kind !== 'disappearing') continue;
        const dz = this.playerPos.z - p.currentPos.z;
        if (dz >= -2.2 && dz <= 7.0) {
          const dist = Math.hypot(this.playerPos.x - p.currentPos.x, dz);
          if (dist < bestDisDist) {
            bestDisDist = dist;
            urgentDisPlatform = p;
          }
        }
      }

      // Check press machine ahead of player
      let nearestPress = null as (typeof this.course.pressMachines)[number] | null;
      let bestPressDist = Infinity;
      for (const pm of this.course.pressMachines) {
        const dz = this.playerPos.z - pm.def.position[2];
        if (dz >= -1.8 && dz <= 8.5) {
          if (Math.abs(dz) < bestPressDist) {
            bestPressDist = Math.abs(dz);
            nearestPress = pm;
          }
        }
      }

      if (urgentDisPlatform && bestDisDist < 5.2 && urgentDisPlatform.disappearState !== 'solid') {
        nextEarSignal = 'danger';
        nextEarCaption =
          urgentDisPlatform.disappearState === 'warn'
            ? '[소리 자막] 삐삐삐! 발판이 곧 사라져요! 빨리 뛰어요!'
            : '[소리 자막] 슈욱! 발판이 사라졌어요! 기다리세요!';
      } else if (nearestPress && bestPressDist < 8.5) {
        if (nearestPress.phase === 'warn') {
          nextEarSignal = 'danger';
          nextEarCaption = '[소리 자막] 삐삐삐! 프레스 경고음! 곧 내려와요!';
        } else if (nearestPress.phase === 'slam') {
          nextEarSignal = 'danger';
          nextEarCaption = '[소리 자막] 쿵! 프레스가 내려왔어요! 위험해요!';
        } else {
          nextEarSignal = 'safe';
          nextEarCaption = '[소리 자막] 위잉~ 프레스가 올라갔어요! 통과하세요!';
        }
      } else if (urgentDisPlatform && bestDisDist < 6.5) {
        nextEarSignal = 'safe';
        nextEarCaption = '[소리 자막] 띠링! 발판이 튼튼해요! 지나가도 좋아요!';
      }
    }

    if (nextEarSignal !== this.aiEarSignal || nextEarCaption !== this.aiEarCaption) {
      this.aiEarSignal = nextEarSignal;
      this.aiEarCaption = nextEarCaption;
      this.hero.setAiEarEquipped(this.hasAiEar, nextEarSignal);
      this.hudDirty = true;
    }
  }

  private updatePlayer(dt: number): void {
    if (this.grounded && this.groundedPlatform) {
      _deltaPlatform.subVectors(this.groundedPlatform.currentPos, this.groundedPlatform.prevPos);
      this.playerPos.add(_deltaPlatform);
    }

    let inputX = this.craneMode ? 0 : this.joyX;
    let inputZ = this.craneMode ? 0 : this.joyY;
    if (!this.craneMode) {
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ += 1;
    }

    const inputLen = Math.hypot(inputX, inputZ);
    if (inputLen > 1) {
      inputX /= inputLen;
      inputZ /= inputLen;
    }

    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_right, inputX);
    _moveDir.addScaledVector(_forward, -inputZ);

    const maxSpeed = 8.4;
    if (this.knockbackTimer > 0) {
      this.knockbackTimer -= dt;
    } else if (inputLen > 0.08) {
      const targetVx = _moveDir.x * maxSpeed;
      const targetVz = _moveDir.z * maxSpeed;
      const accel = this.grounded ? 18 : 10;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accel, dt);

      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetYaw - this.playerFacingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerFacingYaw += diff * (1 - Math.exp(-14 * dt));
    } else {
      const decel = this.grounded ? 16 : 4;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, decel, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, decel, dt);
    }

    if (this.grounded) {
      this.coyoteTimer = 0.14;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && !this.inRampZone) {
      this.playerVel.y = 12.6;
      this.grounded = false;
      this.groundedPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      if (!this.inSilentZone) sound.playJump();
    }

    this.playerVel.y -= 30.0 * dt;
    if (this.playerVel.y < -28) this.playerVel.y = -28;

    const prevY = this.playerPos.y;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.y += this.playerVel.y * dt;
    this.playerPos.z += this.playerVel.z * dt;

    const radius = 0.42;
    const playerHeight = 1.9;
    let landedPlatform: PlatformRuntime | null = null;
    const wasGrounded = this.grounded;
    this.grounded = false;

    for (const p of this.course.platforms) {
      if (!p.isSolid) continue;

      const px = p.currentPos.x;
      const py = p.currentPos.y;
      const pz = p.currentPos.z;
      const hx = p.halfSize.x + radius;
      const hy = p.halfSize.y;
      const hz = p.halfSize.z + radius;

      const dx = this.playerPos.x - px;
      const dz = this.playerPos.z - pz;
      if (Math.abs(dx) > hx || Math.abs(dz) > hz) continue;

      if (
        p.def.kind === 'ramp' &&
        p.def.rampStartY !== undefined &&
        p.def.rampEndY !== undefined
      ) {
        const t = THREE.MathUtils.clamp(
          (pz + p.halfSize.z - this.playerPos.z) / (p.halfSize.z * 2),
          0,
          1,
        );
        const surfaceY = THREE.MathUtils.lerp(p.def.rampStartY, p.def.rampEndY, t);
        const rampBottomY = surfaceY - p.def.size[1];

        if (
          this.playerVel.y <= 0 &&
          prevY >= surfaceY - 0.55 &&
          this.playerPos.y <= surfaceY + 0.35
        ) {
          this.playerPos.y = surfaceY;
          this.playerVel.y = 0;
          this.grounded = true;
          landedPlatform = p;
          if (p.def.id === 's3-hidden-ramp' && !this.hiddenRampFound) {
            this.hiddenRampFound = true;
            sound.playAiPartPickup();
            this.showBanner('숨은 경사로 발견! 보너스 코인을 모아요!', 'gold', 3.6);
          }
          continue;
        }

        if (this.playerPos.y < surfaceY - 0.25 && this.playerPos.y + playerHeight > rampBottomY + 0.08) {
          const penX = hx - Math.abs(dx);
          const penZ = hz - Math.abs(dz);
          if (penX < penZ) {
            this.playerPos.x += dx >= 0 ? penX : -penX;
            this.playerVel.x = 0;
          } else {
            this.playerPos.z += dz >= 0 ? penZ : -penZ;
            this.playerVel.z = 0;
          }
        }
        continue;
      }

      const topY = py + hy;
      const bottomY = py - hy;
      const snapTol = p.def.id === 's3-elevator-1' ? 0.48 : 0.32;

      if (this.playerVel.y <= 0 && prevY >= topY - snapTol && this.playerPos.y <= topY + 0.08) {
        this.playerPos.y = topY;
        if (p.def.kind === 'bounce' && p.def.bounceVelocity) {
          this.playerVel.y = p.def.bounceVelocity;
          this.grounded = false;
          this.groundedPlatform = null;
          if (!this.inSilentZone) sound.playBounce();
          this.spawnBurst(this.playerPos, [0xfacc15, 0x38bdf8, 0xffffff], 10, 4.5);
        } else {
          this.playerVel.y = 0;
          this.grounded = true;
          landedPlatform = p;
        }
        continue;
      }

      if (
        this.playerVel.y > 0 &&
        prevY + playerHeight <= bottomY + 0.25 &&
        this.playerPos.y + playerHeight > bottomY
      ) {
        this.playerPos.y = bottomY - playerHeight;
        this.playerVel.y = -1;
        continue;
      }

      if (this.playerPos.y < topY - 0.12 && this.playerPos.y + playerHeight > bottomY + 0.08) {
        const penX = hx - Math.abs(dx);
        const penZ = hz - Math.abs(dz);
        if (penX < penZ) {
          this.playerPos.x += dx >= 0 ? penX : -penX;
          this.playerVel.x = 0;
        } else {
          this.playerPos.z += dz >= 0 ? penZ : -penZ;
          this.playerVel.z = 0;
        }
      }
    }

    this.groundedPlatform = landedPlatform;
    if (!wasGrounded && this.grounded) {
      this.landSquash = 1.0;
    }
    this.landSquash = Math.max(0, this.landSquash - dt * 5.5);

    // Record safe respawn spot for Easy Mode whenever grounded on a solid non-disappearing platform
    if (
      this.grounded &&
      landedPlatform &&
      landedPlatform.def.kind !== 'disappearing' &&
      landedPlatform.def.kind !== 'bounce' &&
      Math.abs(this.playerPos.x - landedPlatform.currentPos.x) <=
        Math.max(0.2, landedPlatform.halfSize.x - 0.38) &&
      Math.abs(this.playerPos.z - landedPlatform.currentPos.z) <=
        Math.max(0.2, landedPlatform.halfSize.z - 0.38)
    ) {
      this.lastSafePos.copy(this.playerPos);
    }

    // Forest moving obstacle collision (Stage 1)
    for (const obs of this.course.forestObstacles) {
      const dx = Math.abs(this.playerPos.x - obs.currentPos.x);
      const dz = Math.abs(this.playerPos.z - obs.currentPos.z);
      const obsTop = obs.currentPos.y + obs.halfSize.y;
      const obsBottom = obs.currentPos.y - obs.halfSize.y;

      if (
        dx < obs.halfSize.x + 0.35 &&
        dz < obs.halfSize.z + 0.35 &&
        this.playerPos.y < obsTop - 0.08 &&
        this.playerPos.y + playerHeight > obsBottom + 0.05
      ) {
        if (this.knockbackTimer <= 0) {
          const pushZ = this.playerPos.z >= obs.currentPos.z ? 1 : -1;
          this.playerVel.set(0, 6.8, pushZ * 6.5);
          this.grounded = false;
          this.groundedPlatform = null;
          this.knockbackTimer = 0.32;
          sound.playBounce();
        }
      }
    }

    // Hydraulic Press collision (Stage 2 Quiet Factory - silent!)
    for (const pm of this.course.pressMachines) {
      const dx = Math.abs(this.playerPos.x - pm.def.position[0]);
      const dz = Math.abs(this.playerPos.z - pm.def.position[2]);
      const headBottom = pm.def.position[1] + pm.headY;
      const headTop = headBottom + 1.1;

      if (
        dx < pm.def.width * 0.42 &&
        dz < pm.def.depth * 0.52 + 0.28 &&
        this.playerPos.y < headTop &&
        this.playerPos.y + playerHeight > headBottom + 0.05
      ) {
        if (this.knockbackTimer <= 0) {
          const pushZ = this.playerPos.z >= pm.def.position[2] ? 1 : -1;
          this.playerVel.set(0, 5.5, pushZ * 8.0);
          this.grounded = false;
          this.groundedPlatform = null;
          this.knockbackTimer = 0.38;
          this.spawnBurst(this.playerPos, [0xef4444, 0xfacc15], 10, 4.5);
        }
      }
    }

    // Sweeper Bar collision (Stage 3)
    for (const spin of this.course.spinners) {
      const py = spin.def.pivot[1];
      if (
        this.playerPos.y > py + spin.def.radius + 0.15 ||
        this.playerPos.y + playerHeight < py - spin.def.radius
      ) {
        continue;
      }
      const rx = this.playerPos.x - spin.def.pivot[0];
      const rz = this.playerPos.z - spin.def.pivot[2];
      const halfLen = spin.def.length * 0.5;
      const cosA = Math.cos(-spin.angle);
      const sinA = Math.sin(-spin.angle);
      const localX = rx * cosA - rz * sinA;
      const localZ = rx * sinA + rz * cosA;
      if (Math.abs(localX) <= halfLen + 0.25 && Math.abs(localZ) <= spin.def.radius + 0.35) {
        if (this.knockbackTimer <= 0) {
          const pushDirZ = localZ >= 0 ? 1 : -1;
          const worldPushX = -pushDirZ * Math.sin(spin.angle);
          const worldPushZ = pushDirZ * Math.cos(spin.angle);
          this.playerVel.set(worldPushX * 8.5, 7.2, worldPushZ * 8.5);
          this.grounded = false;
          this.groundedPlatform = null;
          this.knockbackTimer = 0.35;
          sound.playBounce();
        }
      }
    }

    // 'AI 눈' 도구 Pickup check
    if (!this.course.aiEyePickup.collected) {
      const pPos = this.course.aiEyePickup.position;
      const dx = this.playerPos.x - pPos.x;
      const dy = this.playerPos.y + 0.9 - pPos.y;
      const dz = this.playerPos.z - pPos.z;
      if (dx * dx + dy * dy + dz * dz < 2.2 * 2.2) {
        this.course.aiEyePickup.collected = true;
        this.course.aiEyePickup.group.visible = false;
        this.hasAiEye = true;
        this.hero.setAiEyeEquipped(true, 'none');
        sound.playAiPartPickup();
        sound.speakKorean('AI 눈 장착 완료! 안개 속 장애물을 알려줄게요!', 0, true);
        this.spawnBurst(pPos, [0x38bdf8, 0xfacc15, 0xffffff], 18, 6.0);
        this.showBanner('AI 눈 도구 장착! 카메라가 앞의 장애물을 알려줘요!', 'success', 3.6);
        this.hudDirty = true;
      }
    }

    // 'AI 귀' 도구 Pickup check
    if (!this.course.aiEarPickup.collected) {
      const pPos = this.course.aiEarPickup.position;
      const dx = this.playerPos.x - pPos.x;
      const dy = this.playerPos.y + 0.9 - pPos.y;
      const dz = this.playerPos.z - pPos.z;
      if (dx * dx + dy * dy + dz * dz < 2.2 * 2.2) {
        this.course.aiEarPickup.collected = true;
        this.course.aiEarPickup.group.visible = false;
        this.hasAiEar = true;
        this.hero.setAiEarEquipped(true, 'safe');
        this.spawnBurst(pPos, [0x22c55e, 0xfacc15, 0x38bdf8], 18, 6.0);
        this.showBanner('AI 귀 장착! 위험한 소리를 빛 신호와 자막으로 보여줘요!', 'success', 4.0);
        this.hudDirty = true;
      }
    }

    // 'AI 길잡이' 도구 Pickup check
    if (!this.course.aiGuidePickup.collected) {
      const pPos = this.course.aiGuidePickup.position;
      const dx = this.playerPos.x - pPos.x;
      const dy = this.playerPos.y + 0.9 - pPos.y;
      const dz = this.playerPos.z - pPos.z;
      if (dx * dx + dy * dy + dz * dz < 2.2 * 2.2) {
        this.course.aiGuidePickup.collected = true;
        this.course.aiGuidePickup.group.visible = false;
        this.hasAiGuide = true;
        this.hero.setAiGuideEquipped(true);
        this.course.guideArrowGroup.visible = true;
        sound.playAiPartPickup();
        this.spawnBurst(pPos, [0x22d3ee, 0xfacc15, 0xffffff], 18, 6.0);
        this.showBanner(
          'AI 길잡이 도구 장착! 경사로와 엘리베이터로 가는 빛나는 화살표가 나타났어요!',
          'success',
          4.2,
        );
        this.hudDirty = true;
      }
    }

    // Stage 1 Portal trigger (smooth fade-out -> teleport -> fade-in transition)
    const portal = this.course.portal;
    if (
      this.portalCooldown <= 0 &&
      this.transitionPhase !== 'fade-out' &&
      Math.abs(this.playerPos.x - portal.position.x) < portal.halfExtents.x &&
      Math.abs(this.playerPos.y + 0.8 - portal.position.y) < portal.halfExtents.y &&
      Math.abs(this.playerPos.z - portal.position.z) < portal.halfExtents.z
    ) {
      this.portalCooldown = 2.2;
      sound.playPortal();
      this.spawnBurst(this.playerPos, [0x38bdf8, 0xfacc15, 0xffffff], 18, 6.5);
      this.beginTransition({
        fadeOutSec: 0.34,
        fadeInSec: 0.54,
        title: '스테이지 1 · 안개 숲',
        subtitle: '입구에서 AI 눈 도구를 챙겨 장애물을 피해요!',
        onMidpoint: () => {
          this.playerPos.copy(portal.targetSpawn);
          this.lastSafePos.copy(portal.targetSpawn);
          this.playerVel.set(0, 1.5, 0);
          this.grounded = false;
          this.groundedPlatform = null;
          this.activateCheckpoint(portal.targetCheckpointIndex, false);
          this.snapCameraImmediate();
          this.spawnBurst(this.playerPos, [0x38bdf8, 0xfacc15, 0xffffff], 18, 6.5);
          this.showBanner('안개 숲 도착! 입구에서 AI 눈 도구를 챙기세요!', 'info', 3.8);
        },
      });
    }

    // Checkpoints
    for (const cp of this.course.checkpoints) {
      if (cp.activated) continue;
      const dx = this.playerPos.x - cp.def.position[0];
      const dz = this.playerPos.z - cp.def.position[2];
      const dy = Math.abs(this.playerPos.y - cp.def.position[1]);
      if (dx * dx + dz * dz < 2.1 * 2.1 && dy < 1.5) {
        this.activateCheckpoint(cp.def.index, true);
      }
    }

    // Coins
    for (const coin of this.course.coins) {
      if (coin.collected) continue;
      const dx = this.playerPos.x - coin.def.position[0];
      const dy = this.playerPos.y + 0.9 - coin.mesh.position.y;
      const dz = this.playerPos.z - coin.def.position[2];
      if (dx * dx + dy * dy + dz * dz < 1.35 * 1.35) {
        coin.collected = true;
        coin.mesh.visible = false;
        this.coinsCollected += 1;
        if (!this.inSilentZone) sound.playCoin();
        this.spawnBurst(coin.mesh.position, [0xfde047, 0xf59e0b, 0xffffff], 10, 4.2);
        if (coin.def.isBonus) {
          this.hiddenRampFound = true;
          this.showBanner('숨은 경사로 보너스 코인 획득!', 'gold', 2.8);
        }
        this.hudDirty = true;
      }
    }

    // Finish Line Gate OR Victory Trophy
    if (!this.isVictory) {
      const vc = this.course.victoryCenter;
      const dx = this.playerPos.x - vc.x;
      const dz = this.playerPos.z - vc.z;
      const dy = Math.abs(this.playerPos.y - vc.y);
      const crossedFinishLine =
        this.playerPos.z <= this.course.finishLineZ &&
        Math.abs(this.playerPos.x) <= 5.2 &&
        this.playerPos.y >= 13.0;
      const touchedTrophy =
        dx * dx + dz * dz < this.course.victoryRadius * this.course.victoryRadius && dy < 2.2;

      if (crossedFinishLine || touchedTrophy) {
        this.isVictory = true;
        this.timerRunning = false;
        this.course.finishTape.visible = false;
        this.fireworksTimer = 5.6;
        this.fireworksBurstCooldown = 0;
        sound.playVictory();
        this.spawnBurst(
          new THREE.Vector3(0, 16.5, this.course.finishLineZ),
          [0xfacc15, 0x38bdf8, 0xf43f5e, 0x22c55e, 0xffffff],
          26,
          7.5,
        );
        this.showBanner('결승선 통과! 폭죽 축하를 받으세요!', 'gold', 5.0);
        this.emitHud(true);
      }
    }

    if (this.playerPos.y < -10.5) {
      this.respawnAtCheckpoint(true);
    }

    this.hero.root.position.copy(this.playerPos);
    this.hero.root.rotation.y = this.playerFacingYaw;

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    updateHeroAnimation(
      this.hero,
      {
        speedRatio: Math.min(1, horizSpeed / maxSpeed),
        grounded: this.grounded,
        verticalVel: this.playerVel.y,
        time: this.totalTime,
        landSquash: this.landSquash,
      },
      dt,
    );
  }

  private activateCheckpoint(index: number, announce: boolean): void {
    const cp = this.course.checkpoints[index];
    if (!cp) return;
    if (!cp.activated) {
      cp.activated = true;
      (cp.padMesh.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
      (cp.padMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x16a34a);
      (cp.flagMesh.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
      this.spawnBurst(
        new THREE.Vector3(cp.def.position[0], cp.def.position[1] + 0.8, cp.def.position[2]),
        [0x22c55e, 0xfacc15, 0xffffff],
        14,
        5.0,
      );

      if (index === 2 && !this.aiEyeCardShown) {
        this.aiEyeCardShown = true;
        this.showAiEyeCard = true;
        this.timerRunning = false;
        this.obstacleWarning = null;
        this.obstacleUrgency = 'none';
        sound.playPortal();
        this.hudDirty = true;
      } else if (index === 3 && !this.aiEarCardShown) {
        this.aiEarCardShown = true;
        this.showAiEarCard = true;
        this.timerRunning = false;
        this.aiEarSignal = 'none';
        this.aiEarCaption = null;
        sound.playPortal();
        this.hudDirty = true;
      } else if (index === 4 && !this.aiGuideCardShown) {
        this.aiGuideCardShown = true;
        this.showAiGuideCard = true;
        this.timerRunning = false;
        sound.playPortal();
        this.hudDirty = true;
      } else if (index === 5 && !this.craneCardShown) {
        this.craneCardShown = true;
        this.hasRobotArm = true;
        this.showCraneCard = true;
        this.craneMode = false;
        this.cranePlayingBack = false;
        this.timerRunning = false;
        sound.playPortal();
        this.hudDirty = true;
      } else if (announce) {
        sound.playCheckpoint();
        this.showBanner(`체크포인트 저장! (${cp.def.stageName})`, 'success', 2.8);
      }
    }
    if (index > this.currentCheckpointIdx) {
      this.currentCheckpointIdx = index;
      this.hudDirty = true;
    }
  }

  private setCraneGripper(open: boolean, silent = false): void {
    const crane = this.course.craneArm;
    crane.gripperOpen = open;

    crane.baseGroup.updateMatrixWorld(true);
    crane.gripperTip.getWorldPosition(_tipWorld);

    if (!open) {
      // Closing gripper -> try grabbing nearest unplaced supply block
      if (this.heldBlockIndex === null) {
        let bestIdx = -1;
        let bestDist = Infinity;
        for (const b of crane.blocks) {
          if (b.slotIndex !== -1) continue;
          const horizDist = Math.hypot(_tipWorld.x - b.currentPos.x, _tipWorld.z - b.currentPos.z);
          const vertDist = Math.abs(_tipWorld.y - (b.currentPos.y + 0.15));
          if (horizDist <= 1.85 && vertDist <= 1.35 && horizDist < bestDist) {
            bestDist = horizDist;
            bestIdx = b.index;
          }
        }
        if (bestIdx !== -1) {
          this.heldBlockIndex = bestIdx;
          if (!silent) sound.playCoin();
          this.showBanner('블록을 잡았어요! 다리 빈칸 위로 옮겨 스페이스로 놓아요!', 'info', 3.0);
        }
      }
    } else if (this.heldBlockIndex !== null) {
      // Opening gripper while holding a block -> check nearest unfilled bridge slot
      const b = crane.blocks[this.heldBlockIndex];
      this.heldBlockIndex = null;

      let bestSlot = -1;
      let bestDist = Infinity;
      for (let i = 0; i < crane.slotCenters.length; i++) {
        if (crane.slotFilled[i]) continue;
        const sc = crane.slotCenters[i];
        const horizDist = Math.hypot(_tipWorld.x - sc.x, _tipWorld.z - sc.z);
        if (horizDist <= 2.4 && _tipWorld.y <= 11.0 && horizDist < bestDist) {
          bestDist = horizDist;
          bestSlot = i;
        }
      }

      if (bestSlot !== -1) {
        crane.slotFilled[bestSlot] = true;
        b.slotIndex = bestSlot;
        b.mesh.visible = false;
        crane.slotOutlines[bestSlot].visible = false;

        const targetId = `s4-bridge-slot-${bestSlot}`;
        const plat = this.course.platforms.find((p) => p.def.id === targetId);
        if (plat) {
          plat.isSolid = true;
          plat.mainBoxMesh.visible = true;
        }

        const sc = crane.slotCenters[bestSlot];
        this.spawnBurst(
          new THREE.Vector3(sc.x, sc.y + 0.7, sc.z),
          [0xfacc15, 0x38bdf8, 0x22c55e, 0xffffff],
          18,
          6.0,
        );

        // Capture passive trajectory as last successful motion for 1-click Teach & Playback
        if (!this.craneRecording && this.passiveRecordBuf.length >= 6) {
          this.lastSuccessBuf = this.passiveRecordBuf.map((kf) => ({ ...kf }));
          this.lastSuccessSaved = false;
        }
        this.passiveRecordBuf = [];

        const placed = crane.slotFilled.filter(Boolean).length;
        if (placed === crane.slotFilled.length) {
          this.hasRobotArm = true;
          if (!silent) sound.playPortal();
          this.showBanner(
            '다리 완성! [F]키로 조종을 끝내고 완성된 다리를 건너세요!',
            'gold',
            4.5,
          );
        } else {
          if (!silent) sound.playCheckpoint();
          this.showBanner(
            `블록 ${placed} / ${crane.slotFilled.length} 놓기 성공! (${crane.slotFilled.length - placed}개 남았어요)`,
            'success',
            3.2,
          );
        }
      } else {
        // Off-target drop -> return block to supply deck cleanly
        b.currentPos.copy(b.supplyPos);
        b.mesh.position.copy(b.supplyPos);
        b.mesh.rotation.set(0, 0, 0);
        if (!silent) sound.playFall();
        this.showBanner('다리 빈칸(하늘색 선) 위에서 스페이스를 눌러 놓아 주세요!', 'info', 2.8);
      }
    }

    this.hudDirty = true;
  }

  private updateCrane(dt: number): void {
    const crane = this.course.craneArm;
    crane.consoleGlowMat.emissiveIntensity = 0.65 + 0.35 * Math.sin(this.totalTime * 4.0);

    // Subtle pulse on unfilled bridge slot wireframes
    if (crane.slotOutlines.length > 0) {
      const wireMat = crane.slotOutlines[0].material as THREE.MeshBasicMaterial;
      wireMat.opacity = 0.55 + 0.3 * Math.sin(this.totalTime * 4.5);
    }

    const computeTipWorldY = (s: number, e: number) =>
      9.1 + 4.6 * (Math.sin(s) + Math.sin(s + e)) - 1.05;

    if (this.cranePlayingBack && this.craneSavedMotion.length >= 2) {
      const kfs = this.craneSavedMotion;
      const nextIdx = Math.min(kfs.length - 1, this.playbackIdx + 1);
      const nextKf = kfs[nextIdx];
      const stepDur = Math.max(0.016, nextKf.dt);
      this.playbackElapsed += dt;

      while (this.playbackElapsed >= stepDur && this.playbackIdx < kfs.length - 1) {
        this.playbackElapsed -= stepDur;
        this.playbackIdx += 1;
        const reached = kfs[this.playbackIdx];
        if (reached.gripperOpen !== this.playbackPrevGripperOpen) {
          this.playbackPrevGripperOpen = reached.gripperOpen;
          this.setCraneGripper(reached.gripperOpen, false);
        }
      }

      const i0 = this.playbackIdx;
      const i1 = Math.min(kfs.length - 1, i0 + 1);
      const frac = i0 === i1 ? 0 : THREE.MathUtils.clamp(this.playbackElapsed / Math.max(0.016, kfs[i1].dt), 0, 1);

      let targetYaw = THREE.MathUtils.lerp(kfs[i0].baseYaw, kfs[i1].baseYaw, frac);
      let targetS = THREE.MathUtils.lerp(kfs[i0].shoulder, kfs[i1].shoulder, frac);
      let targetE = THREE.MathUtils.lerp(kfs[i0].elbow, kfs[i1].elbow, frac);

      if (this.playbackMode === 'adaptive' && this.playbackGrabIdx !== -1 && this.playbackDropIdx !== -1) {
        const grabDelta = this.playbackTargetYawGrab - this.playbackOrigYawGrab;
        const dropDelta = this.playbackTargetYawDrop - this.playbackOrigYawDrop;
        const prog = i0 + frac;
        if (prog <= this.playbackGrabIdx) {
          targetYaw += grabDelta;
          const grabW = Math.max(0, 1 - Math.abs(prog - this.playbackGrabIdx) / 14);
          targetS = THREE.MathUtils.lerp(targetS, this.playbackGrabShoulder, grabW);
          targetE = THREE.MathUtils.lerp(targetE, this.playbackGrabElbow, grabW);
        } else {
          const carryT = THREE.MathUtils.clamp(
            (prog - this.playbackGrabIdx) / Math.max(1, this.playbackDropIdx - this.playbackGrabIdx),
            0,
            1,
          );
          targetYaw += THREE.MathUtils.lerp(grabDelta, dropDelta, carryT);
          if (prog >= this.playbackDropIdx - 14) {
            const dropW = Math.max(0, 1 - Math.abs(prog - this.playbackDropIdx) / 14);
            targetS = THREE.MathUtils.lerp(targetS, this.playbackDropShoulder, dropW);
            targetE = THREE.MathUtils.lerp(targetE, this.playbackDropElbow, dropW);
          }
        }
      }

      crane.baseYaw = THREE.MathUtils.clamp(targetYaw, -2.35, 1.25);
      crane.shoulderAngle = THREE.MathUtils.clamp(targetS, 0.2, 1.42);
      crane.elbowAngle = THREE.MathUtils.clamp(targetE, -2.28, -0.28);

      if (this.playbackIdx >= kfs.length - 1) {
        this.cranePlayingBack = false;
        this.showBanner('기억한 동작 재생 완료!', 'success', 2.8);
        this.hudDirty = true;
      }
    } else if (this.craneMode) {
      let yawDir = this.craneAxisInput.yaw;
      let shoulderDir = this.craneAxisInput.shoulder;
      let elbowDir = this.craneAxisInput.elbow;

      if (this.keys['KeyQ']) yawDir += 1;
      if (this.keys['KeyE']) yawDir -= 1;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) shoulderDir += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) shoulderDir -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) elbowDir += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) elbowDir -= 1;

      const yawSpeed = 1.25;
      const jointSpeed = 1.05;

      crane.baseYaw = THREE.MathUtils.clamp(
        crane.baseYaw + THREE.MathUtils.clamp(yawDir, -1, 1) * yawSpeed * dt,
        -2.35,
        1.25,
      );

      const curTipY = computeTipWorldY(crane.shoulderAngle, crane.elbowAngle);
      const nextShoulder = THREE.MathUtils.clamp(
        crane.shoulderAngle + THREE.MathUtils.clamp(shoulderDir, -1, 1) * jointSpeed * dt,
        0.2,
        1.42,
      );
      const nextElbow = THREE.MathUtils.clamp(
        crane.elbowAngle + THREE.MathUtils.clamp(elbowDir, -1, 1) * jointSpeed * dt,
        -2.28,
        -0.28,
      );

      const nextTipY = computeTipWorldY(nextShoulder, nextElbow);
      if (nextTipY >= 7.72 || nextTipY >= curTipY) {
        crane.shoulderAngle = nextShoulder;
        crane.elbowAngle = nextElbow;
      } else {
        // Keep floor clearance if pushing down further
        if (computeTipWorldY(nextShoulder, crane.elbowAngle) >= 7.72) {
          crane.shoulderAngle = nextShoulder;
        } else if (computeTipWorldY(crane.shoulderAngle, nextElbow) >= 7.72) {
          crane.elbowAngle = nextElbow;
        }
      }

      // Record keyframes for Teach & Playback
      this.recordSampleAccum += dt;
      if (this.craneRecording) {
        const last = this.craneRecordBuf[this.craneRecordBuf.length - 1];
        const gripChanged = !last || last.gripperOpen !== crane.gripperOpen;
        if (gripChanged || this.recordSampleAccum >= 0.032) {
          const sampleDt = Math.max(0.016, this.recordSampleAccum);
          this.recordSampleAccum = 0;
          if (this.craneRecordBuf.length < 900) {
            this.craneRecordBuf.push({
              baseYaw: crane.baseYaw,
              shoulder: crane.shoulderAngle,
              elbow: crane.elbowAngle,
              gripperOpen: crane.gripperOpen,
              dt: sampleDt,
            });
          }
        }
      } else {
        const lastP = this.passiveRecordBuf[this.passiveRecordBuf.length - 1];
        const gripChanged = !lastP || lastP.gripperOpen !== crane.gripperOpen;
        if (gripChanged || this.recordSampleAccum >= 0.032) {
          const sampleDt = Math.max(0.016, this.recordSampleAccum);
          this.recordSampleAccum = 0;
          this.passiveRecordBuf.push({
            baseYaw: crane.baseYaw,
            shoulder: crane.shoulderAngle,
            elbow: crane.elbowAngle,
            gripperOpen: crane.gripperOpen,
            dt: sampleDt,
          });
          if (this.passiveRecordBuf.length > 420) {
            this.passiveRecordBuf.shift();
          }
        }
      }
    }

    // Apply forward kinematics & claw gap animation
    crane.yawGroup.rotation.y = crane.baseYaw;
    crane.shoulderGroup.rotation.z = crane.shoulderAngle;
    crane.elbowGroup.rotation.z = crane.elbowAngle;
    crane.wristGroup.rotation.z = -(crane.shoulderAngle + crane.elbowAngle);

    const targetGap = crane.gripperOpen ? 0.48 : 0.24;
    crane.clawGap = THREE.MathUtils.damp(crane.clawGap, targetGap, 16, dt);
    crane.clawLeft.position.x = -crane.clawGap;
    crane.clawRight.position.x = crane.clawGap;

    crane.baseGroup.updateMatrixWorld(true);
    crane.gripperTip.getWorldPosition(_tipWorld);

    // Update target ring projection directly under gripper tip
    crane.dropIndicator.visible = this.inCraneZone;
    crane.dropIndicator.position.set(_tipWorld.x, 7.66, _tipWorld.z);
    const indicatorMat = crane.dropIndicator.material as THREE.MeshBasicMaterial;
    indicatorMat.color.setHex(this.heldBlockIndex !== null ? 0xfacc15 : 0x22d3ee);

    // Carry held block smoothly underneath the gripper claws
    if (this.heldBlockIndex !== null) {
      const held = crane.blocks[this.heldBlockIndex];
      const carryY = Math.max(8.05, _tipWorld.y - 0.36);
      held.currentPos.set(_tipWorld.x, carryY, _tipWorld.z);
      held.mesh.position.copy(held.currentPos);
      held.mesh.rotation.y = crane.baseYaw;
    }
  }

  private updateDropShadow(): void {
    let highestTop = -999;
    for (const p of this.course.platforms) {
      if (!p.isSolid) continue;
      const dx = Math.abs(this.playerPos.x - p.currentPos.x);
      const dz = Math.abs(this.playerPos.z - p.currentPos.z);
      if (dx <= p.halfSize.x + 0.2 && dz <= p.halfSize.z + 0.2) {
        let topY = p.currentPos.y + p.halfSize.y;
        if (
          p.def.kind === 'ramp' &&
          p.def.rampStartY !== undefined &&
          p.def.rampEndY !== undefined
        ) {
          const t = THREE.MathUtils.clamp(
            (p.currentPos.z + p.halfSize.z - this.playerPos.z) / (p.halfSize.z * 2),
            0,
            1,
          );
          topY = THREE.MathUtils.lerp(p.def.rampStartY, p.def.rampEndY, t);
        }
        if (topY <= this.playerPos.y + 0.2 && topY > highestTop) {
          highestTop = topY;
        }
      }
    }

    if (highestTop > -900) {
      const heightAbove = Math.max(0, this.playerPos.y - highestTop);
      this.dropShadow.visible = heightAbove < 9.0;
      this.dropShadow.position.set(this.playerPos.x, highestTop + 0.025, this.playerPos.z);
      const s = THREE.MathUtils.clamp(1.0 - heightAbove * 0.08, 0.35, 1.0);
      this.dropShadow.scale.setScalar(s);
      this.materials.dropShadowMat.opacity = THREE.MathUtils.clamp(
        0.8 - heightAbove * 0.08,
        0.15,
        0.8,
      );
    } else {
      this.dropShadow.visible = false;
    }
  }

  private updateParticles(dt: number): void {
    let anyUpdated = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyUpdated = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= 15 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      _dummy.position.copy(p.pos);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(p.scale * t);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _pColor.setHex(p.color));
    }
    if (anyUpdated) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private snapCameraImmediate(): void {
    _camTarget.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;
    this.camera.position.set(
      _camTarget.x + Math.sin(this.camYaw) * horizDist,
      _camTarget.y + vertDist,
      _camTarget.z + Math.cos(this.camYaw) * horizDist,
    );
    this.camera.lookAt(_camTarget);
  }

  private updateCameraAndLight(dt: number): void {
    if (this.craneMode) {
      _camTarget.set(-2.2, 8.7, -212.5);
      if (!this.isDraggingCamera) {
        const targetYaw = -0.82;
        const targetPitch = 0.5;
        const targetDist = 14.2;
        this.camYaw = THREE.MathUtils.damp(this.camYaw, targetYaw, 5.5, dt);
        this.camPitch = THREE.MathUtils.damp(this.camPitch, targetPitch, 5.5, dt);
        this.camDistance = THREE.MathUtils.damp(this.camDistance, targetDist, 5.5, dt);
      }
    } else {
      _camTarget.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);
    }

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;
    _camDesired.set(
      _camTarget.x + Math.sin(this.camYaw) * horizDist,
      _camTarget.y + vertDist,
      _camTarget.z + Math.cos(this.camYaw) * horizDist,
    );

    const lambda = this.isSoftwareGl ? 24 : 14;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, lambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, lambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, lambda, dt);
    this.camera.lookAt(_camTarget);

    this.dirLight.position.set(
      this.playerPos.x + 16,
      this.playerPos.y + 26,
      this.playerPos.z + 16,
    );
    this.dirLight.target.position.copy(this.playerPos);
    this.dirLight.target.updateMatrixWorld();
  }

  private emitHud(force: boolean): void {
    if (!force && !this.hudDirty && this.totalTime - this.lastHudEmit < 0.08) return;
    this.lastHudEmit = this.totalTime;
    this.hudDirty = false;

    const cp = this.course.checkpoints[this.currentCheckpointIdx];
    const stageName = this.isVictory ? '우승 섬' : cp ? cp.def.stageName : '시작 섬';
    const cranePlaced = this.course.craneArm.slotFilled.filter(Boolean).length;

    this.callbacks.onHudUpdate({
      hasStarted: this.hasStarted,
      easyMode: this.easyMode,
      elapsedMs: this.runElapsedMs,
      coinsCollected: this.coinsCollected,
      totalCoins: this.course.coins.length,
      stageName,
      checkpointIndex: this.currentCheckpointIdx,
      totalCheckpoints: this.course.checkpoints.length - 1,
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      hasAiEye: this.hasAiEye,
      hasAiEar: this.hasAiEar,
      hasAiGuide: this.hasAiGuide,
      hasRobotArm: this.hasRobotArm,
      inFogZone: this.inFogZone,
      inSilentZone: this.inSilentZone,
      inRampZone: this.inRampZone,
      inCraneZone: this.inCraneZone,
      craneMode: this.craneMode,
      craneBlocksPlaced: cranePlaced,
      craneTotalBlocks: this.course.craneArm.slotFilled.length,
      craneHoldingBlock: this.heldBlockIndex !== null,
      craneRecording: this.craneRecording,
      craneHasSavedMotion: this.craneHasSavedMotion,
      cranePlayingBack: this.cranePlayingBack,
      obstacleWarning: this.obstacleWarning,
      obstacleUrgency: this.obstacleUrgency,
      aiEarSignal: this.aiEarSignal,
      aiEarCaption: this.aiEarCaption,
      showAiEyeCard: this.showAiEyeCard,
      showAiEarCard: this.showAiEarCard,
      showAiGuideCard: this.showAiGuideCard,
      showCraneCard: this.showCraneCard,
      isVictory: this.isVictory,
      falls: this.falls,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerFacingYaw,
      transitionPhase: this.transitionPhase,
      transitionDurationMs: this.transitionDurationMs,
      transitionTitle: this.transitionTitle,
      transitionSubtitle: this.transitionSubtitle,
      transitionKey: this.transitionKey,
    });
  }

  public dispose(): void {
    this.disposed = true;
    sound.stopBgm();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupFns.forEach((fn) => fn());
    this.hero.dispose();
    this.course.dispose();
    this.materials.dispose();
    this.dropShadow.geometry.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
