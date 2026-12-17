import { useEffect, useId, useRef, useState } from 'react';

const FLOWER_COLORS = [
  { petals: '#ff4d8d', inner: '#ffd1e3', tip: '#be185d', center: '#fde047' }, // deep rose pink
  { petals: '#ff85b3', inner: '#ffe5f0', tip: '#ec4899', center: '#fbbf24' }, // sakura pink
  { petals: '#ff6f61', inner: '#ffd6cc', tip: '#e11d48', center: '#fef08a' }, // coral hibiscus
  { petals: '#b366ff', inner: '#f3e8ff', tip: '#7e22ce', center: '#fde047' }, // lavender violet
  { petals: '#4fa3ff', inner: '#dbeafe', tip: '#1d4ed8', center: '#fef08a' }, // forget-me-not blue
  { petals: '#f59e0b', inner: '#fef3c7', tip: '#d97706', center: '#9a3412' }, // golden marigold
  { petals: '#e11d48', inner: '#ffe4e6', tip: '#9f1239', center: '#fde047' }, // crimson peony
  { petals: '#a855f7', inner: '#ede9fe', tip: '#6b21a8', center: '#fcd34d' }, // royal lilac
  { petals: '#fb923c', inner: '#ffedd5', tip: '#c2410c', center: '#fef08a' }, // peach tangerine
  { petals: '#34d399', inner: '#d1fae5', tip: '#059669', center: '#fde047' }, // mint blossom
];

/**
 * Full-screen interactive floral canvas:
 * - Gently drifting, shaded multi-layered flowers & curved petals
 * - Tap / click / swipe anywhere on the screen to burst colorful flowers right at your finger
 */
