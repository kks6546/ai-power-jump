import * as THREE from 'three';
import { createSignTexture, GameMaterials } from './materials';
import {
  AiPartPickup,
  CheckpointDef,
  CheckpointRuntime,
  CoinDef,
  CoinRuntime,
  CraneArmRuntime,
  CraneBlockRuntime,
  ForestObstacleDef,
  ForestObstacleRuntime,
  PlatformDef,
  PlatformRuntime,
  PortalZone,
  PressMachineDef,
  PressMachineRuntime,
  SpinnerDef,
  SpinnerRuntime,
} from './types';

export interface CourseWorld {
  group: THREE.Group;
  platforms: PlatformRuntime[];
  checkpoints: CheckpointRuntime[];
  coins: CoinRuntime[];
  spinners: SpinnerRuntime[];
  forestObstacles: ForestObstacleRuntime[];
  pressMachines: PressMachineRuntime[];
  aiEyePickup: AiPartPickup;
  aiEarPickup: AiPartPickup;
  aiGuidePickup: AiPartPickup;
  guideArrowGroup: THREE.Group;
  guideWaveMats: THREE.MeshStandardMaterial[];
  craneArm: CraneArmRuntime;
  portal: PortalZone;
  finishLineZ: number;
  finishTape: THREE.Mesh;
  victoryCenter: THREE.Vector3;
  victoryRadius: number;
  cloudInstanced: THREE.InstancedMesh;
  cloudMeta: { basePos: THREE.Vector3; speed: number; scale: number }[];
  dispose: () => void;
}

const PLATFORM_DEFS: PlatformDef[] = [
  // === 시작 섬 (Start Island) ===
  {
    id: 'start-island',
    kind: 'island',
    position: [0, 0, 0],
    size: [18, 1.6, 18],
    color: 'blue',
    hasGrid: true,
    stageLabel: '시작 섬',
  },
  {
    id: 'practice-1',
    kind: 'static',
    position: [-5.0, 1.2, 2.8],
    size: [3.2, 0.7, 3.2],
    color: 'yellow',
    hasGrid: true,
  },
  {
    id: 'practice-2',
    kind: 'static',
    position: [-5.0, 1.7, -1.2],
    size: [3.0, 0.7, 3.0],
    color: 'sky',
    hasGrid: true,
  },
  {
    id: 'practice-3',
    kind: 'static',
    position: [-1.8, 2.15, -4.0],
    size: [3.0, 0.7, 3.0],
    color: 'yellow',
    hasGrid: true,
  },
  {
    id: 'practice-4',
    kind: 'static',
    position: [2.2, 1.5, -3.8],
    size: [3.0, 0.7, 3.0],
    color: 'sky',
    hasGrid: true,
  },

  // === 스테이지 1: 안개 숲 ===
  {
    id: 'stage1-island',
    kind: 'island',
    position: [0, 0, -24],
    size: [10, 1.4, 10],
    color: 'forest',
    hasGrid: false,
    stageLabel: '스테이지 1 · 안개 숲',
  },
  {
    id: 's1-forest-bridge',
    kind: 'static',
    position: [0, 0.3, -48.0],
    size: [3.8, 0.8, 38.0],
    color: 'forest',
    hasGrid: false,
  },

  // === 스테이지 2: 조용한 공장 (프레스 기계 & 사라지는 발판) ===
  {
    id: 'stage2-island',
    kind: 'island',
    position: [0, 0.2, -72.0],
    size: [10, 1.4, 10],
    color: 'factory',
    hasGrid: false,
    stageLabel: '스테이지 2 · 조용한 공장',
  },
  {
    id: 's2-factory-deck-1',
    kind: 'static',
    position: [0, 0.4, -88.5],
    size: [5.2, 0.8, 21.0],
    color: 'factory',
    hasGrid: false,
  },
  // 사라지는 발판 4개 (2번째 프레스 통과 후 충분한 보행 구간 뒤에 배치)
  {
    id: 's2-dis-1',
    kind: 'disappearing',
    position: [0, 0.5, -102.2],
    size: [3.6, 0.8, 3.6],
    color: 'sky',
    disappearCycle: 5.4,
    disappearPhase: 0.0,
  },
  {
    id: 's2-dis-2',
    kind: 'disappearing',
    position: [-1.8, 0.65, -107.2],
    size: [3.6, 0.8, 3.6],
    color: 'sky',
    disappearCycle: 5.4,
    disappearPhase: 1.35,
  },
  {
    id: 's2-dis-3',
    kind: 'disappearing',
    position: [1.8, 0.8, -112.2],
    size: [3.6, 0.8, 3.6],
    color: 'sky',
    disappearCycle: 5.4,
    disappearPhase: 2.7,
  },
  {
    id: 's2-dis-4',
    kind: 'disappearing',
    position: [0, 0.95, -117.2],
    size: [3.6, 0.8, 3.6],
    color: 'sky',
    disappearCycle: 5.4,
    disappearPhase: 4.05,
  },
  {
    id: 's2-factory-deck-2',
    kind: 'static',
    position: [0, 0.9, -123.5],
    size: [5.2, 0.8, 6.5],
    color: 'factory',
    hasGrid: false,
  },

  // === 스테이지 3: 경사로 도시 (점프 꺼짐, 막힌 계단, 경사로·엘리베이터, 숨은 경사로) ===
  {
    id: 'stage3-island',
    kind: 'island',
    position: [0, 1.0, -132.5],
    size: [10, 1.4, 10],
    color: 'blue',
    hasGrid: true,
    stageLabel: '스테이지 3 · 경사로 도시',
  },
  // 막힌 계단 1 (중앙 직진 불가)
  {
    id: 's3-blocked-barrier-1',
    kind: 'static',
    position: [0, 2.4, -140.2],
    size: [4.4, 1.4, 0.7],
    color: 'yellow',
  },
  {
    id: 's3-blocked-step-1',
    kind: 'static',
    position: [0, 1.85, -142.2],
    size: [4.2, 0.7, 2.4],
    color: 'factory',
  },
  {
    id: 's3-blocked-step-2',
    kind: 'static',
    position: [0, 2.35, -144.8],
    size: [4.2, 0.7, 2.4],
    color: 'factory',
  },
  {
    id: 's3-blocked-step-3',
    kind: 'static',
    position: [0, 2.85, -147.4],
    size: [4.2, 0.7, 2.4],
    color: 'factory',
  },
  {
    id: 's3-blocked-step-4',
    kind: 'static',
    position: [0, 3.35, -150.0],
    size: [4.2, 0.7, 2.4],
    color: 'factory',
  },
  {
    id: 's3-blocked-step-5',
    kind: 'static',
    position: [0, 3.7, -153.0],
    size: [4.2, 0.8, 3.4],
    color: 'factory',
  },
  // 오른쪽 휠체어 경사로 1
  {
    id: 's3-ramp-entry',
    kind: 'static',
    position: [5.9, 1.3, -135.0],
    size: [4.4, 0.8, 5.0],
    color: 'ramp',
  },
  {
    id: 's3-ramp-1',
    kind: 'ramp',
    position: [6.8, 2.9, -146.5],
    size: [3.8, 0.8, 18.0],
    color: 'ramp',
    rampStartY: 1.7,
    rampEndY: 4.1,
  },
  // 중간 광장
  {
    id: 's3-mid-plaza',
    kind: 'static',
    position: [0, 3.7, -159.5],
    size: [19.0, 0.8, 8.0],
    color: 'blue',
    hasGrid: true,
  },
  // 막힌 계단 2 (중앙 직진 불가)
  {
    id: 's3-blocked-barrier-2',
    kind: 'static',
    position: [0, 4.9, -165.4],
    size: [4.8, 1.6, 0.8],
    color: 'yellow',
  },
  {
    id: 's3-blocked2-step-1',
    kind: 'static',
    position: [0, 4.35, -167.8],
    size: [4.4, 0.8, 2.6],
    color: 'factory',
  },
  {
    id: 's3-blocked2-step-2',
    kind: 'static',
    position: [0, 5.05, -170.6],
    size: [4.4, 0.8, 2.6],
    color: 'factory',
  },
  {
    id: 's3-blocked2-step-3',
    kind: 'static',
    position: [0, 5.75, -173.4],
    size: [4.4, 0.8, 2.6],
    color: 'factory',
  },
  {
    id: 's3-blocked2-step-4',
    kind: 'static',
    position: [0, 6.45, -176.2],
    size: [4.4, 0.8, 2.8],
    color: 'factory',
  },
  // 왼쪽 유리 엘리베이터 길
  {
    id: 's3-elev-dock-low',
    kind: 'static',
    position: [-5.5, 3.7, -165.5],
    size: [4.4, 0.8, 4.2],
    color: 'ramp',
  },
  {
    id: 's3-elevator-1',
    kind: 'moving',
    position: [-5.5, 5.5, -170.3],
    size: [4.4, 0.6, 5.2],
    color: 'yellow',
    hasGrid: true,
    moveAxis: 'y',
    moveAmplitude: 1.85,
    moveSpeed: 0.9,
    movePhase: 0,
  },
  {
    id: 's3-elev-dock-high',
    kind: 'static',
    position: [-5.5, 7.2, -175.8],
    size: [4.6, 0.8, 5.8],
    color: 'ramp',
  },
  // 오른쪽 가림막 뒤 숨은 경사로 + 보너스 코인!
  {
    id: 's3-hidden-screen',
    kind: 'static',
    position: [5.6, 5.0, -162.8],
    size: [3.4, 1.8, 0.5],
    color: 'factory',
  },
  {
    id: 's3-hidden-ramp',
    kind: 'ramp',
    position: [7.6, 5.85, -171.1],
    size: [3.4, 0.8, 15.2],
    color: 'yellow',
    rampStartY: 4.1,
    rampEndY: 7.6,
  },
  // 위층 광장 & 출구 다리
  {
    id: 's3-upper-plaza',
    kind: 'static',
    position: [0, 7.2, -183.5],
    size: [19.0, 0.8, 9.6],
    color: 'blue',
    hasGrid: true,
  },
  {
    id: 's3-exit-bridge',
    kind: 'static',
    position: [0, 7.2, -193.5],
    size: [4.8, 0.8, 10.4],
    color: 'ramp',
  },

  // === 스테이지 4: 로봇팔 다리 놓기 ===
  {
    id: 'stage4-island',
    kind: 'island',
    position: [0, 6.9, -203.5],
    size: [14, 1.4, 12],
    color: 'blue',
    hasGrid: true,
    stageLabel: '스테이지 4 · 로봇팔 다리 놓기',
  },
  {
    id: 's4-crane-deck',
    kind: 'static',
    position: [-5.5, 7.2, -212.8],
    size: [4.6, 0.8, 6.8],
    color: 'factory',
    hasGrid: false,
  },
  {
    id: 's4-bridge-slot-0',
    kind: 'static',
    position: [0, 7.2, -211.3],
    size: [4.2, 0.8, 3.4],
    color: 'yellow',
    hasGrid: true,
  },
  {
    id: 's4-bridge-slot-1',
    kind: 'static',
    position: [0, 7.2, -214.9],
    size: [4.2, 0.8, 3.4],
    color: 'sky',
    hasGrid: true,
  },
  {
    id: 's4-bridge-slot-2',
    kind: 'static',
    position: [0, 7.2, -218.5],
    size: [4.2, 0.8, 3.4],
    color: 'yellow',
    hasGrid: true,
  },

  // === 스테이지 5: 하늘 계단 & 우승 옥상 ===
  {
    id: 'stage5-island',
    kind: 'island',
    position: [0, 6.9, -225.5],
    size: [10, 1.4, 10],
    color: 'blue',
    hasGrid: true,
    stageLabel: '스테이지 5 · 하늘 계단',
  },
  {
    id: 's5-move-1',
    kind: 'moving',
    position: [0, 7.4, -234.2],
    size: [4.2, 0.8, 3.8],
    color: 'yellow',
    hasGrid: true,
    moveAxis: 'x',
    moveAmplitude: 2.2,
    moveSpeed: 1.05,
    movePhase: 0,
  },
  {
    id: 's5-bounce-1',
    kind: 'bounce',
    position: [0, 7.85, -240.0],
    size: [3.4, 0.5, 3.4],
    color: 'yellow',
    bounceVelocity: 19.5,
  },
  {
    id: 's5-high-island',
    kind: 'island',
    position: [0, 10.5, -247.5],
    size: [7.5, 1.4, 7.0],
    color: 'sky',
    hasGrid: true,
  },
  {
    id: 's5-sweeper-bridge',
    kind: 'static',
    position: [0, 10.75, -256.5],
    size: [7.4, 0.9, 9.0],
    color: 'blue',
    hasGrid: true,
  },
  {
    id: 's5-stair-1',
    kind: 'static',
    position: [0, 11.3, -263.8],
    size: [4.2, 0.8, 3.4],
    color: 'yellow',
    hasGrid: true,
  },
  {
    id: 's5-stair-2',
    kind: 'static',
    position: [0, 12.0, -268.3],
    size: [4.2, 0.8, 3.4],
    color: 'sky',
    hasGrid: true,
  },
  {
    id: 's5-stair-3',
    kind: 'static',
    position: [0, 12.7, -272.8],
    size: [4.2, 0.8, 3.4],
    color: 'yellow',
    hasGrid: true,
  },
  {
    id: 'victory-island',
    kind: 'island',
    position: [0, 12.7, -282.5],
    size: [14, 1.6, 14],
    color: 'gold',
    hasGrid: false,
    stageLabel: '우승 섬',
  },
];

