import * as THREE from 'three';

interface PlanetTextures {
  saturnColor: THREE.CanvasTexture;
  saturnBump: THREE.CanvasTexture;
  saturnRing: THREE.CanvasTexture;
  terraColor: THREE.CanvasTexture;
  terraBump: THREE.CanvasTexture;
  terraRoughness: THREE.CanvasTexture;
  terraClouds: THREE.CanvasTexture;
  moonColor: THREE.CanvasTexture;
  moonBump: THREE.CanvasTexture;
  neptuneColor: THREE.CanvasTexture;
  neptuneBump: THREE.CanvasTexture;
  marsColor: THREE.CanvasTexture;
  marsBump: THREE.CanvasTexture;
  nebulaGlow: THREE.CanvasTexture;
}

let cachedTextures: PlanetTextures | null = null;

/* ==========================================================================
   Deterministic 3D Spherical Value Noise (Zero Longitude Seam / Polar Pinch)
   ========================================================================== */
function hash3(ix: number, iy: number, iz: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);

  const x00 = c000 + (c100 - c000) * fx;
  const x10 = c010 + (c110 - c010) * fx;
  const x01 = c001 + (c101 - c001) * fx;
  const x11 = c011 + (c111 - c011) * fx;

  const y0 = x00 + (x10 - x00) * fy;
  const y1 = x01 + (x11 - x01) * fy;

  return y0 + (y1 - y0) * fz;
}