export function FloralBackdropCanvas({ revealed, burstSignal, clearCenter = false }) {
  const canvasRef = useRef(null);
  const revealedRef = useRef(revealed);
  const clearCenterRef = useRef(clearCenter);
  const spawnBurstRef = useRef(null);

  useEffect(() => {
    clearCenterRef.current = clearCenter;
  }, [clearCenter]);

  useEffect(() => {
    if (revealed && !revealedRef.current && spawnBurstRef.current) {
      spawnBurstRef.current(window.innerWidth * 0.5, window.innerHeight * 0.42, 48);
    }
    revealedRef.current = revealed;
  }, [revealed]);

  useEffect(() => {
    if (burstSignal && burstSignal.count && spawnBurstRef.current) {
      spawnBurstRef.current(
        burstSignal.x ?? window.innerWidth * 0.5,
        burstSignal.y ?? window.innerHeight * 0.5,
        burstSignal.count
      );
    }
  }, [burstSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const makeFlower = (spawnAnywhere = true, isBurst = false, bx = 0, by = 0) => {
      const palette = FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)];
      const kindRoll = Math.random();
      const kind = isBurst
        ? kindRoll < 0.6
          ? 'layered'
          : 'petal'
        : kindRoll < 0.38
          ? 'layered'
          : kindRoll < 0.64
            ? 'daisy'
            : 'petal';

      const x = isBurst ? bx + (Math.random() - 0.5) * 18 : Math.random() * width;
      const y = isBurst
        ? by + (Math.random() - 0.5) * 18
        : spawnAnywhere
          ? Math.random() * height
          : -40 - Math.random() * 80;

      const angle = isBurst ? Math.random() * Math.PI * 2 : 0;
      const burstSpeed = isBurst ? 1.8 + Math.random() * 5.2 : 0;

      return {
        x,
        y,
        vx: isBurst ? Math.cos(angle) * burstSpeed : (Math.random() - 0.5) * 0.36,
        vy: isBurst ? Math.sin(angle) * burstSpeed - 1.8 : 0.4 + Math.random() * 0.55,
        size: isBurst ? 9 + Math.random() * 13 : 8 + Math.random() * 12,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (isBurst ? 0.1 : 0.025),
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.3 + Math.random() * 0.65,
        alpha: isBurst ? 0.95 : 0.4 + Math.random() * 0.38,
        petalCount: kind === 'daisy' ? 8 : 5,
        kind,
        palette,
        isBurst,
        life: isBurst ? 1 : Infinity,
      };
    };

    const baseCount = prefersReducedMotion ? 14 : width < 640 ? 26 : 44;
    const items = Array.from({ length: baseCount }, () => makeFlower(true, false));

    const spawnBurst = (x, y, count = 16) => {
      if (prefersReducedMotion) return;
      const maxTotal = width < 640 ? 110 : 170;
      for (let i = 0; i < count && items.length < maxTotal; i++) {
        items.push(makeFlower(false, true, x, y));
      }
    };
    spawnBurstRef.current = spawnBurst;

    // Interactive tap / click anywhere spawns a lovely flower burst
    let lastSwipeTime = 0;
    const onPointerDown = (e) => {
      spawnBurst(e.clientX, e.clientY, width < 640 ? 14 : 18);
    };
    const onPointerMove = (e) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      const now = performance.now();
      if (now - lastSwipeTime > 75) {
        lastSwipeTime = now;
        spawnBurst(e.clientX, e.clientY, 4);
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const drawFlower = (f) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = f.alpha * (f.isBurst ? Math.max(0, f.life) : 1);

      const r = f.size;
      if (f.kind === 'petal') {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.8);
        ctx.bezierCurveTo(r * 0.72, -r * 0.48, r * 0.6, r * 0.62, 0, r * 0.8);
        ctx.bezierCurveTo(-r * 0.6, r * 0.62, -r * 0.72, -r * 0.48, 0, -r * 0.8);
        const grad = ctx.createRadialGradient(0, -r * 0.2, 0, 0, 0, r);
        grad.addColorStop(0, f.palette.inner);
        grad.addColorStop(0.65, f.palette.petals);
        grad.addColorStop(1, f.palette.tip);
        ctx.fillStyle = grad;
        ctx.fill();
      } else {
        const petals = f.petalCount;
        // Outer shaded petal ring
        for (let p = 0; p < petals; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / petals);
          ctx.beginPath();
          if (f.kind === 'daisy') {
            ctx.ellipse(0, -r * 0.65, r * 0.23, r * 0.56, 0, 0, Math.PI * 2);
          } else {
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-r * 0.52, -r * 0.36, -r * 0.48, -r * 1.1, 0, -r * 1.05);
            ctx.bezierCurveTo(r * 0.48, -r * 1.1, r * 0.52, -r * 0.36, 0, 0);
          }
          const grad = ctx.createLinearGradient(0, 0, 0, -r * 1.05);
          grad.addColorStop(0, f.palette.inner);
          grad.addColorStop(0.55, f.palette.petals);
          grad.addColorStop(1, f.palette.tip);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
        }
        // Inner soft highlight petals for realistic depth
        if (f.kind === 'layered') {
          for (let p = 0; p < petals; p++) {
            ctx.save();
            ctx.rotate(((p + 0.5) * Math.PI * 2) / petals);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-r * 0.3, -r * 0.22, -r * 0.28, -r * 0.64, 0, -r * 0.6);
            ctx.bezierCurveTo(r * 0.28, -r * 0.64, r * 0.3, -r * 0.22, 0, 0);
            ctx.fillStyle = f.palette.inner;
            ctx.globalAlpha *= 0.72;
            ctx.fill();
            ctx.restore();
          }
        }
        // Stamens + golden center
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = f.palette.center;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
        ctx.fillStyle = '#b45309';
        ctx.fill();
      }

      ctx.restore();
    };

    let rafId = 0;
    let time = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (let i = items.length - 1; i >= 0; i--) {
        const f = items[i];
        if (!prefersReducedMotion) {
          if (f.isBurst) {
            f.vy += 0.06;
            f.vx *= 0.985;
            f.x += f.vx;
            f.y += f.vy;
            f.rot += f.rotSpeed;
            f.life -= 0.012;
            if (f.life <= 0 || f.y > height + 80) {
              items.splice(i, 1);
              continue;
            }
          } else {
            f.x += f.vx + Math.sin(time * 1.1 + f.swayPhase) * f.swayAmp * 0.45;
            f.y += f.vy;
            f.rot += f.rotSpeed;
            if (f.y > height + 44) {
              Object.assign(f, makeFlower(false, false));
            }
            if (f.x < -50) f.x = width + 40;
            if (f.x > width + 50) f.x = -40;
          }
        }
        if (clearCenterRef.current && revealedRef.current && !f.isBurst) {
          const cx = width * 0.5;
          const cy = Math.min(height * 0.49, 430);
          const rx = Math.min(width * 0.38, 220);
          const ry = Math.min(height * 0.27, 210);
          const normDist = Math.hypot((f.x - cx) / rx, (f.y - cy) / ry);
          if (normDist < 0.95) continue;
        }
        drawFlower(f);
      }
    };

    tick();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="floral-backdrop-canvas" aria-hidden="true" />;
}

