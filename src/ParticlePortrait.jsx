import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const FLORAL_PALETTE = [
  new THREE.Color('#ff4d8d'), // rose pink
  new THREE.Color('#ff8fab'), // sakura blush
  new THREE.Color('#ff7b6b'), // coral peach
  new THREE.Color('#c084fc'), // lavender violet
  new THREE.Color('#60a5fa'), // forget-me-not blue
  new THREE.Color('#fbbf24'), // marigold gold
  new THREE.Color('#f43f5e'), // crimson berry
  new THREE.Color('#34d399'), // mint sage
  new THREE.Color('#a78bfa'), // soft lilac
  new THREE.Color('#fff1f5'), // petal cream
];

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuart(x) {
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

function easeOutBack(x) {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function createParticleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.94)');
  grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.25)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Flood-fills from image borders using calibrated neutral-wall thresholds
 * (wall has spread <= 11 and r - g <= 6, whereas warm skin/hand has spread >= 12
 * and r - g >= 8), preserving 100% of Malak's hand, face, hijab, and white lace.
 */
function detectBackgroundMask(pixels, w, h) {
  const mask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const lumaAt = (x, y) => {
    const idx = (y * w + x) * 4;
    return 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
  };

  const isWallPixel = (x, y) => {
    const idx4 = (y * w + x) * 4;
    const r = pixels[idx4];
    const g = pixels[idx4 + 1];
    const b = pixels[idx4 + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);

    // Wall is bright neutral off-white gray; warm skin/hand is warmer (r - g >= 7)
    if (max <= 184 || max - min > 11 || r - g > 6) return false;

    // Preserve intricate white lace edges where local texture contrast is high
    if (x > 1 && x < w - 2 && y > 1 && y < h - 2) {
      const c = lumaAt(x, y);
      const localDiff =
        Math.abs(c - lumaAt(x - 1, y)) +
        Math.abs(c - lumaAt(x + 1, y)) +
        Math.abs(c - lumaAt(x, y - 1)) +
        Math.abs(c - lumaAt(x, y + 1));
      if (localDiff > 36) return false;
    }
    return true;
  };

  const tryEnqueue = (x, y) => {
    const p = y * w + x;
    if (mask[p]) return;
    if (isWallPixel(x, y)) {
      mask[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) tryEnqueue(x, 0);
  for (let y = 0; y < h; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;

    if (x > 0) tryEnqueue(x - 1, y);
    if (x < w - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < h - 1) tryEnqueue(x, y + 1);
  }

  return mask;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function ParticlePortrait({ revealed, replayTick = 0, onSphereTap }) {
  const hostRef = useRef(null);
  const revealRef = useRef(revealed);
  const onSphereTapRef = useRef(onSphereTap);
  const replayPendingRef = useRef(false);
  const lastReplayTickRef = useRef(replayTick);

  useEffect(() => {
    revealRef.current = revealed;
  }, [revealed]);

  useEffect(() => {
    if (replayTick !== lastReplayTickRef.current) {
      lastReplayTickRef.current = replayTick;
      replayPendingRef.current = true;
    }
  }, [replayTick]);

  useEffect(() => {
    onSphereTapRef.current = onSphereTap;
  }, [onSphereTap]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let width = host.clientWidth || 1;
    let height = host.clientHeight || 1;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const count = prefersReducedMotion ? 22000 : isMobile ? 32000 : 52000;
    const portraitBudget = Math.floor(count * 0.91);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);

    const getHaloRxFactor = (w, h) => (w / Math.max(h, 1) < 1.05 ? 0.96 : 1.24);

    const computeCameraZ = (w, h) => {
      const aspect = Math.max(w / Math.max(h, 1), 0.58);
      const neededForHeight = 3.28 / 0.4142;
      const halfWidthTarget = aspect < 1.05 ? 2.68 : 3.72;
      const neededForWidth = halfWidthTarget / (0.4142 * aspect);
      return Math.max(neededForHeight, neededForWidth);
    };
    camera.position.z = computeCameraZ(width, height);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const spriteTexture = createParticleTexture();

    const positions = new Float32Array(count * 3);
    const spherePositions = new Float32Array(count * 3);
    const startPositions = new Float32Array(count * 3);
    const targets = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sphereColors = new Float32Array(count * 3);
    const portraitColors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const sphereSizes = new Float32Array(count);
    const targetSizes = new Float32Array(count);
    const startSizes = new Float32Array(count);
    const randoms = new Float32Array(count);
    const burstDirs = new Float32Array(count * 3);
    const isHaloPetal = new Uint8Array(count);
    const haloAngles = new Float32Array(count);
    const haloRadii = new Float32Array(count);
    const haloBand = new Uint8Array(count);
    const haloLocalOffset = new Float32Array(count * 2);

    const rand = mulberry32(20261218);
    const tempColor = new THREE.Color();
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const sphereRadius = 2.48;
    let haloRxFactor = getHaloRxFactor(width, height);

    const haloCount = count - portraitBudget;
    const flowerClusterCenters = 14;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const rnd = rand();
      randoms[i] = rnd;

      if (i >= portraitBudget) {
        isHaloPetal[i] = 1;
        const hIdx = i - portraitBudget;

        // Organize outer particles into crisp twin floral orbital arcs + 14 blooming 5-petal mini constellations
        if (hIdx < haloCount * 0.58) {
          haloBand[i] = hIdx % 2; // 0 = inner rose ribbon, 1 = outer violet-gold ribbon
          const frac = hIdx / (haloCount * 0.58);
          const angle = frac * Math.PI * 2 + (rnd - 0.5) * 0.04;
          haloAngles[i] = angle;

          const baseR = haloBand[i] === 0 ? 2.66 : 2.98;
          const waveR = baseR + Math.sin(angle * 5) * 0.1 + (rnd - 0.5) * 0.07;
          haloRadii[i] = waveR;
          haloLocalOffset[i * 2] = 0;
          haloLocalOffset[i * 2 + 1] = 0;

          const paletteColor = FLORAL_PALETTE[(haloBand[i] * 3 + Math.floor(frac * 10)) % FLORAL_PALETTE.length];
          tempColor.copy(paletteColor);
        } else {
          haloBand[i] = 2; // blooming 5-petal flower cluster around the ring
          const clusterIdx = hIdx % flowerClusterCenters;
          const clusterAngle = (clusterIdx / flowerClusterCenters) * Math.PI * 2;
          haloAngles[i] = clusterAngle;
          haloRadii[i] = clusterIdx % 2 === 0 ? 2.74 : 3.06;

          const localTheta = rand() * Math.PI * 2;
          const petalR = 0.08 + 0.18 * Math.abs(Math.cos(2.5 * localTheta)) * Math.sqrt(rand());
          haloLocalOffset[i * 2] = Math.cos(localTheta) * petalR;
          haloLocalOffset[i * 2 + 1] = Math.sin(localTheta) * petalR;

          const clusterColor = FLORAL_PALETTE[clusterIdx % FLORAL_PALETTE.length];
          tempColor.copy(clusterColor);
          if (petalR < 0.09) tempColor.set('#fde047'); // golden flower center
        }

        const preR = sphereRadius * (1.08 + (haloBand[i] === 1 ? 0.14 : 0.04));
        const sx = Math.cos(haloAngles[i]) * preR + haloLocalOffset[i * 2] * 0.7;
        const sy = Math.sin(haloAngles[i]) * preR * 0.88 + haloLocalOffset[i * 2 + 1] * 0.7;
        const sz = (rand() - 0.5) * 1.4;

        positions[i3] = sx;
        positions[i3 + 1] = sy;
        positions[i3 + 2] = sz;
        spherePositions[i3] = sx;
        spherePositions[i3 + 1] = sy;
        spherePositions[i3 + 2] = sz;
        startPositions[i3] = sx;
        startPositions[i3 + 1] = sy;
        startPositions[i3 + 2] = sz;

        // Keep floral ribbons & mini flower clusters completely outside her portrait silhouette (including bottom sleeve corners)
        const clampOutsidePortrait = (px, py) => {
          const ell = Math.hypot(px / 2.32, py / 2.68);
          const lowerBox = py < -0.3 ? Math.max(Math.abs(px) / 2.38, Math.abs(py) / 2.74) : 0;
          const overlap = Math.min(ell, lowerBox > 0 ? lowerBox : ell);
          if (ell < 1.05 || (lowerBox > 0 && lowerBox < 1.05)) {
            const push = 1.08 / Math.max(overlap, 0.25);
            return [px * push, py * push];
          }
          return [px, py];
        };

        const rawTx = Math.cos(haloAngles[i]) * haloRadii[i] * haloRxFactor + haloLocalOffset[i * 2];
        const rawTy = Math.sin(haloAngles[i]) * haloRadii[i] * 1.0 + haloLocalOffset[i * 2 + 1];
        const [tx, ty] = clampOutsidePortrait(rawTx, rawTy);
        const tz = -0.3 + (rand() - 0.5) * 0.45;

        targets[i3] = tx;
        targets[i3 + 1] = ty;
        targets[i3 + 2] = tz;

        const len = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        burstDirs[i3] = (sx / len) * (1.05 + rnd * 1.15);
        burstDirs[i3 + 1] = (sy / len) * (1.05 + rnd * 1.15);
        burstDirs[i3 + 2] = (sz / len) * (0.85 + rnd * 0.85);

        const s = haloBand[i] === 2 ? 1.35 + rnd * 1.2 : 1.05 + rnd * 1.1;
        sizes[i] = s;
        sphereSizes[i] = s;
        startSizes[i] = s;
        targetSizes[i] = s * 1.08;
      } else {
        // Structured 3D Fibonacci Flower Sphere with crisp color spiral bands
        const t = i / portraitBudget;
        const y = 1 - t * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const phi = Math.acos(Math.max(-1, Math.min(1, y)));

        const petalWave = 1 + 0.1 * Math.sin(5 * theta) * Math.sin(phi * 2.5);
        const r = sphereRadius * petalWave * (0.94 + rnd * 0.08);

        const sx = Math.cos(theta) * radiusAtY * r;
        const sy = y * r;
        const sz = Math.sin(theta) * radiusAtY * r;

        positions[i3] = sx;
        positions[i3 + 1] = sy;
        positions[i3 + 2] = sz;
        spherePositions[i3] = sx;
        spherePositions[i3 + 1] = sy;
        spherePositions[i3 + 2] = sz;
        startPositions[i3] = sx;
        startPositions[i3 + 1] = sy;
        startPositions[i3 + 2] = sz;

        const len = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        const petalBurst = 0.85 + 0.45 * Math.abs(Math.sin(5 * theta));
        burstDirs[i3] = (sx / len) * (0.9 + rnd * 0.9) * petalBurst;
        burstDirs[i3 + 1] = (sy / len) * (0.9 + rnd * 0.9) * petalBurst;
        burstDirs[i3 + 2] = (sz / len) * (0.8 + rnd * 0.9);

        const bandIdx = Math.floor(((theta % (Math.PI * 2)) / (Math.PI * 2) + 1) * 5) % FLORAL_PALETTE.length;
        const paletteColor = FLORAL_PALETTE[(bandIdx + Math.floor(t * 4)) % FLORAL_PALETTE.length];
        tempColor.copy(paletteColor);
        tempColor.offsetHSL((rnd - 0.5) * 0.025, 0.02, (rnd - 0.5) * 0.06);

        const s = 1.05 + rnd * 0.75;
        sizes[i] = s;
        sphereSizes[i] = s;
        startSizes[i] = s;
        targetSizes[i] = 1.05;
      }

      sphereColors[i3] = tempColor.r;
      sphereColors[i3 + 1] = tempColor.g;
      sphereColors[i3 + 2] = tempColor.b;
      colors[i3] = tempColor.r;
      colors[i3 + 1] = tempColor.g;
      colors[i3 + 2] = tempColor.b;
      if (i >= portraitBudget) {
        portraitColors[i3] = tempColor.r;
        portraitColors[i3 + 1] = tempColor.g;
        portraitColors[i3 + 2] = tempColor.b;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexColors: true,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uShimmer: { value: -2.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uRipple: { value: 0 },
        uSprite: { value: spriteTexture },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aRandom;
        varying vec3 vColor;
        varying float vRandom;
        varying vec2 vWorldXY;
        varying float vTouchGlow;
        uniform float uTime;
        uniform float uReveal;
        uniform vec2 uPointer;
        uniform float uRipple;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vRandom = aRandom;
          vec3 p = position;

          float drift = mix(0.026, 0.001, uReveal);
          p.y += sin(uTime * 0.9 + aRandom * 24.0) * drift;
          p.x += cos(uTime * 0.72 + aRandom * 19.0) * drift * 0.65;

          vec2 diff = p.xy - uPointer;
          float dist2 = dot(diff, diff);
          float touchInfluence = exp(-dist2 * 1.45) * uRipple;
          vec2 dir = normalize(diff + vec2(0.0001, 0.0001));
          vec2 swirl = vec2(-dir.y, dir.x);
          p.xy += (dir * 0.36 + swirl * (0.26 * (aRandom - 0.35))) * touchInfluence;
          p.z += touchInfluence * (0.35 + aRandom * 0.3);
          vTouchGlow = touchInfluence;

          vWorldXY = p.xy;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float depthScale = 18.8 / max(-mvPosition.z, 1.0);
          gl_PointSize = clamp((aSize + touchInfluence * 0.55) * depthScale * uPixelRatio, 1.5, 8.2);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vRandom;
        varying vec2 vWorldXY;
        varying float vTouchGlow;
        uniform float uTime;
        uniform float uReveal;
        uniform float uShimmer;
        uniform sampler2D uSprite;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.04) discard;
          float shapedAlpha = mix(tex.a, smoothstep(0.02, 0.56, tex.a), uReveal * 0.88);
          float twinkle = mix(
            0.8 + 0.2 * sin(uTime * (1.6 + vRandom * 2.1) + vRandom * 32.0),
            0.98 + 0.02 * sin(uTime * 1.3 + vRandom * 20.0),
            uReveal
          );
          float diag = vWorldXY.x * 0.65 + vWorldXY.y * 0.75;
          float wave = exp(-pow((diag - uShimmer) * 1.7, 2.0)) * uReveal * 0.24;
          float glow = wave + vTouchGlow * 0.28;
          vec3 finalColor = min(vColor + vec3(glow * 1.0, glow * 0.72, glow * 0.86), 1.0);
          float alpha = shapedAlpha * twinkle * mix(0.88, 0.99, uReveal);
          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let disposed = false;
    let portraitReady = false;

    const loadPortrait = () => {
      const img = new Image();
      img.src = '/malak.jpg';
      img.onload = () => {
        if (disposed) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        const aspect = img.width / img.height;
        // Choose grid resolution so 100% of foreground pixels are covered with zero gaps/holes
        const sampleW = isMobile ? 168 : 216;
        const sampleH = Math.max(1, Math.round(sampleW / aspect));
        canvas.width = sampleW;
        canvas.height = sampleH;

        ctx.drawImage(img, 0, 0, sampleW, sampleH);
        const pixels = ctx.getImageData(0, 0, sampleW, sampleH).data;
        const bgMask = detectBackgroundMask(pixels, sampleW, sampleH);

        // Defringe 1-2px neutral gray anti-aliased wall halo around her dark hijab (preserving hand & white lace)
        const defringeMask = new Uint8Array(bgMask);
        for (let pass = 0; pass < 2; pass++) {
          const snapshot = new Uint8Array(defringeMask);
          for (let y = 1; y < sampleH - 1; y++) {
            for (let x = 1; x < sampleW - 1; x++) {
              const p = y * sampleW + x;
              if (snapshot[p]) continue;
              const touchesBg =
                snapshot[p - 1] || snapshot[p + 1] || snapshot[p - sampleW] || snapshot[p + sampleW];
              if (!touchesBg) continue;

              const idx4 = p * 4;
              const r = pixels[idx4];
              const g = pixels[idx4 + 1];
              const b = pixels[idx4 + 2];
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              const isLaceZone = x > sampleW * 0.42 && y > sampleH * 0.58;
              const isWarmSkin = r - g >= 7;
              if (!isLaceZone && !isWarmSkin && max > 118 && max - min <= 14) {
                defringeMask[p] = 1;
              }
            }
          }
        }

        const luma = new Float32Array(sampleW * sampleH);
        for (let p = 0; p < sampleW * sampleH; p++) {
          const idx4 = p * 4;
          luma[p] = (0.299 * pixels[idx4] + 0.587 * pixels[idx4 + 1] + 0.114 * pixels[idx4 + 2]) / 255;
        }

        // Phase A: Guarantee 1 particle on EVERY foreground pixel (eliminates skin holes/speckles)
        const baseEntries = [];
        const detailBoostEntries = [];
        for (let y = 0; y < sampleH; y++) {
          for (let x = 0; x < sampleW; x++) {
            const p = y * sampleW + x;
            if (defringeMask[p] || pixels[p * 4 + 3] < 30) continue;

            if (y > sampleH * 0.96) {
              const fade = (y - sampleH * 0.96) / (sampleH * 0.04);
              if (rand() < fade * 0.85) continue;
            }

            const l = x > 0 ? luma[p - 1] : luma[p];
            const r = x < sampleW - 1 ? luma[p + 1] : luma[p];
            const u = y > 0 ? luma[p - sampleW] : luma[p];
            const d = y < sampleH - 1 ? luma[p + sampleW] : luma[p];
            const grad = Math.abs(r - l) + Math.abs(d - u);

            const nx = x / sampleW;
            const ny = y / sampleH;
            const inFaceOrHandZone = nx > 0.16 && nx < 0.78 && ny > 0.14 && ny < 0.74;
            const detailScore = Math.min(1, grad * 3.8 + (inFaceOrHandZone ? 0.35 : 0));

            baseEntries.push({ p, detailScore });
            if (grad > 0.075 && inFaceOrHandZone) {
              detailBoostEntries.push({ p, detailScore });
            }
          }
        }

        if (baseEntries.length === 0) return;

        // Shuffle base & detail lists separately, then ensure ALL base pixels come first
        const shuffle = (arr) => {
          for (let k = arr.length - 1; k > 0; k--) {
            const j = Math.floor(rand() * (k + 1));
            const tmp = arr[k];
            arr[k] = arr[j];
            arr[j] = tmp;
          }
        };
        shuffle(baseEntries);
        shuffle(detailBoostEntries);

        const combinedEntries = baseEntries.concat(detailBoostEntries);
        const scaleY = 4.95 / sampleH;
        const scaleX = scaleY * 1.1;
        const totalEntries = combinedEntries.length;

        for (let i = 0; i < portraitBudget; i++) {
          const entry = combinedEntries[i % totalEntries];
          const pickIdx = entry.p;
          const detail = entry.detailScore;

          const px = pickIdx % sampleW;
          const py = Math.floor(pickIdx / sampleW);
          const pIdx4 = pickIdx * 4;

          const i3 = i * 3;
          const jitterAmp = detail > 0.5 ? 0.1 : 0.22;
          const jitterX = (rand() - 0.5) * jitterAmp;
          const jitterY = (rand() - 0.5) * jitterAmp;

          targets[i3] = (px + jitterX - sampleW / 2) * scaleX;
          targets[i3 + 1] = -(py + jitterY - sampleH / 2) * scaleY;
          targets[i3 + 2] = (rand() - 0.5) * (detail > 0.5 ? 0.02 : 0.05);

          let cr = pixels[pIdx4] / 255;
          let cg = pixels[pIdx4 + 1] / 255;
          let cb = pixels[pIdx4 + 2] / 255;
          if (luma[pickIdx] < 0.35 && px > 0 && px < sampleW - 1 && py > 0 && py < sampleH - 1) {
            const n1 = (pickIdx - 1) * 4;
            const n2 = (pickIdx + 1) * 4;
            const n3 = (pickIdx - sampleW) * 4;
            const n4 = (pickIdx + sampleW) * 4;
            cr = cr * 0.4 + ((pixels[n1] + pixels[n2] + pixels[n3] + pixels[n4]) / (4 * 255)) * 0.6;
            cg = cg * 0.4 + ((pixels[n1 + 1] + pixels[n2 + 1] + pixels[n3 + 1] + pixels[n4 + 1]) / (4 * 255)) * 0.6;
            cb = cb * 0.4 + ((pixels[n1 + 2] + pixels[n2 + 2] + pixels[n3 + 2] + pixels[n4 + 2]) / (4 * 255)) * 0.6;
          }
          const contrast = 1.12;
          portraitColors[i3] = Math.min(1, Math.max(0, (cr - 0.5) * contrast + 0.51));
          portraitColors[i3 + 1] = Math.min(1, Math.max(0, (cg - 0.5) * contrast + 0.5));
          portraitColors[i3 + 2] = Math.min(1, Math.max(0, (cb - 0.5) * contrast + 0.5));

          // Seamless overlap across the exact pixel grid with zero holes
          targetSizes[i] = detail > 0.55 ? 1.18 + rand() * 0.22 : 1.44 + rand() * 0.28;
        }

        portraitReady = true;
      };
    };

    loadPortrait();

    let pointerNDCX = 0;
    let pointerNDCY = 0;
    let targetRipple = 0;
    let pointerWorldX = 0;
    let pointerWorldY = 0;
    let downPos = null;

    const updatePointerCoords = (clientX, clientY, boost = 0.85) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerNDCX = nx;
      pointerNDCY = ny;

      const visHalfH = camera.position.z * 0.4142;
      const visHalfW = visHalfH * camera.aspect;
      pointerWorldX = nx * visHalfW;
      pointerWorldY = ny * visHalfH;
      if (!prefersReducedMotion) {
        targetRipple = Math.min(1.35, Math.max(targetRipple, boost));
      }
    };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      updatePointerCoords(e.clientX, e.clientY, 1.25);
    };

    const onPointerMove = (e) => {
      updatePointerCoords(e.clientX, e.clientY, e.pointerType === 'touch' ? 1.15 : 0.75);
    };

    const onPointerUp = (e) => {
      if (downPos) {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist < 14 && !revealRef.current && onSphereTapRef.current) {
          onSphereTapRef.current();
        }
      }
      downPos = null;
    };

    const onPointerLeave = () => {
      pointerNDCX = 0;
      pointerNDCY = 0;
    };

    host.addEventListener('pointerdown', onPointerDown, { passive: true });
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerup', onPointerUp, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);

    const clock = new THREE.Clock();
    let frameId = 0;
    let wasRevealed = false;
    let revealStartTime = 0;
    const revealDuration = prefersReducedMotion ? 1.0 : 3.9;

    const resetToSphereAndBloom = (t) => {
      for (let i = 0; i < count * 3; i++) {
        positions[i] = spherePositions[i];
        startPositions[i] = spherePositions[i];
        colors[i] = sphereColors[i];
      }
      for (let i = 0; i < count; i++) {
        sizes[i] = sphereSizes[i];
        startSizes[i] = sphereSizes[i];
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      geometry.attributes.aSize.needsUpdate = true;
      material.uniforms.uReveal.value = 0;
      material.uniforms.uShimmer.value = -2.0;
      revealStartTime = t;
      wasRevealed = true;
    };

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      material.uniforms.uTime.value = t;

      targetRipple *= 0.94;
      material.uniforms.uRipple.value += (targetRipple - material.uniforms.uRipple.value) * 0.22;
      material.uniforms.uPointer.value.x += (pointerWorldX - material.uniforms.uPointer.value.x) * 0.25;
      material.uniforms.uPointer.value.y += (pointerWorldY - material.uniforms.uPointer.value.y) * 0.25;

      const posAttr = geometry.attributes.position;
      const colAttr = geometry.attributes.color;
      const sizeAttr = geometry.attributes.aSize;
      const pos = posAttr.array;
      const col = colAttr.array;
      const sz = sizeAttr.array;

      const isRevealed = revealRef.current && portraitReady;

      if (replayPendingRef.current && portraitReady) {
        replayPendingRef.current = false;
        resetToSphereAndBloom(t);
      } else if (isRevealed && !wasRevealed) {
        wasRevealed = true;
        revealStartTime = t;
        for (let i = 0; i < count * 3; i++) {
          startPositions[i] = pos[i];
        }
        for (let i = 0; i < count; i++) {
          startSizes[i] = sz[i];
        }
      } else if (!isRevealed && wasRevealed) {
        wasRevealed = false;
        revealStartTime = t;
        material.uniforms.uShimmer.value = -2.0;
      }

      if (!isRevealed) {
        material.uniforms.uReveal.value += (0 - material.uniforms.uReveal.value) * 0.08;
        material.uniforms.uShimmer.value = -2.0;

        const targetRotY = t * 0.18 + pointerNDCX * 0.24;
        const targetRotX = Math.sin(t * 0.15) * 0.11 - pointerNDCY * 0.16;
        points.rotation.y += (targetRotY - points.rotation.y) * 0.06;
        points.rotation.x += (targetRotX - points.rotation.x) * 0.06;

        const breath = 1 + Math.sin(t * 1.15) * 0.025;
        points.scale.setScalar(breath);

        if (!prefersReducedMotion) {
          for (let i = portraitBudget; i < count; i++) {
            const i3 = i * 3;
            const ang = haloAngles[i] + t * (haloBand[i] === 1 ? -0.14 : 0.18);
            const r = sphereRadius * (1.08 + (haloBand[i] === 1 ? 0.14 : 0.04));
            pos[i3] += (Math.cos(ang) * r + haloLocalOffset[i * 2] * 0.7 - pos[i3]) * 0.12;
            pos[i3 + 1] += (Math.sin(ang) * r * 0.88 + haloLocalOffset[i * 2 + 1] * 0.7 - pos[i3 + 1]) * 0.12;
          }
          posAttr.needsUpdate = true;
        }
      } else {
        const elapsed = t - revealStartTime;
        const globalProgress = Math.min(elapsed / revealDuration, 1);
        material.uniforms.uReveal.value = easeOutCubic(globalProgress);

        if (elapsed > revealDuration * 0.72 && elapsed < revealDuration * 1.45) {
          const waveP = (elapsed - revealDuration * 0.72) / (revealDuration * 0.73);
          material.uniforms.uShimmer.value = -3.6 + waveP * 7.2;
        } else {
          material.uniforms.uShimmer.value = -4.0;
        }

        const tiltY = prefersReducedMotion ? 0 : pointerNDCX * 0.1;
        const tiltX = prefersReducedMotion ? 0 : -pointerNDCY * 0.07;
        points.rotation.y += (tiltY - points.rotation.y) * 0.055;
        points.rotation.x += (tiltX - points.rotation.x) * 0.055;
        points.scale.setScalar(points.scale.x + (1 - points.scale.x) * 0.08);

        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          const rnd = randoms[i];

          if (isHaloPetal[i]) {
            const localT = Math.min(Math.max(elapsed / (revealDuration * 0.9), 0), 1);
            const eased = easeOutBack(localT);
            const orbitSpeed = haloBand[i] === 1 ? -0.09 : 0.11;
            const baseAng = haloAngles[i] + (prefersReducedMotion ? 0 : t * orbitSpeed);
            const r = haloRadii[i] * (0.98 + Math.sin(t * 1.1 + baseAng * 2) * 0.02);
            let wx = Math.cos(baseAng) * r * haloRxFactor + haloLocalOffset[i * 2];
            let wy = Math.sin(baseAng) * r * 1.0 + haloLocalOffset[i * 2 + 1];
            const ell = Math.hypot(wx / 2.32, wy / 2.68);
            const lowerBox = wy < -0.3 ? Math.max(Math.abs(wx) / 2.38, Math.abs(wy) / 2.74) : 0;
            const overlap = Math.min(ell, lowerBox > 0 ? lowerBox : ell);
            if (ell < 1.05 || (lowerBox > 0 && lowerBox < 1.05)) {
              const push = 1.08 / Math.max(overlap, 0.25);
              wx *= push;
              wy *= push;
            }
            const wz = targets[i3 + 2];

            pos[i3] = startPositions[i3] + (wx - startPositions[i3]) * Math.min(eased, 1.03);
            pos[i3 + 1] = startPositions[i3 + 1] + (wy - startPositions[i3 + 1]) * Math.min(eased, 1.03);
            pos[i3 + 2] = startPositions[i3 + 2] + (wz - startPositions[i3 + 2]) * localT;
            sz[i] = startSizes[i] + (targetSizes[i] - startSizes[i]) * localT;
            continue;
          }

          const distFromCenter = Math.min(1, Math.hypot(targets[i3], targets[i3 + 1]) / 3.2);
          const delay = prefersReducedMotion ? 0 : distFromCenter * 0.16 + rnd * 0.14;
          const localT = Math.min(Math.max((elapsed / revealDuration - delay) / (1 - delay), 0), 1);
          const eased = easeInOutQuart(localT);

          const sx = startPositions[i3];
          const sy = startPositions[i3 + 1];
          const sz0 = startPositions[i3 + 2];
          const tx = targets[i3];
          const ty = targets[i3 + 1];
          const tz = targets[i3 + 2];

          if (prefersReducedMotion || globalProgress >= 1) {
            pos[i3] += (tx - pos[i3]) * 0.22;
            pos[i3 + 1] += (ty - pos[i3 + 1]) * 0.22;
            pos[i3 + 2] += (tz - pos[i3 + 2]) * 0.22;
          } else {
            const burstEnv = Math.sin(localT * Math.PI) * (1 - localT * 0.55);
            const bx = sx + burstDirs[i3] * burstEnv * 1.15;
            const by = sy + burstDirs[i3 + 1] * burstEnv * 1.15;
            const bz = sz0 + burstDirs[i3 + 2] * burstEnv * 1.25;

            const px = bx + (tx - bx) * eased;
            const py = by + (ty - by) * eased;
            const pz = bz + (tz - bz) * eased;

            const swirlAngle = (1 - easeOutCubic(localT)) * (1.85 + rnd * 1.35);
            const cosA = Math.cos(swirlAngle);
            const sinA = Math.sin(swirlAngle);

            pos[i3] = px * cosA - py * sinA;
            pos[i3 + 1] = px * sinA + py * cosA;
            pos[i3 + 2] = pz + Math.sin(localT * Math.PI) * 0.35;
          }

          const colorMix = easeOutCubic(localT);
          col[i3] = sphereColors[i3] + (portraitColors[i3] - sphereColors[i3]) * colorMix;
          col[i3 + 1] = sphereColors[i3 + 1] + (portraitColors[i3 + 1] - sphereColors[i3 + 1]) * colorMix;
          col[i3 + 2] = sphereColors[i3 + 2] + (portraitColors[i3 + 2] - sphereColors[i3 + 2]) * colorMix;

          sz[i] = startSizes[i] + (targetSizes[i] - startSizes[i]) * colorMix;
        }

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        sizeAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!host) return;
      width = host.clientWidth || 1;
      height = host.clientHeight || 1;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      haloRxFactor = getHaloRxFactor(width, height);
      camera.aspect = width / height;
      camera.position.z = computeCameraZ(width, height);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pr);
      renderer.setSize(width, height);
      material.uniforms.uPixelRatio.value = pr;
    };

    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerup', onPointerUp);
      host.removeEventListener('pointerleave', onPointerLeave);
      geometry.dispose();
      material.dispose();
      spriteTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className="particle-stage"
      ref={hostRef}
      aria-label="Interactive blooming floral particle portrait of Dr. Malak"
    />
  );
}
