import React from 'react';
import { ArrowRight, BookOpen, PenTool, Users, Type, Highlighter, Image as ImageIcon } from 'lucide-react';
import './HomePage.css';

export default function HomePage({ onLogin }) {
  const scrollToDetails = () => {
    const el = document.getElementById('notebook-capabilities');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-root">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <a href="/" className="brand-mark">
            <BookOpen size={18} strokeWidth={1.5} className="brand-icon" />
            <span>Infinity Book</span>
          </a>

          <div className="landing-nav-actions">
            <button type="button" onClick={scrollToDetails} className="nav-link-btn">
              Overview
            </button>
            <button type="button" onClick={onLogin} className="nav-primary-btn">
              Open notebook
            </button>
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="hero-split">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span className="status-dot" aria-hidden="true" />
              <span>Digital notebook &amp; ink canvas</span>
            </p>

            <h1 className="hero-headline">
              A quiet desk for notes, sketches, and shared pages
            </h1>

            <p className="hero-subhead">
              Write in twelve handwriting faces, draw directly over any page with pen or highlighter, and share a live link when someone else needs to join.
            </p>

            <div className="hero-actions">
              <button type="button" onClick={onLogin} className="btn-primary">
                <span>Open notebook</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
              <button type="button" onClick={scrollToDetails} className="btn-secondary">
                See what is inside
              </button>
            </div>
          </div>

          <div className="hero-preview-wrap" aria-label="Notebook workspace preview">
            <div className="preview-frame">
              <div className="preview-topbar">
                <div className="preview-meta">
                  <span className="preview-doc-title">Studio notes</span>
                  <span className="preview-page-count">01 / 04</span>
                </div>
                <div className="preview-collab">
                  <span className="collab-dot" aria-hidden="true" />
                  <span>2 active</span>
                </div>
              </div>

              <div className="preview-desk">
                <div className="preview-paper">
                  <div className="paper-margin-line" aria-hidden="true" />
                  <div className="paper-date">Nov 2026</div>
                  <div className="paper-handwriting">
                    Layout notes for the winter issue
                  </div>
                  <p className="paper-body-note">
                    Keep margins generous. Let the ink sketch carry the right half of the spread while typed notes stay aligned to the baseline.
                  </p>

                  <svg
                    className="paper-sketch"
                    viewBox="0 0 280 96"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M14 68 C 46 24, 92 22, 126 54 S 206 78, 258 30"
                      stroke="#1f1b16"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M168 38 C 194 26, 224 28, 246 42"
                      stroke="#d97736"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.72"
                    />
                    <circle cx="126" cy="54" r="4" fill="#d97736" />
                  </svg>

                  <div className="paper-footer-meta">
                    <span>Caveat · 24px</span>
                    <span>Ink layer active</span>
                  </div>
                </div>
              </div>

              <div className="preview-toolbar">
                <div className="preview-tool is-active">
                  <PenTool size={15} strokeWidth={1.5} />
                  <span>Pen</span>
                </div>
                <div className="preview-tool">
                  <Highlighter size={15} strokeWidth={1.5} />
                  <span>Highlight</span>
                </div>
                <div className="preview-tool">
                  <Type size={15} strokeWidth={1.5} />
                  <span>Type</span>
                </div>
                <div className="preview-tool">
                  <ImageIcon size={15} strokeWidth={1.5} />
                  <span>Image</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="notebook-capabilities" className="capabilities-section">
          <div className="capabilities-grid">
            <div className="capability-item">
              <div className="capability-head">
                <Type size={16} strokeWidth={1.5} className="capability-icon" />
                <h2 className="capability-title">Handwriting and typed text</h2>
              </div>
              <p className="capability-desc">
                Switch between twelve handwriting fonts, paste or drag images onto the sheet, and resize them in place
              </p>
            </div>

            <div className="capability-item">
              <div className="capability-head">
                <PenTool size={16} strokeWidth={1.5} className="capability-icon" />
                <h2 className="capability-title">Freehand ink layer</h2>
              </div>
              <p className="capability-desc">
                Sketch with pen, pencil, or highlighter over any page with strokes saved automatically per sheet
              </p>
            </div>

            <div className="capability-item">
              <div className="capability-head">
                <Users size={16} strokeWidth={1.5} className="capability-icon" />
                <h2 className="capability-title">Live shared pages</h2>
              </div>
              <p className="capability-desc">
                Generate a view, comment, or edit link and export single pages or the whole notebook as JSON
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