/**
 * Large, realistic multi-layered botanical flower bouquet SVG with shaded petals,
 * veined leaves, and stamen detail. Tapping it pops/bounces it and bursts petals!
 */
export function GiantFloralCluster({ className = '', onPop, variant = 'corner' }) {
  const uid = useId().replace(/:/g, '');
  const [popping, setPopping] = useState(false);

  const handleTap = (e) => {
    setPopping(true);
    setTimeout(() => setPopping(false), 520);
    if (onPop) {
      onPop(e.clientX, e.clientY);
    }
  };

  return (
    <button
      type="button"
      onClick={handleTap}
      className={`giant-flower-btn ${className} ${popping ? 'is-popping' : ''}`}
      aria-label="Tap flower to bloom petals"
    >
      <svg
        className="giant-flower-svg"
        viewBox="0 0 420 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Rose Peony Gradient */}
          <radialGradient id={`${uid}-rose`} cx="50%" cy="68%" r="72%">
            <stop offset="0%" stopColor="#ffe0ec" />
            <stop offset="48%" stopColor="#ff5c93" />
            <stop offset="100%" stopColor="#be185d" />
          </radialGradient>
          <radialGradient id={`${uid}-roseInner`} cx="50%" cy="72%" r="70%">
            <stop offset="0%" stopColor="#fff1f5" />
            <stop offset="55%" stopColor="#ff8fab" />
            <stop offset="100%" stopColor="#e11d74" />
          </radialGradient>

          {/* Coral Hibiscus Gradient */}
          <radialGradient id={`${uid}-coral`} cx="50%" cy="75%" r="75%">
            <stop offset="0%" stopColor="#fff1eb" />
            <stop offset="45%" stopColor="#ff7b6b" />
            <stop offset="100%" stopColor="#dc2626" />
          </radialGradient>

          {/* Marigold / Sunflower Gradient */}
          <radialGradient id={`${uid}-gold`} cx="50%" cy="75%" r="75%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </radialGradient>

          {/* Lavender / Iris Gradient */}
          <radialGradient id={`${uid}-lavender`} cx="50%" cy="72%" r="75%">
            <stop offset="0%" stopColor="#f5f3ff" />
            <stop offset="50%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#7e22ce" />
          </radialGradient>

          {/* Sky Blue Hydrangea / Forget-Me-Not Gradient */}
          <radialGradient id={`${uid}-blue`} cx="50%" cy="70%" r="75%">
            <stop offset="0%" stopColor="#eff6ff" />
            <stop offset="55%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#2563eb" />
          </radialGradient>

          {/* Leaf Gradient */}
          <linearGradient id={`${uid}-leaf`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#15803d" />
            <stop offset="55%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#86efac" />
          </linearGradient>
        </defs>

        {/* Lush Veined Botanical Leaves */}
        <g opacity="0.92">
          <path
            d="M72 250 C20 202, 22 128, 86 96 C114 148, 114 206, 72 250 Z"
            fill={`url(#${uid}-leaf)`}
          />
          <path d="M72 250 C78 190, 86 144, 86 96" stroke="#14532d" strokeWidth="2.2" opacity="0.45" />
          <path d="M78 190 L52 164 M82 158 L60 134 M80 185 L100 162" stroke="#14532d" strokeWidth="1.5" opacity="0.35" />

          <path
            d="M196 314 C236 268, 306 258, 344 302 C292 338, 240 338, 196 314 Z"
            fill={`url(#${uid}-leaf)`}
          />
          <path d="M196 314 C252 296, 298 294, 344 302" stroke="#14532d" strokeWidth="2" opacity="0.4" />

          <path
            d="M148 110 C134 52, 174 14, 224 30 C216 78, 188 106, 148 110 Z"
            fill={`url(#${uid}-leaf)`}
          />
          <path d="M148 110 C176 74, 200 50, 224 30" stroke="#14532d" strokeWidth="2" opacity="0.4" />

          <path
            d="M294 176 C334 134, 388 136, 404 182 C362 208, 322 204, 294 176 Z"
            fill={`url(#${uid}-leaf)`}
          />
        </g>

        {/* Tall Purple Lavender / Delphinium Sprigs */}
        <g transform="translate(248, 22) rotate(18)">
          <path d="M18 118 Q22 60 18 4" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
          {[12, 28, 44, 60, 76, 92].map((y, idx) => (
            <g key={y}>
              <ellipse cx={idx % 2 === 0 ? 10 : 26} cy={y} rx="6.5" ry="9.5" fill={`url(#${uid}-lavender)`} />
              <ellipse cx={idx % 2 === 0 ? 25 : 11} cy={y + 4} rx="5.5" ry="8.2" fill="#d8b4fe" />
            </g>
          ))}
        </g>

        {/* GIANT Multi-Layered Pink Peony / Rose (Hero centerpiece flower) */}
        <g transform="translate(158, 188)">
          {/* Outer 8 scalloped broad petals */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-34 -28 -44 -78 0 -86 C44 -78 34 -28 0 0 Z"
              fill={`url(#${uid}-rose)`}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1"
              transform={`rotate(${deg})`}
            />
          ))}
          {/* Mid 6 overlapping petals */}
          {[22, 82, 142, 202, 262, 322].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-26 -20 -32 -56 0 -62 C32 -56 26 -20 0 0 Z"
              fill={`url(#${uid}-roseInner)`}
              transform={`rotate(${deg})`}
            />
          ))}
          {/* Inner cupped petals */}
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-18 -14 -20 -38 0 -42 C20 -38 18 -14 0 0 Z"
              fill="#ffd6e7"
              transform={`rotate(${deg})`}
            />
          ))}
          {/* Realistic Stamens */}
          <circle cx="0" cy="0" r="16" fill="#fde047" />
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line x1="0" y1="0" x2="0" y2="-22" stroke="#f59e0b" strokeWidth="1.5" />
              <circle cx="0" cy="-23" r="2.6" fill="#fef08a" />
            </g>
          ))}
          <circle cx="0" cy="0" r="9" fill="#ea580c" opacity="0.85" />
        </g>

        {/* BIG Golden Marigold / Sunflower */}
        <g transform="translate(282, 212)">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-12 -18 -14 -48 0 -54 C14 -48 12 -18 0 0 Z"
              fill={`url(#${uid}-gold)`}
              transform={`rotate(${deg})`}
            />
          ))}
          {[15, 75, 135, 195, 255, 315].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-10 -14 -10 -34 0 -38 C10 -34 10 -14 0 0 Z"
              fill="#fde047"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="16" fill="#9a3412" />
          <circle cx="0" cy="0" r="11" fill="#7c2d12" />
          <circle cx="-3" cy="-3" r="2" fill="#fed7aa" />
          <circle cx="4" cy="-2" r="2" fill="#fed7aa" />
          <circle cx="0" cy="4" r="2" fill="#fed7aa" />
        </g>

        {/* BIG Sky-Blue Hydrangea / Forget-Me-Not */}
        <g transform="translate(68, 156)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-18 -14 -24 -42 0 -46 C24 -42 18 -14 0 0 Z"
              fill={`url(#${uid}-blue)`}
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="10" fill="#fef08a" />
          <circle cx="0" cy="0" r="5" fill="#f59e0b" />
        </g>

        {/* BIG Coral Hibiscus */}
        <g transform="translate(210, 88)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-22 -16 -28 -52 0 -56 C28 -52 22 -16 0 0 Z"
              fill={`url(#${uid}-coral)`}
              transform={`rotate(${deg})`}
            />
          ))}
          <path d="M0 0 Q10 -14 22 -24" stroke="#fef08a" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="23" cy="-25" r="4" fill="#fde047" />
          <circle cx="17" cy="-29" r="3" fill="#fde047" />
          <circle cx="26" cy="-19" r="3" fill="#fde047" />
          <circle cx="0" cy="0" r="9" fill="#9f1239" />
        </g>

        {/* Lavender Blossom */}
        {variant !== 'compact' && (
          <g transform="translate(110, 294)">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M0 0 C-14 -12 -18 -34 0 -38 C18 -34 14 -12 0 0 Z"
                fill={`url(#${uid}-lavender)`}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="8" fill="#fde047" />
          </g>
        )}

        {/* Crimson Rosebud */}
        <g transform="translate(342, 266)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M0 0 C-14 -10 -18 -30 0 -34 C18 -30 14 -10 0 0 Z"
              fill={`url(#${uid}-coral)`}
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="7" fill="#ffe4e6" />
        </g>
      </svg>
    </button>
  );
}

