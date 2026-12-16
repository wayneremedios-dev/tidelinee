import { GOAN_FISH_ROSTER, getFishIllustrationSVG } from './fishingGame.js';

// Minimal glassmorphic Landing Overlay, Clean 2x2 Pause Menu, Goan SVG Logo,
// Beach Guide Modal, Info Modal, Mobile Touch Action Pills & Music Mini-Player.

const TIDELINEE_LOGO_SVG = `
<svg class="t-logo-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="32" cy="24" r="11" fill="#F5C443"/>
  <path d="M10 38C17 33 25 33 32 38C39 43 47 43 54 38" stroke="#38BDF8" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M14 48C20 44 26 44 32 48C38 52 44 52 50 48" stroke="#1E7FA3" stroke-width="4.2" stroke-linecap="round"/>
</svg>`;

const WIND_CHIME_SVG = `
<svg width="56" height="56" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M16 14C26 10 38 10 48 14" stroke="#F5C443" stroke-width="3.2" stroke-linecap="round"/>
  <line x1="22" y1="13" x2="22" y2="30" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>
  <line x1="32" y1="12" x2="32" y2="34" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>
  <line x1="42" y1="13" x2="42" y2="28" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>
  <polygon points="22,30 27,40 22,48 17,40" fill="#3AD6A8"/>
  <polygon points="32,34 38,44 32,54 26,44" fill="#45D1E6"/>
  <polygon points="42,28 47,37 42,45 37,37" fill="#52E09B"/>
</svg>`;

const ENABLE_SUPPORT_LINK = false;
const SUPPORT_URL = 'https://your-payment-link-here'; // Replace when payment gateway is ready

const CREATOR_CREDIT_HTML = `Made by <a href="https://wayneremedios.com" target="_blank" rel="noopener noreferrer">Wayne Remedios</a>`;