function fbm3(x: number, y: number, z: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += noise3(x * freq, y * freq, z * freq) * amp;
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return value / norm;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

function makeCanvasTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/* ==========================================================================
   Procedural High-Detail Equirectangular Planet Texture Generators
   ========================================================================== */
function generateSaturnMaps(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  ring: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const colCtx = colCanvas.getContext('2d')!;
  const colImg = colCtx.createImageData(w, h);

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = w;
  bmpCanvas.height = h;
  const bmpCtx = bmpCanvas.getContext('2d')!;
  const bmpImg = bmpCtx.createImageData(w, h);

  const stops: [number, [number, number, number]][] = [
    [0.0, [94, 78, 118]],
    [0.14, [186, 152, 112]],
    [0.28, [238, 214, 166]],
    [0.42, [202, 154, 96]],
    [0.54, [246, 228, 186]],
    [0.68, [182, 134, 86]],
    [0.82, [226, 196, 148]],
    [0.92, [152, 118, 142]],
    [1.0, [88, 70, 112]],
  ];

  const sampleBand = (v: number): [number, number, number] => {
    const t = clamp(v, 0, 1);
    for (let i = 0; i < stops.length - 1; i++) {
      const [p0, c0] = stops[i];
      const [p1, c1] = stops[i + 1];
      if (t >= p0 && t <= p1) {
        return mixRgb(c0, c1, (t - p0) / (p1 - p0));
      }
    }
    return stops[stops.length - 1][1];
  };

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const theta = u * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      // Zonal jet-stream shear + swirling eddies
      const swirl = fbm3(nx * 2.4 + 4.1, ny * 6.5, nz * 2.4 - 1.7, 4);
      const fine = fbm3(nx * 6.2, ny * 14.0, nz * 6.2, 3);
      const latBand = v + (swirl - 0.5) * 0.085 + (fine - 0.5) * 0.025;
      const base = sampleBand(latBand);

      // Subtle golden storm oval
      const stormDist = Math.hypot((nx - 0.55) * 1.4, (ny - 0.18) * 3.1, (nz - 0.78) * 1.4);
      const storm = clamp(1 - stormDist / 0.42, 0, 1);
      const stormMix = storm * storm * 0.45;
      const rgb = mixRgb(base, [252, 236, 204], stormMix);
      const grain = (fine - 0.5) * 18;

      const idx = (y * w + x) * 4;
      colImg.data[idx] = clamp(rgb[0] + grain, 0, 255);
      colImg.data[idx + 1] = clamp(rgb[1] + grain * 0.9, 0, 255);
      colImg.data[idx + 2] = clamp(rgb[2] + grain * 0.7, 0, 255);
      colImg.data[idx + 3] = 255;

      const bVal = clamp(Math.round(128 + (swirl - 0.5) * 90 + (fine - 0.5) * 60), 0, 255);
      bmpImg.data[idx] = bVal;
      bmpImg.data[idx + 1] = bVal;
      bmpImg.data[idx + 2] = bVal;
      bmpImg.data[idx + 3] = 255;
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  bmpCtx.putImageData(bmpImg, 0, 0);

  // Radial 1D multi-band Saturn ring texture (u = 0 inner edge -> u = 1 outer edge)
  const rw = 512;
  const rh = 8;
  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = rw;
  ringCanvas.height = rh;
  const rCtx = ringCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(rw, rh);

  for (let x = 0; x < rw; x++) {
    const u = x / (rw - 1);
    let alpha = 0;
    let rgb: [number, number, number] = [232, 206, 162];

    const micro =
      0.5 +
      0.22 * Math.sin(u * 190) +
      0.16 * Math.sin(u * 420 + 1.3) +
      0.12 * Math.cos(u * 760);

    if (u < 0.05) {
      alpha = (u / 0.05) * 0.14;
      rgb = [165, 148, 178];
    } else if (u < 0.22) {
      // C-ring (sheer dusty lavender-amber)
      alpha = (0.14 + 0.16 * micro) * clamp((u - 0.04) / 0.08, 0, 1);
      rgb = mixRgb([164, 144, 178], [216, 188, 146], (u - 0.05) / 0.17);
    } else if (u < 0.57) {
      // B-ring (dense radiant gold & cream ice ringlets)
      const edge = clamp((u - 0.22) / 0.04, 0, 1) * clamp((0.57 - u) / 0.03, 0, 1);
      alpha = (0.64 + 0.3 * micro) * edge;
      rgb = mixRgb([214, 182, 134], [250, 236, 205], 0.4 + 0.6 * micro);
    } else if (u < 0.645) {
      // Cassini Division (famous dark translucent gap)
      alpha = 0.04;
      rgb = [110, 96, 128];
    } else if (u < 0.94) {
      // A-ring with sharp Encke gap at u ≈ 0.855
      const encke = Math.abs(u - 0.855) < 0.013 ? 0.08 : 1.0;
      const edge = clamp((u - 0.645) / 0.03, 0, 1) * clamp((0.94 - u) / 0.05, 0, 1);
      alpha = (0.46 + 0.24 * micro) * encke * edge;
      rgb = mixRgb([198, 178, 152], [234, 218, 198], micro);
    } else {
      // Narrow gossamer F-ring
      const fRing = Math.exp(-Math.pow((u - 0.97) / 0.008, 2));
      alpha = fRing * 0.34;
      rgb = [228, 214, 240];
    }

    for (let y = 0; y < rh; y++) {
      const idx = (y * rw + x) * 4;
      rImg.data[idx] = Math.round(rgb[0]);
      rImg.data[idx + 1] = Math.round(rgb[1]);
      rImg.data[idx + 2] = Math.round(rgb[2]);
      rImg.data[idx + 3] = Math.round(clamp(alpha, 0, 1) * 255);
    }
  }
  rCtx.putImageData(rImg, 0, 0);

  const ringTex = makeCanvasTexture(ringCanvas, true);
  ringTex.wrapS = THREE.ClampToEdgeWrapping;
  ringTex.wrapT = THREE.ClampToEdgeWrapping;

  return {
    color: makeCanvasTexture(colCanvas, true),
    bump: makeCanvasTexture(bmpCanvas, false),
    ring: ringTex,
  };
}

function generateTerraMaps(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const colCtx = colCanvas.getContext('2d')!;
  const colImg = colCtx.createImageData(w, h);

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = w;
  bmpCanvas.height = h;
  const bmpCtx = bmpCanvas.getContext('2d')!;
  const bmpImg = bmpCtx.createImageData(w, h);

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = w;
  rghCanvas.height = h;
  const rghCtx = rghCanvas.getContext('2d')!;
  const rghImg = rghCtx.createImageData(w, h);

  const cldCanvas = document.createElement('canvas');
  cldCanvas.width = w;
  cldCanvas.height = h;
  const cldCtx = cldCanvas.getContext('2d')!;
  const cldImg = cldCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const absLat = Math.abs(cosPhi);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const theta = u * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      // Continents & mountain ridges
      const cont = fbm3(nx * 2.1 + 1.4, ny * 2.1 - 0.7, nz * 2.1 + 2.3, 5);
      const detail = fbm3(nx * 7.2 - 3.0, ny * 7.2 + 1.2, nz * 7.2, 4);
      const elev = cont * 0.76 + detail * 0.24;

      // Polar ice cap mask
      const iceEdge = 0.8 + (detail - 0.5) * 0.14;
      const isIce = absLat > iceEdge;

      let rgb: [number, number, number];
      let bumpVal: number;
      let roughVal: number;

      if (isIce) {
        rgb = mixRgb([216, 238, 252], [248, 252, 255], clamp((absLat - iceEdge) / 0.1, 0, 1));
        bumpVal = 158;
        roughVal = 190;
      } else if (elev < 0.515) {
        // Deep oceanic bathymetry + turquoise coastal shelves
        const depth = clamp(elev / 0.515, 0, 1);
        const deepOcean: [number, number, number] = [8, 34, 92];
        const midOcean: [number, number, number] = [14, 82, 162];
        const shallow: [number, number, number] = [26, 152, 198];
        rgb =
          depth < 0.78
            ? mixRgb(deepOcean, midOcean, depth / 0.78)
            : mixRgb(midOcean, shallow, (depth - 0.78) / 0.22);
        bumpVal = 92;
        roughVal = 84; // Smooth reflective water catches sunlight glint
      } else {
        // Emerald-verdant continents, ochre plateaus, snow peaks
        const landH = clamp((elev - 0.515) / 0.34, 0, 1);
        const coast: [number, number, number] = [194, 176, 130];
        const forest: [number, number, number] = [22, 128, 92];
        const emerald: [number, number, number] = [44, 154, 102];
        const highland: [number, number, number] = [128, 118, 90];
        const peak: [number, number, number] = [234, 240, 246];
        if (landH < 0.08) {
          rgb = mixRgb(coast, emerald, landH / 0.08);
        } else if (landH < 0.54) {
          rgb = mixRgb(emerald, forest, (landH - 0.08) / 0.46);
        } else if (landH < 0.82) {
          rgb = mixRgb(forest, highland, (landH - 0.54) / 0.28);
        } else {
          rgb = mixRgb(highland, peak, (landH - 0.82) / 0.18);
        }
        bumpVal = clamp(Math.round(126 + landH * 124), 0, 255);
        roughVal = 216;
      }

      const idx = (y * w + x) * 4;
      colImg.data[idx] = Math.round(rgb[0]);
      colImg.data[idx + 1] = Math.round(rgb[1]);
      colImg.data[idx + 2] = Math.round(rgb[2]);
      colImg.data[idx + 3] = 255;

      bmpImg.data[idx] = bumpVal;
      bmpImg.data[idx + 1] = bumpVal;
      bmpImg.data[idx + 2] = bumpVal;
      bmpImg.data[idx + 3] = 255;

      rghImg.data[idx] = roughVal;
      rghImg.data[idx + 1] = roughVal;
      rghImg.data[idx + 2] = roughVal;
      rghImg.data[idx + 3] = 255;

      // Swirling translucent 3D cloud deck
      const swirlX = nx * 2.8 + Math.sin(ny * 5.2) * 0.45;
      const swirlZ = nz * 2.8 + Math.cos(ny * 4.4) * 0.45;
      const cBase = fbm3(swirlX + 9.2, ny * 3.6, swirlZ - 4.8, 5);
      const cAlpha = clamp((cBase - 0.51) / 0.24, 0, 1);
      cldImg.data[idx] = 246;
      cldImg.data[idx + 1] = 251;
      cldImg.data[idx + 2] = 255;
      cldImg.data[idx + 3] = Math.round(Math.pow(cAlpha, 1.35) * 230);
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  bmpCtx.putImageData(bmpImg, 0, 0);
  rghCtx.putImageData(rghImg, 0, 0);
  cldCtx.putImageData(cldImg, 0, 0);

  return {
    color: makeCanvasTexture(colCanvas, true),
    bump: makeCanvasTexture(bmpCanvas, false),
    roughness: makeCanvasTexture(rghCanvas, false),
    clouds: makeCanvasTexture(cldCanvas, true),
  };
}

function generateMoonMaps(): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 256;
  const h = 128;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const colCtx = colCanvas.getContext('2d')!;
  const colImg = colCtx.createImageData(w, h);

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = w;
  bmpCanvas.height = h;
  const bmpCtx = bmpCanvas.getContext('2d')!;
  const bmpImg = bmpCtx.createImageData(w, h);

  // Deterministic crater centers on unit sphere
  const craters: { x: number; y: number; z: number; r: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const u = hash3(i, 7, 13);
    const v = hash3(i, 19, 29);
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    craters.push({
      x: Math.sin(phi) * Math.cos(theta),
      y: Math.cos(phi),
      z: Math.sin(phi) * Math.sin(theta),
      r: 0.14 + hash3(i, 31, 41) * 0.24,
    });
  }

  for (let y = 0; y < h; y++) {
    const phi = (y / (h - 1)) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      const maria = fbm3(nx * 2.5 - 2.1, ny * 2.5 + 1.3, nz * 2.5, 4);
      const dust = fbm3(nx * 9.0, ny * 9.0, nz * 9.0, 3);
      let shade = 0.54 + (maria - 0.5) * 0.42 + (dust - 0.5) * 0.18;
      let relief = 0.5 + (dust - 0.5) * 0.25;

      for (const c of craters) {
        const d = Math.hypot(nx - c.x, ny - c.y, nz - c.z);
        if (d < c.r * 1.25) {
          const t = d / c.r;
          if (t < 0.85) {
            const bowl = 1 - Math.pow(t / 0.85, 2);
            relief -= bowl * 0.34;
            shade -= bowl * 0.12;
          } else {
            const rim = Math.sin(((t - 0.85) / 0.4) * Math.PI);
            relief += rim * 0.22;
            shade += rim * 0.08;
          }
        }
      }

      const lum = clamp(shade, 0.24, 0.92);
      const idx = (y * w + x) * 4;
      colImg.data[idx] = Math.round(lum * 228);
      colImg.data[idx + 1] = Math.round(lum * 232);
      colImg.data[idx + 2] = Math.round(lum * 244);
      colImg.data[idx + 3] = 255;

      const bVal = clamp(Math.round(relief * 255), 0, 255);
      bmpImg.data[idx] = bVal;
      bmpImg.data[idx + 1] = bVal;
      bmpImg.data[idx + 2] = bVal;
      bmpImg.data[idx + 3] = 255;
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  bmpCtx.putImageData(bmpImg, 0, 0);
  return {
    color: makeCanvasTexture(colCanvas, true),
    bump: makeCanvasTexture(bmpCanvas, false),
  };
}

function generateNeptuneMaps(): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const colCtx = colCanvas.getContext('2d')!;
  const colImg = colCtx.createImageData(w, h);

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = w;
  bmpCanvas.height = h;
  const bmpCtx = bmpCanvas.getContext('2d')!;
  const bmpImg = bmpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      const flow = fbm3(nx * 2.8 + 5.0, ny * 7.2, nz * 2.8 - 2.0, 4);
      const cirrus = fbm3(nx * 5.2, ny * 16.0, nz * 5.2 + 3.1, 3);
      const band = 0.5 + 0.5 * Math.sin((v * 11 + flow * 1.4) * Math.PI);

      // Amethyst-sapphire cosmic ice giant palette
      let rgb = mixRgb([56, 42, 148], [134, 72, 232], band * 0.72 + flow * 0.28);
      rgb = mixRgb(rgb, [56, 178, 248], clamp((flow - 0.45) * 1.35, 0, 0.55));

      // Bright high-altitude methane cirrus streaks
      const streak = clamp((cirrus - 0.64) / 0.18, 0, 1);
      rgb = mixRgb(rgb, [232, 224, 255], streak * 0.72);

      // Great Dark Spot oval
      const spotD = Math.hypot((nx + 0.42) * 1.4, (ny + 0.22) * 2.8, (nz - 0.85) * 1.4);
      if (spotD < 0.36) {
        const k = Math.pow(1 - spotD / 0.36, 1.8);
        rgb = mixRgb(rgb, [24, 18, 78], k * 0.75);
      }

      const idx = (y * w + x) * 4;
      colImg.data[idx] = Math.round(rgb[0]);
      colImg.data[idx + 1] = Math.round(rgb[1]);
      colImg.data[idx + 2] = Math.round(rgb[2]);
      colImg.data[idx + 3] = 255;

      const bVal = clamp(Math.round(128 + (flow - 0.5) * 80 + streak * 90), 0, 255);
      bmpImg.data[idx] = bVal;
      bmpImg.data[idx + 1] = bVal;
      bmpImg.data[idx + 2] = bVal;
      bmpImg.data[idx + 3] = 255;
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  bmpCtx.putImageData(bmpImg, 0, 0);
  return {
    color: makeCanvasTexture(colCanvas, true),
    bump: makeCanvasTexture(bmpCanvas, false),
  };
}