/**
 * Single big realistic interactive flower used for the birthday Wish Flowers.
 */
export function WishFlowerIcon({ colorSet, size = 76 }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-grad`} cx="50%" cy="72%" r="74%">
          <stop offset="0%" stopColor={colorSet.inner} />
          <stop offset="52%" stopColor={colorSet.petals} />
          <stop offset="100%" stopColor={colorSet.tip} />
        </radialGradient>
      </defs>
      {/* Subtle leaves */}
      <ellipse cx="-22" cy="24" rx="10" ry="18" fill="#4ade80" transform="rotate(-38 -22 24)" opacity="0.9" />
      <ellipse cx="22" cy="24" rx="10" ry="18" fill="#22c55e" transform="rotate(38 22 24)" opacity="0.9" />
      {/* Outer petals */}
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <path
          key={deg}
          d="M0 0 C-16 -12 -20 -38 0 -42 C20 -38 16 -12 0 0 Z"
          fill={`url(#${uid}-grad)`}
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="0.9"
          transform={`rotate(${deg})`}
        />
      ))}
      {/* Inner petals */}
      {[30, 90, 150, 210, 270, 330].map((deg) => (
        <path
          key={deg}
          d="M0 0 C-10 -8 -12 -24 0 -27 C12 -24 10 -8 0 0 Z"
          fill={colorSet.inner}
          opacity="0.88"
          transform={`rotate(${deg})`}
        />
      ))}
      {/* Center + Stamens */}
      <circle cx="0" cy="0" r="8.5" fill={colorSet.center} />
      <circle cx="0" cy="0" r="4" fill="#b45309" opacity="0.7" />
    </svg>
  );
}

