import { useState } from 'react';
import { FloralDivider, GiantFloralCluster } from './FloralGarden.jsx';

const ENGLISH_PROMPTS = [
  'Describe your dream day as Dr. Malak in 3 English sentences — zero shyness allowed!',
  'Tell a silly joke in English just to hear yourself laugh at it (10/10 laughs guaranteed).',
  'Say one thing you are grateful to Allah for as you step into this new year.',
  'Record a 15-second voice note in English about what kind of doctor you want to become.',
];

const AWARDS = [
  {
    id: 'laugh',
    badge: '🏆',
    title: 'Best Laugh of the Year',
    tag: '18 OCTOBER EDITION',
    desc: 'Awarded for laughing at the silliest jokes and making me laugh right back. And to finally answer "How are my laughs?" — 10/10, contagious, never change them.',
    color: '#ff4d8d',
  },
  {
    id: 'boring',
    badge: '🥇',
    title: 'Top "Boring" Duo Award',
    tag: 'PROUDLY UNAPOLOGETIC',
    desc: 'Other people might call us boring, yet somehow our conversations are always the funniest, warmest, and easiest to stay in.',
    color: '#b366ff',
  },
  {
    id: 'english',
    badge: '🎙️',
    title: 'Bravest English Voice',
    tag: 'FROM SHY TO CONFIDENT',
    desc: 'From once feeling shy to searching for practice groups, recording your voice, and speaking with confidence—you earned every bit of this glow.',
    color: '#4fa3ff',
  },
  {
    id: 'doctor',
    badge: '🩺',
    title: 'Kindest Future Doctor',
    tag: 'DR. MALAK IN THE MAKING',
    desc: 'Navigating tough medical coursework, French vs. English choices, and big dreams with grace. Your future patients are already lucky.',
    color: '#f59e0b',
  },
];

const MEMORIES = [
  {
    dotColor: '#ff4d8d',
    label: 'THE FIRST ENCOURAGEMENT',
    title: 'Finding Your Voice in English',
    text: 'When you shared that you had never had someone genuinely encourage you to speak English—and then went out, joined practice groups, and proved how capable you really are.',
  },
  {
    dotColor: '#fbbf24',
    label: '18 OCTOBER · FAVORITE BANTER',
    title: '"How are my laughs?"',
    text: 'Silly jokes, contagious laughter across miles, and laughing together about being "boring"—proof that genuine friendship never needs to try too hard.',
  },
  {
    dotColor: '#4fa3ff',
    label: 'MEDICINE & BIG DECISIONS',
    title: 'French, English & Future Dreams',
    text: 'Talking seriously about your medical studies, weighing languages for your coursework, and caring deeply about the doctor and person you are becoming.',
  },
  {
    dotColor: '#b366ff',
    label: 'INDIA ↔ ALGERIA',
    title: 'A Rare Kind of Friendship',
    text: 'From sweet outings with your closest friends in Algeria to sharing a friendship across continents that feels effortless, safe, and truly understood.',
  },
  {
    dotColor: '#34d399',
    label: '18 DECEMBER · TODAY',
    title: 'Happy Birthday, Dr. Malak',
    text: 'May this year answer your quietest duas and bring you closer to every dream in your heart.',
  },
];

/**
 * Chapter III: Faith Dua + Medicine & English Confidence Journey
 */
