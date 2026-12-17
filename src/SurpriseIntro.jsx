import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight, mobile-first pre-entry Train Departure -> Birthday Surprise flow:
 * 1. 'departure' -> "Before any cake... take the window seat. Let's go to India!"
 * 2. 'riding'    -> Mountains speed past the window as train travels Algeria -> India
 * 3. 'gate'      -> Arrived in India: "Unfold your surprise"
 * 4. 'cake'      -> Pink floral birthday cake with glowing candle ("Blow the candle")
 * 5. 'blown'     -> Candle flame vanishes with gentle breeze & smoke wisps
 * 6. 'countdown' -> Smooth 3 · 2 · 1 countdown before entering the 5-Stop Journey
 */
export default function SurpriseIntro({
  onSpeedChange,
  onStationChange,
  onEnterMain,
  onDone,
}) {
  const [stage, setStage] = useState('departure');
  const [countNum, setCountNum] = useState(3);
  const timersRef = useRef([]);

  useEffect(() => {
    const img = new Image();
    img.src = '/malak.jpg';
    const babyImg = new Image();
    babyImg.src = '/baby-flowers.jpg';
    onStationChange?.('Departure · Algeria Platform');
    onSpeedChange?.('cruising');
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleGoToIndia = () => {
    if (stage !== 'departure') return;
    setStage('riding');
    onSpeedChange?.('fast');
    onStationChange?.('Crossing mountains → India');

    const rideMs = prefersReducedMotion ? 700 : 2800;
    later(() => {
      onSpeedChange?.('cruising');
      onStationChange?.('Arrived · India Station ✿');
      setStage('gate');
    }, rideMs);
  };

  const handleUnfold = () => {
    setStage('cake');
    onStationChange?.('India Station · Birthday Wish');
  };

  const handleBlowCandle = () => {
    if (stage !== 'cake') return;
    setStage('blown');

    const blownDelay = prefersReducedMotion ? 400 : 1150;
    const stepMs = prefersReducedMotion ? 450 : 850;

    later(() => {
      setCountNum(3);
      setStage('countdown');
      onSpeedChange?.('fast');
      onStationChange?.('Journey Ahead · Stop I');

      later(() => setCountNum(2), stepMs);
      later(() => setCountNum(1), stepMs * 2);
      later(() => setCountNum(0), stepMs * 3);
      later(() => {
        setStage('exiting');
        onSpeedChange?.('cruising');
        onEnterMain?.();
      }, stepMs * 3 + (prefersReducedMotion ? 350 : 700));
      later(() => {
        onDone?.();
      }, stepMs * 3 + (prefersReducedMotion ? 650 : 1350));
    }, blownDelay);
  };

  return (
    <div
      className={`intro-screen stage-${stage}`}
      role="dialog"
      aria-modal="true"
      aria-label="Train journey and birthday surprise for Dr. Malak"
    >
      {stage === 'departure' && (
        <div className="intro-card intro-departure-card">
          <div className="intro-kicker">🚂 PLATFORM 18 · ALGERIA → INDIA</div>
          <div className="intro-bloom-emblem" aria-hidden="true">
            🪟⛰️
          </div>
          <h1 className="intro-title">
            Take the window seat,
            <br />
            <em>Dr. Malak.</em>
          </h1>
          <p className="intro-copy">
            Before any cake or birthday surprises… let&apos;s hop on a train, watch the mountains
            roll past the window, and head all the way to India.
          </p>
          <button type="button" className="intro-primary-btn" onClick={handleGoToIndia}>
            Let&apos;s Go to India <span>🚆✿</span>
          </button>
        </div>
      )}

      {stage === 'riding' && (
        <div className="train-ride-hud">
          <div className="intro-kicker">LOOK OUTSIDE THE WINDOW · EN ROUTE</div>
          <div className="ride-route-bar">
            <span className="ride-city">Algeria</span>
            <span className="ride-track">
              <i className="ride-train-icon">🚆</i>
            </span>
            <span className="ride-city">India</span>
          </div>
          <p className="ride-caption">
            Passing misty mountain peaks and flower valleys… arriving with your surprise.
          </p>
        </div>
      )}

      {stage === 'gate' && (
        <div className="intro-card intro-gate-card">
          <div className="intro-kicker">ARRIVED IN INDIA · FOR DR. MALAK</div>
          <div className="intro-bloom-emblem" aria-hidden="true">
            🌸
          </div>
          <h1 className="intro-title">
            A little surprise is
            <br />
            <em>waiting to unfold.</em>
          </h1>
          <p className="intro-copy">
            We made it to India! Take a quiet breath, tap below, and celebrate before the rest of
            our 5-stop train journey continues.
          </p>
          <button type="button" className="intro-primary-btn" onClick={handleUnfold}>
            Unfold your surprise <span>✿</span>
          </button>
        </div>
      )}

      {(stage === 'cake' || stage === 'blown') && (
        <div className="intro-card intro-cake-card">
          <div className="intro-kicker">MAKE A WISH · DR. MALAK</div>
          <h2 className="intro-cake-title">
            {stage === 'cake' ? (
              <>
                Blow the <em>candle.</em>
              </>
            ) : (
              <>
                Wish sent <em>to the sky.</em>
              </>
            )}
          </h2>

          <button
            type="button"
            className="cake-tap-area"
            onClick={handleBlowCandle}
            disabled={stage !== 'cake'}
            aria-label="Tap to blow the birthday candle"
          >
            <svg
              className="birthday-cake-svg"
              viewBox="0 0 280 270"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(253, 224, 71, 0.72)" />
                  <stop offset="55%" stopColor="rgba(251, 146, 60, 0.25)" />
                  <stop offset="100%" stopColor="rgba(251, 146, 60, 0)" />
                </radialGradient>
                <linearGradient id="cakeTierTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff9ec2" />
                  <stop offset="100%" stopColor="#f472b6" />
                </linearGradient>
                <linearGradient id="cakeTierBot" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff7aa8" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
                <linearGradient id="plateGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#fbcfe8" />
                  <stop offset="50%" stopColor="#fff5f9" />
                  <stop offset="100%" stopColor="#fbcfe8" />
                </linearGradient>
              </defs>

              <circle className="candle-halo" cx="140" cy="46" r="44" fill="url(#flameGlow)" />

              <g className="candle-smoke" aria-hidden="true">
                <path
                  className="smoke-wisp wisp-1"
                  d="M140 60 C134 48, 146 38, 138 22"
                  stroke="#9d4b72"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.55"
                />
                <path
                  className="smoke-wisp wisp-2"
                  d="M142 58 C150 45, 136 33, 145 18"
                  stroke="#c084fc"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.5"
                />
              </g>

              <g className="blow-breeze" aria-hidden="true">
                <path d="M90 52 Q112 44 128 50" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M84 62 Q108 58 124 62" stroke="#ffe4ef" strokeWidth="2" strokeLinecap="round" />
              </g>

              <g className="candle-flame">
                <path
                  d="M140 22 C149 34, 151 48, 140 54 C129 48, 131 34, 140 22 Z"
                  fill="#fb923c"
                />
                <path
                  d="M140 30 C145 38, 146 47, 140 51 C134 47, 135 38, 140 30 Z"
                  fill="#fef08a"
                />
              </g>

              <line x1="140" y1="54" x2="140" y2="62" stroke="#4a1530" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="133" y="62" width="14" height="44" rx="5" fill="#fff5f9" stroke="#f472b6" strokeWidth="1.5" />
              <path d="M134 73 L146 68 M134 84 L146 79 M134 95 L146 90" stroke="#ff5c93" strokeWidth="3.2" strokeLinecap="round" />

              <rect x="76" y="104" width="128" height="52" rx="14" fill="url(#cakeTierTop)" />
              <path
                d="M76 116 C76 107, 84 104, 92 104 L188 104 C196 104, 204 107, 204 116 L204 122 C196 122, 194 134, 188 134 C182 134, 180 120, 172 120 C164 120, 162 138, 154 138 C146 138, 144 122, 136 122 C128 122, 126 135, 118 135 C110 135, 108 121, 100 121 C92 121, 90 132, 84 132 C78 132, 76 122, 76 122 Z"
                fill="#fff5f9"
              />

              <rect x="50" y="152" width="180" height="64" rx="16" fill="url(#cakeTierBot)" />
              <path
                d="M50 164 C50 155, 58 152, 66 152 L214 152 C222 152, 230 155, 230 164 L230 172 C222 172, 220 186, 212 186 C204 186, 202 172, 192 172 C182 172, 180 190, 170 190 C160 190, 158 173, 148 173 C138 173, 136 187, 126 187 C116 187, 114 172, 104 172 C94 172, 92 188, 82 188 C72 188, 70 172, 60 172 C52 172, 50 172, 50 172 Z"
                fill="#ffe4ef"
              />

              <g transform="translate(96, 142)">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle key={deg} cx="0" cy="-5" r="3.5" fill="#60a5fa" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.5" fill="#fde047" />
              </g>
              <g transform="translate(140, 144)">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle key={deg} cx="0" cy="-5.5" r="3.8" fill="#fbbf24" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.8" fill="#ea580c" />
              </g>
              <g transform="translate(184, 142)">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle key={deg} cx="0" cy="-5" r="3.5" fill="#c084fc" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.5" fill="#fde047" />
              </g>

              <g transform="translate(86, 200)">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle key={deg} cx="0" cy="-5" r="3.6" fill="#ff7b6b" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.5" fill="#fffbeb" />
              </g>
              <g transform="translate(140, 202)">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle key={deg} cx="0" cy="-6" r="4" fill="#ff4d8d" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.8" fill="#fde047" />
              </g>
              <g transform="translate(194, 200)">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle key={deg} cx="0" cy="-5" r="3.6" fill="#34d399" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.5" fill="#fde047" />
              </g>

              <ellipse cx="140" cy="218" rx="108" ry="12" fill="url(#plateGrad)" stroke="#f472b6" strokeWidth="1.5" />
              <path d="M122 228 L158 228 L166 248 L114 248 Z" fill="#fbcfe8" />
              <ellipse cx="140" cy="249" rx="46" ry="7" fill="#f9a8d4" />
            </svg>
          </button>

          {stage === 'cake' ? (
            <button type="button" className="intro-primary-btn" onClick={handleBlowCandle}>
              Blow the candle <span>🌬️</span>
            </button>
          ) : (
            <div className="intro-wish-status">Your birthday wish is glowing… ✨</div>
          )}
        </div>
      )}

      {(stage === 'countdown' || stage === 'exiting') && (
        <div className="intro-countdown-wrap">
          <div className="intro-kicker">CONTINUING THE JOURNEY · 5 SCENIC STOPS</div>
          <div className="countdown-number" key={countNum}>
            {countNum > 0 ? countNum : '✿'}
          </div>
          <p className="countdown-label">
            {countNum > 0 ? 'All aboard, Dr. Malak…' : 'Happy Birthday, Dr. Malak!'}
          </p>
        </div>
      )}
    </div>
  );
}