function generateMarsMaps(): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const colCtx = colCanvas.getContext('2d')!;
  const colImg = colCtx.createImageData(w, h);

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = w;
  bmpCanvas.height = h;
  const bmpCtx = bmpCanvas.getContext('2d')!;
  const bmpImg = bmpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const phi = (y / (h - 1)) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const absLat = Math.abs(cosPhi);

    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      const terrain = fbm3(nx * 2.9 - 1.2, ny * 2.9 + 2.4, nz * 2.9 + 0.5, 5);
      const ridge = fbm3(nx * 8.4, ny * 8.4, nz * 8.4, 3);
      const hVal = terrain * 0.72 + ridge * 0.28;

      let rgb: [number, number, number];
      if (absLat > 0.89 + (ridge - 0.5) * 0.08) {
        rgb = [238, 226, 218]; // Polar frost cap
      } else if (hVal < 0.44) {
        rgb = mixRgb([86, 36, 26], [148, 62, 34], hVal / 0.44);
      } else if (hVal < 0.68) {
        rgb = mixRgb([148, 62, 34], [216, 112, 58], (hVal - 0.44) / 0.24);
      } else {
        rgb = mixRgb([216, 112, 58], [244, 174, 116], (hVal - 0.68) / 0.32);
      }

      const idx = (y * w + x) * 4;
      colImg.data[idx] = Math.round(rgb[0]);
      colImg.data[idx + 1] = Math.round(rgb[1]);
      colImg.data[idx + 2] = Math.round(rgb[2]);
      colImg.data[idx + 3] = 255;

      const bVal = clamp(Math.round(hVal * 255), 0, 255);
      bmpImg.data[idx] = bVal;
      bmpImg.data[idx + 1] = bVal;
      bmpImg.data[idx + 2] = bVal;
      bmpImg.data[idx + 3] = 255;
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  bmpCtx.putImageData(bmpImg, 0, 0);
  return {
    color: makeCanvasTexture(colCanvas, true),
    bump: makeCanvasTexture(bmpCanvas, false),
  };
}

function generateNebulaGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.46)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.12)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getSharedTextures(): PlanetTextures {
  if (cachedTextures) return cachedTextures;
  const saturn = generateSaturnMaps();
  const terra = generateTerraMaps();
  const moon = generateMoonMaps();
  const neptune = generateNeptuneMaps();
  const mars = generateMarsMaps();

  cachedTextures = {
    saturnColor: saturn.color,
    saturnBump: saturn.bump,
    saturnRing: saturn.ring,
    terraColor: terra.color,
    terraBump: terra.bump,
    terraRoughness: terra.roughness,
    terraClouds: terra.clouds,
    moonColor: moon.color,
    moonBump: moon.bump,
    neptuneColor: neptune.color,
    neptuneBump: neptune.bump,
    marsColor: mars.color,
    marsBump: mars.bump,
    nebulaGlow: generateNebulaGlowTexture(),
  };
  return cachedTextures;
}

/* ==========================================================================
   Custom GLSL Shaders: Fresnel Atmosphere Limb + Shadow-Casting Saturn Ring
   ========================================================================== */
function createAtmosphereMaterial(
  colorHex: number,
  sunDir: THREE.Vector3,
  intensity = 1.05,
  power = 3.1,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunDir: { value: sunDir.clone().normalize() },
      uIntensity: { value: intensity },
      uPower: { value: power },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(vViewDir);
        float ndotv = clamp(dot(n, v), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, uPower);
        float sunLit = smoothstep(-0.38, 0.72, dot(n, normalize(uSunDir)));
        float alpha = fresnel * (0.24 + 0.76 * sunLit) * uIntensity;
        gl_FragColor = vec4(uColor * (0.85 + 0.45 * sunLit), clamp(alpha, 0.0, 0.92));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

function createOuterHaloMaterial(colorHex: number, opacity = 0.28): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        float rim = clamp(dot(normalize(-vNormalW), normalize(vViewDir)), 0.0, 1.0);
        float glow = pow(rim, 2.8) * uOpacity;
        gl_FragColor = vec4(uColor, glow);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
}

function createSaturnRingMesh(
  innerR: number,
  outerR: number,
  planetRadius: number,
  ringTex: THREE.CanvasTexture,
  sunDir: THREE.Vector3,
): { mesh: THREE.Mesh; uniforms: { uPlanetPos: { value: THREE.Vector3 } } } {
  const geo = new THREE.RingGeometry(innerR, outerR, 128, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = clamp((radius - innerR) / (outerR - innerR), 0, 1);
    uv.setXY(i, u, 0.5);
  }

  const uniforms = {
    uRingTex: { value: ringTex },
    uPlanetPos: { value: new THREE.Vector3() },
    uPlanetRadius: { value: planetRadius },
    uSunDir: { value: sunDir.clone().normalize() },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uRingTex;
      uniform vec3 uPlanetPos;
      uniform float uPlanetRadius;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec4 texel = texture2D(uRingTex, vUv);
        if (texel.a < 0.015) discard;
        vec3 p = vWorldPos - uPlanetPos;
        vec3 s = normalize(uSunDir);
        float proj = dot(p, s);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perp = length(p - s * proj);
          shadow = smoothstep(uPlanetRadius * 0.85, uPlanetRadius * 1.04, perp);
        }
        vec3 lit = texel.rgb * mix(0.22, 1.15, shadow);
        gl_FragColor = vec4(lit, texel.a);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = Math.PI / 2;
  return { mesh, uniforms };
}

