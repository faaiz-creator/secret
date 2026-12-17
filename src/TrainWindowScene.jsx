/**
 * Real-visual Train Window POV Backdrop & Cabin Frame:
 * - Background layer (z-index: 1): Seamless panoramic mountain, lake & wildflower
 *   landscape + pink morning veil + passing foreground posts behind the site.
 * - Frame overlay (z-index: 30, pointer-events: none): Cozy cabin wall border,
 *   side curtains, subtle glass glint, and bottom window sill.
 */
export default function TrainWindowScene({
  speed = 'cruising',
  stationLabel = 'Algeria → India Express',
}) {
  return (
    <>
      <div className={`train-window-backdrop speed-${speed}`} aria-hidden="true">
        {/* Seamless Mirrored Panoramic Mountain & Wildflower Video Layer */}
        <div className="train-panorama-viewport">
          <div className="train-panorama-strip">
            <img
              src="/train-mountains.jpg"
              alt=""
              className="train-panorama-img"
              decoding="async"
            />
            <img
              src="/train-mountains.jpg"
              alt=""
              className="train-panorama-img is-mirrored"
              decoding="async"
            />
          </div>
        </div>

        {/* Soft Pink-Blush Morning Veil so mountains shine while pink theme text stays crisp */}
        <div className="train-pink-veil" />

        {/* Closer Foreground Passing Track-Side Posts for real train speed depth */}
        <div className="train-layer train-posts">
          <div className="train-track-strip">
            {[0, 1].map((dup) => (
              <div key={dup} className="train-posts-unit">
                <span className="train-post" />
                <span className="train-post" />
                <span className="train-post" />
                <span className="train-post" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Outer Train Cabin Frame, Curtains & Sill (non-blocking perimeter overlay) */}
      <div className="train-cabin-overlay" aria-hidden="true">
        <div className="train-cabin-wall" />
        <div className="train-window-frame">
          <div className="train-curtain curtain-left" />
          <div className="train-curtain curtain-right" />
          <div className="train-window-glint" />
          <div className="train-window-sill">
            <span>🪟 WINDOW SEAT · ALGERIA ━━🚆━━ INDIA</span>
            {stationLabel && <span className="sill-station">{stationLabel}</span>}
          </div>
        </div>
      </div>
    </>
  );
}
