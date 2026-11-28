import * as THREE from 'three';

export type PlatformKind = 'static' | 'moving' | 'bounce' | 'island' | 'disappearing' | 'ramp';

export interface PlatformDef {
  id: string;
  kind: PlatformKind;
  position: [number, number, number];
  size: [number, number, number];
  color: 'blue' | 'yellow' | 'white' | 'sky' | 'gold' | 'forest' | 'factory' | 'ramp';
  moveAxis?: 'x' | 'y' | 'z';
  moveAmplitude?: number;
  moveSpeed?: number;
  movePhase?: number;
  bounceVelocity?: number;
  disappearCycle?: number; // Total seconds per cycle
  disappearPhase?: number; // Phase offset in seconds
  rampStartY?: number; // Top Y at south (+Z) entry edge
  rampEndY?: number; // Top Y at north (-Z) exit edge
  hasGrid?: boolean;
  stageLabel?: string;
}

export type DisappearState = 'solid' | 'warn' | 'gone';

export interface PlatformRuntime {
  def: PlatformDef;
  mesh: THREE.Object3D;
  mainBoxMesh: THREE.Mesh;
  trimMesh?: THREE.Mesh;
  basePos: THREE.Vector3;
  currentPos: THREE.Vector3;
  prevPos: THREE.Vector3;
  halfSize: THREE.Vector3;
  isSolid: boolean;
  disappearState: DisappearState;
}

export interface CheckpointDef {
  index: number;
  stageName: string;
  position: [number, number, number];
  spawnOffset?: [number, number, number];
}

export interface CheckpointRuntime {
  def: CheckpointDef;
  group: THREE.Group;
  padMesh: THREE.Mesh;
  flagMesh: THREE.Mesh;
  activated: boolean;
}

export interface CoinDef {
  id: string;
  position: [number, number, number];
  isBonus?: boolean;
}

export interface CoinRuntime {
  def: CoinDef;
  mesh: THREE.Group;
  baseY: number;
  collected: boolean;
}

export interface SpinnerDef {
  id: string;
  pivot: [number, number, number];
  length: number;
  radius: number;
  speed: number;
}

export interface SpinnerRuntime {
  def: SpinnerDef;
  group: THREE.Group;
  angle: number;
}

export type ForestObstacleKind = 'log' | 'rock' | 'barrier';

export interface ForestObstacleDef {
  id: string;
  kind: ForestObstacleKind;
  alertText: string;
  basePos: [number, number, number];
  size: [number, number, number];
  moveAmplitude: number;
  moveSpeed: number;
  movePhase: number;
}

export interface ForestObstacleRuntime {
  def: ForestObstacleDef;
  group: THREE.Group;
  currentPos: THREE.Vector3;
  halfSize: THREE.Vector3;
}

export interface PressMachineDef {
  id: string;
  position: [number, number, number]; // Floor center where press slams
  width: number;
  depth: number;
  cycleDuration: number;
  phaseOffset: number;
}

export type PressPhase = 'safe' | 'warn' | 'slam';

export interface PressMachineRuntime {
  def: PressMachineDef;
  group: THREE.Group;
  headGroup: THREE.Group;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  fadeMaterials: THREE.MeshStandardMaterial[];
  headY: number;
  phase: PressPhase;
}

export interface AiPartPickup {
  group: THREE.Group;
  position: THREE.Vector3;
  collected: boolean;
}

export interface PortalZone {
  position: THREE.Vector3;
  halfExtents: THREE.Vector3;
  targetSpawn: THREE.Vector3;
  targetCheckpointIndex: number;
  ringMesh: THREE.Mesh;
  vortexMesh: THREE.Mesh;
}

export interface CraneKeyframe {
  baseYaw: number;
  shoulder: number;
  elbow: number;
  gripperOpen: boolean;
  dt: number;
}

export interface CraneBlockRuntime {
  index: number;
  mesh: THREE.Group;
  supplyPos: THREE.Vector3;
  slotIndex: number; // -1 if not yet placed
  currentPos: THREE.Vector3;
}

export interface CraneArmRuntime {
  baseGroup: THREE.Group;
  yawGroup: THREE.Group;
  shoulderGroup: THREE.Group;
  elbowGroup: THREE.Group;
  wristGroup: THREE.Group;
  gripperTip: THREE.Object3D;
  clawLeft: THREE.Mesh;
  clawRight: THREE.Mesh;
  dropIndicator: THREE.Mesh;
  consolePadPos: THREE.Vector3;
  consoleGlowMat: THREE.MeshStandardMaterial;
  baseYaw: number;
  shoulderAngle: number;
  elbowAngle: number;
  gripperOpen: boolean;
  clawGap: number;
  blocks: CraneBlockRuntime[];
  slotCenters: THREE.Vector3[];
  slotOutlines: THREE.Mesh[];
  slotFilled: boolean[];
}

export interface HudState {
  hasStarted: boolean;
  easyMode: boolean;
  elapsedMs: number;
  coinsCollected: number;
  totalCoins: number;
  stageName: string;
  checkpointIndex: number;
  totalCheckpoints: number;
  bannerText: string | null;
  bannerTone: 'info' | 'success' | 'gold';
  hasAiEye: boolean;
  hasAiEar: boolean;
  hasAiGuide: boolean;
  hasRobotArm: boolean;
  inFogZone: boolean;
  inSilentZone: boolean;
  inRampZone: boolean;
  inCraneZone: boolean;
  craneMode: boolean;
  craneBlocksPlaced: number;
  craneTotalBlocks: number;
  craneHoldingBlock: boolean;
  craneRecording: boolean;
  craneHasSavedMotion: boolean;
  cranePlayingBack: boolean;
  obstacleWarning: string | null;
  obstacleUrgency: 'none' | 'warn' | 'danger';
  aiEarSignal: 'none' | 'safe' | 'danger';
  aiEarCaption: string | null;
  showAiEyeCard: boolean;
  showAiEarCard: boolean;
  showAiGuideCard: boolean;
  showCraneCard: boolean;
  isVictory: boolean;
  falls: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  transitionPhase: 'idle' | 'fade-out' | 'fade-in';
  transitionDurationMs: number;
  transitionTitle: string | null;
  transitionSubtitle: string | null;
  transitionKey: number;
}