export function createUIOverlay({
  mobile = false,
  defaultQuality = 'Balanced',
  initialTrack = { title: 'Arabian Sea Drift (Ambient)', artist: 'Tidelinee Synth' },
  onStart,
  onQualityChange,
  onSkyToggle,
  onLookModeChange,
  onArrowLook,
  onPauseToggle,
  onResetTide,
  onReturnSpawn,
  onMusicToggle,
  onMusicNext,
  onMusicVolume,
  onOceanVolume,
  onMobileInteract,
  onMobileSkip,
  onMobileSwimInput,
  onExitMode,
  onFishingStart,
  onFishingEnd,
  onFishingActionDown,
  onFishingActionUp,
  onFishingRelease,
}) {
  const root = document.createElement('div');
  root.id = 'tidelinee-ui';
  root.classList.add('is-on-landing');

  const qualityOptions = `
    ${mobile ? '<option value="Auto">Auto</option>' : ''}
    <option value="Smooth">Smooth</option>
    <option value="Balanced">Balanced</option>
    <option value="High">High</option>
  `;

  root.innerHTML = `
    <div id="t-landing" class="t-landing t-landing-backdrop">
      <div class="t-frameless">
        <div class="t-logo-wrap">${TIDELINEE_LOGO_SVG}</div>
        <h1 class="t-title">TIDELINEE</h1>
        <p class="t-subtitle">Tidelinee Beach — inspired by Miramar Beach &amp; Promenade in Goa,&nbsp;India</p>
        <p class="t-mission">
          Walk Tidelinee Beach at golden hour, breathe with the tide, and clear shoreline litter along the way.
          A tiny mindful habit in real life protects our beaches and marine life for everyone.
        </p>
        <button id="t-start-btn" class="t-cta-btn" type="button">Explore Tidelinee Beach</button>
      </div>
      <div class="t-landing-credit">Built by <a href="https://wayneremedios.com" target="_blank" rel="noopener noreferrer">Wayne Remedios</a> — a solo developer passion project</div>
    </div>

    <div id="t-pause" class="t-landing is-hidden">
      <div class="t-card t-pause-card">
        <div class="t-logo-wrap">${TIDELINEE_LOGO_SVG}</div>
        <p class="t-subtitle" style="margin: 2px 0 16px;">Tidelinee Beach • Inspired by Miramar Beach &amp; Promenade, Goa</p>

        <div class="t-pause-row">
          <span class="t-pause-label">Graphics Quality</span>
          <select id="t-pause-quality" class="t-pause-select" aria-label="Graphics quality">
            ${qualityOptions}
          </select>
        </div>

        <div id="t-sky-row" class="t-pause-row is-hidden">
          <span class="t-pause-label">Sky Atmosphere</span>
          <button id="t-sky-btn" class="t-pause-select" type="button">Golden Hour</button>
        </div>

        ${mobile ? `
        <div class="t-pause-row">
          <span class="t-pause-label">Look Controls</span>
          <div class="t-seg">
            <button id="t-look-touch" class="t-seg-btn is-active" type="button">Touch Drag</button>
            <button id="t-look-arrows" class="t-seg-btn" type="button">Arrow Pad</button>
          </div>
        </div>` : ''}

        <div class="t-controls-muted">
          ${mobile
            ? `<div class="t-ctrl-item"><kbd>Left Pad</kbd><span>Walk / Sprint</span></div>
               <div class="t-ctrl-item"><kbd>Right Drag</kbd><span>Look</span></div>
               <div class="t-ctrl-item"><kbd>Action Pill</kbd><span>Collect / Sit</span></div>
               <div class="t-ctrl-item"><kbd>Dive / Up</kbd><span>Swim</span></div>`
            : `<div class="t-ctrl-item"><kbd>WASD</kbd><span>Walk</span></div>
               <div class="t-ctrl-item"><kbd>Space</kbd>/<kbd>Shift</kbd><span>Run</span></div>
               <div class="t-ctrl-item"><kbd>C</kbd>/<kbd>Ctrl</kbd><span>Dive</span></div>
               <div class="t-ctrl-item"><kbd>E</kbd>/Click<span>Interact</span></div>
               <div class="t-ctrl-item"><kbd>F</kbd><span>Skip Stone</span></div>
               <div class="t-ctrl-item"><kbd>B</kbd><span>Zen Mode</span></div>
               <div class="t-ctrl-item"><kbd>K</kbd>/<kbd>N</kbd><span>Music/Next</span></div>
               <div class="t-ctrl-item"><kbd>Esc</kbd>/<kbd>M</kbd><span>Menu</span></div>`}
        </div>

        <div class="t-pause-grid">
          <button id="t-resume-btn" class="t-grid-btn t-grid-btn-primary" type="button">Resume</button>
          <button id="t-spawn-btn" class="t-grid-btn t-grid-btn-sec" type="button">Respawn</button>
          <button id="t-info-pause-btn" class="t-grid-btn t-grid-btn-sec" type="button">About</button>
          <button id="t-reset-tide-btn" class="t-grid-btn t-grid-btn-sec" type="button">Reset Tide</button>
        </div>
      </div>
    </div>

    <div id="t-guide-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-board">
        <div class="t-board-stripe"></div>
        <button id="t-guide-x" class="t-board-x" type="button" aria-label="Close">&times;</button>
        <div class="t-board-inner">
          <div class="t-board-head">
            <div class="t-logo-wrap">${TIDELINEE_LOGO_SVG}</div>
            <h2 class="t-board-title">TIDELINEE BEACH</h2>
            <p class="t-board-sub">
              Welcome to Tidelinee Beach — inspired by Miramar Beach &amp; Promenade in Goa, India
            </p>
          </div>
          <h3 class="t-board-h3">Things to Do</h3>
          <ol class="t-board-list">
            <li><strong>Beach &amp; Sea Cleanup</strong> — Collect 10 coastal waste items along the shore and floating in the surf.</li>
            <li><strong>Go Fishing in the Bay</strong> — Walk up to the wooden canoe on the beach to paddle out and cast a line.</li>
            <li><strong>Swim with the Fish &amp; Find Treasures</strong> — Dive into deeper waters to explore Goan marine life and uncover 3 hidden sea-glass gems.</li>
            <li><strong>Meditation by the Deck Chairs</strong> — Sit on a beach lounger or promenade bench to breathe with the tide.</li>
            <li><strong>Kick the Beach Balls &amp; Skip Stones</strong> — Play along the sandbar or skip stones across the waves.</li>
            <li><strong>Take in the Beauty of the Waves</strong> — Stroll the promenade, look through the scenic viewfinder, and unwind at golden hour.</li>
          </ol>
          <div class="t-board-credit">Built by <a href="https://wayneremedios.com" target="_blank" rel="noopener noreferrer">Wayne Remedios</a> — a solo developer passion project</div>
          <div style="text-align: center;">
            <button id="t-guide-close" class="t-board-close-pill" type="button">Step Back</button>
          </div>
        </div>
        <div class="t-board-stripe"></div>
      </div>
    </div>

    <div id="t-info-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card">
        <button id="t-info-x" class="t-modal-x" type="button" aria-label="Close">&times;</button>
        <div style="text-align: center; margin-bottom: 14px;">
          <div class="t-logo-wrap" style="margin-bottom: 6px;">${TIDELINEE_LOGO_SVG}</div>
          <h2 class="t-pause-title">About Tidelinee</h2>
        </div>
        <p class="t-info-text">
          Tidelinee is a peaceful 3D recreation inspired by Goa’s Miramar Beach Promenade at golden hour—designed as a quiet space to slow down, breathe with the Arabian Sea, and explore beneath the waves.
        </p>
        <p class="t-info-text">
          Keeping our real beaches clean is a tiny everyday inconvenience—carrying a bottle or wrapper to the nearest bin—yet it creates massive, lasting positive outcomes for Goa’s coastal communities, nesting Olive Ridley turtles, and the entire marine ecosystem.
        </p>

        <hr class="t-info-divider" />
        <h3 class="t-info-heading">About the Project</h3>
        <p class="t-info-text">
          Built by <a href="https://wayneremedios.com" target="_blank" rel="noopener noreferrer">Wayne Remedios</a> as a solo developer passion project. Inspired by modern interactive worlds, I wanted to explore what’s possible in a browser using open-source software and today’s AI-assisted development landscape—sharpening my skills while crafting something calm, interactive, fun, and educational. Hope you enjoy your time by the tide.
        </p>

        <hr class="t-info-divider" />
        <h3 class="t-info-heading">Built With &amp; Credits</h3>
        <p class="t-info-text" style="font-size: 0.84rem; margin-bottom: 8px;">
          <strong>Ocean &amp; Rendering Core:</strong> Built on <strong>Three.js / WebGL2</strong>, adapting the open-source <a href="https://github.com/Humpalumps/Ultra-Water" target="_blank" rel="noopener noreferrer">Ultra-Water</a> ocean simulation by Humpalumps (MIT License).
        </p>
        <p class="t-info-text" style="font-size: 0.84rem; margin-bottom: 0;">
          <strong>World &amp; Audio:</strong> Procedurally generated 3D coastal geometry, instanced foliage &amp; marine life, procedural PBR textures, and real-time Web Audio API soundscapes—built with AI-assisted engineering and hosted on Cloudflare Pages.
        </p>

        ${ENABLE_SUPPORT_LINK ? `
        <div style="text-align: center; margin: 16px 0 4px;">
          <a class="t-btn" style="display: inline-block; text-decoration: none; padding: 9px 22px; font-size: 0.8rem;" href="${SUPPORT_URL}" target="_blank" rel="noopener noreferrer">Support Tidelinee</a>
        </div>` : ''}

        <div style="text-align: center; margin-top: 20px;">
          <button id="t-info-close" class="t-btn" type="button">Close</button>
        </div>
      </div>
    </div>

    <div id="t-glass-reward-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card">
        <div class="t-logo-wrap">${WIND_CHIME_SVG}</div>
        <h2 class="t-pause-title" style="color: #9cf2da; margin-bottom: 12px;">SEA-GLASS WIND CHIME CRAFTED</h2>
        <p class="t-info-text">
          Tumbled smooth by decades of Arabian Sea waves, your three coastal gems now sing in the breeze. You’ve unlocked the <strong>Sea-Glass Chimes</strong> sound layer and <strong>Sunset Dusk</strong> atmosphere in the Menu.
        </p>
        <button id="t-glass-reward-close" class="t-btn" type="button">Continue</button>
      </div>
    </div>

    <div id="t-finale-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card t-finale-card">
        <h2 class="t-pause-title" style="color: #ffe3a8; margin-bottom: 12px;">TIDELINEE BEACH RESTORED</h2>
        <p class="t-info-text">
          Amazing work clearing the coast virtually. Carrying that same small habit into real life—choosing to bin our waste—costs us almost nothing, yet protects Goa’s beaches, marine life, and entire coastal ecosystem for everyone.
        </p>
        <div class="t-pause-row-btns" style="justify-content: center; margin-top: 20px;">
          <button id="t-finale-explore" class="t-btn" type="button">Keep Exploring</button>
          <button id="t-finale-reset" class="t-btn t-btn-ghost" type="button">Reset Tide</button>
        </div>
      </div>
    </div>

    <div id="t-hud-left" class="t-hud-left">
      <div id="t-cleanup-pill" class="t-pill">Shore: <strong id="t-cleanup-count">0</strong>/10</div>
      <div id="t-glass-pill" class="t-pill is-hidden" style="margin-top: 6px; color: #9cf2da;">
        Sea Glass: <strong id="t-glass-count">0</strong>/3
      </div>
    </div>

    <div id="t-fish-top-left" class="t-fish-top-left">
      <button id="t-fish-journal-pill" class="t-pill t-pill-btn t-fish-journal-pill" type="button" title="Catch Journal (J)">
        Catch Journal: <strong id="t-fish-journal-count">0</strong>/6 <kbd class="t-fish-kbd">J</kbd>
      </button>
      <button id="t-fish-tip-btn" class="t-pill t-pill-btn t-fish-help-btn" type="button" title="How to Fish (H)">?</button>
    </div>

    <div id="t-hud-top" class="t-hud-top">
      <button id="t-fish-end-btn" class="t-pill t-pill-btn t-fish-end-btn" type="button" title="End Fishing (Q)">End Fishing <kbd class="t-fish-kbd">Q</kbd></button>
      <label class="t-pill t-desktop-only" title="Render quality">
        <span class="t-pill-label">Quality</span>
        <select id="t-quality" class="t-select" aria-label="Render quality">
          ${qualityOptions}
        </select>
      </label>
      <button id="t-info-btn" class="t-pill t-pill-btn t-info-btn t-desktop-only" type="button" title="About Tidelinee">i</button>
      <button id="t-pause-btn" class="t-pill t-pill-btn t-desktop-only" type="button" title="Menu / Pause (Esc or M)">Menu</button>
      <button id="t-mob-music-btn" class="t-mob-icon-btn" type="button" title="Music">&#9835;</button>
      <button id="t-mob-menu-btn" class="t-mob-icon-btn" type="button" title="Menu">&#9776;</button>
    </div>

    <div id="t-interact-prompt" class="t-prompt"></div>
    <div id="t-skip-toast" class="t-skip-toast"></div>

    <div id="t-note-card" class="t-note-card">
      <div class="t-note-head">
        <span id="t-note-title" class="t-note-title"></span>
        <button id="t-note-close" class="t-note-close" type="button" title="Dismiss (X)">&times;</button>
      </div>
      <p id="t-note-body" class="t-note-body"></p>
    </div>

    <div id="t-viewfinder-overlay" class="t-viewfinder">
      <div class="t-vf-reticle"></div>
      <div class="t-vf-hint">${mobile ? 'Drag to Pan' : 'Move Mouse to Pan • E / Esc / Move to Exit'}</div>
    </div>

    <div id="zen-blur-overlay"></div>
    <div id="t-zen-ui" class="t-zen-ui">
      <div id="t-zen-circle" class="t-zen-circle">
        <span id="t-zen-phase" class="t-zen-phase">Inhale</span>
        <span id="t-zen-sec" class="t-zen-sec">5</span>
      </div>
      <div class="t-zen-hint">Press B or Move to stand up</div>
    </div>

    <div id="t-arrow-pad" class="t-arrow-pad">
      <div></div><button id="t-arr-up" class="t-arr-btn" type="button" aria-label="Look Up">&uarr;</button><div></div>
      <button id="t-arr-left" class="t-arr-btn" type="button" aria-label="Look Left">&larr;</button><div></div><button id="t-arr-right" class="t-arr-btn" type="button" aria-label="Look Right">&rarr;</button>
      <div></div><button id="t-arr-down" class="t-arr-btn" type="button" aria-label="Look Down">&darr;</button><div></div>
    </div>

    <div id="t-mob-actions" class="t-mob-actions">
      <button id="t-mob-primary" class="t-mob-btn is-primary is-hidden" type="button">Interact</button>
      <div id="t-mob-swim-row" class="t-mob-swim-row is-hidden">
        <button id="t-mob-dive" class="t-mob-btn" type="button">Dive &darr;</button>
        <button id="t-mob-surface" class="t-mob-btn" type="button">Surface &uarr;</button>
      </div>
      <button id="t-mob-skip" class="t-mob-btn is-hidden" type="button">Skip Stone</button>
    </div>
    <button id="t-mob-exit-btn" class="t-mob-btn t-mob-exit" type="button">Stand Up</button>

    <div id="t-music-player" class="t-music-player ${mobile ? 'is-collapsed' : ''}">
      <button id="t-music-collapse" class="t-music-toggle-fab" type="button" title="Music Player">&#9835;</button>
      <div class="t-music-body">
        <div class="t-music-meta">
          <div id="t-track-title" class="t-track-title">${initialTrack.title}</div>
          <div id="t-track-artist" class="t-track-artist">${initialTrack.artist}</div>
        </div>
        <div class="t-music-controls">
          <button id="t-music-play" class="t-m-btn" type="button" title="Play / Pause (K)">&#10074;&#10074;</button>
          <button id="t-music-next" class="t-m-btn" type="button" title="Next Track (N)">&#9654;&#10074;</button>
        </div>
        <div class="t-music-sliders">
          <label class="t-slider-row"><span>Music</span><input id="t-vol-music" type="range" min="0" max="1" step="0.02" value="${mobile ? '0.20' : '0.32'}"></label>
          <label class="t-slider-row"><span>Ocean</span><input id="t-vol-ocean" type="range" min="0" max="1" step="0.02" value="0.65"></label>
        </div>
      </div>
    </div>

    <div id="t-hint" class="t-hint">
      ${mobile
        ? 'Left pad to walk (push rim to run) • Drag right to look'
        : 'WASD Walk &nbsp;•&nbsp; Hold Space / Shift Run &nbsp;•&nbsp; F Skip Stone &nbsp;•&nbsp; B Zen Sit'}
    </div>

    <div id="t-fish-veil"></div>

    <div id="t-fish-hud" class="t-fish-hud">
      <div class="t-fish-center-bottom">
        <div id="t-fish-ring-wrap" class="t-fish-ring-wrap">
          <svg width="68" height="68" viewBox="0 0 68 68" aria-hidden="true">
            <circle cx="34" cy="34" r="28" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="5"/>
            <circle id="t-fish-prog-arc" cx="34" cy="34" r="28" fill="none" stroke="#58d5b3" stroke-width="5"
              stroke-linecap="round" stroke-dasharray="175.93" stroke-dashoffset="175.93" transform="rotate(-90 34 34)"/>
            <circle cx="34" cy="34" r="19" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="4.5"/>
            <circle id="t-fish-tens-arc" cx="34" cy="34" r="19" fill="none" stroke="#E5C287" stroke-width="4.5"
              stroke-linecap="round" stroke-dasharray="119.38" stroke-dashoffset="119.38" transform="rotate(-90 34 34)"/>
          </svg>
        </div>
        <div id="t-fish-aim-track" class="t-fish-aim-track"><div id="t-fish-aim-fill" class="t-fish-aim-fill"></div></div>
        <div id="t-fish-prompt" class="t-fish-prompt">Hold Click to throw your line, then release</div>
        <button id="t-fish-mob-btn" class="t-fish-mob-btn" type="button">Hold to Throw</button>
      </div>
    </div>

    <div id="t-fish-confirm-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card" style="max-width: 420px;">
        <h2 class="t-pause-title" style="margin-bottom: 10px;">Head Out to Fish?</h2>
        <p class="t-info-text" style="text-align: center; margin-bottom: 22px;">
          Board the canoe and paddle out into the calm bay off Tidelinee Beach.
        </p>
        <div class="t-pause-row-btns" style="justify-content: center;">
          <button id="t-fish-go-btn" class="t-btn" type="button">Go Fishing</button>
          <button id="t-fish-stay-btn" class="t-btn t-btn-ghost" type="button">Stay on Shore</button>
        </div>
      </div>
    </div>

    <div id="t-fish-tip-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card" style="max-width: 500px;">
        <h2 class="t-pause-title" style="margin-bottom: 12px;">How to Fish</h2>
        <ol class="t-info-text" style="padding-left: 20px; margin-bottom: 10px;">
          <li style="margin-bottom: 8px;"><strong>Throw the line:</strong> Hold down to aim how far to throw, then let go.</li>
          <li style="margin-bottom: 8px;"><strong>Catch the bite:</strong> Watch the floating bobber. When it splashes hard, click/tap once right away.</li>
          <li><strong>Pull it in:</strong> Hold to reel while calm—<strong>let go when the fish splashes &amp; the ring turns red</strong> so the line doesn’t snap.</li>
        </ol>
        <div class="t-tip-fish-grid">
          ${GOAN_FISH_ROSTER.map((sp) => `
            <div class="t-tip-fish-chip">
              ${getFishIllustrationSVG(sp.id)}
              <span>${sp.localName}</span>
            </div>
          `).join('')}
        </div>
        <div style="text-align: center;">
          <button id="t-fish-tip-ok" class="t-btn" type="button">Got it — Let’s Fish</button>
        </div>
      </div>
    </div>

    <div id="t-fish-catch-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card" style="max-width: 500px;">
        <div class="t-catch-header">
          <div>
            <div id="t-catch-tag" style="font-size: 0.74rem; letter-spacing: 0.14em; text-transform: uppercase; color: #E5C287; margin-bottom: 4px;"></div>
            <h2 id="t-catch-title" class="t-pause-title" style="margin: 0 0 2px; text-align: left;"></h2>
            <p id="t-catch-sub" style="font-size: 0.88rem; color: rgba(246,232,208,0.82); margin: 0;"></p>
            <p id="t-catch-sci" class="t-catch-sci"></p>
          </div>
          <div id="t-catch-art" class="t-catch-medallion"></div>
        </div>
        <p id="t-catch-fact" class="t-info-text" style="margin-bottom: 20px; text-align: left;"></p>
        <div style="text-align: center;">
          <button id="t-fish-release-btn" class="t-btn" type="button">Release Back to Sea</button>
        </div>
      </div>
    </div>

    <div id="t-fish-journal-modal" class="t-landing t-modal-top is-hidden">
      <div class="t-card t-info-card" style="max-width: 640px;">
        <button id="t-journal-x" class="t-modal-x" type="button" aria-label="Close">&times;</button>
        <h2 class="t-pause-title" style="margin-bottom: 4px;">Goan Catch Journal</h2>
        <p id="t-journal-sub" style="font-size: 0.82rem; color: rgba(246,232,208,0.72); margin: 0;">0 / 6 Species Caught</p>
        <div id="t-journal-list" class="t-journal-list"></div>
        <div style="text-align: center; margin-top: 16px;">
          <button id="t-journal-close" class="t-btn" type="button">Back to Boat</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(root);

  const landing = root.querySelector('#t-landing');
  const pauseMenu = root.querySelector('#t-pause');
  const guideModal = root.querySelector('#t-guide-modal');
  const infoModal = root.querySelector('#t-info-modal');
  const glassRewardModal = root.querySelector('#t-glass-reward-modal');
  const glassRewardClose = root.querySelector('#t-glass-reward-close');
  const skyRow = root.querySelector('#t-sky-row');
  const skyBtn = root.querySelector('#t-sky-btn');
  const finaleModal = root.querySelector('#t-finale-modal');
  const startBtn = root.querySelector('#t-start-btn');
  const resumeBtn = root.querySelector('#t-resume-btn');
  const spawnBtn = root.querySelector('#t-spawn-btn');
  const resetTideBtn = root.querySelector('#t-reset-tide-btn');
  const guideClose = root.querySelector('#t-guide-close');
  const guideX = root.querySelector('#t-guide-x');
  const infoBtn = root.querySelector('#t-info-btn');
  const infoPauseBtn = root.querySelector('#t-info-pause-btn');
  const infoClose = root.querySelector('#t-info-close');
  const infoX = root.querySelector('#t-info-x');
  const finaleExplore = root.querySelector('#t-finale-explore');
  const finaleReset = root.querySelector('#t-finale-reset');
  const qualitySel = root.querySelector('#t-quality');
  const pauseQualitySel = root.querySelector('#t-pause-quality');
  const pauseBtn = root.querySelector('#t-pause-btn');
  const mobMusicBtn = root.querySelector('#t-mob-music-btn');
  const mobMenuBtn = root.querySelector('#t-mob-menu-btn');
  const hint = root.querySelector('#t-hint');
  const cleanupCountEl = root.querySelector('#t-cleanup-count');
  const glassPill = root.querySelector('#t-glass-pill');
  const glassCountEl = root.querySelector('#t-glass-count');
  const promptEl = root.querySelector('#t-interact-prompt');
  const skipToast = root.querySelector('#t-skip-toast');
  const noteCard = root.querySelector('#t-note-card');
  const noteTitle = root.querySelector('#t-note-title');
  const noteBody = root.querySelector('#t-note-body');
  const noteClose = root.querySelector('#t-note-close');
  const vfOverlay = root.querySelector('#t-viewfinder-overlay');
  const zenBlur = root.querySelector('#zen-blur-overlay');
  const zenUi = root.querySelector('#t-zen-ui');
  const zenCircle = root.querySelector('#t-zen-circle');
  const zenPhase = root.querySelector('#t-zen-phase');
  const zenSec = root.querySelector('#t-zen-sec');
  const arrowPad = root.querySelector('#t-arrow-pad');
  const lookTouchBtn = root.querySelector('#t-look-touch');
  const lookArrowsBtn = root.querySelector('#t-look-arrows');

  const mobPrimary = root.querySelector('#t-mob-primary');
  const mobSkip = root.querySelector('#t-mob-skip');
  const mobSwimRow = root.querySelector('#t-mob-swim-row');
  const mobDive = root.querySelector('#t-mob-dive');
  const mobSurface = root.querySelector('#t-mob-surface');
  const mobExitBtn = root.querySelector('#t-mob-exit-btn');

  const musicPlayer = root.querySelector('#t-music-player');
  const musicCollapse = root.querySelector('#t-music-collapse');
  const trackTitleEl = root.querySelector('#t-track-title');
  const trackArtistEl = root.querySelector('#t-track-artist');
  const musicPlayBtn = root.querySelector('#t-music-play');
  const musicNextBtn = root.querySelector('#t-music-next');
  const volMusic = root.querySelector('#t-vol-music');
  const volOcean = root.querySelector('#t-vol-ocean');

  const hudLeft = root.querySelector('#t-hud-left');
  const fishVeil = root.querySelector('#t-fish-veil');
  const fishHud = root.querySelector('#t-fish-hud');
  const fishTopLeft = root.querySelector('#t-fish-top-left');
  const fishJournalPill = root.querySelector('#t-fish-journal-pill');
  const fishJournalCount = root.querySelector('#t-fish-journal-count');
  const fishTipBtn = root.querySelector('#t-fish-tip-btn');
  const fishEndBtn = root.querySelector('#t-fish-end-btn');
  const fishPrompt = root.querySelector('#t-fish-prompt');
  const fishAimTrack = root.querySelector('#t-fish-aim-track');
  const fishAimFill = root.querySelector('#t-fish-aim-fill');
  const fishRingWrap = root.querySelector('#t-fish-ring-wrap');
  const fishProgArc = root.querySelector('#t-fish-prog-arc');
  const fishTensArc = root.querySelector('#t-fish-tens-arc');
  const fishMobBtn = root.querySelector('#t-fish-mob-btn');
  const fishConfirmModal = root.querySelector('#t-fish-confirm-modal');
  const fishGoBtn = root.querySelector('#t-fish-go-btn');
  const fishStayBtn = root.querySelector('#t-fish-stay-btn');
  const fishTipModal = root.querySelector('#t-fish-tip-modal');
  const fishTipOk = root.querySelector('#t-fish-tip-ok');
  const fishCatchModal = root.querySelector('#t-fish-catch-modal');
  const catchTag = root.querySelector('#t-catch-tag');
  const catchTitle = root.querySelector('#t-catch-title');
  const catchSub = root.querySelector('#t-catch-sub');
  const catchSci = root.querySelector('#t-catch-sci');
  const catchArt = root.querySelector('#t-catch-art');
  const catchFact = root.querySelector('#t-catch-fact');
  const fishReleaseBtn = root.querySelector('#t-fish-release-btn');
  const fishJournalModal = root.querySelector('#t-fish-journal-modal');
  const journalList = root.querySelector('#t-journal-list');
  const journalSub = root.querySelector('#t-journal-sub');
  const journalX = root.querySelector('#t-journal-x');
  const journalClose = root.querySelector('#t-journal-close');
  let latestCaughtIds = [];
  let latestBestWeights = {};
  let fishingModeActive = false;

  qualitySel.value = defaultQuality;
  pauseQualitySel.value = defaultQuality;

  let hintTimer = null;
  let hintDismissed = false;
  let noteTimer = null;
  let skipToastTimer = null;
  let started = false;
  let isSunsetDusk = false;
  let arrowPadEnabled = false;

  function showLanding(paused = false) {
    infoModal.classList.add('is-hidden');
    guideModal.classList.add('is-hidden');
    glassRewardModal.classList.add('is-hidden');
    finaleModal.classList.add('is-hidden');
    if (paused && started) {
      root.classList.remove('is-on-landing');
      landing.classList.add('is-hidden');
      pauseMenu.classList.remove('is-hidden');
    } else {
      root.classList.add('is-on-landing');
      pauseMenu.classList.add('is-hidden');
      landing.classList.remove('is-hidden');
    }
    hint.classList.remove('is-visible');
    promptEl.classList.remove('is-visible');
    syncFishingHudOverlayState?.();
  }

  function startHintFadeTimer() {
    if (hintDismissed) return;
    if (mobile) {
      clearTimeout(hintTimer);
      hintDismissed = true;
      hint.classList.remove('is-visible');
      return;
    }
    if (hintTimer) return;
    hintTimer = setTimeout(() => {
      hintDismissed = true;
      hint.classList.remove('is-visible');
    }, 8000);
  }

  function hideLanding() {
    started = true;
    root.classList.remove('is-on-landing');
    landing.classList.add('is-hidden');
    pauseMenu.classList.add('is-hidden');
    guideModal.classList.add('is-hidden');
    infoModal.classList.add('is-hidden');
    glassRewardModal.classList.add('is-hidden');
    finaleModal.classList.add('is-hidden');
    if (!hintDismissed) {
      hint.classList.add('is-visible');
      if (mobile && !hintTimer) {
        hintTimer = setTimeout(() => {
          hintDismissed = true;
          hint.classList.remove('is-visible');
        }, 5000);
      }
    }
    syncFishingHudOverlayState?.();
  }

  function isFishingModalOpen() {
    return !fishConfirmModal.classList.contains('is-hidden')
      || !fishTipModal.classList.contains('is-hidden')
      || !fishCatchModal.classList.contains('is-hidden')
      || !fishJournalModal.classList.contains('is-hidden');
  }

  function isMenuOpen() {
    return !landing.classList.contains('is-hidden')
      || !pauseMenu.classList.contains('is-hidden')
      || !guideModal.classList.contains('is-hidden')
      || !infoModal.classList.contains('is-hidden')
      || !glassRewardModal.classList.contains('is-hidden')
      || !finaleModal.classList.contains('is-hidden')
      || isFishingModalOpen();
  }

  function openBeachGuide() {
    document.exitPointerLock?.();
    guideModal.classList.remove('is-hidden');
    promptEl.classList.remove('is-visible');
  }

  function closeBeachGuide() {
    guideModal.classList.add('is-hidden');
    onStart?.();
  }

  function setPrompt(text) {
    if (!text || mobile || isMenuOpen()) {
      promptEl.classList.remove('is-visible');
    } else {
      promptEl.textContent = text;
      promptEl.classList.add('is-visible');
    }
  }

  function setMobileContext({ primaryLabel = null, canSkip = false, isSwimming = false, surface = '', exitLabel = null, isFishing = false }) {
    if (!mobile) return;
    if (isFishing) {
      mobPrimary.classList.add('is-hidden');
      mobSkip.classList.add('is-hidden');
      mobSwimRow.classList.add('is-hidden');
      mobExitBtn.classList.remove('is-visible');
      arrowPad.classList.toggle('is-visible', arrowPadEnabled && !isMenuOpen());
      return;
    }
    if (primaryLabel) {
      mobPrimary.textContent = primaryLabel;
      mobPrimary.classList.remove('is-hidden');
    } else {
      mobPrimary.classList.add('is-hidden');
    }
    const onBeach = surface === 'dry_sand' || surface === 'wet_sand' || surface === 'shallow_water';
    mobSkip.classList.toggle('is-hidden', !(canSkip && onBeach));
    mobSwimRow.classList.toggle('is-hidden', !isSwimming);
    const showArrows = arrowPadEnabled && !exitLabel && !isMenuOpen();
    arrowPad.classList.toggle('is-visible', showArrows);
    if (exitLabel) {
      mobExitBtn.textContent = exitLabel;
      mobExitBtn.classList.add('is-visible');
    } else {
      mobExitBtn.classList.remove('is-visible');
    }
  }

  function showSkipToast(text, duration = 2800) {
    skipToast.textContent = text;
    skipToast.classList.add('is-visible');
    clearTimeout(skipToastTimer);
    skipToastTimer = setTimeout(() => {
      skipToast.classList.remove('is-visible');
    }, duration);
  }

  function setViewfinderActive(active) {
    vfOverlay.classList.toggle('is-visible', active);
    if (active) {
      hint.classList.remove('is-visible');
      promptEl.classList.remove('is-visible');
    }
  }

  function dismissNote() {
    clearTimeout(noteTimer);
    noteCard.classList.remove('is-visible');
  }

  function showConservationNote(title, text) {
    noteTitle.textContent = title;
    noteBody.textContent = text;
    noteCard.classList.add('is-visible');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      noteCard.classList.remove('is-visible');
    }, 16000);
  }

  function updateCleanupCount(collected, total) {
    cleanupCountEl.textContent = String(collected);
    if (collected >= total) {
      dismissNote();
      finaleModal.classList.remove('is-hidden');
      document.exitPointerLock?.();
    }
  }

  function updateSeaGlassCount(found) {
    if (found > 0) {
      glassPill.classList.remove('is-hidden');
      glassCountEl.textContent = String(found);
    } else {
      glassPill.classList.add('is-hidden');
    }
  }

  function updateZenUI(zenState) {
    if (!zenState) {
      zenUi.classList.remove('is-visible');
      zenBlur.style.opacity = '0';
      zenBlur.style.backdropFilter = 'blur(0px)';
      zenBlur.style.webkitBackdropFilter = 'blur(0px)';
      return;
    }
    zenUi.classList.add('is-visible');
    hint.classList.remove('is-visible');
    promptEl.classList.remove('is-visible');
    zenPhase.textContent = zenState.phase;
    zenSec.textContent = String(zenState.remaining);
    zenCircle.style.transform = `scale(${zenState.scale.toFixed(3)})`;

    const blurVal = `blur(${zenState.blurPx.toFixed(1)}px)`;
    const inner = zenState.innerPct.toFixed(1);
    const mid = ((zenState.innerPct + zenState.outerPct) * 0.5).toFixed(1);
    const outer = zenState.outerPct.toFixed(1);
    const mask = `radial-gradient(circle at 50% 48%, transparent ${inner}%, rgba(0,0,0,0.45) ${mid}%, black ${outer}%)`;

    zenBlur.style.opacity = '1';
    zenBlur.style.backdropFilter = blurVal;
    zenBlur.style.webkitBackdropFilter = blurVal;
    zenBlur.style.maskImage = mask;
    zenBlur.style.webkitMaskImage = mask;
    zenBlur.style.background = `radial-gradient(circle at 50% 48%, rgba(0,0,0,0) ${inner}%, rgba(8,12,16,${zenState.vignette.toFixed(2)}) 100%)`;
  }

  function setMusicState(playing, track) {
    musicPlayBtn.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
    if (track) {
      trackTitleEl.textContent = track.title;
      trackArtistEl.textContent = track.artist;
    }
  }

  startBtn.addEventListener('click', (e) => { e.stopPropagation(); hideLanding(); onStart?.(); });
  resumeBtn.addEventListener('click', (e) => { e.stopPropagation(); hideLanding(); onStart?.(); });
  spawnBtn.addEventListener('click', (e) => { e.stopPropagation(); onReturnSpawn?.(); hideLanding(); onStart?.(); });
  resetTideBtn.addEventListener('click', (e) => { e.stopPropagation(); onResetTide?.(); updateCleanupCount(0, 10); });
  guideClose.addEventListener('click', (e) => { e.stopPropagation(); closeBeachGuide(); });
  guideX.addEventListener('click', (e) => { e.stopPropagation(); closeBeachGuide(); });

  const openInfo = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    promptEl.classList.remove('is-visible');
    pauseMenu.classList.add('is-hidden');
    infoModal.classList.remove('is-hidden');
    syncFishingHudOverlayState();
  };
  const closeInfo = (e) => {
    e.stopPropagation();
    infoModal.classList.add('is-hidden');
    if (started) pauseMenu.classList.remove('is-hidden');
    else landing.classList.remove('is-hidden');
    syncFishingHudOverlayState();
  };
  infoBtn.addEventListener('click', openInfo);
  infoPauseBtn.addEventListener('click', openInfo);
  infoClose.addEventListener('click', closeInfo);
  infoX.addEventListener('click', closeInfo);

  finaleExplore.addEventListener('click', (e) => { e.stopPropagation(); finaleModal.classList.add('is-hidden'); onStart?.(); });
  finaleReset.addEventListener('click', (e) => { e.stopPropagation(); finaleModal.classList.add('is-hidden'); onResetTide?.(); updateCleanupCount(0, 10); onStart?.(); });
  glassRewardClose.addEventListener('click', (e) => { e.stopPropagation(); glassRewardModal.classList.add('is-hidden'); onStart?.(); });
  skyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isSunsetDusk = !isSunsetDusk;
    skyBtn.textContent = isSunsetDusk ? 'Sunset Dusk' : 'Golden Hour';
    onSkyToggle?.(isSunsetDusk);
  });
  noteClose.addEventListener('click', (e) => { e.stopPropagation(); dismissNote(); });

  const handleQuality = (val) => { qualitySel.value = val; pauseQualitySel.value = val; onQualityChange?.(val); };
  qualitySel.addEventListener('change', (e) => { e.stopPropagation(); handleQuality(qualitySel.value); });
  pauseQualitySel.addEventListener('change', (e) => { e.stopPropagation(); handleQuality(pauseQualitySel.value); });

  const togglePause = (e) => {
    e.stopPropagation();
    if (isMenuOpen() && started) {
      hideLanding();
      onStart?.();
    } else {
      onPauseToggle?.();
    }
  };
  pauseBtn.addEventListener('click', togglePause);
  mobMenuBtn.addEventListener('click', togglePause);

  mobMusicBtn.addEventListener('click', (e) => { e.stopPropagation(); musicPlayer.classList.toggle('is-collapsed'); syncFishingHudOverlayState(); });
  musicCollapse.addEventListener('click', (e) => { e.stopPropagation(); musicPlayer.classList.toggle('is-collapsed'); syncFishingHudOverlayState(); });
  musicPlayBtn.addEventListener('click', (e) => { e.stopPropagation(); setMusicState(onMusicToggle?.()); });
  musicNextBtn.addEventListener('click', (e) => { e.stopPropagation(); setMusicState(true, onMusicNext?.()); });
  volMusic.addEventListener('input', (e) => { e.stopPropagation(); onMusicVolume?.(parseFloat(volMusic.value)); });
  volOcean.addEventListener('input', (e) => { e.stopPropagation(); onOceanVolume?.(parseFloat(volOcean.value)); });

  // Mobile thumb-cluster action listeners
  mobPrimary.addEventListener('click', (e) => { e.stopPropagation(); onMobileInteract?.(); });
  mobSkip.addEventListener('click', (e) => { e.stopPropagation(); onMobileSkip?.(); });
  mobExitBtn.addEventListener('click', (e) => { e.stopPropagation(); onExitMode?.(); });

  mobDive.addEventListener('touchstart', (e) => { e.stopPropagation(); onMobileSwimInput?.(true, false); }, { passive: true });
  mobDive.addEventListener('touchend', (e) => { e.stopPropagation(); onMobileSwimInput?.(false, false); }, { passive: true });
  mobSurface.addEventListener('touchstart', (e) => { e.stopPropagation(); onMobileSwimInput?.(false, true); }, { passive: true });
  mobSurface.addEventListener('touchend', (e) => { e.stopPropagation(); onMobileSwimInput?.(false, false); }, { passive: true });

  if (mobile && lookTouchBtn && lookArrowsBtn) {
    lookTouchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      arrowPadEnabled = false;
      lookTouchBtn.classList.add('is-active');
      lookArrowsBtn.classList.remove('is-active');
      onLookModeChange?.('touch');
    });
    lookArrowsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      arrowPadEnabled = true;
      lookArrowsBtn.classList.add('is-active');
      lookTouchBtn.classList.remove('is-active');
      onLookModeChange?.('arrows');
    });

    const bindArr = (id, ax, ay) => {
      const btn = root.querySelector(id);
      btn.addEventListener('touchstart', (e) => { e.stopPropagation(); onArrowLook?.(ax, ay); }, { passive: true });
      btn.addEventListener('touchend', (e) => { e.stopPropagation(); onArrowLook?.(0, 0); }, { passive: true });
      btn.addEventListener('touchcancel', (e) => { e.stopPropagation(); onArrowLook?.(0, 0); }, { passive: true });
    };
    bindArr('#t-arr-left', -1, 0);
    bindArr('#t-arr-right', 1, 0);
    bindArr('#t-arr-up', 0, 1);
    bindArr('#t-arr-down', 0, -1);
  }

  function syncFishingHudOverlayState() {
    const modalOpen = isMenuOpen() || (mobile && !musicPlayer.classList.contains('is-collapsed'));
    fishHud.classList.toggle('is-modal-open', fishingModeActive && modalOpen);
    fishEndBtn.classList.toggle('is-modal-open', fishingModeActive && modalOpen);
  }

  function openFishingConfirm() {
    document.exitPointerLock?.();
    promptEl.classList.remove('is-visible');
    fishConfirmModal.classList.remove('is-hidden');
    syncFishingHudOverlayState();
  }

  function closeFishingModals() {
    fishConfirmModal.classList.add('is-hidden');
    fishTipModal.classList.add('is-hidden');
    fishCatchModal.classList.add('is-hidden');
    fishJournalModal.classList.add('is-hidden');
    syncFishingHudOverlayState();
  }

  function setFishingVeil(opacity) {
    fishVeil.style.opacity = String(Math.max(0, Math.min(1, opacity)));
  }

  function setFishingActive(on, { caughtIds = [], bestWeights = {}, showFirstTip = false } = {}) {
    fishingModeActive = on;
    latestCaughtIds = caughtIds;
    latestBestWeights = bestWeights;
    fishHud.classList.toggle('is-active', on);
    fishTopLeft.classList.toggle('is-active', on);
    fishEndBtn.classList.toggle('is-active', on);
    hudLeft.style.display = on ? 'none' : '';
    fishJournalCount.textContent = String(caughtIds.length);
    if (on) {
      hint.classList.remove('is-visible');
      promptEl.classList.remove('is-visible');
      if (showFirstTip) {
        document.exitPointerLock?.();
        fishTipModal.classList.remove('is-hidden');
      }
    } else {
      closeFishingModals();
    }
    syncFishingHudOverlayState();
  }

  function updateFishingState({ phase, prompt, mobLabel, progress = 0, tension = 0, aimPower = 0, fighting = false }) {
    fishPrompt.textContent = prompt || '';
    fishAimTrack.classList.toggle('is-visible', phase === 'AIMING');
    fishAimFill.style.width = `${(aimPower * 100).toFixed(1)}%`;

    const showRing = phase === 'REELING' || phase === 'BITE';
    fishRingWrap.classList.toggle('is-visible', showRing);
    if (showRing) {
      const pCirc = 175.93;
      const tCirc = 119.38;
      fishProgArc.style.strokeDashoffset = String(pCirc * (1 - Math.min(1, Math.max(0, progress))));
      fishTensArc.style.strokeDashoffset = String(tCirc * (1 - Math.min(1, Math.max(0, tension))));
      fishTensArc.style.stroke = tension > 0.72 || fighting
        ? '#ef4444'
        : tension > 0.45 ? '#f59e0b' : '#E5C287';
    }

    if (mobile) {
      fishMobBtn.textContent = mobLabel || 'Hold to Throw';
      fishMobBtn.classList.toggle('is-danger', Boolean(fighting));
      fishMobBtn.style.display = (phase === 'SHOWCASE' || phase === 'RELEASE' || phase === 'CAUGHT') ? 'none' : '';
    }
  }

  function showFishingCatch(catchData, totalCaughtCount, bestWeights = {}) {
    latestCaughtIds = latestCaughtIds.slice();
    latestBestWeights = bestWeights;
    if (catchData.kind === 'fish') {
      if (!latestCaughtIds.includes(catchData.spec.id)) latestCaughtIds.push(catchData.spec.id);
      fishJournalCount.textContent = String(totalCaughtCount);
      catchTag.textContent = `${catchData.spec.difficulty} • ${catchData.weight.toFixed(2)} kg`;
      catchTitle.textContent = catchData.spec.localName;
      catchSub.textContent = catchData.spec.englishName;
      catchSci.textContent = catchData.spec.scientificName;
      catchArt.innerHTML = getFishIllustrationSVG(catchData.spec.id);
      catchFact.textContent = catchData.spec.fact;
      fishReleaseBtn.textContent = 'Release Back to Sea';
    } else {
      catchTag.textContent = 'Ocean Cleanup Bonus';
      catchTitle.textContent = 'Drifted Coastal Litter';
      catchSub.textContent = 'Plastic Wrapper & Ghost-Net Scrap';
      catchSci.textContent = '';
      catchArt.innerHTML = getFishIllustrationSVG('litter');
      catchFact.textContent = 'Even far from the beach, drifted plastic hides beneath the waves—removing it keeps Goa’s waters and seafood clean.';
      fishReleaseBtn.textContent = 'Clear From Sea';
    }
    fishCatchModal.classList.remove('is-hidden');
    syncFishingHudOverlayState();
  }

  function openFishingJournal(caughtIds = latestCaughtIds, bestWeights = latestBestWeights) {
    if (!fishingModeActive) return;
    latestCaughtIds = caughtIds;
    latestBestWeights = bestWeights;
    document.exitPointerLock?.();
    journalSub.textContent = `${caughtIds.length} / ${GOAN_FISH_ROSTER.length} Species Caught`;
    journalList.innerHTML = GOAN_FISH_ROSTER.map((sp) => {
      const caught = caughtIds.includes(sp.id);
      const best = bestWeights[sp.id];
      return `
        <div class="t-journal-item ${caught ? '' : 'is-locked'}">
          <div class="t-journal-art">${getFishIllustrationSVG(sp.id)}</div>
          <div class="t-journal-head">
            <span class="t-journal-name">${caught ? sp.localName : '???'}</span>
            <span class="t-journal-diff">${caught && best ? `Best: ${best.toFixed(2)} kg` : sp.difficulty}</span>
          </div>
          ${caught ? `<p class="t-journal-sci">${sp.englishName} • ${sp.scientificName}</p>` : ''}
          <p class="t-journal-fact">${caught ? sp.fact : `Fish in the bay off Tidelinee Beach to discover this ${sp.difficulty.toLowerCase()} Goan species.`}</p>
        </div>
      `;
    }).join('');
    fishJournalModal.classList.remove('is-hidden');
    syncFishingHudOverlayState();
  }

  function toggleFishingJournal(caughtIds = latestCaughtIds, bestWeights = latestBestWeights) {
    if (!fishingModeActive) return;
    if (fishJournalModal.classList.contains('is-hidden')) {
      openFishingJournal(caughtIds, bestWeights);
    } else {
      fishJournalModal.classList.add('is-hidden');
      syncFishingHudOverlayState();
      onStart?.();
    }
  }

  function toggleFishingTip() {
    if (!fishingModeActive) return;
    if (fishTipModal.classList.contains('is-hidden')) {
      document.exitPointerLock?.();
      fishTipModal.classList.remove('is-hidden');
      syncFishingHudOverlayState();
    } else {
      fishTipModal.classList.add('is-hidden');
      syncFishingHudOverlayState();
      onStart?.();
    }
  }

  fishGoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    pauseMenu.classList.add('is-hidden');
    closeFishingModals();
    onFishingStart?.();
  });
  fishStayBtn.addEventListener('click', (e) => { e.stopPropagation(); closeFishingModals(); onStart?.(); });
  fishTipOk.addEventListener('click', (e) => { e.stopPropagation(); fishTipModal.classList.add('is-hidden'); syncFishingHudOverlayState(); onStart?.(); });
  fishTipBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFishingTip(); });
  fishReleaseBtn.addEventListener('click', (e) => { e.stopPropagation(); fishCatchModal.classList.add('is-hidden'); syncFishingHudOverlayState(); onFishingRelease?.(); });
  fishEndBtn.addEventListener('click', (e) => { e.stopPropagation(); onFishingEnd?.(); });
  fishJournalPill.addEventListener('click', (e) => { e.stopPropagation(); openFishingJournal(); });
  journalX.addEventListener('click', (e) => { e.stopPropagation(); fishJournalModal.classList.add('is-hidden'); syncFishingHudOverlayState(); onStart?.(); });
  journalClose.addEventListener('click', (e) => { e.stopPropagation(); fishJournalModal.classList.add('is-hidden'); syncFishingHudOverlayState(); onStart?.(); });

  if (mobile) {
    fishMobBtn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); onFishingActionDown?.(); }, { passive: false });
    fishMobBtn.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); onFishingActionUp?.(); }, { passive: false });
    fishMobBtn.addEventListener('touchcancel', (e) => { e.preventDefault(); e.stopPropagation(); onFishingActionUp?.(); }, { passive: false });
  }

  return {
    showLanding,
    hideLanding,
    isMenuOpen,
    isFishingModalOpen,
    openFishingConfirm,
    closeFishingModals,
    setFishingVeil,
    setFishingActive,
    updateFishingState,
    showFishingCatch,
    openFishingJournal,
    toggleFishingJournal,
    toggleFishingTip,
    isGuideOpen: () => !guideModal.classList.contains('is-hidden'),
    openBeachGuide,
    closeBeachGuide,
    startHintFadeTimer,
    setPrompt,
    setMobileContext,
    showSkipToast,
    setViewfinderActive,
    dismissNote,
    showConservationNote,
    updateCleanupCount,
    updateSeaGlassCount,
    unlockSunsetDusk: () => skyRow.classList.remove('is-hidden'),
    showGlassReward: () => {
      document.exitPointerLock?.();
      glassRewardModal.classList.remove('is-hidden');
    },
    updateZenUI,
    setMusicState,
    setQualityValue: (val) => {
      qualitySel.value = val;
      pauseQualitySel.value = val;
    },
  };
}