const CHECKPOINT_DEFS: CheckpointDef[] = [
  { index: 0, stageName: '시작 섬', position: [0, 0.8, 4.0], spawnOffset: [0, 0.1, 0] },
  { index: 1, stageName: '스테이지 1 · 안개 숲', position: [0, 0.7, -24.0], spawnOffset: [0, 0.1, 0] },
  { index: 2, stageName: '스테이지 2 · 조용한 공장', position: [0, 0.9, -72.0], spawnOffset: [0, 0.1, 0] },
  { index: 3, stageName: '스테이지 3 · 경사로 도시', position: [0, 1.7, -132.5], spawnOffset: [0, 0.1, 0] },
  { index: 4, stageName: '스테이지 4 · 로봇팔 다리 놓기', position: [0, 7.6, -203.5], spawnOffset: [0, 0.1, 0] },
  { index: 5, stageName: '스테이지 5 · 하늘 계단', position: [0, 7.6, -225.5], spawnOffset: [0, 0.1, 0] },
];

const FOREST_OBSTACLE_DEFS: ForestObstacleDef[] = [
  {
    id: 'obs-log-1',
    kind: 'log',
    alertText: '앞에 통나무!',
    basePos: [0, 1.15, -36.5],
    size: [2.3, 0.85, 0.85],
    moveAmplitude: 1.15,
    moveSpeed: 1.45,
    movePhase: 0,
  },
  {
    id: 'obs-rock-1',
    kind: 'rock',
    alertText: '앞에 큰 바위!',
    basePos: [0, 1.25, -45.0],
    size: [1.35, 1.1, 1.35],
    moveAmplitude: 1.2,
    moveSpeed: 1.65,
    movePhase: 1.6,
  },
  {
    id: 'obs-log-2',
    kind: 'log',
    alertText: '앞에 통나무!',
    basePos: [0, 1.15, -53.5],
    size: [2.3, 0.85, 0.85],
    moveAmplitude: 1.15,
    moveSpeed: 1.75,
    movePhase: 3.1,
  },
  {
    id: 'obs-barrier-1',
    kind: 'barrier',
    alertText: '앞에 움직이는 장애물!',
    basePos: [0, 1.2, -61.5],
    size: [2.4, 0.9, 0.9],
    moveAmplitude: 1.1,
    moveSpeed: 1.9,
    movePhase: 0.7,
  },
];

const PRESS_DEFS: PressMachineDef[] = [
  {
    id: 'press-1',
    position: [0, 0.8, -82.0],
    width: 4.8,
    depth: 2.2,
    cycleDuration: 4.6,
    phaseOffset: 0.0,
  },
  {
    id: 'press-2',
    position: [0, 0.8, -89.5],
    width: 4.8,
    depth: 2.2,
    cycleDuration: 4.6,
    phaseOffset: 2.3,
  },
  {
    id: 'press-3',
    position: [0, 1.3, -123.5],
    width: 4.8,
    depth: 2.2,
    cycleDuration: 4.4,
    phaseOffset: 1.1,
  },
];

const COIN_DEFS: CoinDef[] = [
  // 시작 섬 연습 코인 4개
  { id: 'c-p1', position: [-5.0, 2.4, 2.8] },
  { id: 'c-p2', position: [-5.0, 2.9, -1.2] },
  { id: 'c-p3', position: [-1.8, 3.35, -4.0] },
  { id: 'c-p4', position: [2.2, 2.7, -3.8] },

  // 스테이지 1 안개 숲 코인 6개
  { id: 'c-s1-1', position: [0, 1.65, -32.5] },
  { id: 'c-s1-2', position: [0, 2.45, -36.5] },
  { id: 'c-s1-3', position: [0, 1.65, -40.8] },
  { id: 'c-s1-4', position: [0, 2.55, -45.0] },
  { id: 'c-s1-5', position: [0, 2.45, -53.5] },
  { id: 'c-s1-6', position: [0, 2.45, -61.5] },

  // 스테이지 2 조용한 공장 코인 6개
  { id: 'c-s2-1', position: [0, 1.7, -82.0] },
  { id: 'c-s2-2', position: [0, 1.7, -89.5] },
  { id: 'c-s2-3', position: [0, 1.8, -102.2] },
  { id: 'c-s2-4', position: [-1.8, 1.95, -107.2] },
  { id: 'c-s2-5', position: [1.8, 2.1, -112.2] },
  { id: 'c-s2-6', position: [0, 2.25, -117.2] },

  // 스테이지 3 경사로 도시 코인 4개 + 숨은 경사로 보너스 코인 3개
  { id: 'c-s3-1', position: [6.8, 3.55, -142.5] },
  { id: 'c-s3-2', position: [6.8, 4.85, -151.0] },
  { id: 'c-s3-3', position: [-5.5, 8.6, -175.8] },
  { id: 'c-s3-4', position: [0, 8.6, -193.5] },
  { id: 'c-s3-bonus-1', position: [7.6, 5.85, -166.0], isBonus: true },
  { id: 'c-s3-bonus-2', position: [7.6, 7.05, -171.2], isBonus: true },
  { id: 'c-s3-bonus-3', position: [7.6, 8.25, -176.4], isBonus: true },

  // 스테이지 4 로봇팔 다리 놓기 코인 3개 (다리 빈칸 위)
  { id: 'c-s4-1', position: [0, 8.6, -211.3] },
  { id: 'c-s4-2', position: [0, 8.6, -214.9] },
  { id: 'c-s4-3', position: [0, 8.6, -218.5] },

  // 스테이지 5 하늘 계단 코인 6개
  { id: 'c-s5-1', position: [0, 8.7, -234.2] },
  { id: 'c-s5-2', position: [0, 10.6, -243.5] },
  { id: 'c-s5-3', position: [0, 12.1, -256.5] },
  { id: 'c-s5-4', position: [0, 12.55, -263.8] },
  { id: 'c-s5-5', position: [0, 13.25, -268.3] },
  { id: 'c-s5-6', position: [0, 13.95, -272.8] },
];

const SPINNER_DEFS: SpinnerDef[] = [
  { id: 'spin-1', pivot: [0, 11.55, -256.5], length: 6.2, radius: 0.24, speed: 1.3 },
];

