import { useEffect, useRef, useState } from 'react';
import ParticlePortrait from './ParticlePortrait.jsx';
import {
  AwardsChapter,
  FaithAndGrowthChapter,
  MemoriesChapter,
} from './PersonalGarden.jsx';
import SurpriseIntro from './SurpriseIntro.jsx';
import TrainWindowScene from './TrainWindowScene.jsx';
import { birthdayMusic } from './birthdayMusic.js';
import {
  FloralBackdropCanvas,
  FloralDivider,
  GiantFloralCluster,
  PortraitFloralWreath,
  WishFlowerIcon,
} from './FloralGarden.jsx';

const CHAPTERS = [
  { id: 0, short: 'Window', label: 'Stop I · Window Seat Portrait' },
  { id: 1, short: 'Wishes', label: 'Stop II · Meadow of Five Wishes' },
  { id: 2, short: 'Miles', label: 'Stop III · Quiet Miles & Growth' },
  { id: 3, short: 'Awards', label: 'Stop IV · Laughter Car Awards' },
  { id: 4, short: 'Arrival', label: 'Final Stop · Little Chapters of Us' },
];

const WISH_FLOWERS = [
  {
    id: 'rose',
    label: 'Faith',
    wish: 'May Allah fill your heart with tranquility whenever you listen to the Qur’an and bless every step of your life.',
    colors: { petals: '#ff4d8d', inner: '#ffd1e3', tip: '#be185d', center: '#fde047' },
  },
  {
    id: 'gold',
    label: 'Medicine',
    wish: 'For wise hands, clear focus through French & English coursework, and a bright future as Dr. Malak.',
    colors: { petals: '#fbbf24', inner: '#fef3c7', tip: '#d97706', center: '#9a3412' },
  },
  {
    id: 'lavender',
    label: 'English',
    wish: 'For the brave girl who stopped feeling shy and started owning her voice—keep speaking boldly.',
    colors: { petals: '#b366ff', inner: '#f3e8ff', tip: '#7e22ce', center: '#fde047' },
  },
  {
    id: 'coral',
    label: 'Laughter',
    wish: 'For 10/10 laughs over the silliest jokes and turning even "boring" days into our favorite memories.',
    colors: { petals: '#ff6f61', inner: '#ffd6cc', tip: '#dc2626', center: '#fef08a' },
  },
  {
    id: 'blue',
    label: 'Friendship',
    wish: 'For warm afternoons with your closest friends and a real friendship that reaches effortlessly from India to Algeria.',
    colors: { petals: '#4fa3ff', inner: '#dbeafe', tip: '#1d4ed8', center: '#fef08a' },
  },
];

const BABY_DELIVERIES = [
  {
    src: '/baby-flowers.jpg',
    alt: 'Tiny gentleman in a black suit delivering red roses',
    quote:
      "Me dressed in my best suit at 3 AM, arriving from India to Algeria to hand-deliver these roses and ask: 'So… how are my laughs now, Dr. Malak?'",
    note: 'Status: 100% serious gentleman · 0% boring · Please accept immediately.',
  },
  {
    src: '/baby-flowers-2.jpg',
    alt: 'Tiny gentleman sitting down with a For You card and red roses',
    quote:
      "Wait—I sat down because the walk from India to Algeria was long, and I even wrote a tiny 'For You ♡' card on the roses.",
    note: 'Doctor’s orders: 1000mg of red roses & mandatory giggles.',
  },
  {
    src: '/baby-flowers-3.jpg',
    alt: 'Tiny gentleman upside down on the rug holding For You roses',
    quote:
      "Update: I tripped over my own tiny suit shoes, landed upside down, and STILL refused to drop Dr. Malak's birthday roses.",
    note: 'Dedication level: 10/10 · Balance level: questionable.',
  },
  {
    src: '/baby-flowers-4.jpg',
    alt: 'Tiny gentleman riding a plush horse with a Love You tag and pink roses',
    quote:
      "Train wasn't fast enough so I upgraded to a noble steed with pink & red roses. Happy Birthday, Dr. Malak!",
    note: 'Express horseback delivery · Payment accepted in laughs only.',
  },
];

function NextChapterPortal({ kicker, teaser, buttonLabel, onNext, locked, lockHint }) {
  return (
    <div className={`next-chapter-portal ${locked ? 'is-locked' : ''}`}>
      <div className="portal-kicker">{kicker}</div>
      <p className="portal-teaser">{locked ? lockHint : teaser}</p>
      {!locked ? (
        <button type="button" className="portal-btn" onClick={onNext}>
          {buttonLabel} <span>→</span>
        </button>
      ) : (
        <button type="button" className="portal-skip-link" onClick={onNext}>
          Or peek ahead anyway →
        </button>
      )}
    </div>
  );
}

