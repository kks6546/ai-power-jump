import * as THREE from 'three';

export interface GameMaterials {
  blueBlock: THREE.MeshStandardMaterial;
  blueGridBlock: THREE.MeshStandardMaterial;
  yellowBlock: THREE.MeshStandardMaterial;
  yellowGridBlock: THREE.MeshStandardMaterial;
  whiteBlock: THREE.MeshStandardMaterial;
  skyBlock: THREE.MeshStandardMaterial;
  goldBlock: THREE.MeshStandardMaterial;
  forestBlock: THREE.MeshStandardMaterial;
  factoryBlock: THREE.MeshStandardMaterial;
  factoryMetalMat: THREE.MeshStandardMaterial;
  pressHeadMat: THREE.MeshStandardMaterial;
  logBarkMat: THREE.MeshStandardMaterial;
  forestRockMat: THREE.MeshStandardMaterial;
  aiLensMat: THREE.MeshStandardMaterial;
  islandRock: THREE.MeshStandardMaterial;
  grassTop: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  coinMat: THREE.MeshStandardMaterial;
  coinRimMat: THREE.MeshStandardMaterial;
  bouncePadMat: THREE.MeshStandardMaterial;
  checkpointIdleMat: THREE.MeshStandardMaterial;
  checkpointActiveMat: THREE.MeshStandardMaterial;
  portalFrameBlue: THREE.MeshStandardMaterial;
  portalFrameYellow: THREE.MeshStandardMaterial;
  portalVortexMat: THREE.MeshBasicMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  dropShadowMat: THREE.MeshBasicMaterial;
  treeTrunkMat: THREE.MeshStandardMaterial;
  treeLeafMat: THREE.MeshStandardMaterial;
  treeLeafTopMat: THREE.MeshStandardMaterial;
  cityRoadMat: THREE.MeshStandardMaterial;
  cityBlockMat: THREE.MeshStandardMaterial;
  skyscraperMat: THREE.MeshStandardMaterial;
  masonryTowerMat: THREE.MeshStandardMaterial;
  podiumMat: THREE.MeshStandardMaterial;
  islandGlassTex: THREE.CanvasTexture;
  islandMasonryTex: THREE.CanvasTexture;
  islandIndustrialTex: THREE.CanvasTexture;
  rooftopCrownMat: THREE.MeshStandardMaterial;
  rooftopConcreteMat: THREE.MeshStandardMaterial;
  spireSteelMat: THREE.MeshStandardMaterial;
  rampMat: THREE.MeshStandardMaterial;
  elevatorGlassMat: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function createStudGridTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle Roblox-style tile & stud pattern
  const cells = 4;
  const cell = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const x = gx * cell;
      const y = gy * cell;
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);

      // Soft stud circle
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ef4444';
  for (let i = -size; i < size * 2; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 32 + size, size);
    ctx.lineTo(i + size, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDropShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.25)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalVortexTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.5);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.35, '#38bdf8');
  grad.addColorStop(0.75, '#1d4ed8');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Swirling rings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 5;
  for (let r = 24; r < size * 0.46; r += 26) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 1.45);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCityRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Weathered dark charcoal asphalt avenue
  ctx.fillStyle = '#2a3038';
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt aggregate noise
  for (let i = 0; i < 600; i++) {
    const nx = (i * 73) % w;
    const ny = (i * 137) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(nx, ny, 2, 2);
  }

  // Concrete sidewalk curbs on left & right edges
  ctx.fillStyle = '#78808a';
  ctx.fillRect(0, 0, 24, h);
  ctx.fillRect(w - 24, 0, 24, h);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(22, 0, 2, h);
  ctx.fillRect(w - 24, 0, 2, h);

  // Sidewalk expansion joints
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  for (let y = 0; y < h; y += 64) {
    ctx.fillRect(0, y, 22, 2);
    ctx.fillRect(w - 22, y, 22, 2);
  }

  // Muted road edge lines
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(28, 0, 4, h);
  ctx.fillRect(w - 32, 0, 4, h);

  // Muted ochre-amber center double line
  ctx.fillStyle = '#c89e3a';
  ctx.fillRect(w / 2 - 5, 0, 3, h);
  ctx.fillRect(w / 2 + 2, 0, 3, h);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  for (let y = 18; y < h; y += 64) {
    ctx.fillRect(w * 0.28, y, 3, 30);
    ctx.fillRect(w * 0.72 - 3, y, 3, 30);
  }

  // Weathered crosswalk stripes
  ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
  for (let x = 36; x < w - 36; x += 24) {
    ctx.fillRect(x, h - 46, 12, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCityBlockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Weathered urban asphalt grid street
  ctx.fillStyle = '#2d343d';
  ctx.fillRect(0, 0, size, size);

  // Concrete sidewalk block perimeter
  ctx.fillStyle = '#828993';
  ctx.fillRect(22, 22, size - 44, size - 44);

  // Sidewalk paving seams
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 38; i <= size - 38; i += 30) {
    ctx.beginPath();
    ctx.moveTo(i, 22);
    ctx.lineTo(i, size - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, i);
    ctx.lineTo(size - 22, i);
    ctx.stroke();
  }

  // Inner courtyard / architectural plaza paving
  ctx.fillStyle = '#636b75';
  ctx.fillRect(38, 38, size - 76, size - 76);

  // Subtle muted lane dashes
  ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
  for (let i = 10; i < size; i += 32) {
    ctx.fillRect(i, 10, 14, 3);
    ctx.fillRect(10, i, 3, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 18);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGlassTowerFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark anodized aluminum structural frame
  ctx.fillStyle = '#2b3440';
  ctx.fillRect(0, 0, w, h);

  const cols = 4;
  const rows = 8;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    // Structural spandrel beam between floors
    ctx.fillStyle = '#3d4754';
    ctx.fillRect(0, r * cellH, w, 12);
    ctx.fillStyle = '#202832';
    ctx.fillRect(0, r * cellH + 12, w, 3);

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 5;
      const wy = r * cellH + 15;
      const ww = cellW - 10;
      const wh = cellH - 19;

      const hash = (r * 19 + c * 31 + r * c * 7) % 23;
      const isWarmRoom = hash === 3 || hash === 14 || hash === 20;
      const isShaded = hash % 5 === 0;

      // Sky & interior gradient inside each glass bay
      const grad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      if (isWarmRoom) {
        grad.addColorStop(0, '#787e84');
        grad.addColorStop(0.35, '#a89c80');
        grad.addColorStop(1, '#d1be96');
      } else if (isShaded) {
        grad.addColorStop(0, '#334659');
        grad.addColorStop(0.5, '#293a4a');
        grad.addColorStop(1, '#1e2c3a');
      } else {
        grad.addColorStop(0, '#5a7691');
        grad.addColorStop(0.45, '#3f5a73');
        grad.addColorStop(1, '#2a3e52');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);

      // Subtle horizontal blinds in the top portion of some office windows
      if (!isWarmRoom && hash % 3 === 1) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
        ctx.fillRect(wx, wy, ww, wh * 0.32);
      }

      // Thin secondary vertical mullion & subtle diagonal reflection
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + ww * 0.55, wy);
      ctx.lineTo(wx + ww * 0.18, wy + wh);
      ctx.lineTo(wx, wy + wh);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMasonryFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Neutral warm stone / precast concrete base so instance tinting looks natural
  ctx.fillStyle = '#cfcac2';
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural panel / stone course lines
  for (let y = 0; y < h; y += 16) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(30, 41, 59, 0.14)' : 'rgba(30, 41, 59, 0.05)';
    ctx.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 32) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.045)';
    ctx.fillRect(x, 0, 1.5, h);
  }

  // Subtle weathering speckles
  for (let i = 0; i < 420; i++) {
    const sx = (i * 89) % w;
    const sy = (i * 151) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(sx, sy, 3, 2);
  }

  const cols = 4;
  const rows = 8;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    // Subtle precast floor cornice band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, r * cellH, w, 4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    ctx.fillRect(0, r * cellH + 4, w, 3);

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 12;
      const wy = r * cellH + 14;
      const ww = cellW - 24;
      const wh = cellH - 25;

      // Recessed shadow reveal & dark bronze/charcoal window frame
      ctx.fillStyle = '#333b45';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      const hash = (r * 13 + c * 29 + r * c * 5) % 19;
      const isWarm = hash === 2 || hash === 11 || hash === 17;

      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      if (isWarm) {
        grad.addColorStop(0, '#787166');
        grad.addColorStop(1, '#c9b38a');
      } else {
        grad.addColorStop(0, '#3a4b5c');
        grad.addColorStop(0.6, '#263442');
        grad.addColorStop(1, '#1d2833');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);

      // Center window divider & stone sill beneath
      ctx.fillStyle = '#333b45';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);

      // Subtle curtain/reflection highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(wx + 2, wy + 2, ww * 0.38, wh - 4);

      // Recessed stone windowsill
      ctx.fillStyle = '#b4aea4';
      ctx.fillRect(wx - 3, wy + wh + 2, ww + 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createIndustrialFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Weathered industrial corrugated steel & dark concrete
  ctx.fillStyle = '#535d68';
  ctx.fillRect(0, 0, w, h);

  // Vertical ribbing
  for (let x = 0; x < w; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(x, 0, 3, h);
  }

  const rows = 6;
  const cellH = h / rows;
  for (let r = 0; r < rows; r++) {
    // Structural steel girder band
    ctx.fillStyle = '#374151';
    ctx.fillRect(0, r * cellH, w, 10);

    // Wide industrial clerestory window strip
    const wy = r * cellH + 18;
    const wh = 28;
    ctx.fillStyle = '#222b36';
    ctx.fillRect(14, wy - 2, w - 28, wh + 4);
    ctx.fillStyle = r % 2 === 0 ? '#495c6e' : '#3a4c5e';
    ctx.fillRect(16, wy, w - 32, wh);

    // Steel window mullions
    ctx.fillStyle = '#2b3542';
    for (let mx = 46; mx < w - 20; mx += 36) {
      ctx.fillRect(mx, wy, 3, wh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPodiumFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark granite ground-floor lobby base
  ctx.fillStyle = '#474f59';
  ctx.fillRect(0, 0, w, h);

  // Granite slab grid
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 2, h);
  ctx.fillRect(0, 24, w, 3);

  // Ground-floor lobby / storefront bays
  for (let c = 0; c < 4; c++) {
    const wx = c * 64 + 10;
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(wx - 2, 34, 48, 82);
    const grad = ctx.createLinearGradient(wx, 36, wx, 114);
    grad.addColorStop(0, '#36495c');
    grad.addColorStop(0.65, '#475569');
    grad.addColorStop(1, '#2b3644');
    ctx.fillStyle = grad;
    ctx.fillRect(wx, 36, 44, 78);

    // Subtle interior light warmth on ground floor
    ctx.fillStyle = 'rgba(235, 210, 160, 0.16)';
    ctx.fillRect(wx + 4, 52, 36, 56);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Injects world-scale box UV projection + natural roof surface & street-level AO
 * into a MeshStandardMaterial used by InstancedMesh buildings with `aBoxSize` attribute.
 */
function applyBoxWorldUvShader(
  mat: THREE.MeshStandardMaterial,
  cacheKey: string,
  widthPerTile: number,
  heightPerTile: number,
  isPodium = false,
): void {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aBoxSize;
        varying float vIsRoof;
        varying float vHeightNorm;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vIsRoof = abs(objectNormal.y) > 0.5 ? 1.0 : 0.0;
        vHeightNorm = clamp(position.y + 0.5, 0.0, 1.0);
        #ifdef USE_MAP
          if (abs(objectNormal.y) < 0.5) {
            float faceW = abs(objectNormal.x) > 0.5 ? aBoxSize.z : aBoxSize.x;
            float tileU = max(1.0, floor(faceW / ${widthPerTile.toFixed(2)} + 0.5));
            float tileV = ${isPodium ? '1.0' : `max(1.0, floor(aBoxSize.y / ${heightPerTile.toFixed(2)} + 0.5))`};
            float localU = abs(objectNormal.x) > 0.5 ? (position.z + 0.5) : (position.x + 0.5);
            vMapUv = vec2(localU * tileU, (position.y + 0.5) * tileV);
          }
        #endif`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vIsRoof;
        varying float vHeightNorm;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if (vIsRoof > 0.5) {
          diffuseColor.rgb = vec3(0.35, 0.37, 0.40);
        } else {
          float aoGrad = mix(${isPodium ? '0.78' : '0.74'}, 1.04, smoothstep(0.0, 0.42, vHeightNorm));
          diffuseColor.rgb *= aoGrad;
        }`,
      );
  };
}

export function createSignTexture(
  title: string,
  subtitle: string,
  bgColor = '#1e3a8a',
  accentColor = '#facc15',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Background panel
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  // Inner yellow border
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px "Noto Sans KR", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, w / 2, subtitle ? h * 0.4 : h * 0.5, w - 56);

  if (subtitle) {
    ctx.fillStyle = accentColor;
    ctx.font = '700 32px "Noto Sans KR", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.7, w - 56);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGameMaterials(renderer: THREE.WebGLRenderer): GameMaterials {
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const blueTex = createStudGridTexture('#2563eb', '#3b82f6', maxAnisotropy);
  const yellowTex = createStudGridTexture('#eab308', '#facc15', maxAnisotropy);
  const hazardTex = createHazardStripeTexture(maxAnisotropy);
  const shadowTex = createDropShadowTexture();
  const vortexTex = createPortalVortexTexture(maxAnisotropy);
  const cityRoadTex = createCityRoadTexture(maxAnisotropy);
  const cityBlockTex = createCityBlockTexture(maxAnisotropy);
  const glassFacadeTex = createGlassTowerFacadeTexture(maxAnisotropy);
  const masonryFacadeTex = createMasonryFacadeTexture(maxAnisotropy);
  const industrialFacadeTex = createIndustrialFacadeTexture(maxAnisotropy);
  const podiumFacadeTex = createPodiumFacadeTexture(maxAnisotropy);

  const islandGlassTex = glassFacadeTex.clone();
  islandGlassTex.needsUpdate = true;
  const islandMasonryTex = masonryFacadeTex.clone();
  islandMasonryTex.needsUpdate = true;
  const islandIndustrialTex = industrialFacadeTex.clone();
  islandIndustrialTex.needsUpdate = true;

  const textures = [
    blueTex,
    yellowTex,
    hazardTex,
    shadowTex,
    vortexTex,
    cityRoadTex,
    cityBlockTex,
    glassFacadeTex,
    masonryFacadeTex,
    industrialFacadeTex,
    podiumFacadeTex,
    islandGlassTex,
    islandMasonryTex,
    islandIndustrialTex,
  ];

  const blueBlock = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.42,
    metalness: 0.12,
  });

  const blueGridBlock = new THREE.MeshStandardMaterial({
    map: blueTex,
    roughness: 0.45,
    metalness: 0.1,
  });

  const yellowBlock = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    metalness: 0.15,
  });

  const yellowGridBlock = new THREE.MeshStandardMaterial({
    map: yellowTex,
    roughness: 0.38,
    metalness: 0.12,
  });

  const whiteBlock = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
    metalness: 0.05,
  });

  const skyBlock = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.4,
    metalness: 0.12,
  });

  const goldBlock = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.72,
    emissive: 0x78350f,
    emissiveIntensity: 0.2,
  });

  const forestBlock = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.58,
    metalness: 0.08,
  });

  const factoryBlock = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.48,
    metalness: 0.35,
  });

  const factoryMetalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.3,
    metalness: 0.68,
  });

  const pressHeadMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.35,
    metalness: 0.35,
  });

  const logBarkMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.85,
    metalness: 0.02,
    flatShading: true,
  });

  const forestRockMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.8,
    metalness: 0.1,
    flatShading: true,
  });

  const aiLensMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.2,
  });

  const islandRock = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: true,
  });

  const grassTop = new THREE.MeshStandardMaterial({
    map: blueTex,
    roughness: 0.5,
    metalness: 0.08,
  });

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true,
  });

  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.2,
    metalness: 0.75,
    emissive: 0xca8a04,
    emissiveIntensity: 0.3,
  });

  const coinRimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.65,
  });

  const bouncePadMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.2,
    emissive: 0xeab308,
    emissiveIntensity: 0.35,
  });

  const checkpointIdleMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.35,
    metalness: 0.25,
  });

  const checkpointActiveMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.28,
    metalness: 0.2,
    emissive: 0x16a34a,
    emissiveIntensity: 0.45,
  });

  const portalFrameBlue = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.3,
    metalness: 0.4,
  });

  const portalFrameYellow = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.55,
    emissive: 0xca8a04,
    emissiveIntensity: 0.25,
  });

  const portalVortexMat = new THREE.MeshBasicMaterial({
    map: vortexTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.35,
    metalness: 0.2,
  });

  const dropShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });

  const treeTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x6d4c3d,
    roughness: 0.88,
    metalness: 0.0,
    flatShading: true,
  });

  const treeLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3f7a4d,
    roughness: 0.78,
    metalness: 0.02,
    flatShading: true,
  });

  const treeLeafTopMat = new THREE.MeshStandardMaterial({
    color: 0x56915b,
    roughness: 0.76,
    metalness: 0.02,
    flatShading: true,
  });

  const cityRoadMat = new THREE.MeshStandardMaterial({
    map: cityRoadTex,
    roughness: 0.88,
    metalness: 0.04,
  });

  const cityBlockMat = new THREE.MeshStandardMaterial({
    map: cityBlockTex,
    roughness: 0.92,
    metalness: 0.03,
  });

  const skyscraperMat = new THREE.MeshStandardMaterial({
    map: glassFacadeTex,
    roughness: 0.24,
    metalness: 0.45,
    envMapIntensity: 1.15,
  });
  applyBoxWorldUvShader(skyscraperMat, 'glass-tower-box-uv-v1', 4.6, 13.5, false);

  const masonryTowerMat = new THREE.MeshStandardMaterial({
    map: masonryFacadeTex,
    roughness: 0.82,
    metalness: 0.05,
    envMapIntensity: 0.65,
  });
  applyBoxWorldUvShader(masonryTowerMat, 'masonry-tower-box-uv-v1', 4.4, 13.0, false);

  const podiumMat = new THREE.MeshStandardMaterial({
    map: podiumFacadeTex,
    roughness: 0.72,
    metalness: 0.14,
  });
  applyBoxWorldUvShader(podiumMat, 'podium-box-uv-v1', 5.2, 4.2, true);

  const rooftopCrownMat = new THREE.MeshStandardMaterial({
    color: 0x5c6470,
    roughness: 0.68,
    metalness: 0.24,
  });

  const rooftopConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2ab,
    roughness: 0.84,
    metalness: 0.05,
  });

  const spireSteelMat = new THREE.MeshStandardMaterial({
    color: 0x717985,
    roughness: 0.36,
    metalness: 0.68,
  });

  const rampMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.55,
    metalness: 0.14,
  });

  const elevatorGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.45,
  });

  const allMaterials = [
    blueBlock,
    blueGridBlock,
    yellowBlock,
    yellowGridBlock,
    whiteBlock,
    skyBlock,
    goldBlock,
    forestBlock,
    factoryBlock,
    factoryMetalMat,
    pressHeadMat,
    logBarkMat,
    forestRockMat,
    aiLensMat,
    islandRock,
    grassTop,
    cloudMat,
    coinMat,
    coinRimMat,
    bouncePadMat,
    checkpointIdleMat,
    checkpointActiveMat,
    portalFrameBlue,
    portalFrameYellow,
    portalVortexMat,
    hazardMat,
    dropShadowMat,
    treeTrunkMat,
    treeLeafMat,
    treeLeafTopMat,
    cityRoadMat,
    cityBlockMat,
    skyscraperMat,
    masonryTowerMat,
    podiumMat,
    rooftopCrownMat,
    rooftopConcreteMat,
    spireSteelMat,
    rampMat,
    elevatorGlassMat,
  ];

  return {
    blueBlock,
    blueGridBlock,
    yellowBlock,
    yellowGridBlock,
    whiteBlock,
    skyBlock,
    goldBlock,
    forestBlock,
    factoryBlock,
    factoryMetalMat,
    pressHeadMat,
    logBarkMat,
    forestRockMat,
    aiLensMat,
    islandRock,
    grassTop,
    cloudMat,
    coinMat,
    coinRimMat,
    bouncePadMat,
    checkpointIdleMat,
    checkpointActiveMat,
    portalFrameBlue,
    portalFrameYellow,
    portalVortexMat,
    hazardMat,
    dropShadowMat,
    treeTrunkMat,
    treeLeafMat,
    treeLeafTopMat,
    cityRoadMat,
    cityBlockMat,
    skyscraperMat,
    masonryTowerMat,
    podiumMat,
    islandGlassTex,
    islandMasonryTex,
    islandIndustrialTex,
    rooftopCrownMat,
    rooftopConcreteMat,
    spireSteelMat,
    rampMat,
    elevatorGlassMat,
    textures,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