export function buildCourseWorld(
  renderer: THREE.WebGLRenderer,
  mats: GameMaterials,
): CourseWorld {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const localTextures: THREE.Texture[] = [];

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const CITY_GROUND_Y = -11.5;

  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 6));
  const treeCone1Geo = trackGeo(new THREE.ConeGeometry(1.1, 1.6, 6));
  const treeCone2Geo = trackGeo(new THREE.ConeGeometry(0.85, 1.3, 6));
  const planterBoxGeo = trackGeo(new THREE.BoxGeometry(1.8, 0.45, 1.8));

  const addLowPolyTree = (
    parent: THREE.Object3D,
    x: number,
    topY: number,
    z: number,
    isForestPine = false,
    withPlanter = false,
  ) => {
    const tree = new THREE.Group();
    tree.position.set(x, topY, z);

    let yOffset = 0;
    if (withPlanter) {
      const planter = new THREE.Mesh(planterBoxGeo, mats.rooftopConcreteMat);
      planter.position.y = 0.225;
      planter.castShadow = true;
      planter.receiveShadow = true;
      tree.add(planter);
      yOffset = 0.4;
    }

    const trunk = new THREE.Mesh(treeTrunkGeo, mats.treeTrunkMat);
    trunk.position.y = 0.8 + yOffset;
    trunk.castShadow = true;
    tree.add(trunk);

    const leafMat = isForestPine ? mats.forestBlock : mats.treeLeafMat;
    const topMat = isForestPine ? mats.treeLeafMat : mats.treeLeafTopMat;

    const leaf1 = new THREE.Mesh(treeCone1Geo, leafMat);
    leaf1.position.y = 2.0 + yOffset;
    leaf1.castShadow = true;
    tree.add(leaf1);

    const leaf2 = new THREE.Mesh(treeCone2Geo, topMat);
    leaf2.position.y = 2.85 + yOffset;
    leaf2.castShadow = true;
    tree.add(leaf2);

    parent.add(tree);
  };

  const acBodyGeo = trackGeo(new THREE.BoxGeometry(1.6, 1.1, 1.2));
  const acFanGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 12));
  acFanGeo.rotateX(Math.PI / 2);
  const acTrimGeo = trackGeo(new THREE.BoxGeometry(1.68, 0.16, 1.28));

  const addRooftopAcUnit = (x: number, topY: number, z: number) => {
    const ac = new THREE.Group();
    ac.position.set(x, topY, z);

    const body = new THREE.Mesh(acBodyGeo, mats.rooftopConcreteMat);
    body.position.y = 0.55;
    body.castShadow = true;
    body.receiveShadow = true;

    const trim = new THREE.Mesh(acTrimGeo, mats.rooftopCrownMat);
    trim.position.y = 1.12;

    const fan = new THREE.Mesh(acFanGeo, mats.factoryMetalMat);
    fan.position.set(0, 0.58, 0.62);

    ac.add(body, trim, fan);
    group.add(ac);
  };

  const addSignBoard = (
    x: number,
    y: number,
    z: number,
    title: string,
    subtitle: string,
    width = 4.6,
    height = 2.2,
    bgColor = '#1e3a8a',
  ) => {
    const signGroup = new THREE.Group();
    signGroup.position.set(x, y, z);

    const tex = createSignTexture(title, subtitle, bgColor, '#facc15', maxAnisotropy);
    localTextures.push(tex);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex });
    localMats.push(faceMat);

    const boardGeo = trackGeo(new THREE.BoxGeometry(width, height, 0.24));
    const board = new THREE.Mesh(boardGeo, [
      mats.portalFrameBlue,
      mats.portalFrameBlue,
      mats.portalFrameBlue,
      mats.portalFrameBlue,
      faceMat,
      faceMat,
    ]);
    board.position.y = height / 2 + 1.4;
    board.castShadow = true;
    signGroup.add(board);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 1.5, 8));
    const postL = new THREE.Mesh(postGeo, mats.portalFrameYellow);
    postL.position.set(-width * 0.35, 0.75, 0);
    const postR = new THREE.Mesh(postGeo, mats.portalFrameYellow);
    postR.position.set(width * 0.35, 0.75, 0);
    signGroup.add(postL, postR);

    group.add(signGroup);
  };

  // 1. Build Platforms & Islands
  const platforms: PlatformRuntime[] = [];

  for (const def of PLATFORM_DEFS) {
    const container = new THREE.Group();
    container.position.set(def.position[0], def.position[1], def.position[2]);

    let mat: THREE.MeshStandardMaterial = mats.blueGridBlock;
    if (def.kind === 'disappearing') {
      // Clone material per disappearing platform so opacity/emissive animates independently
      mat = mats.skyBlock.clone();
      mat.transparent = true;
      localMats.push(mat);
    } else if (def.color === 'yellow') {
      mat = def.hasGrid ? mats.yellowGridBlock : mats.yellowBlock;
    } else if (def.color === 'sky') {
      mat = mats.skyBlock;
    } else if (def.color === 'white') {
      mat = mats.whiteBlock;
    } else if (def.color === 'gold') {
      mat = mats.goldBlock;
    } else if (def.color === 'forest') {
      mat = mats.forestBlock;
    } else if (def.color === 'factory') {
      mat = mats.factoryBlock;
    } else if (def.color === 'ramp') {
      mat = mats.rampMat;
    } else if (def.color === 'blue') {
      mat = def.hasGrid ? mats.blueGridBlock : mats.blueBlock;
    }

    if (def.kind === 'bounce') mat = mats.bouncePadMat;
    if (def.id.startsWith('s3-blocked-barrier')) mat = mats.hazardMat;

    let topMesh: THREE.Mesh;
    if (
      def.kind === 'ramp' &&
      def.rampStartY !== undefined &&
      def.rampEndY !== undefined
    ) {
      const w = def.size[0];
      const thickness = def.size[1];
      const len = def.size[2];
      const y0 = def.rampStartY - def.position[1];
      const y1 = def.rampEndY - def.position[1];

      const rampShape = new THREE.Shape();
      rampShape.moveTo(-len * 0.5, y1 - thickness);
      rampShape.lineTo(len * 0.5, y0 - thickness);
      rampShape.lineTo(len * 0.5, y0);
      rampShape.lineTo(-len * 0.5, y1);
      rampShape.closePath();

      const rampGeo = trackGeo(
        new THREE.ExtrudeGeometry(rampShape, {
          depth: w,
          bevelEnabled: false,
          steps: 1,
        }),
      );
      rampGeo.translate(0, 0, -w * 0.5);
      rampGeo.rotateY(-Math.PI / 2);

      topMesh = new THREE.Mesh(rampGeo, mat);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      container.add(topMesh);

      // Sloped yellow safety curbs on both sides of the ramp
      const slopeLen = Math.hypot(len, y1 - y0);
      const slopeAngle = Math.atan2(y1 - y0, len);
      const railGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.2, slopeLen));
      const railL = new THREE.Mesh(railGeo, mats.yellowBlock);
      railL.position.set(-w * 0.5 + 0.09, (y0 + y1) * 0.5 + 0.1, 0);
      railL.rotation.x = slopeAngle;
      const railR = new THREE.Mesh(railGeo, mats.yellowBlock);
      railR.position.set(w * 0.5 - 0.09, (y0 + y1) * 0.5 + 0.1, 0);
      railR.rotation.x = slopeAngle;
      container.add(railL, railR);
    } else {
      topMesh = new THREE.Mesh(unitBoxGeo, mat);
      topMesh.scale.set(def.size[0], def.size[1], def.size[2]);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      container.add(topMesh);
    }

    if (def.id === 's1-forest-bridge') {
      const railGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.14, def.size[2]));
      const railL = new THREE.Mesh(railGeo, mats.yellowBlock);
      railL.position.set(-def.size[0] * 0.5 + 0.09, def.size[1] * 0.5 + 0.07, 0);
      const railR = new THREE.Mesh(railGeo, mats.yellowBlock);
      railR.position.set(def.size[0] * 0.5 - 0.09, def.size[1] * 0.5 + 0.07, 0);
      container.add(railL, railR);
    }

    if (def.color === 'factory' && def.kind === 'static' && !def.id.startsWith('s3-')) {
      const railGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.12, def.size[2]));
      const railL = new THREE.Mesh(railGeo, mats.yellowBlock);
      railL.position.set(-def.size[0] * 0.5 + 0.11, def.size[1] * 0.5 + 0.06, 0);
      const railR = new THREE.Mesh(railGeo, mats.yellowBlock);
      railR.position.set(def.size[0] * 0.5 - 0.11, def.size[1] * 0.5 + 0.06, 0);
      container.add(railL, railR);
    }

    if (def.id === 's3-elevator-1') {
      // Open-through glass elevator cabin rails (left & right sides only)
      const sideGlassGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.5, def.size[2] - 0.3));
      const glassL = new THREE.Mesh(sideGlassGeo, mats.elevatorGlassMat);
      glassL.position.set(-def.size[0] * 0.5 + 0.08, 1.05, 0);
      const glassR = new THREE.Mesh(sideGlassGeo, mats.elevatorGlassMat);
      glassR.position.set(def.size[0] * 0.5 - 0.08, 1.05, 0);

      const topFrameGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.16, def.size[2]));
      const topL = new THREE.Mesh(topFrameGeo, mats.portalFrameBlue);
      topL.position.set(-def.size[0] * 0.5 + 0.1, 1.85, 0);
      const topR = new THREE.Mesh(topFrameGeo, mats.portalFrameBlue);
      topR.position.set(def.size[0] * 0.5 - 0.1, 1.85, 0);
      container.add(glassL, glassR, topL, topR);
    }

    let trimMesh: THREE.Mesh | undefined;
    if (def.kind === 'disappearing') {
      const disTrimMat = mats.checkpointActiveMat.clone();
      localMats.push(disTrimMat);
      const disTrimGeo = trackGeo(
        new THREE.BoxGeometry(def.size[0] + 0.2, 0.16, def.size[2] + 0.2),
      );
      trimMesh = new THREE.Mesh(disTrimGeo, disTrimMat);
      trimMesh.position.y = def.size[1] * 0.5 - 0.08;
      container.add(trimMesh);
    }

    if (def.kind === 'island') {
      // Concrete roof coping / fascia instead of bright toy trim
      const copingMat =
        def.id === 'victory-island' ? mats.goldBlock : mats.rooftopConcreteMat;
      const trimGeo = trackGeo(
        new THREE.BoxGeometry(def.size[0] + 0.32, 0.28, def.size[2] + 0.32),
      );
      const trim = new THREE.Mesh(trimGeo, copingMat);
      trim.position.y = -def.size[1] * 0.5 + 0.14;
      container.add(trim);

      // Architectural building tower shaft extending down to the city street level
      const bottomY = def.position[1] - def.size[1] * 0.5;
      const shaftHeight = Math.max(4.0, bottomY - CITY_GROUND_Y);
      const shaftW = def.size[0] * 0.88;
      const shaftD = def.size[2] * 0.88;

      const isIndustrialIsland = def.id === 'stage2-island';
      const isMasonryIsland =
        def.id === 'stage1-island' || def.id === 'stage3-island' || def.id === 'stage5-island';

      const baseTex = isIndustrialIsland
        ? mats.islandIndustrialTex
        : isMasonryIsland
          ? mats.islandMasonryTex
          : mats.islandGlassTex;
      const shaftTex = baseTex.clone();
      shaftTex.needsUpdate = true;
      shaftTex.repeat.set(
        Math.max(1, Math.round(shaftW / 4.5)),
        Math.max(1, Math.round(shaftHeight / 12.0)),
      );
      localTextures.push(shaftTex);

      const shaftMat = new THREE.MeshStandardMaterial({
        map: shaftTex,
        color: isIndustrialIsland
          ? 0xb4bcc6
          : isMasonryIsland
            ? 0xc4bcb0
            : def.id === 'victory-island'
              ? 0xd6cfc2
              : 0xc2d0de,
        roughness: isIndustrialIsland ? 0.68 : isMasonryIsland ? 0.82 : 0.28,
        metalness: isIndustrialIsland ? 0.32 : isMasonryIsland ? 0.06 : 0.42,
      });
      localMats.push(shaftMat);

      const shaft = new THREE.Mesh(unitBoxGeo, shaftMat);
      shaft.scale.set(shaftW, shaftHeight, shaftD);
      shaft.position.y = -def.size[1] * 0.5 - shaftHeight * 0.5;
      container.add(shaft);

      // Concrete upper cornice band & corner pilasters for structural depth
      const collar = new THREE.Mesh(unitBoxGeo, mats.rooftopCrownMat);
      collar.scale.set(shaftW + 0.45, 0.55, shaftD + 0.45);
      collar.position.y = -def.size[1] * 0.5 - 0.28;
      container.add(collar);

      const pilasterMat = isIndustrialIsland ? mats.factoryBlock : mats.rooftopConcreteMat;
      const pilasterGeo = trackGeo(new THREE.BoxGeometry(0.55, shaftHeight, 0.55));
      const px = shaftW * 0.5 - 0.14;
      const pz = shaftD * 0.5 - 0.14;
      const pilasterOffsets: [number, number][] = [
        [-px, -pz],
        [px, -pz],
        [-px, pz],
        [px, pz],
      ];
      pilasterOffsets.forEach(([ox, oz]) => {
        const p = new THREE.Mesh(pilasterGeo, pilasterMat);
        p.position.set(ox, -def.size[1] * 0.5 - shaftHeight * 0.5, oz);
        container.add(p);
      });

      // Street-level stone podium base grounding the island tower on the avenue
      const podiumH = Math.min(3.4, shaftHeight * 0.35);
      const podium = new THREE.Mesh(unitBoxGeo, mats.rooftopCrownMat);
      podium.scale.set(shaftW + 0.85, podiumH, shaftD + 0.85);
      podium.position.y = -def.size[1] * 0.5 - shaftHeight + podiumH * 0.5;
      container.add(podium);
    }

    if (def.kind === 'bounce') {
      const padCapGeo = trackGeo(new THREE.CylinderGeometry(1.1, 1.3, 0.22, 12));
      const cap = new THREE.Mesh(padCapGeo, mats.blueBlock);
      cap.position.y = def.size[1] * 0.5 + 0.11;
      container.add(cap);
    }

    group.add(container);

    const isBrokenBridgeSlot = def.id.startsWith('s4-bridge-slot-');
    if (isBrokenBridgeSlot) {
      topMesh.visible = false;
    }

    platforms.push({
      def,
      mesh: container,
      mainBoxMesh: topMesh,
      trimMesh,
      basePos: new THREE.Vector3(...def.position),
      currentPos: new THREE.Vector3(...def.position),
      prevPos: new THREE.Vector3(...def.position),
      halfSize: new THREE.Vector3(def.size[0] * 0.5, def.size[1] * 0.5, def.size[2] * 0.5),
      isSolid: !isBrokenBridgeSlot,
      disappearState: 'solid',
    });
  }

  // Start Island Rooftop Props & Signs
  addRooftopAcUnit(-7.1, 0.8, 6.8);
  addRooftopAcUnit(7.1, 0.8, 6.8);
  addLowPolyTree(group, 7.0, 0.8, -6.5, false, true);
  addLowPolyTree(group, -7.2, 0.8, -6.5, false, true);

  addSignBoard(5.8, 0.8, 1.5, 'AI 파워 장애물 달리기', '노란 발판에서 점프를 연습해 보세요!', 5.2, 2.2, '#1e3a8a');

  // Fog Forest rooftop garden flanking planters on city pillars
  const forestTreeFlanks: [number, number][] = [
    [-4.2, -26.5],
    [4.2, -26.5],
    [-4.8, -34.0],
    [4.8, -39.0],
    [-4.8, -44.5],
    [4.8, -50.0],
    [-4.8, -56.0],
    [4.8, -62.0],
  ];
  const planterColumnHeight = 0.5 - CITY_GROUND_Y;
  const miniPillarGeo = trackGeo(new THREE.BoxGeometry(2.0, planterColumnHeight, 2.0));
  const miniCapGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.4, 2.4));
  forestTreeFlanks.forEach(([fx, fz]) => {
    const pillar = new THREE.Mesh(miniPillarGeo, mats.rooftopCrownMat);
    pillar.position.set(fx, CITY_GROUND_Y + planterColumnHeight * 0.5, fz);
    group.add(pillar);

    const cap = new THREE.Mesh(miniCapGeo, mats.rooftopConcreteMat);
    cap.position.set(fx, 0.3, fz);
    group.add(cap);

    addLowPolyTree(group, fx, 0.5, fz, true, false);
  });

  addSignBoard(3.8, 0.7, -27.5, '안개 숲 입구', 'AI 눈 도구를 꼭 챙겨요!', 4.0, 1.85, '#0f766e');
  addSignBoard(3.8, 0.9, -75.5, '조용한 공장', '소리가 없어요! AI 귀 도구를 챙겨요!', 4.6, 1.95, '#334155');
  addSignBoard(-3.6, 1.7, -135.5, '경사로 도시', '점프 꺼짐! AI 길잡이를 챙겨요!', 4.6, 1.95, '#0369a1');
  addSignBoard(0, 2.7, -140.2, '계단 막힘!', '휠체어는 갈 수 없어요!', 4.2, 1.8, '#991b1b');
  addSignBoard(0, 5.4, -165.4, '계단 막힘!', '엘리베이터나 경사로를 찾아요!', 4.6, 1.85, '#991b1b');
  addSignBoard(4.2, 7.6, -206.5, '로봇팔 다리 놓기', '조종대 앞 [F]키로 블록 3개를 옮겨요!', 5.0, 2.0, '#1e3a8a');
  addSignBoard(0, 7.6, -229.0, '스테이지 5 · 하늘 계단', '점프 켜짐! 마지막 우승 섬까지 올라가요!', 4.8, 1.95, '#1e3a8a');

  // 2. '스테이지 1' Portal on Start Island
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0.8, -7.2);

  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.75, 4.4, 0.75));
  const pillarL = new THREE.Mesh(pillarGeo, mats.portalFrameBlue);
  pillarL.position.set(-2.1, 2.2, 0);
  pillarL.castShadow = true;
  const pillarR = new THREE.Mesh(pillarGeo, mats.portalFrameBlue);
  pillarR.position.set(2.1, 2.2, 0);
  pillarR.castShadow = true;

  const topBeamGeo = trackGeo(new THREE.BoxGeometry(5.2, 0.85, 0.9));
  const topBeam = new THREE.Mesh(topBeamGeo, mats.portalFrameYellow);
  topBeam.position.set(0, 4.6, 0);
  topBeam.castShadow = true;

  const portalSignTex = createSignTexture(
    '스테이지 1 · 안개 숲',
    '포털로 들어가요!',
    '#1d4ed8',
    '#facc15',
    maxAnisotropy,
  );
  localTextures.push(portalSignTex);
  const portalSignMat = new THREE.MeshBasicMaterial({ map: portalSignTex });
  localMats.push(portalSignMat);
  const portalSignGeo = trackGeo(new THREE.BoxGeometry(4.8, 1.85, 0.25));
  const portalSign = new THREE.Mesh(portalSignGeo, [
    mats.portalFrameBlue,
    mats.portalFrameBlue,
    mats.portalFrameBlue,
    mats.portalFrameBlue,
    portalSignMat,
    portalSignMat,
  ]);
  portalSign.position.set(0, 6.0, 0);
  portalGroup.add(portalSign);

  const ringGeo = trackGeo(new THREE.TorusGeometry(1.75, 0.18, 10, 24));
  const ringMesh = new THREE.Mesh(ringGeo, mats.portalFrameYellow);
  ringMesh.position.set(0, 2.25, 0);

  const vortexGeo = trackGeo(new THREE.CircleGeometry(1.65, 24));
  const vortexMesh = new THREE.Mesh(vortexGeo, mats.portalVortexMat);
  vortexMesh.position.set(0, 2.25, 0);

  const portalStepGeo = trackGeo(new THREE.BoxGeometry(4.8, 0.2, 2.0));
  const portalStep = new THREE.Mesh(portalStepGeo, mats.yellowBlock);
  portalStep.position.set(0, 0.1, 0);

  portalGroup.add(pillarL, pillarR, topBeam, ringMesh, vortexMesh, portalStep);
  group.add(portalGroup);

  const portal: PortalZone = {
    position: new THREE.Vector3(0, 2.8, -7.2),
    halfExtents: new THREE.Vector3(1.85, 2.2, 1.0),
    targetSpawn: new THREE.Vector3(0, 1.0, -24.0),
    targetCheckpointIndex: 1,
    ringMesh,
    vortexMesh,
  };

  // 3. 'AI 눈' 도구 Pickup (Stage 1 Entrance)
  const aiPickupGroup = new THREE.Group();
  const aiPickupPos = new THREE.Vector3(0, 1.65, -28.2);
  aiPickupGroup.position.copy(aiPickupPos);

  const pickupRingGeo = trackGeo(new THREE.TorusGeometry(0.95, 0.1, 8, 22));
  const pickupRing = new THREE.Mesh(pickupRingGeo, mats.portalFrameYellow);
  aiPickupGroup.add(pickupRing);

  const camCoreGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.5, 0.56));
  const camCore = new THREE.Mesh(camCoreGeo, mats.portalFrameBlue);
  aiPickupGroup.add(camCore);

  const camLensRingGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 14));
  camLensRingGeo.rotateX(Math.PI / 2);
  const camLensRing = new THREE.Mesh(camLensRingGeo, mats.whiteBlock);
  camLensRing.position.set(0, 0, 0.3);
  aiPickupGroup.add(camLensRing);

  const camLensGlassGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 14));
  camLensGlassGeo.rotateX(Math.PI / 2);
  const camLensGlass = new THREE.Mesh(camLensGlassGeo, mats.aiLensMat);
  camLensGlass.position.set(0, 0, 0.31);
  aiPickupGroup.add(camLensGlass);

  group.add(aiPickupGroup);

  const aiEyePickup: AiPartPickup = {
    group: aiPickupGroup,
    position: aiPickupPos,
    collected: false,
  };

  // 4. 'AI 귀' 도구 Pickup (Stage 2 Quiet Factory Entrance)
  const aiEarPickupGroup = new THREE.Group();
  const aiEarPickupPos = new THREE.Vector3(0, 1.85, -76.5);
  aiEarPickupGroup.position.copy(aiEarPickupPos);

  const earPickupRing = new THREE.Mesh(pickupRingGeo, mats.portalFrameYellow);
  aiEarPickupGroup.add(earPickupRing);

  const earArcGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.08, 8, 16, Math.PI));
  const earArc = new THREE.Mesh(earArcGeo, mats.portalFrameBlue);
  earArc.position.set(0, 0.08, 0);
  aiEarPickupGroup.add(earArc);

  const earPadGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12));
  earPadGeo.rotateZ(Math.PI / 2);
  const earPadL = new THREE.Mesh(earPadGeo, mats.aiLensMat);
  earPadL.position.set(-0.36, -0.02, 0);
  const earPadR = new THREE.Mesh(earPadGeo, mats.aiLensMat);
  earPadR.position.set(0.36, -0.02, 0);
  aiEarPickupGroup.add(earPadL, earPadR);

  group.add(aiEarPickupGroup);

  const aiEarPickup: AiPartPickup = {
    group: aiEarPickupGroup,
    position: aiEarPickupPos,
    collected: false,
  };

  // 4b. 'AI 길잡이' 도구 Pickup (Stage 3 Ramp City Entrance)
  const aiGuidePickupGroup = new THREE.Group();
  const aiGuidePickupPos = new THREE.Vector3(0, 2.55, -135.5);
  aiGuidePickupGroup.position.copy(aiGuidePickupPos);

  const guidePickupRing = new THREE.Mesh(pickupRingGeo, mats.portalFrameYellow);
  aiGuidePickupGroup.add(guidePickupRing);

  const guideDiscGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16));
  guideDiscGeo.rotateX(Math.PI / 2);
  const guideDisc = new THREE.Mesh(guideDiscGeo, mats.portalFrameBlue);
  aiGuidePickupGroup.add(guideDisc);

  const guidePointerGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.55, 4));
  const guidePointer = new THREE.Mesh(guidePointerGeo, mats.aiLensMat);
  guidePointer.position.set(0, 0.05, 0.12);
  aiGuidePickupGroup.add(guidePointer);

  group.add(aiGuidePickupGroup);

  const aiGuidePickup: AiPartPickup = {
    group: aiGuidePickupGroup,
    position: aiGuidePickupPos,
    collected: false,
  };

  // 4c. Glowing Arrow Path for Stage 3 (Revealed when AI 길잡이 is picked up)
  const guideArrowGroup = new THREE.Group();
  guideArrowGroup.visible = false;
  group.add(guideArrowGroup);

  const guideWaveMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.0,
      roughness: 0.25,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    localMats.push(m);
    guideWaveMats.push(m);
  }

  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(0, 0.42);
  chevronShape.lineTo(0.46, -0.18);
  chevronShape.lineTo(0.26, -0.34);
  chevronShape.lineTo(0, 0.02);
  chevronShape.lineTo(-0.26, -0.34);
  chevronShape.lineTo(-0.46, -0.18);
  chevronShape.closePath();

  const chevronGeo = trackGeo(
    new THREE.ExtrudeGeometry(chevronShape, { depth: 0.08, bevelEnabled: false }),
  );
  chevronGeo.rotateX(-Math.PI / 2);

  const rampSlopeAngle = Math.atan2(4.1 - 1.7, 18.0);
  const guideWaypoints: {
    pos: [number, number, number];
    yaw: number;
    pitch?: number;
  }[] = [
    // Turn right from Stage 3 entrance onto Ramp 1
    { pos: [2.4, 1.76, -135.2], yaw: -Math.PI / 2 },
    { pos: [5.4, 1.76, -135.2], yaw: -Math.PI / 2 },
    { pos: [6.8, 1.76, -136.6], yaw: 0 },
    // Up Ramp 1
    { pos: [6.8, 2.08, -139.8], yaw: 0, pitch: rampSlopeAngle },
    { pos: [6.8, 2.52, -143.1], yaw: 0, pitch: rampSlopeAngle },
    { pos: [6.8, 2.96, -146.5], yaw: 0, pitch: rampSlopeAngle },
    { pos: [6.8, 3.4, -149.8], yaw: 0, pitch: rampSlopeAngle },
    { pos: [6.8, 3.84, -153.2], yaw: 0, pitch: rampSlopeAngle },
    // Across Mid Plaza turning left to Elevator
    { pos: [5.2, 4.16, -158.6], yaw: Math.PI / 2 },
    { pos: [1.6, 4.16, -158.6], yaw: Math.PI / 2 },
    { pos: [-2.2, 4.16, -158.6], yaw: Math.PI / 2 },
    { pos: [-5.5, 4.16, -160.2], yaw: 0 },
    { pos: [-5.5, 4.16, -164.6], yaw: 0 },
    // Exit Elevator onto Upper Plaza & Stage 3 exit bridge
    { pos: [-5.5, 7.66, -175.6], yaw: 0 },
    { pos: [-5.5, 7.66, -180.5], yaw: -Math.PI / 2 },
    { pos: [-2.4, 7.66, -183.0], yaw: -Math.PI / 2 },
    { pos: [0, 7.66, -186.5], yaw: 0 },
    { pos: [0, 7.66, -191.5], yaw: 0 },
    { pos: [0, 7.66, -196.2], yaw: 0 },
  ];

  guideWaypoints.forEach((wp, idx) => {
    const arrow = new THREE.Mesh(chevronGeo, guideWaveMats[idx % guideWaveMats.length]);
    arrow.position.set(...wp.pos);
    arrow.rotation.order = 'YXZ';
    arrow.rotation.y = wp.yaw;
    if (wp.pitch) arrow.rotation.x = wp.pitch;
    guideArrowGroup.add(arrow);
  });

  // 5. Moving Forest Obstacles (Stage 1)
  const logBodyGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 2.3, 10));
  logBodyGeo.rotateZ(Math.PI / 2);
  const logBandGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 10));
  logBandGeo.rotateZ(Math.PI / 2);
  const rockObsGeo = trackGeo(new THREE.DodecahedronGeometry(0.68, 0));
  const barrierBodyGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.85, 0.85));

  const forestObstacles: ForestObstacleRuntime[] = FOREST_OBSTACLE_DEFS.map((def) => {
    const obsGroup = new THREE.Group();
    obsGroup.position.set(def.basePos[0], def.basePos[1], def.basePos[2]);

    if (def.kind === 'log') {
      const log = new THREE.Mesh(logBodyGeo, mats.logBarkMat);
      log.castShadow = true;
      obsGroup.add(log);

      const bandL = new THREE.Mesh(logBandGeo, mats.yellowBlock);
      bandL.position.x = -0.65;
      const bandR = new THREE.Mesh(logBandGeo, mats.yellowBlock);
      bandR.position.x = 0.65;
      obsGroup.add(bandL, bandR);
    } else if (def.kind === 'rock') {
      const rock = new THREE.Mesh(rockObsGeo, mats.forestRockMat);
      rock.scale.set(1.05, 0.85, 1.0);
      rock.castShadow = true;
      obsGroup.add(rock);
    } else {
      const bar = new THREE.Mesh(barrierBodyGeo, mats.hazardMat);
      bar.castShadow = true;
      obsGroup.add(bar);
    }

    group.add(obsGroup);

    return {
      def,
      group: obsGroup,
      currentPos: new THREE.Vector3(...def.basePos),
      halfSize: new THREE.Vector3(def.size[0] * 0.5, def.size[1] * 0.5, def.size[2] * 0.5),
    };
  });

  // 6. Hydraulic Press Machines (Stage 2 Quiet Factory)
  const pressPillarGeo = trackGeo(new THREE.BoxGeometry(0.55, 4.4, 0.55));
  const pressBeamGeo = trackGeo(new THREE.BoxGeometry(5.2, 0.65, 1.4));
  const pressShaftGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 2.8, 10));
  const pressBeaconGeo = trackGeo(new THREE.SphereGeometry(0.45, 12, 10));

  const pressMachines: PressMachineRuntime[] = PRESS_DEFS.map((def) => {
    const pressGroup = new THREE.Group();
    pressGroup.position.set(def.position[0], def.position[1], def.position[2]);

    const pMetalMat = mats.factoryMetalMat.clone();
    pMetalMat.transparent = true;
    const pBeamMat = mats.portalFrameBlue.clone();
    pBeamMat.transparent = true;
    const pHeadMat = mats.pressHeadMat.clone();
    pHeadMat.transparent = true;

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
    });
    localMats.push(pMetalMat, pBeamMat, pHeadMat, beaconMat);
    const fadeMaterials = [pMetalMat, pBeamMat, pHeadMat, beaconMat];

    const leftPillar = new THREE.Mesh(pressPillarGeo, pMetalMat);
    leftPillar.position.set(-2.35, 2.2, 0);
    leftPillar.castShadow = true;
    const rightPillar = new THREE.Mesh(pressPillarGeo, pMetalMat);
    rightPillar.position.set(2.35, 2.2, 0);
    rightPillar.castShadow = true;
    const topBeam = new THREE.Mesh(pressBeamGeo, pBeamMat);
    topBeam.position.set(0, 4.3, 0);
    topBeam.castShadow = true;
    pressGroup.add(leftPillar, rightPillar, topBeam);

    const beaconMesh = new THREE.Mesh(pressBeaconGeo, beaconMat);
    beaconMesh.position.set(0, 5.0, 0);
    pressGroup.add(beaconMesh);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.8, 0);

    const headGeo = trackGeo(new THREE.BoxGeometry(3.9, 1.1, def.depth));
    const headMesh = new THREE.Mesh(headGeo, pHeadMat);
    headMesh.position.set(0, 0.55, 0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    const shaft = new THREE.Mesh(pressShaftGeo, pMetalMat);
    shaft.position.set(0, 2.1, 0);
    headGroup.add(shaft);

    pressGroup.add(headGroup);
    group.add(pressGroup);

    return {
      def,
      group: pressGroup,
      headGroup,
      beaconMesh,
      beaconMat,
      fadeMaterials,
      headY: 2.8,
      phase: 'safe',
    };
  });

  // 7. Checkpoints
  const cpPadGeo = trackGeo(new THREE.CylinderGeometry(1.25, 1.4, 0.18, 16));
  const cpPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8));
  const cpFlagGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.08));

  const checkpoints: CheckpointRuntime[] = CHECKPOINT_DEFS.map((def, idx) => {
    const cpGroup = new THREE.Group();
    cpGroup.position.set(def.position[0], def.position[1], def.position[2]);

    const isStart = idx === 0;
    const padMat = (isStart ? mats.checkpointActiveMat : mats.checkpointIdleMat).clone();
    localMats.push(padMat);

    const padMesh = new THREE.Mesh(cpPadGeo, padMat);
    padMesh.position.y = 0.09;
    padMesh.receiveShadow = true;
    cpGroup.add(padMesh);

    const pole = new THREE.Mesh(cpPoleGeo, mats.whiteBlock);
    pole.position.set(1.35, 1.2, 0);
    pole.castShadow = true;
    cpGroup.add(pole);

    const flagMat = (isStart ? mats.checkpointActiveMat : mats.yellowBlock).clone();
    localMats.push(flagMat);
    const flagMesh = new THREE.Mesh(cpFlagGeo, flagMat);
    flagMesh.position.set(1.85, 2.05, 0);
    cpGroup.add(flagMesh);

    group.add(cpGroup);

    return {
      def,
      group: cpGroup,
      padMesh,
      flagMesh,
      activated: isStart,
    };
  });

  // 8. Collectible Coins
  const coinDiscGeo = trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.14, 14));
  coinDiscGeo.rotateX(Math.PI / 2);
  const coinInnerGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.18));

  const coins: CoinRuntime[] = COIN_DEFS.map((def) => {
    const coinGroup = new THREE.Group();
    coinGroup.position.set(def.position[0], def.position[1], def.position[2]);

    const disc = new THREE.Mesh(coinDiscGeo, mats.coinMat);
    disc.castShadow = true;
    const inner = new THREE.Mesh(coinInnerGeo, mats.coinRimMat);
    coinGroup.add(disc, inner);
    group.add(coinGroup);

    return {
      def,
      mesh: coinGroup,
      baseY: def.position[1],
      collected: false,
    };
  });

  // 9. Rotating Sweeper Hazards (Stage 3)
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.65, 0.9, 12));
  const spinners: SpinnerRuntime[] = SPINNER_DEFS.map((def) => {
    const spinGroup = new THREE.Group();
    spinGroup.position.set(def.pivot[0], def.pivot[1], def.pivot[2]);

    const hub = new THREE.Mesh(hubGeo, mats.portalFrameBlue);
    hub.castShadow = true;
    spinGroup.add(hub);

    const barGeo = trackGeo(new THREE.CylinderGeometry(def.radius, def.radius, def.length, 10));
    barGeo.rotateZ(Math.PI / 2);
    const bar = new THREE.Mesh(barGeo, mats.hazardMat);
    bar.castShadow = true;
    spinGroup.add(bar);

    group.add(spinGroup);

    return {
      def,
      group: spinGroup,
      angle: 0,
    };
  });

  // 9b. Stage 4: 4-Axis Crane Robot Arm, Supply Blocks & Broken Bridge Slots
  const craneDeckSafetyGeo = trackGeo(new THREE.BoxGeometry(4.6, 0.9, 0.35));
  const craneDeckSafety = new THREE.Mesh(craneDeckSafetyGeo, mats.hazardMat);
  craneDeckSafety.position.set(-5.5, 8.05, -216.0);
  group.add(craneDeckSafety);

  const craneBaseGroup = new THREE.Group();
  craneBaseGroup.position.set(-5.2, 7.6, -214.5);
  group.add(craneBaseGroup);

  const basePlinthGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.35, 0.45, 16));
  const basePlinth = new THREE.Mesh(basePlinthGeo, mats.factoryMetalMat);
  basePlinth.position.y = 0.225;
  basePlinth.castShadow = true;
  craneBaseGroup.add(basePlinth);

  const pedestalGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.78, 1.1, 14));
  const pedestal = new THREE.Mesh(pedestalGeo, mats.portalFrameBlue);
  pedestal.position.y = 0.95;
  pedestal.castShadow = true;
  craneBaseGroup.add(pedestal);

  // Axis 1: Base Yaw
  const yawGroup = new THREE.Group();
  yawGroup.position.set(0, 1.5, 0);
  craneBaseGroup.add(yawGroup);

  const turretGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.72, 1.15));
  const turret = new THREE.Mesh(turretGeo, mats.yellowBlock);
  turret.castShadow = true;
  yawGroup.add(turret);

  // Axis 2: Shoulder (upper arm length L1 = 4.6 along +X)
  const shoulderGroup = new THREE.Group();
  shoulderGroup.position.set(0, 0, 0);
  yawGroup.add(shoulderGroup);

  const jointKnobGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 12));
  jointKnobGeo.rotateX(Math.PI / 2);
  const shoulderKnob = new THREE.Mesh(jointKnobGeo, mats.hazardMat);
  shoulderGroup.add(shoulderKnob);

  const L1 = 4.6;
  const upperArmGeo = trackGeo(new THREE.BoxGeometry(L1, 0.48, 0.48));
  const upperArm = new THREE.Mesh(upperArmGeo, mats.portalFrameBlue);
  upperArm.position.set(L1 * 0.5, 0, 0);
  upperArm.castShadow = true;
  shoulderGroup.add(upperArm);

  // Axis 3: Elbow (forearm length L2 = 4.6 along +X)
  const elbowGroup = new THREE.Group();
  elbowGroup.position.set(L1, 0, 0);
  shoulderGroup.add(elbowGroup);

  const elbowKnob = new THREE.Mesh(jointKnobGeo, mats.portalFrameYellow);
  elbowKnob.scale.setScalar(0.86);
  elbowGroup.add(elbowKnob);

  const L2 = 4.6;
  const foreArmGeo = trackGeo(new THREE.BoxGeometry(L2, 0.38, 0.38));
  const foreArm = new THREE.Mesh(foreArmGeo, mats.yellowBlock);
  foreArm.position.set(L2 * 0.5, 0, 0);
  foreArm.castShadow = true;
  elbowGroup.add(foreArm);

  // Wrist auto-leveled vertically; Axis 4: Gripper Claws
  const wristGroup = new THREE.Group();
  wristGroup.position.set(L2, 0, 0);
  elbowGroup.add(wristGroup);

  const wristMountGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.42, 12));
  const wristMount = new THREE.Mesh(wristMountGeo, mats.factoryMetalMat);
  wristMount.position.set(0, -0.21, 0);
  wristGroup.add(wristMount);

  const wristBarGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.2, 0.42));
  const wristBar = new THREE.Mesh(wristBarGeo, mats.portalFrameBlue);
  wristBar.position.set(0, -0.45, 0);
  wristGroup.add(wristBar);

  const clawFingerGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.65, 0.36));
  const clawLeft = new THREE.Mesh(clawFingerGeo, mats.hazardMat);
  clawLeft.position.set(-0.46, -0.82, 0);
  clawLeft.castShadow = true;
  const clawRight = new THREE.Mesh(clawFingerGeo, mats.hazardMat);
  clawRight.position.set(0.46, -0.82, 0);
  clawRight.castShadow = true;
  wristGroup.add(clawLeft, clawRight);

  const gripperTip = new THREE.Object3D();
  gripperTip.position.set(0, -1.05, 0);
  wristGroup.add(gripperTip);

  // Ground Target Projection Ring beneath gripperTip
  const dropIndicatorGeo = trackGeo(new THREE.RingGeometry(0.55, 0.85, 24));
  dropIndicatorGeo.rotateX(-Math.PI / 2);
  const dropIndicatorMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  localMats.push(dropIndicatorMat);
  const dropIndicator = new THREE.Mesh(dropIndicatorGeo, dropIndicatorMat);
  dropIndicator.position.set(0, 7.66, -211.3);
  group.add(dropIndicator);

  // Operator Console Pad on stage4-island
  const consolePadPos = new THREE.Vector3(-3.2, 7.6, -206.8);
  const consoleGroup = new THREE.Group();
  consoleGroup.position.copy(consolePadPos);

  const consoleGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  localMats.push(consoleGlowMat);

  const consoleFloorGeo = trackGeo(new THREE.CylinderGeometry(1.35, 1.45, 0.14, 18));
  const consoleFloor = new THREE.Mesh(consoleFloorGeo, consoleGlowMat);
  consoleFloor.position.y = 0.07;
  consoleGroup.add(consoleFloor);

  const consoleDeskGeo = trackGeo(new THREE.BoxGeometry(1.1, 1.05, 0.65));
  const consoleDesk = new THREE.Mesh(consoleDeskGeo, mats.portalFrameBlue);
  consoleDesk.position.set(0, 0.55, -0.95);
  consoleDesk.castShadow = true;
  consoleGroup.add(consoleDesk);

  const consoleScreenGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.45, 0.12));
  const consoleScreen = new THREE.Mesh(consoleScreenGeo, mats.portalFrameYellow);
  consoleScreen.position.set(0, 1.15, -0.95);
  consoleScreen.rotation.x = -0.35;
  consoleGroup.add(consoleScreen);
  group.add(consoleGroup);

  // 3 Bridge Slot Outlines (glowing wireframe frames where blocks go)
  const slotCenters = [
    new THREE.Vector3(0, 7.2, -211.3),
    new THREE.Vector3(0, 7.2, -214.9),
    new THREE.Vector3(0, 7.2, -218.5),
  ];
  const slotFrameGeo = trackGeo(new THREE.BoxGeometry(4.2, 0.8, 3.4));
  const slotWireMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    wireframe: true,
    transparent: true,
    opacity: 0.78,
  });
  localMats.push(slotWireMat);

  const slotOutlines = slotCenters.map((center) => {
    const m = new THREE.Mesh(slotFrameGeo, slotWireMat);
    m.position.copy(center);
    group.add(m);
    return m;
  });

  // 3 Supply Blocks on stage4-island & s4-crane-deck
  const supplyPositions = [
    new THREE.Vector3(-4.4, 8.0, -208.4),
    new THREE.Vector3(-1.5, 8.0, -209.1),
    new THREE.Vector3(-6.8, 8.0, -209.6),
  ];
  const blockCoreGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.8, 2.0));
  const blockStudGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10));

  const craneBlocks: CraneBlockRuntime[] = supplyPositions.map((sPos, idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.copy(sPos);

    const core = new THREE.Mesh(
      blockCoreGeo,
      idx % 2 === 0 ? mats.yellowGridBlock : mats.blueGridBlock,
    );
    core.castShadow = true;
    core.receiveShadow = true;
    bGroup.add(core);

    const studOffsets: [number, number][] = [
      [-0.55, -0.45],
      [0.55, -0.45],
      [-0.55, 0.45],
      [0.55, 0.45],
    ];
    studOffsets.forEach(([sx, sz]) => {
      const stud = new THREE.Mesh(
        blockStudGeo,
        idx % 2 === 0 ? mats.portalFrameBlue : mats.portalFrameYellow,
      );
      stud.position.set(sx, 0.47, sz);
      bGroup.add(stud);
    });

    group.add(bGroup);
    return {
      index: idx,
      mesh: bGroup,
      supplyPos: sPos.clone(),
      slotIndex: -1,
      currentPos: sPos.clone(),
    };
  });

  const initialYaw = -0.9;
  const initialShoulder = 0.92;
  const initialElbow = -1.65;
  yawGroup.rotation.y = initialYaw;
  shoulderGroup.rotation.z = initialShoulder;
  elbowGroup.rotation.z = initialElbow;
  wristGroup.rotation.z = -(initialShoulder + initialElbow);

  const craneArm: CraneArmRuntime = {
    baseGroup: craneBaseGroup,
    yawGroup,
    shoulderGroup,
    elbowGroup,
    wristGroup,
    gripperTip,
    clawLeft,
    clawRight,
    dropIndicator,
    consolePadPos,
    consoleGlowMat,
    baseYaw: initialYaw,
    shoulderAngle: initialShoulder,
    elbowAngle: initialElbow,
    gripperOpen: true,
    clawGap: 0.46,
    blocks: craneBlocks,
    slotCenters,
    slotOutlines,
    slotFilled: [false, false, false],
  };

  // 10. Victory Trophy & Finish Banner on Victory Island
  const victoryGroup = new THREE.Group();
  victoryGroup.position.set(0, 13.5, -282.5);

  const trophyPedestalGeo = trackGeo(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 16));
  const trophyPedestal = new THREE.Mesh(trophyPedestalGeo, mats.portalFrameBlue);
  trophyPedestal.position.y = 0.25;
  trophyPedestal.receiveShadow = true;
  victoryGroup.add(trophyPedestal);

  const trophyStarGeo = trackGeo(new THREE.OctahedronGeometry(1.1, 0));
  const trophyStar = new THREE.Mesh(trophyStarGeo, mats.coinMat);
  trophyStar.position.y = 2.0;
  trophyStar.name = 'victory-star';
  victoryGroup.add(trophyStar);

  const trophyRingGeo = trackGeo(new THREE.TorusGeometry(1.5, 0.12, 8, 24));
  const trophyRing = new THREE.Mesh(trophyRingGeo, mats.portalFrameYellow);
  trophyRing.position.y = 2.0;
  victoryGroup.add(trophyRing);

  const cornerPostGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 3.2, 8));
  const cornerCapGeo = trackGeo(new THREE.SphereGeometry(0.48, 10, 8));
  const corners = [
    [-5.2, -5.2],
    [5.2, -5.2],
    [-5.2, 5.2],
    [5.2, 5.2],
  ];
  corners.forEach(([cx, cz]) => {
    const p = new THREE.Mesh(cornerPostGeo, mats.blueBlock);
    p.position.set(cx, 1.6, cz);
    p.castShadow = true;
    const c = new THREE.Mesh(cornerCapGeo, mats.coinMat);
    c.position.set(cx, 3.35, cz);
    victoryGroup.add(p, c);
  });

  group.add(victoryGroup);

  // 10b. 3D Finish Line Arch & Tape on Victory Island entrance (z = -277.2)
  const finishLineZ = -277.2;
  const finishArchGroup = new THREE.Group();
  finishArchGroup.position.set(0, 13.5, finishLineZ);

  const finishPillarGeo = trackGeo(new THREE.BoxGeometry(0.55, 4.4, 0.55));
  const finishPillarL = new THREE.Mesh(finishPillarGeo, mats.portalFrameBlue);
  finishPillarL.position.set(-3.1, 2.2, 0);
  finishPillarL.castShadow = true;
  const finishPillarR = new THREE.Mesh(finishPillarGeo, mats.portalFrameBlue);
  finishPillarR.position.set(3.1, 2.2, 0);
  finishPillarR.castShadow = true;

  const finishBannerTex = createSignTexture(
    '결승선 · FINISH',
    '통과하면 폭죽이 터져요!',
    '#1e3a8a',
    '#facc15',
    maxAnisotropy,
  );
  localTextures.push(finishBannerTex);
  const finishBannerMat = new THREE.MeshBasicMaterial({ map: finishBannerTex });
  localMats.push(finishBannerMat);

  const finishBannerGeo = trackGeo(new THREE.BoxGeometry(6.8, 1.5, 0.36));
  const finishBanner = new THREE.Mesh(finishBannerGeo, [
    mats.portalFrameYellow,
    mats.portalFrameYellow,
    mats.portalFrameYellow,
    mats.portalFrameYellow,
    finishBannerMat,
    finishBannerMat,
  ]);
  finishBanner.position.set(0, 4.65, 0);
  finishBanner.castShadow = true;

  // Checkered floor line (8 alternating white/blue tiles across the finish line)
  const tileGeo = trackGeo(new THREE.BoxGeometry(0.7, 0.08, 0.7));
  for (let i = 0; i < 8; i++) {
    const tile = new THREE.Mesh(tileGeo, i % 2 === 0 ? mats.whiteBlock : mats.portalFrameBlue);
    tile.position.set(-2.45 + i * 0.7, 0.04, 0);
    finishArchGroup.add(tile);
  }

  // Ribbons / Finish Tape at chest height (disappears when crossed)
  const finishTapeGeo = trackGeo(new THREE.BoxGeometry(5.6, 0.24, 0.08));
  const finishTape = new THREE.Mesh(finishTapeGeo, mats.hazardMat);
  finishTape.position.set(0, 1.15, 0);

  finishArchGroup.add(finishPillarL, finishPillarR, finishBanner, finishTape);
  group.add(finishArchGroup);

  addSignBoard(0, 13.5, -287.7, '도착! 최고예요!', '결승선을 지나 폭죽을 터뜨려요!', 5.4, 2.3, '#1e3a8a');

  // 11. Urban City Streets & Grand Avenue Ground Plane (below respawn height)
  const cityGroundGeo = trackGeo(new THREE.PlaneGeometry(340, 520));
  cityGroundGeo.rotateX(-Math.PI / 2);
  const cityGround = new THREE.Mesh(cityGroundGeo, mats.cityBlockMat);
  cityGround.position.set(0, CITY_GROUND_Y, -155);
  group.add(cityGround);

  const avenueGeo = trackGeo(new THREE.PlaneGeometry(24, 500));
  avenueGeo.rotateX(-Math.PI / 2);
  const avenueMesh = new THREE.Mesh(avenueGeo, mats.cityRoadMat);
  avenueMesh.position.set(0, CITY_GROUND_Y + 0.04, -155);
  group.add(avenueMesh);

  // 12. Instanced Multi-Part Natural Urban Skyline (Glass + Masonry + Podium + Setbacks + Rooftop HVAC)
  interface BuildingSpec {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    podiumH: number;
    style: 'glass' | 'masonry';
    hasSetback: boolean;
    setbackW: number;
    setbackD: number;
    setbackH: number;
    crownW: number;
    crownD: number;
    crownH: number;
    crownOffX: number;
    crownOffZ: number;
    hasSpire: boolean;
    spireH: number;
    colorHex: number;
  }

  const buildingSpecs: BuildingSpec[] = [];
  // Natural architectural palettes (muted glass tones + warm limestone/brick/concrete)
  const glassPalette = [0xd6e1eb, 0xc2d0de, 0xb2c2d2, 0xd4cfc7, 0xc1ceca, 0xa8b5c2];
  const masonryPalette = [
    0xcbc0b2, // warm limestone
    0xb78f7d, // muted terracotta brick
    0xa67867, // weathered red-brown brick
    0xbcb6aa, // warm sandstone
    0x9ba3ac, // cool architectural concrete
    0x8b929b, // slate stone
    0xa9a194, // warm taupe
    0x949e95, // muted sage stucco
  ];

  let seed = 42;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const pushBuilding = (x: number, z: number, minH: number, maxH: number) => {
    const w = 8.2 + nextRand() * 6.2;
    const d = 8.2 + nextRand() * 6.2;
    const h = minH + nextRand() * (maxH - minH);
    const podiumH = 3.2 + nextRand() * 1.4;
    const style: 'glass' | 'masonry' =
      h > 27 ? (nextRand() > 0.28 ? 'glass' : 'masonry') : nextRand() > 0.62 ? 'glass' : 'masonry';
    const hasSetback = h > 21 && nextRand() > 0.45;
    const setbackScale = 0.64 + nextRand() * 0.14;
    const setbackW = w * setbackScale;
    const setbackD = d * setbackScale;
    const setbackH = hasSetback ? 4.5 + nextRand() * 7.5 : 0;

    const roofW = hasSetback ? setbackW : w;
    const roofD = hasSetback ? setbackD : d;
    const crownW = roofW * (0.34 + nextRand() * 0.22);
    const crownD = roofD * (0.34 + nextRand() * 0.22);
    const crownH = 1.3 + nextRand() * 1.9;
    const crownOffX = (nextRand() - 0.5) * (roofW - crownW) * 0.45;
    const crownOffZ = (nextRand() - 0.5) * (roofD - crownD) * 0.45;

    const palette = style === 'glass' ? glassPalette : masonryPalette;
    buildingSpecs.push({
      x,
      z,
      w,
      d,
      h,
      podiumH,
      style,
      hasSetback,
      setbackW,
      setbackD,
      setbackH,
      crownW,
      crownD,
      crownH,
      crownOffX,
      crownOffZ,
      hasSpire: style === 'glass' && h > 28 && nextRand() > 0.52,
      spireH: 4.0 + nextRand() * 5.5,
      colorHex: palette[Math.floor(nextRand() * palette.length)],
    });
  };

  // Left & Right city avenues flanking the parkour rooftop course
  for (let bz = 38; bz >= -336; bz -= 19) {
    const rows = [
      { side: -1, dist: 24.5, minH: 13, maxH: 26 },
      { side: 1, dist: 24.5, minH: 13, maxH: 26 },
      { side: -1, dist: 43.5, minH: 17, maxH: 36 },
      { side: 1, dist: 43.5, minH: 17, maxH: 36 },
      { side: -1, dist: 65.5, minH: 21, maxH: 45 },
      { side: 1, dist: 65.5, minH: 21, maxH: 45 },
    ];

    for (const r of rows) {
      if (nextRand() < 0.1) continue;
      const jitterX = (nextRand() - 0.5) * 3.8;
      const jitterZ = (nextRand() - 0.5) * 3.8;
      pushBuilding(r.side * r.dist + jitterX, bz + jitterZ, r.minH, r.maxH);
    }
  }

  // City skyline backdrop behind Start Island (+Z) and behind Victory Island (-Z)
  for (let bx = -58; bx <= 58; bx += 17) {
    for (const bz of [34, 54, -306, -326]) {
      pushBuilding(bx + (nextRand() - 0.5) * 2.8, bz + (nextRand() - 0.5) * 2.8, 17, 40);
    }
  }

  const glassMainSpecs = buildingSpecs.filter((b) => b.style === 'glass');
  const masonryMainSpecs = buildingSpecs.filter((b) => b.style === 'masonry');
  const glassSetbacks = glassMainSpecs.filter((b) => b.hasSetback);
  const masonrySetbacks = masonryMainSpecs.filter((b) => b.hasSetback);
  const spireSpecs = buildingSpecs.filter((b) => b.hasSpire);

  const createInstancedBoxWithSizeAttr = (
    mat: THREE.Material,
    items: { w: number; h: number; d: number }[],
    countOverride?: number,
  ): { mesh: THREE.InstancedMesh; sizeAttr: THREE.InstancedBufferAttribute } => {
    const count = Math.max(1, countOverride ?? items.length);
    const geo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const sizeArray = new Float32Array(count * 3);
    for (let i = 0; i < items.length; i++) {
      sizeArray[i * 3] = items[i].w;
      sizeArray[i * 3 + 1] = items[i].h;
      sizeArray[i * 3 + 2] = items[i].d;
    }
    const sizeAttr = new THREE.InstancedBufferAttribute(sizeArray, 3);
    geo.setAttribute('aBoxSize', sizeAttr);
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    return { mesh, sizeAttr };
  };

  const bColor = new THREE.Color();
  const crownColor = new THREE.Color();
  const podiumColor = new THREE.Color();
  const dummy = new THREE.Object3D();

  // Glass Main Towers + Glass Setback Upper Tiers
  const glassAll = [
    ...glassMainSpecs.map((b) => ({
      x: b.x,
      y: CITY_GROUND_Y + b.podiumH + (b.h - b.podiumH) * 0.5,
      z: b.z,
      w: b.w,
      h: Math.max(4, b.h - b.podiumH),
      d: b.d,
      colorHex: b.colorHex,
    })),
    ...glassSetbacks.map((b) => ({
      x: b.x,
      y: CITY_GROUND_Y + b.h + b.setbackH * 0.5,
      z: b.z,
      w: b.setbackW,
      h: b.setbackH,
      d: b.setbackD,
      colorHex: b.colorHex,
    })),
  ];
  const { mesh: glassInstanced } = createInstancedBoxWithSizeAttr(mats.skyscraperMat, glassAll);
  glassAll.forEach((item, i) => {
    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(item.w, item.h, item.d);
    dummy.updateMatrix();
    glassInstanced.setMatrixAt(i, dummy.matrix);
    glassInstanced.setColorAt(i, bColor.setHex(item.colorHex));
  });
  glassInstanced.instanceMatrix.needsUpdate = true;
  if (glassInstanced.instanceColor) glassInstanced.instanceColor.needsUpdate = true;
  glassInstanced.computeBoundingSphere();

  // Masonry / Stone / Brick Main Buildings + Masonry Setback Upper Tiers
  const masonryAll = [
    ...masonryMainSpecs.map((b) => ({
      x: b.x,
      y: CITY_GROUND_Y + b.podiumH + (b.h - b.podiumH) * 0.5,
      z: b.z,
      w: b.w,
      h: Math.max(4, b.h - b.podiumH),
      d: b.d,
      colorHex: b.colorHex,
    })),
    ...masonrySetbacks.map((b) => ({
      x: b.x,
      y: CITY_GROUND_Y + b.h + b.setbackH * 0.5,
      z: b.z,
      w: b.setbackW,
      h: b.setbackH,
      d: b.setbackD,
      colorHex: b.colorHex,
    })),
  ];
  const { mesh: masonryInstanced } = createInstancedBoxWithSizeAttr(
    mats.masonryTowerMat,
    masonryAll,
  );
  masonryAll.forEach((item, i) => {
    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(item.w, item.h, item.d);
    dummy.updateMatrix();
    masonryInstanced.setMatrixAt(i, dummy.matrix);
    masonryInstanced.setColorAt(i, bColor.setHex(item.colorHex));
  });
  masonryInstanced.instanceMatrix.needsUpdate = true;
  if (masonryInstanced.instanceColor) masonryInstanced.instanceColor.needsUpdate = true;
  masonryInstanced.computeBoundingSphere();

  // Ground-Floor Granite / Lobby Podium Plinths
  const podiumItems = buildingSpecs.map((b) => ({
    w: b.w + 0.75,
    h: b.podiumH,
    d: b.d + 0.75,
  }));
  const { mesh: podiumInstanced } = createInstancedBoxWithSizeAttr(mats.podiumMat, podiumItems);

  const bCount = buildingSpecs.length;
  const parapetInstanced = new THREE.InstancedMesh(unitBoxGeo, mats.rooftopConcreteMat, bCount);
  const crownInstanced = new THREE.InstancedMesh(unitBoxGeo, mats.rooftopCrownMat, bCount);
  const spireGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.14, 1, 6));
  const spireInstanced = new THREE.InstancedMesh(
    spireGeo,
    mats.spireSteelMat,
    Math.max(1, spireSpecs.length),
  );

  for (let i = 0; i < bCount; i++) {
    const b = buildingSpecs[i];
    // Street-level podium base
    dummy.position.set(b.x, CITY_GROUND_Y + b.podiumH * 0.5, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.w + 0.75, b.podiumH, b.d + 0.75);
    dummy.updateMatrix();
    podiumInstanced.setMatrixAt(i, dummy.matrix);
    podiumInstanced.setColorAt(
      i,
      podiumColor.setHex(b.style === 'glass' ? 0x94a3b8 : 0xb5aba0),
    );

    // Subtle concrete roof parapet ledge at the top of the main shaft
    const roofTopY = CITY_GROUND_Y + b.h + b.setbackH;
    const roofW = b.hasSetback ? b.setbackW : b.w;
    const roofD = b.hasSetback ? b.setbackD : b.d;
    dummy.position.set(b.x, roofTopY + 0.22, b.z);
    dummy.scale.set(roofW + 0.26, 0.44, roofD + 0.26);
    dummy.updateMatrix();
    parapetInstanced.setMatrixAt(i, dummy.matrix);

    // Offset mechanical penthouse / HVAC room on roof
    dummy.position.set(
      b.x + b.crownOffX,
      roofTopY + 0.44 + b.crownH * 0.5,
      b.z + b.crownOffZ,
    );
    dummy.scale.set(b.crownW, b.crownH, b.crownD);
    dummy.updateMatrix();
    crownInstanced.setMatrixAt(i, dummy.matrix);
    crownInstanced.setColorAt(i, crownColor.setHex(i % 2 === 0 ? 0x646c78 : 0x7b828c));
  }

  for (let i = 0; i < spireSpecs.length; i++) {
    const b = spireSpecs[i];
    const roofTopY = CITY_GROUND_Y + b.h + b.setbackH;
    dummy.position.set(
      b.x + b.crownOffX,
      roofTopY + 0.44 + b.crownH + b.spireH * 0.5,
      b.z + b.crownOffZ,
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, b.spireH, 1);
    dummy.updateMatrix();
    spireInstanced.setMatrixAt(i, dummy.matrix);
  }

  podiumInstanced.instanceMatrix.needsUpdate = true;
  if (podiumInstanced.instanceColor) podiumInstanced.instanceColor.needsUpdate = true;
  podiumInstanced.computeBoundingSphere();

  parapetInstanced.instanceMatrix.needsUpdate = true;
  parapetInstanced.computeBoundingSphere();

  crownInstanced.instanceMatrix.needsUpdate = true;
  if (crownInstanced.instanceColor) crownInstanced.instanceColor.needsUpdate = true;
  crownInstanced.computeBoundingSphere();

  spireInstanced.instanceMatrix.needsUpdate = true;
  spireInstanced.computeBoundingSphere();

  group.add(
    glassInstanced,
    masonryInstanced,
    podiumInstanced,
    parapetInstanced,
    crownInstanced,
    spireInstanced,
  );

  // 13. Instanced High-Altitude Urban Clouds
  const cloudCount = 38;
  const cloudGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
  const cloudInstanced = new THREE.InstancedMesh(cloudGeo, mats.cloudMat, cloudCount);
  cloudInstanced.frustumCulled = false;

  const cloudMeta: { basePos: THREE.Vector3; speed: number; scale: number }[] = [];

  for (let i = 0; i < cloudCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (22 + ((i * 19) % 58));
    const y = 24 + ((i * 5) % 14);
    const z = 24 - i * 9.5;
    const scale = 2.4 + (i % 4) * 1.1;
    const speed = 0.6 + (i % 5) * 0.25;

    const basePos = new THREE.Vector3(x, y, z);
    cloudMeta.push({ basePos, speed, scale });

    dummy.position.copy(basePos);
    dummy.scale.set(scale * 1.6, scale * 0.72, scale * 1.15);
    dummy.rotation.y = (i * 0.7) % Math.PI;
    dummy.updateMatrix();
    cloudInstanced.setMatrixAt(i, dummy.matrix);
  }
  cloudInstanced.instanceMatrix.needsUpdate = true;
  cloudInstanced.computeBoundingSphere();
  group.add(cloudInstanced);

  return {
    group,
    platforms,
    checkpoints,
    coins,
    spinners,
    forestObstacles,
    pressMachines,
    aiEyePickup,
    aiEarPickup,
    aiGuidePickup,
    guideArrowGroup,
    guideWaveMats,
    craneArm,
    portal,
    finishLineZ,
    finishTape,
    victoryCenter: new THREE.Vector3(0, 13.5, -282.5),
    victoryRadius: 2.3,
    cloudInstanced,
    cloudMeta,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
      localTextures.forEach((t) => t.dispose());
    },
  };
}