function createStarfield(count: number): {
  points: THREE.Points;
  uniforms: { uTime: { value: number }; uTint: { value: THREE.Color } };
} {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#e0f2fe'),
    new THREE.Color('#ddd6fe'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#bae6fd'),
  ];

  for (let i = 0; i < count; i++) {
    const r1 = hash3(i, 1, 11);
    const r2 = hash3(i, 2, 23);
    const r3 = hash3(i, 3, 37);
    const r4 = hash3(i, 4, 53);

    const theta = r1 * Math.PI * 2;
    const phi = Math.acos(2 * r2 - 1);
    const radius = 13 + r3 * 22;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = -Math.abs(radius * Math.sin(phi) * Math.sin(theta)) - 3.5;

    const col = palette[Math.floor(r4 * palette.length) % palette.length];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    sizes[i] = 1.2 + Math.pow(hash3(i, 5, 71), 2.4) * 3.8;
    phases[i] = hash3(i, 6, 89) * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const uniforms = {
    uTime: { value: 0 },
    uTint: { value: new THREE.Color('#ffffff') },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.58 + 0.42 * sin(uTime * (1.2 + mod(aPhase, 1.8)) + aPhase);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (28.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTint;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.0, d) * 0.45;
        float alpha = clamp((core + halo) * vTwinkle, 0.0, 1.0);
        gl_FragColor = vec4(vColor * uTint, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  return { points: new THREE.Points(geo, mat), uniforms };
}

function createOrbitEllipse(
  rx: number,
  rz: number,
  colorHex: number,
  opacity: number,
): THREE.LineLoop {
  const segments = 128;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return new THREE.LineLoop(geo, mat);
}

/* ==========================================================================
   Per-Canvas Interactive Three.js 3D Space Scene Mount
   ========================================================================== */
function mountSpaceCanvas(canvas: HTMLCanvasElement): () => void {
  const variant = canvas.dataset.variant === 'compact' ? 'compact' : 'full';
  const isCompact = variant === 'compact';

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isCompact ? 38 : 40, 1, 0.1, 120);
  const baseCamY = isCompact ? 1.55 : 1.75;
  const baseCamZ = isCompact ? 10.8 : 11.4;
  camera.position.set(0, baseCamY, baseCamZ);
  camera.lookAt(0, 0, 0);

  const textures = getSharedTextures();

  // Three-point cosmic lighting (bright Sun + themed nebular rim + soft fill)
  const sunDir = new THREE.Vector3(7.5, 4.6, 6.2).normalize();
  const sunLight = new THREE.DirectionalLight(0xfff6e8, 2.75);
  sunLight.position.copy(sunDir).multiplyScalar(18);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xa855f7, 0.95);
  rimLight.position.set(-10, -5, -8);
  scene.add(rimLight);

  const hemiLight = new THREE.HemisphereLight(0xd8b4fe, 0x09051a, 0.42);
  scene.add(hemiLight);

  // Deep 3D twinkling starfield
  const { points: stars, uniforms: starUniforms } = createStarfield(isCompact ? 680 : 1150);
  scene.add(stars);

  // Soft volumetric nebula clouds behind the orbital system
  const nebulaSprites: THREE.Sprite[] = [];
  const nebulaConfigs = [
    { pos: [-4.5, 2.4, -10.5], scale: [13, 9.5, 1] },
    { pos: [4.8, -2.1, -11.5], scale: [14, 10, 1] },
    { pos: [0.2, 0.4, -12.5], scale: [16, 11, 1] },
  ] as const;

  for (const cfg of nebulaConfigs) {
    const sMat = new THREE.SpriteMaterial({
      map: textures.nebulaGlow,
      color: 0x7c3aed,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(sMat);
    sprite.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    sprite.scale.set(cfg.scale[0], cfg.scale[1], cfg.scale[2]);
    scene.add(sprite);
    nebulaSprites.push(sprite);
  }

  // Root orbital rig (unified tilted 3D ecliptic so circular shells never intersect)
  const orrery = new THREE.Group();
  const baseOrreryX = 0.34;
  const baseOrreryZ = -0.05;
  orrery.rotation.set(baseOrreryX, 0, baseOrreryZ);
  scene.add(orrery);

  interface OrbitActor {
    plane: THREE.Group;
    pivot: THREE.Group;
    radius: number;
    quadrantOffset: number;
    driftAmp: number;
    driftFreq: number;
    driftPhase: number;
    spinMesh: THREE.Object3D;
    spinSpeed: number;
    extraTick?: (dt: number) => void;
    orbitLine: THREE.LineLoop;
  }

  const actors: OrbitActor[] = [];
  const disposables: { dispose: () => void }[] = [
    stars.geometry,
    stars.material as THREE.Material,
  ];

  const trackMesh = (mesh: THREE.Mesh) => {
    disposables.push(mesh.geometry);
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => disposables.push(m));
    } else {
      disposables.push(mesh.material);
    }
  };

  const scaleFactor = isCompact ? 0.94 : 1.0;

  // 1. Outermost Shell — Ringed Saturn Gas Giant (quadrant 1, never collides with inner shells)
  {
    const plane = new THREE.Group();
    plane.rotation.set(0.03, 0, -0.02);
    orrery.add(plane);

    const radius = 5.05 * scaleFactor;
    const orbitLine = createOrbitEllipse(radius, radius, 0xc084fc, 0.22);
    plane.add(orbitLine);
    disposables.push(orbitLine.geometry, orbitLine.material as THREE.Material);

    const pivot = new THREE.Group();
    plane.add(pivot);

    const saturnTilt = new THREE.Group();
    saturnTilt.rotation.set(0.18, 0, 0.4);
    pivot.add(saturnTilt);

    const r = 0.6 * scaleFactor;
    const bodyGeo = new THREE.SphereGeometry(r, 48, 36);
    const bodyMat = new THREE.MeshStandardMaterial({
      map: textures.saturnColor,
      bumpMap: textures.saturnBump,
      bumpScale: 0.014,
      roughness: 0.78,
      metalness: 0.04,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.scale.set(1, 0.91, 1); // Natural gas-giant oblateness
    saturnTilt.add(body);
    trackMesh(body);

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.045, 36, 28),
      createAtmosphereMaterial(0xfde68a, sunDir, 0.62, 3.4),
    );
    atmo.scale.set(1, 0.91, 1);
    atmo.renderOrder = 2;
    saturnTilt.add(atmo);
    trackMesh(atmo);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.16, 28, 22),
      createOuterHaloMaterial(0xf59e0b, 0.16),
    );
    halo.scale.set(1, 0.91, 1);
    halo.renderOrder = 1;
    saturnTilt.add(halo);
    trackMesh(halo);

    const { mesh: ringMesh, uniforms: ringUniforms } = createSaturnRingMesh(
      r * 1.32,
      r * 2.38,
      r * 0.95,
      textures.saturnRing,
      sunDir,
    );
    ringMesh.renderOrder = 3;
    saturnTilt.add(ringMesh);
    trackMesh(ringMesh);

    const worldPos = new THREE.Vector3();
    actors.push({
      plane,
      pivot,
      radius,
      quadrantOffset: 0.62,
      driftAmp: 0.18,
      driftFreq: 0.24,
      driftPhase: 0.3,
      spinMesh: body,
      spinSpeed: 0.32,
      orbitLine,
      extraTick: () => {
        pivot.getWorldPosition(worldPos);
        ringUniforms.uPlanetPos.value.copy(worldPos);
      },
    });
  }

  // 2. Shell 3 — Terra Ocean Exoplanet + Swirling 3D Cloud Deck + Cratered 3D Moon (quadrant 3)
  {
    const plane = new THREE.Group();
    plane.rotation.set(-0.03, 0, 0.02);
    orrery.add(plane);

    const radius = 4.15 * scaleFactor;
    const orbitLine = createOrbitEllipse(radius, radius, 0x38bdf8, 0.22);
    plane.add(orbitLine);
    disposables.push(orbitLine.geometry, orbitLine.material as THREE.Material);

    const pivot = new THREE.Group();
    plane.add(pivot);

    const terraTilt = new THREE.Group();
    terraTilt.rotation.set(0.12, 0, -0.32);
    pivot.add(terraTilt);

    const r = 0.54 * scaleFactor;
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(r, 48, 36),
      new THREE.MeshStandardMaterial({
        map: textures.terraColor,
        bumpMap: textures.terraBump,
        bumpScale: 0.028,
        roughnessMap: textures.terraRoughness,
        roughness: 0.88,
        metalness: 0.08,
      }),
    );
    terraTilt.add(earth);
    trackMesh(earth);

    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.024, 42, 32),
      new THREE.MeshStandardMaterial({
        map: textures.terraClouds,
        transparent: true,
        opacity: 0.92,
        roughness: 0.95,
        depthWrite: false,
      }),
    );
    terraTilt.add(clouds);
    trackMesh(clouds);

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.06, 36, 28),
      createAtmosphereMaterial(0x38bdf8, sunDir, 1.25, 2.8),
    );
    terraTilt.add(atmo);
    trackMesh(atmo);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.2, 28, 22),
      createOuterHaloMaterial(0x38bdf8, 0.24),
    );
    terraTilt.add(halo);
    trackMesh(halo);

    // Real 3D orbiting cratered Moon
    const moonRig = new THREE.Group();
    moonRig.rotation.set(0.28, 0, 0.18);
    pivot.add(moonRig);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.145 * scaleFactor, 28, 22),
      new THREE.MeshStandardMaterial({
        map: textures.moonColor,
        bumpMap: textures.moonBump,
        bumpScale: 0.025,
        roughness: 0.96,
        metalness: 0.02,
      }),
    );
    moon.position.set(r * 1.72, 0, 0);
    moonRig.add(moon);
    trackMesh(moon);

    actors.push({
      plane,
      pivot,
      radius,
      quadrantOffset: 3.76,
      driftAmp: 0.2,
      driftFreq: 0.21,
      driftPhase: 1.7,
      spinMesh: earth,
      spinSpeed: 0.28,
      orbitLine,
      extraTick: (dt) => {
        clouds.rotation.y += dt * 0.36;
        moonRig.rotation.y += dt * 0.92;
        moon.rotation.y += dt * 0.4;
      },
    });
  }

  // 3. Shell 2 — Amethyst-Sapphire Ice Giant (quadrant 2)
  {
    const plane = new THREE.Group();
    plane.rotation.set(0.04, 0, 0.03);
    orrery.add(plane);

    const radius = 3.22 * scaleFactor;
    const orbitLine = createOrbitEllipse(radius, radius, 0xe879f9, 0.2);
    plane.add(orbitLine);
    disposables.push(orbitLine.geometry, orbitLine.material as THREE.Material);

    const pivot = new THREE.Group();
    plane.add(pivot);

    const r = 0.44 * scaleFactor;
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(r, 42, 32),
      new THREE.MeshStandardMaterial({
        map: textures.neptuneColor,
        bumpMap: textures.neptuneBump,
        bumpScale: 0.012,
        roughness: 0.68,
        metalness: 0.08,
      }),
    );
    body.rotation.z = 0.26;
    pivot.add(body);
    trackMesh(body);

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.06, 32, 24),
      createAtmosphereMaterial(0xc084fc, sunDir, 1.15, 2.9),
    );
    pivot.add(atmo);
    trackMesh(atmo);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.2, 24, 18),
      createOuterHaloMaterial(0xa855f7, 0.22),
    );
    pivot.add(halo);
    trackMesh(halo);

    actors.push({
      plane,
      pivot,
      radius,
      quadrantOffset: 2.2,
      driftAmp: 0.19,
      driftFreq: 0.27,
      driftPhase: 3.1,
      spinMesh: body,
      spinSpeed: 0.42,
      orbitLine,
    });
  }

  // 4. Shell 1 — Rocky Exo-Mars Canyon Planet (quadrant 4)
  {
    const plane = new THREE.Group();
    plane.rotation.set(-0.04, 0, -0.03);
    orrery.add(plane);

    const radius = 2.32 * scaleFactor;
    const orbitLine = createOrbitEllipse(radius, radius, 0xfb923c, 0.17);
    plane.add(orbitLine);
    disposables.push(orbitLine.geometry, orbitLine.material as THREE.Material);

    const pivot = new THREE.Group();
    plane.add(pivot);

    const r = 0.33 * scaleFactor;
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(r, 38, 28),
      new THREE.MeshStandardMaterial({
        map: textures.marsColor,
        bumpMap: textures.marsBump,
        bumpScale: 0.032,
        roughness: 0.92,
        metalness: 0.03,
      }),
    );
    body.rotation.z = -0.22;
    pivot.add(body);
    trackMesh(body);

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.055, 28, 22),
      createAtmosphereMaterial(0xfb923c, sunDir, 0.72, 3.2),
    );
    pivot.add(atmo);
    trackMesh(atmo);

    actors.push({
      plane,
      pivot,
      radius,
      quadrantOffset: 5.34,
      driftAmp: 0.2,
      driftFreq: 0.31,
      driftPhase: 4.5,
      spinMesh: body,
      spinSpeed: 0.36,
      orbitLine,
    });
  }

  // 5. Random 3D Chicken Invaders Starfighter Flyby (cruises cleanly above/below the orbital plane)
  const shipGroup = new THREE.Group();
  shipGroup.visible = false;
  scene.add(shipGroup);

  const shipModel = new THREE.Group();
  shipGroup.add(shipModel);

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.45 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.28 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.65,
  });
  const podMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreFlameMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Nose + fuselage pointing along +Z (so lookAt aligns nose forward automatically!)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 12), hullMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.24;
  shipModel.add(nose);
  trackMesh(nose);

  const bodyCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.34), hullMat);
  bodyCore.position.z = -0.04;
  shipModel.add(bodyCore);
  trackMesh(bodyCore);

  // Iconic swept red delta wings
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.24), wingMat);
  leftWing.position.set(-0.26, 0, -0.08);
  leftWing.rotation.y = 0.36;
  shipModel.add(leftWing);
  trackMesh(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.24), wingMat);
  rightWing.position.set(0.26, 0, -0.08);
  rightWing.rotation.y = -0.36;
  shipModel.add(rightWing);
  trackMesh(rightWing);

  // Silver wingtip cannon pods
  const leftTip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), hullMat);
  leftTip.rotation.x = Math.PI / 2;
  leftTip.position.set(-0.46, 0, -0.02);
  shipModel.add(leftTip);
  trackMesh(leftTip);

  const rightTip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), hullMat);
  rightTip.rotation.x = Math.PI / 2;
  rightTip.position.set(0.46, 0, -0.02);
  shipModel.add(rightTip);
  trackMesh(rightTip);

  // Blue teardrop cockpit dome
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), canopyMat);
  canopy.scale.set(0.75, 0.55, 1.55);
  canopy.position.set(0, 0.065, 0.06);
  shipModel.add(canopy);
  trackMesh(canopy);

  // Twin rear thruster pods + glowing plasma flames
  const shipFlames: THREE.Mesh[] = [];
  for (const sx of [-0.11, 0.11]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.14, 10), podMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx, 0, -0.23);
    shipModel.add(pod);
    trackMesh(pod);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.36, 10), flameMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(sx, 0, -0.46);
    shipModel.add(flame);
    trackMesh(flame);
    shipFlames.push(flame);

    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 8), coreFlameMat);
    innerFlame.rotation.x = -Math.PI / 2;
    innerFlame.position.set(sx, 0, -0.38);
    shipModel.add(innerFlame);
    trackMesh(innerFlame);
    shipFlames.push(innerFlame);
  }
  shipModel.scale.setScalar(0.95 * scaleFactor);

  // 3D Chicken Invaders flight path controller
  let shipActive = false;
  let shipCooldown = isCompact ? 4.2 : 2.6;
  let shipProgress = 0;
  let shipDuration = 4.6;
  const shipStart = new THREE.Vector3();
  const shipMid = new THREE.Vector3();
  const shipEnd = new THREE.Vector3();
  const shipPos = new THREE.Vector3();
  const shipNext = new THREE.Vector3();
  let shipBankSign = 1;

  const spawnShip3D = () => {
    const fromLeft = Math.random() < 0.5;
    const xSpan = 8.4 * scaleFactor;
    const highCorridor = Math.random() < 0.55;
    const yBase = (highCorridor ? 2.15 : -2.1) * scaleFactor;
    const yJitter = (Math.random() - 0.5) * 0.9;
    const zPlane = (1.8 + Math.random() * 1.4) * scaleFactor;

    shipStart.set(fromLeft ? -xSpan : xSpan, yBase + yJitter, zPlane - 1.2);
    shipMid.set(
      (Math.random() - 0.5) * 2.2,
      yBase + (highCorridor ? 0.55 : -0.55),
      zPlane + 0.8,
    );
    shipEnd.set(fromLeft ? xSpan : -xSpan, yBase - yJitter * 0.8, zPlane - 0.8);

    shipProgress = 0;
    shipDuration = 4.2 + Math.random() * 2.1;
    shipBankSign = fromLeft ? 1 : -1;
    shipActive = true;
    shipGroup.visible = true;
  };

  const evalBezier = (t: number, out: THREE.Vector3) => {
    const u = 1 - t;
    out
      .set(0, 0, 0)
      .addScaledVector(shipStart, u * u)
      .addScaledVector(shipMid, 2 * u * t)
      .addScaledVector(shipEnd, t * t);
  };

  // Sync theme palette (Dark Cosmic Purple Space <-> Light Deep Azure Blue Space)
  const applyThemePalette = () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    if (isLight) {
      rimLight.color.setHex(0x38bdf8);
      rimLight.intensity = 1.2;
      hemiLight.color.setHex(0x7dd3fc);
      hemiLight.groundColor.setHex(0x071a42);
      starUniforms.uTint.value.setHex(0xe0f2fe);
      const blueNebulas = [0x1d4ed8, 0x0284c7, 0x06b6d4];
      nebulaSprites.forEach((sp, i) => {
        (sp.material as THREE.SpriteMaterial).color.setHex(blueNebulas[i % blueNebulas.length]);
        (sp.material as THREE.SpriteMaterial).opacity = 0.32;
      });
      const orbitBlues = [0x7dd3fc, 0x38bdf8, 0x93c5fd, 0x67e8f9];
      actors.forEach((a, i) => {
        (a.orbitLine.material as THREE.LineBasicMaterial).color.setHex(orbitBlues[i % orbitBlues.length]);
        (a.orbitLine.material as THREE.LineBasicMaterial).opacity = 0.28;
      });
    } else {
      rimLight.color.setHex(0xa855f7);
      rimLight.intensity = 0.98;
      hemiLight.color.setHex(0xd8b4fe);
      hemiLight.groundColor.setHex(0x09051a);
      starUniforms.uTint.value.setHex(0xffffff);
      const darkNebulas = [0x7c3aed, 0x0e7490, 0xa21caf];
      nebulaSprites.forEach((sp, i) => {
        (sp.material as THREE.SpriteMaterial).color.setHex(darkNebulas[i % darkNebulas.length]);
        (sp.material as THREE.SpriteMaterial).opacity = 0.22;
      });
      const orbitDarks = [0xc084fc, 0x38bdf8, 0xe879f9, 0xfb923c];
      actors.forEach((a, i) => {
        (a.orbitLine.material as THREE.LineBasicMaterial).color.setHex(orbitDarks[i % orbitDarks.length]);
        (a.orbitLine.material as THREE.LineBasicMaterial).opacity = 0.22;
      });
    }
  };
  applyThemePalette();

  // Responsive canvas sizing + exact frustum framing so rings & moons never clip at card edges
  const updateSize = () => {
    const parent = canvas.parentElement;
    const width = Math.max(1, parent?.clientWidth || canvas.clientWidth || 320);
    const height = Math.max(1, parent?.clientHeight || canvas.clientHeight || 240);
    renderer.setSize(width, height, false);
    const aspect = width / height;
    camera.aspect = aspect;
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const tanHalfH = tanHalfV * aspect;
    const needZWidth = (6.65 * scaleFactor) / Math.max(0.22, tanHalfH);
    const needZHeight = (4.15 * scaleFactor) / tanHalfV;
    camera.position.z = Math.max(baseCamZ, needZWidth, needZHeight);
    camera.updateProjectionMatrix();
  };
  updateSize();

  const ro = new ResizeObserver(updateSize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);

  // Subtle interactive pointer parallax
  let targetRotX = 0;
  let targetRotY = 0;
  const hostCard = canvas.closest<HTMLElement>('.space-stage, .capstone-card') || canvas.parentElement;

  const onPointerMove = (e: PointerEvent) => {
    if (!hostCard || e.pointerType === 'touch') return;
    const rect = hostCard.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    targetRotY = nx * 0.16;
    targetRotX = ny * 0.11;
  };
  const onPointerLeave = () => {
    targetRotX = 0;
    targetRotY = 0;
  };
  hostCard?.addEventListener('pointermove', onPointerMove, { passive: true });
  hostCard?.addEventListener('pointerleave', onPointerLeave, { passive: true });

  // Position all planets on collision-proof quadrant-spaced circular orbits
  let orbitClock = 0;
  const positionActors = (dt: number) => {
    orbitClock += dt;
    const sharedAngle = orbitClock * 0.145;
    for (const actor of actors) {
      // Bounded harmonic offset guarantees >= 62 deg separation between every planet forever
      const angle =
        sharedAngle +
        actor.quadrantOffset +
        actor.driftAmp * Math.sin(orbitClock * actor.driftFreq + actor.driftPhase);
      actor.pivot.position.set(Math.cos(angle) * actor.radius, 0, Math.sin(angle) * actor.radius);
      actor.spinMesh.rotation.y += actor.spinSpeed * dt;
    }
    scene.updateMatrixWorld(true);
    for (const actor of actors) {
      actor.extraTick?.(dt);
    }
  };
  positionActors(0);
  renderer.render(scene, camera);

  // Pause rendering when offscreen or tab hidden
  let visible = true;
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  const animate = (now: number) => {
    if (!visible || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    starUniforms.uTime.value = elapsed;
    stars.rotation.y = elapsed * 0.012;

    orrery.rotation.y += (targetRotY - orrery.rotation.y) * Math.min(1, dt * 4.5);
    orrery.rotation.x += (baseOrreryX + targetRotX - orrery.rotation.x) * Math.min(1, dt * 4.5);

    // Random 3D Chicken Invaders spaceship flyby
    if (!shipActive) {
      shipCooldown -= dt;
      if (shipCooldown <= 0) {
        spawnShip3D();
      }
    } else {
      shipProgress += dt / shipDuration;
      if (shipProgress >= 1) {
        shipActive = false;
        shipGroup.visible = false;
        shipCooldown = 7.5 + Math.random() * 8.5;
      } else {
        evalBezier(shipProgress, shipPos);
        evalBezier(Math.min(1, shipProgress + 0.02), shipNext);
        shipGroup.position.copy(shipPos);
        shipGroup.lookAt(shipNext);
        shipModel.rotation.z = Math.sin(shipProgress * Math.PI * 2) * 0.35 * shipBankSign;
        const pulse = 0.8 + 0.35 * Math.sin(elapsed * 42);
        shipFlames.forEach((f) => f.scale.set(1, pulse, 1));
      }
    }

    positionActors(dt);
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);
  };

  const kick = () => {
    if (!rafId && visible && !document.hidden) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(animate);
    }
  };

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible) kick();
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);
  }

  const onVisibility = () => {
    if (!document.hidden && visible) kick();
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('depi:theme-change', applyThemePalette);

  kick();

  return () => {
    window.cancelAnimationFrame(rafId);
    io?.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('depi:theme-change', applyThemePalette);
    hostCard?.removeEventListener('pointermove', onPointerMove);
    hostCard?.removeEventListener('pointerleave', onPointerLeave);
    nebulaSprites.forEach((sp) => (sp.material as THREE.Material).dispose());
    disposables.forEach((item) => item.dispose());
    renderer.dispose();
  };
}

export function initSpaceScenes(): () => void {
  const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-space-canvas]'));
  if (!canvases.length) return () => {};
  const cleanups = canvases.map((canvas) => mountSpaceCanvas(canvas));
  return () => cleanups.forEach((fn) => fn());
}
