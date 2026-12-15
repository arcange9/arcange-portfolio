import React from 'react';

const PARTICLES = Array.from({ length: 18 }, (_, index) => index);

export default function PortfolioLoader({ style }) {
  return (
    <main className="portfolio-loader" style={style} role="status" aria-live="polite" aria-label="Loading portfolio">
      <div className="loader-backdrop-grid" aria-hidden="true" />
      <div className="loader-glow loader-glow-one" aria-hidden="true" />
      <div className="loader-glow loader-glow-two" aria-hidden="true" />

      <div className="loader-composition">
        <div className="loader-stage" aria-hidden="true">
          <div className="loader-orbit loader-orbit-one" />
          <div className="loader-orbit loader-orbit-two" />
          <div className="loader-orbit loader-orbit-three" />
          <div className="loader-orbit-core">
            <div className="loader-core-glow" />
            <div className="loader-cube loader-main-cube">
              <span className="loader-face loader-face-front">A.</span>
              <span className="loader-face loader-face-back" />
              <span className="loader-face loader-face-right" />
              <span className="loader-face loader-face-left" />
              <span className="loader-face loader-face-top" />
              <span className="loader-face loader-face-bottom" />
            </div>
          </div>
          <div className="loader-cube loader-cube-small loader-cube-a">
            <span className="loader-face loader-face-front" />
            <span className="loader-face loader-face-back" />
            <span className="loader-face loader-face-right" />
            <span className="loader-face loader-face-left" />
            <span className="loader-face loader-face-top" />
            <span className="loader-face loader-face-bottom" />
          </div>
          <div className="loader-cube loader-cube-small loader-cube-b">
            <span className="loader-face loader-face-front" />
            <span className="loader-face loader-face-back" />
            <span className="loader-face loader-face-right" />
            <span className="loader-face loader-face-left" />
            <span className="loader-face loader-face-top" />
            <span className="loader-face loader-face-bottom" />
          </div>
          {PARTICLES.map(index => <i className="loader-particle" key={index} style={{ '--particle-index': index, '--particle-angle': `${index * 20}deg`, '--particle-delay': `${index * -0.13}s` }} />)}
          <div className="loader-stage-caption loader-stage-caption-top">ARCANGE / DIGITAL SYSTEMS</div>
          <div className="loader-stage-caption loader-stage-caption-bottom">CREATIVE ENGINEERING · 3D EXPERIENCE</div>
        </div>

        <div className="loader-copy">
          <div className="loader-kicker"><span className="loader-kicker-dot" /> A NEW EXPERIENCE IS TAKING SHAPE</div>
          <h1>Ideas into <span>reality.</span></h1>
          <p>Preparing the portfolio, projects and things worth exploring.</p>
          <div className="loader-progress-track"><span /></div>
          <div className="loader-progress-meta"><span>INITIALIZING EXPERIENCE</span><span className="loader-pulse-dots">● ● ●</span></div>
          <div className="loader-signature"><b>A.</b><span>SOFTWARE · AI · COMPUTER SYSTEMS</span></div>
        </div>
      </div>
    </main>
  );
}