export function FaithAndGrowthChapter({ onBurst }) {
  const [ameenCount, setAmeenCount] = useState(0);
  const [promptIdx, setPromptIdx] = useState(0);

  const handleAmeen = (e) => {
    setAmeenCount((c) => c + 1);
    onBurst?.(e.clientX, e.clientY, 30);
  };

  const handleNextPrompt = (e) => {
    setPromptIdx((i) => (i + 1) % ENGLISH_PROMPTS.length);
    onBurst?.(e.clientX, e.clientY, 16);
  };

  return (
    <div className="personal-world">
      <section className="story-section">
        <div className="section-kicker">CHAPTER III · FAITH &amp; A BIRTHDAY DUA</div>
        <h2 className="story-heading">
          Peace in every <em>verse &amp; step.</em>
        </h2>
        <article className="dua-card">
          <div className="dua-arabic" dir="rtl" lang="ar">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </div>
          <p className="dua-text">
            May Allah fill your days with sakina whenever you listen to the Qur&apos;an, keep
            gratitude bright on your tongue, bless your mind in medicine, and wrap every chapter
            ahead in mercy and barakah.
          </p>
          <button type="button" className="ameen-btn" onClick={handleAmeen}>
            Say Ameen &amp; Bloom <span>🤲✿</span>
          </button>
          {ameenCount > 0 && (
            <div className="ameen-note">
              Ameen ♡ Sent with sincere prayers from India to Algeria ({ameenCount})
            </div>
          )}
        </article>
      </section>

      <FloralDivider />

      <section className="story-section">
        <GiantFloralCluster className="story-bouquet left" variant="compact" onPop={onBurst} />
        <GiantFloralCluster className="story-bouquet right" variant="compact" onPop={onBurst} />

        <div className="section-kicker">STOP III · DR. MALAK&apos;S GROWTH CHAPTER</div>
        <h3 className="story-heading">
          Quiet miles, <em>unstoppable mind.</em>
        </h3>

        <div className="journey-grid">
          <article className="journey-card">
            <div className="journey-pill">🩺 MEDICINE &amp; FUTURE</div>
            <h4>Becoming Dr. Malak</h4>
            <p>
              From tackling demanding medical coursework to thoughtfully weighing French and English
              for your academic future, you take your calling seriously—and you&apos;re growing into
              not just a skilled doctor, but a deeply kind one.
            </p>
          </article>

          <article className="journey-card">
            <div className="journey-pill">🎙️ ENGLISH &amp; COURAGE</div>
            <h4>No Longer Shy</h4>
            <p>
              You went from feeling shy speaking English to seeking out practice groups, recording
              your voice, and talking about anything with confidence. Watching you believe in your
              own voice has been unforgettable.
            </p>
          </article>
        </div>

        <article className="travel-quote-card">
          <div className="journey-pill">🪟 WINDOW SEATS &amp; LONG WALKS</div>
          <blockquote>
            &ldquo;Travel—really, I love riding on the bus and walking for hours and looking out the
            window.&rdquo;
          </blockquote>
          <p>
            That quiet love for passing scenery, unhurried walks, and watching the world roll by
            from a window seat is one of the most peaceful things about you. May your life be full
            of scenic routes and open skies.
          </p>
        </article>

        <div className="prompt-box">
          <div className="prompt-kicker">ENGLISH SPEAKING BIRTHDAY MINI-CHALLENGE</div>
          <p className="prompt-text" key={promptIdx}>
            &ldquo;{ENGLISH_PROMPTS[promptIdx]}&rdquo;
          </p>
          <button type="button" className="pill-action" onClick={handleNextPrompt}>
            Try another prompt ✿ ({promptIdx + 1}/{ENGLISH_PROMPTS.length})
          </button>
        </div>
      </section>
    </div>
  );
}

/**
 * Chapter IV: Playful Dr. Malak Friendship Awards Ceremony
 */
export function AwardsChapter({ onBurst }) {
  const [claimedAwards, setClaimedAwards] = useState({});

  const handleClaimAward = (id, e) => {
    setClaimedAwards((prev) => ({ ...prev, [id]: true }));
    onBurst?.(e.clientX, e.clientY, 26);
  };

  const claimedCount = Object.keys(claimedAwards).length;

  return (
    <div className="personal-world">
      <section className="story-section">
        <div className="section-kicker">STOP IV · PLAYFUL HONORS</div>
        <h2 className="story-heading">
          The Dr. Malak <em>Friendship Awards.</em>
        </h2>
        <p className="story-sub">
          Because not every moment needs to be serious—especially when your laugh is involved.
          {claimedCount > 0 && ` (${claimedCount}/${AWARDS.length} trophies claimed!)`}
        </p>

        <div className="awards-grid">
          {AWARDS.map((award) => {
            const claimed = !!claimedAwards[award.id];
            return (
              <button
                key={award.id}
                type="button"
                className={`award-card ${claimed ? 'is-claimed' : ''}`}
                style={{ '--award-accent': award.color }}
                onClick={(e) => handleClaimAward(award.id, e)}
              >
                <div className="award-top">
                  <span className="award-icon">{award.badge}</span>
                  <span className="award-tag">{award.tag}</span>
                </div>
                <h4>{award.title}</h4>
                <p>{award.desc}</p>
                <span className="award-status">
                  {claimed ? '✿ Claimed with a bloom!' : 'Tap to claim trophy ✿'}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/**
 * Chapter V (Finale): Friendship Memory Timeline
 */
export function MemoriesChapter({ onBurst }) {
  return (
    <div className="personal-world">
      <section className="story-section">
        <div className="section-kicker">FINAL STOP · INDIA ↔ ALGERIA</div>
        <h2 className="story-heading">
          Little chapters of <em>us.</em>
        </h2>
        <p className="story-sub">
          A small keepsake timeline of moments that made our friendship one of a kind.
        </p>

        <div className="memory-timeline">
          {MEMORIES.map((mem, idx) => (
            <article key={idx} className="memory-item">
              <span
                className="memory-dot"
                style={{ background: mem.dotColor }}
                aria-hidden="true"
              />
              <div className="memory-content">
                <div className="memory-label">{mem.label}</div>
                <h4>{mem.title}</h4>
                <p>{mem.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