/**
 * Row of colorful layered flowers used as a floral divider.
 */
export function FloralDivider() {
  const miniFlowers = [
    { petal: '#ff4d8d', center: '#fde047', size: 22 },
    { petal: '#60a5fa', center: '#fef08a', size: 18 },
    { petal: '#fbbf24', center: '#9a3412', size: 22 },
    { petal: '#c084fc', center: '#fde047', size: 25 },
    { petal: '#ff6f61', center: '#fffbeb', size: 22 },
    { petal: '#34d399', center: '#fde047', size: 18 },
    { petal: '#e11d48', center: '#ffe4e6', size: 22 },
  ];

  return (
    <div className="floral-divider" aria-hidden="true">
      {miniFlowers.map((fl, i) => (
        <span key={i} className="floral-divider-item">
          <svg width={fl.size} height={fl.size} viewBox="-20 -20 40 40">
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M0 0 C-6 -5 -7 -15 0 -17 C7 -15 6 -5 0 0 Z"
                fill={fl.petal}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="4.8" fill={fl.center} />
          </svg>
          {i < miniFlowers.length - 1 && <i className="floral-dot" />}
        </span>
      ))}
    </div>
  );
}

/**
 * Large multi-colored botanical blossoms framing the portrait stage.
 * Clicking/tapping any wreath flower makes it pop and burst petals!
 */