export default function App() {
  const [entered, setEntered] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [windowSpeed, setWindowSpeed] = useState('cruising');
  const [introStation, setIntroStation] = useState('Departure · Algeria Platform');
  const [page, setPage] = useState(0);
  const [maxUnlockedPage, setMaxUnlockedPage] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [letterOpen, setLetterOpen] = useState(false);
  const [activeWish, setActiveWish] = useState(WISH_FLOWERS[0]);
  const [burstSignal, setBurstSignal] = useState(null);
  const [babyModalOpen, setBabyModalOpen] = useState(false);
  const [babyBoop, setBabyBoop] = useState(0);
  const [musicState, setMusicState] = useState({ playing: false, muted: false });
  const userMutedRef = useRef(false);

  useEffect(() => {
    birthdayMusic.onStateChange = setMusicState;

    // Attempt immediate autoplay; if browser blocks until first tap, start automatically on first gesture
    birthdayMusic.start();

    const unlockOnGesture = () => {
      if (!userMutedRef.current && !birthdayMusic.isPlaying) {
        birthdayMusic.start();
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        birthdayMusic.pauseTemporary();
      } else if (!userMutedRef.current) {
        birthdayMusic.resumeIfActive();
      }
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      document.removeEventListener('visibilitychange', onVisibility);
      birthdayMusic.onStateChange = null;
      birthdayMusic.pauseTemporary();
    };
  }, []);

  const handleToggleMusic = (e) => {
    e.stopPropagation();
    if (musicState.playing && !musicState.muted) {
      userMutedRef.current = true;
      birthdayMusic.setMuted(true);
    } else {
      userMutedRef.current = false;
      birthdayMusic.setMuted(false);
    }
  };

  const currentDelivery = BABY_DELIVERIES[babyBoop % BABY_DELIVERIES.length];

  const triggerBurst = (x, y, count = 24) => {
    setBurstSignal({ x, y, count, id: Date.now() + Math.random() });
  };

  const handleCelebrateWithFlowers = (e) => {
    triggerBurst(e.clientX, e.clientY, 60);
    setBabyBoop(0);
    // Warm-cache all 4 baby delivery photos so tapping through them is instant
    BABY_DELIVERIES.forEach((item) => {
      const pre = new Image();
      pre.src = item.src;
    });
    setBabyModalOpen(true);
  };

  const goToPage = (targetPage, e) => {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, targetPage));
    setPage(clamped);
    setMaxUnlockedPage((prev) => Math.max(prev, clamped));
    setWindowSpeed('fast');
    setTimeout(() => setWindowSpeed('cruising'), 950);
    if (e && typeof e.clientX === 'number') {
      triggerBurst(e.clientX, e.clientY, 26);
    } else {
      triggerBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, 24);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReplay = (e) => {
    triggerBurst(e.clientX, e.clientY, 34);
    setRevealed(true);
    setReplayTick((t) => t + 1);
  };

  const handleWishSelect = (flower, e) => {
    setActiveWish(flower);
    triggerBurst(e.clientX, e.clientY, 26);
  };

  return (
    <>
      <TrainWindowScene
        speed={windowSpeed}
        stationLabel={entered ? CHAPTERS[page].label : introStation}
      />
      <button
        type="button"
        className={`music-pill ${musicState.playing ? 'is-playing' : ''}`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={handleToggleMusic}
        aria-label={musicState.playing ? 'Mute birthday song' : 'Play birthday song'}
      >
        {musicState.playing ? '🎶 Birthday Song' : musicState.muted ? '🔇 Muted' : '🎵 Birthday Song'}
      </button>
      {!introDone && (
        <SurpriseIntro
          onSpeedChange={setWindowSpeed}
          onStationChange={setIntroStation}
          onEnterMain={() => setEntered(true)}
          onDone={() => setIntroDone(true)}
        />
      )}
      {entered && (
        <main className="main-website-enter train-cabin-main">
          <FloralBackdropCanvas
            revealed={revealed}
            burstSignal={burstSignal}
            clearCenter={page === 0}
          />
          <div className="garden-glow glow-one" aria-hidden="true" />
          <div className="garden-glow glow-two" aria-hidden="true" />
          <div className="garden-glow glow-three" aria-hidden="true" />

          <GiantFloralCluster className="corner-bouquet top-left" onPop={triggerBurst} />
          <GiantFloralCluster className="corner-bouquet top-right" onPop={triggerBurst} />

          {/* Train Journey Route Stepper */}
          <nav className="adventure-nav train-route-nav" aria-label="Train journey stops">
            <button
              type="button"
              className={`adv-back-btn ${page === 0 ? 'is-hidden' : ''}`}
              onClick={(e) => goToPage(page - 1, e)}
              disabled={page === 0}
            >
              ← Prev
            </button>

            <div className="adv-center">
              <span className="adv-step-label">🚆 {CHAPTERS[page].label}</span>
              <div className="adv-dots">
                {CHAPTERS.map((ch) => {
                  const isCurrent = ch.id === page;
                  const isUnlocked = ch.id <= maxUnlockedPage;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={`adv-dot ${isCurrent ? 'is-current' : ''} ${
                        isUnlocked ? 'is-unlocked' : 'is-locked'
                      }`}
                      disabled={!isUnlocked}
                      onClick={(e) => isUnlocked && goToPage(ch.id, e)}
                      aria-label={ch.label}
                      title={isUnlocked ? ch.label : 'Ride ahead to unlock this station'}
                    >
                      {isUnlocked ? '✿' : '·'}
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="adv-count" aria-hidden="true">
              {page + 1}/{CHAPTERS.length}
            </span>
          </nav>

          {/* Active Scenic Train Window Stop */}
          <div className="adventure-page" key={page}>
            {page === 0 && (
              <section className="hero adventure-hero">
                <div className="eyebrow">
                  <span className="sparkle">🪟</span> WINDOW SEAT · STOP I · DR. MALAK{' '}
                  <span className="sparkle">❀</span>
                </div>
                <h1>
                  Watch the world bloom
                  <br />
                  <em>past your window.</em>
                </h1>
                <p className="intro">
                  A quiet ride through faith, laughter, long walks, and flowers blooming for you.
                </p>

                <div className={`portrait-wrap ${revealed ? 'is-revealed' : ''}`}>
                  <PortraitFloralWreath onPop={triggerBurst} />
                  <ParticlePortrait
                    revealed={revealed}
                    replayTick={replayTick}
                    onSphereTap={() => setRevealed(true)}
                  />
                  {!revealed && (
                    <div className="portrait-hint">
                      Tap the flower sphere or button below to bloom…
                    </div>
                  )}
                </div>

                {!revealed ? (
                  <button className="primary-btn" onClick={() => setRevealed(true)}>
                    Let the garden bloom <span>✿</span>
                  </button>
                ) : (
                  <div className="reveal-caption">
                    <span>❀</span> DR. MALAK <span>❀</span>
                    <small>Kind heart. Brilliant mind. Unforgettable laugh.</small>
                    <p className="touch-tip">
                      Touch or glide over her portrait to stir the petals · Tap anywhere to bloom
                    </p>
                    <div className="caption-actions">
                      <button type="button" className="pill-action" onClick={handleReplay}>
                        Watch bloom again ↻
                      </button>
                      <button
                        type="button"
                        className="pill-action"
                        onClick={(e) => triggerBurst(e.clientX, e.clientY, 42)}
                      >
                        Flower shower 🌸
                      </button>
                    </div>
                  </div>
                )}

                <NextChapterPortal
                  kicker="NEXT STATION · STOP II"
                  locked={!revealed}
                  lockHint="Bloom your portrait in the window first—five colorful flowers are waiting at the next station…"
                  teaser="Look outside the window—the train is pulling into a meadow of five wishes and a letter sealed for Dr. Malak…"
                  buttonLabel="Ride to Stop II: Five Wishes"
                  onNext={(e) => goToPage(1, e)}
                />
              </section>
            )}

            {page === 1 && (
              <section className="birthday-section adventure-chapter-pad">
                <GiantFloralCluster
                  className="section-bouquet left"
                  variant="compact"
                  onPop={triggerBurst}
                />
                <GiantFloralCluster
                  className="section-bouquet right"
                  variant="compact"
                  onPop={triggerBurst}
                />

                <div className="section-kicker">STOP II · 18 DECEMBER · MEADOW OF WISHES</div>
                <h2>
                  Happy Birthday,
                  <br />
                  <em>Dr. Malak.</em>
                </h2>
                <p className="birthday-copy">
                  If I could gather every flower in the world, I&apos;d still need one more to match
                  the faith, humor, and kindness you bring into it.
                </p>

                <FloralDivider />

                <div className="wish-garden">
                  <div className="wish-label">TAP A BIG FLOWER FOR YOUR PERSONAL WISH</div>
                  <div className="wish-flowers-row">
                    {WISH_FLOWERS.map((fl) => {
                      const isSelected = activeWish.id === fl.id;
                      return (
                        <button
                          key={fl.id}
                          type="button"
                          className={`wish-flower-btn ${isSelected ? 'is-selected' : ''}`}
                          onClick={(e) => handleWishSelect(fl, e)}
                          aria-label={`Pick ${fl.label} wish`}
                        >
                          <WishFlowerIcon colorSet={fl.colors} size={78} />
                          <span>{fl.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="wish-card" key={activeWish.id}>
                    <strong>{activeWish.label} Wish:</strong> {activeWish.wish}
                  </div>
                </div>

                <button className="letter-btn" onClick={() => setLetterOpen(!letterOpen)}>
                  {letterOpen ? 'Close your letter' : 'A little letter for Dr. Malak'}{' '}
                  <span>✿</span>
                </button>

                {letterOpen && (
                  <article className="letter-card">
                    <div className="letter-top">TO DR. MALAK, FROM A VERY FAR-AWAY FRIEND ✿</div>
                    <p>
                      Happy birthday, Dr. Malak! Even with thousands of kilometers between India and
                      Algeria, I wanted to build a little pink garden on the internet that actually
                      feels like <em>you</em>—your faith, your courage, your medical dreams, and
                      your laugh.
                    </p>
                    <p>
                      Watching you go from shy in English to finding practice groups and speaking
                      with real confidence, all while taking your future in medicine seriously,
                      makes me genuinely proud to be your friend. Never lose that warmth—or that
                      laugh at silly jokes.
                    </p>
                    <p className="signature">
                      With sincere prayers and good wishes,
                      <br />
                      Faaiz ♡
                    </p>
                  </article>
                )}

                <NextChapterPortal
                  kicker="NEXT STATION · STOP III"
                  teaser="Keep looking out the window—next comes a quiet birthday dua, your medicine & English journey, and a nod to long window-seat rides…"
                  buttonLabel="Ride to Stop III: Quiet Miles & Growth"
                  onNext={(e) => goToPage(2, e)}
                />
              </section>
            )}

            {page === 2 && (
              <div className="adventure-chapter-pad">
                <FaithAndGrowthChapter onBurst={triggerBurst} />
                <div className="portal-wrap-center">
                  <NextChapterPortal
                    kicker="NEXT CAR · STOP IV"
                    teaser="Okay, enough quiet window-gazing—step into the fun train car for October 18, your laugh, and the official Friendship Awards 😉"
                    buttonLabel="Enter Stop IV: Friendship Awards 🏆"
                    onNext={(e) => goToPage(3, e)}
                  />
                </div>
              </div>
            )}

            {page === 3 && (
              <div className="adventure-chapter-pad">
                <AwardsChapter onBurst={triggerBurst} />
                <div className="portal-wrap-center">
                  <NextChapterPortal
                    kicker="FINAL STATION · STOP V"
                    teaser="Last stop on this route from India to Algeria: a keepsake timeline of little chapters of us…"
                    buttonLabel="Arrive at Final Stop: Little Chapters of Us ✨"
                    onNext={(e) => goToPage(4, e)}
                  />
                </div>
              </div>
            )}

            {page === 4 && (
              <div className="adventure-chapter-pad">
                <MemoriesChapter onBurst={triggerBurst} />
                <div className="portal-wrap-center">
                  <div className="finale-card">
                    <div className="portal-kicker">FINAL ARRIVAL · AND A NEW JOURNEY</div>
                    <p className="portal-teaser">
                      Happy Birthday once more, Dr. Malak. May every ride, walk, and season ahead
                      bloom brighter than the last.
                    </p>
                    <div className="finale-actions">
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={handleCelebrateWithFlowers}
                      >
                        Celebrate with Flowers 🌸
                      </button>
                      <button
                        type="button"
                        className="pill-action"
                        onClick={(e) => goToPage(0, e)}
                      >
                        Ride Again from Stop I ↺
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {babyModalOpen && (
            <div
              className="baby-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Funny birthday flower delivery"
              onClick={() => setBabyModalOpen(false)}
            >
              <div className="baby-modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="baby-sticker">🚨 VIP FLOWER DELIVERY · INDIA → ALGERIA 🚨</div>
                <button
                  type="button"
                  className={`baby-photo-btn ${babyBoop > 0 ? 'is-booped' : ''}`}
                  key={babyBoop}
                  onClick={(e) => {
                    setBabyBoop((b) => b + 1);
                    triggerBurst(e.clientX, e.clientY, 34);
                  }}
                  aria-label="Tap baby delivery photo for next funny pose and more roses"
                >
                  <img
                    src={currentDelivery.src}
                    alt={currentDelivery.alt}
                    className="baby-photo-img"
                  />
                  <span className="baby-tap-badge">Tap me for more flowers 🌹</span>
                </button>
                <p className="baby-quote">&ldquo;{currentDelivery.quote}&rdquo;</p>
                <div className="baby-subnote">{currentDelivery.note}</div>
                <button
                  type="button"
                  className="portal-btn baby-close-btn"
                  onClick={(e) => {
                    triggerBurst(e.clientX, e.clientY, 36);
                    setBabyModalOpen(false);
                  }}
                >
                  Accept Roses &amp; Laugh 🌹😂
                </button>
              </div>
            </div>
          )}

          <footer>
            GROWN WITH ✿ FROM INDIA TO ALGERIA <span>·</span> FOR DR. MALAK
          </footer>
        </main>
      )}
    </>
  );
}