export function PortraitFloralWreath({ onPop }) {
  const ringFlowers = [
    { x: 6, y: 18, petal: '#ff4d8d', inner: '#ffd1e3', center: '#fde047', size: 54, rot: -15 },
    { x: 22, y: 5, petal: '#60a5fa', inner: '#dbeafe', center: '#fef08a', size: 42, rot: 12 },
    { x: 78, y: 5, petal: '#fbbf24', inner: '#fef3c7', center: '#9a3412', size: 44, rot: -10 },
    { x: 94, y: 18, petal: '#c084fc', inner: '#f3e8ff', center: '#fde047', size: 54, rot: 22 },
    { x: 96, y: 52, petal: '#ff6f61', inner: '#ffd6cc', center: '#fffbeb', size: 48, rot: 8 },
    { x: 92, y: 84, petal: '#e11d48', inner: '#ffe4e6', center: '#fde047', size: 56, rot: -18 },
    { x: 75, y: 94, petal: '#34d399', inner: '#d1fae5', center: '#fde047', size: 40, rot: 16 },
    { x: 25, y: 94, petal: '#a855f7', inner: '#ede9fe', center: '#fde047', size: 42, rot: -20 },
    { x: 8, y: 84, petal: '#fbbf24', inner: '#fef3c7', center: '#9a3412', size: 52, rot: 14 },
    { x: 4, y: 52, petal: '#ff85b3', inner: '#ffe5f0', center: '#fde047', size: 48, rot: -8 },
  ];

  return (
    <div className="floral-wreath">
      <div className="petal-ring ring-a" aria-hidden="true" />
      <div className="petal-ring ring-b" aria-hidden="true" />
      {ringFlowers.map((fl, idx) => (
        <button
          key={idx}
          type="button"
          className="wreath-blossom-btn"
          aria-label="Bloom flower"
          onClick={(e) => onPop && onPop(e.clientX, e.clientY)}
          style={{
            left: `${fl.x}%`,
            top: `${fl.y}%`,
            transform: `translate(-50%, -50%) rotate(${fl.rot}deg)`,
            animationDelay: `${idx * 0.4}s`,
          }}
        >
          <svg width={fl.size} height={fl.size} viewBox="-28 -28 56 56">
            <ellipse cx="-12" cy="11" rx="6" ry="11" fill="#4ade80" transform="rotate(-38 -12 11)" opacity="0.88" />
            <ellipse cx="12" cy="11" rx="6" ry="11" fill="#22c55e" transform="rotate(38 12 11)" opacity="0.88" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M0 0 C-9 -7 -11 -22 0 -24 C11 -22 9 -7 0 0 Z"
                fill={fl.petal}
                transform={`rotate(${deg})`}
              />
            ))}
            {[30, 90, 150, 210, 270, 330].map((deg) => (
              <path
                key={deg}
                d="M0 0 C-6 -5 -7 -15 0 -17 C7 -15 6 -5 0 0 Z"
                fill={fl.inner}
                opacity="0.85"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="5.5" fill={fl.center} />
          </svg>
        </button>
      ))}
    </div>
  );
}
