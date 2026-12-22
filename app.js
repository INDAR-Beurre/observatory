/* ═══════════════════════════════════════════════════════════════════════════
   Alexandre Galke — The Curiosity Observatory
   Page logic: case files, Index/Observatory modes, 3D bootstrap, labels,
   synthesized UI tones and the Maintal clock. No dependencies beyond the
   locally bundled Three.js that scene.js imports on demand.
   ═══════════════════════════════════════════════════════════════════════════ */

const ORDER = ['voxforge', 'rill', 'dynamite', 'beurre', 'modelbench', 'facts'];

const PROJECTS = {
  voxforge: {
    name: 'VoxForge',
    kind: 'Desktop app',
    tagline: 'Hold a key, speak, release. Text lands in whatever app has focus — transcribed by Whisper on your own machine.',
    meta: [
      ['Role', 'Design, Rust backend, React interface, packaging'],
      ['When', '2026'],
      ['Stack', 'Tauri 2 · Rust · React 19 · TypeScript · whisper.cpp (whisper-rs) · SQLite'],
      ['Platforms', 'macOS 11+ (Intel &amp; Apple Silicon) and Windows 10/11. Builds are unsigned for now.'],
      ['Links', '<a href="https://github.com/INDAR-Beurre/voxforge" target="_blank" rel="noopener">github.com/INDAR-Beurre/voxforge ↗</a> · <a href="https://github.com/INDAR-Beurre/voxforge/releases/latest" target="_blank" rel="noopener">Releases ↗</a>'],
    ],
    figure: {
      kind: 'image',
      src: 'assets/projects/voxforge.png',
      w: 1280, h: 640,
      alt: 'VoxForge dashboard: dark window with a large circular record button, waveform and recent transcriptions.',
      caption: 'VoxForge’s dashboard, from the repository’s documentation: one record button, the live waveform, the last transcription and recent history.',
    },
    readout: [
      ['~12 MB', 'Tauri binary — no Electron runtime'],
      ['100%', 'local transcription; audio stays on the machine'],
      ['8', 'languages auto-detected by Whisper'],
    ],
    what: 'VoxForge is a push-to-talk dictation app for macOS and Windows. Hold a key (Ctrl + Shift + S, or fn on macOS), speak, and release: Whisper runs locally, the transcript is cleaned up and injected into whichever window has focus — editor, terminal, browser or chat. Audio is never uploaded unless you explicitly point VoxForge at a cloud endpoint.',
    inside: [
      'Tauri 2 shell with a Rust backend for audio capture (cpal), file I/O and IPC; a React 19 + TypeScript + Zustand front end; about 12 MB of binary.',
      'whisper.cpp through whisper-rs for speech-to-text, with automatic language detection across eight languages.',
      'A floating dark pill that shows the live waveform while recording and never steals focus from the app you are typing into.',
      'A custom dictionary for technical terms and camelCase identifiers, plus post-processing for capitalisation, filler words and punctuation.',
      'Universal injection via clipboard and simulated keystrokes, with per-app profiles for code editors, terminals and chat apps.',
      'Searchable history stored locally in SQLite: star, re-inject or export past dictations; local usage stats for words per day, duration and WPM.',
      'A privacy centre that explains in plain language what stays on your machine.',
    ],
    took: 'VoxForge was my first real test of shipping a native app on two operating systems: microphone and accessibility permissions, installers, unsigned-build warnings, and the unglamorous work of making text appear inside someone else’s window. It also taught me that “privacy-first” is a design constraint rather than a feature checkbox — every feature had to work without a server.',
    links: [
      ['View on GitHub', 'https://github.com/INDAR-Beurre/voxforge'],
      ['Releases', 'https://github.com/INDAR-Beurre/voxforge/releases/latest'],
    ],
  },

  rill: {
    name: 'Rill',
    kind: 'Desktop app',
    tagline: 'A small, quiet, native browser for Linux — Rust, GTK 3 and WebKitGTK. No Chromium, no Electron, no account prompt.',
    meta: [
      ['Role', 'Design, Rust / GTK engineering, packaging'],
      ['When', '2026'],
      ['Stack', 'Rust · GTK 3 · WebKitGTK 4.1 · libsoup 3 · SQLite'],
      ['Release', 'v1.1.0 — public AppImage (needs glibc 2.44+) and source builds for older distributions'],
      ['Links', '<a href="https://github.com/INDAR-Beurre/Rill" target="_blank" rel="noopener">github.com/INDAR-Beurre/Rill ↗</a> · <a href="https://github.com/INDAR-Beurre/Rill/releases/tag/v1.1.0" target="_blank" rel="noopener">v1.1.0 release ↗</a>'],
    ],
    figure: {
      kind: 'image',
      src: 'assets/projects/rill.png',
      w: 1500, h: 917,
      alt: 'Rill browser window in a dark theme with a vertical tab sidebar on the left and a start page on the right.',
      caption: 'Rill in dark mode with its vertical sidebar layout, from the repository’s screenshots.',
    },
    readout: [
      ['v1.1.0', 'current public release'],
      ['15,775', 'compiled EasyList + EasyPrivacy rules in the native content blocker'],
      ['0', 'bytes of Chromium or Electron — WebKitGTK renders the page'],
    ],
    what: 'Rill is a native web browser for Linux built with Rust, GTK 3 and WebKitGTK 4.1. It draws its own window chrome and relies on WebKitGTK instead of bundling a second browser engine. There is no account prompt, no telemetry, no built-in password vault and no modal onboarding wizard blocking the window: open it, browse, and adjust the layout only if you want to.',
    inside: [
      'Two strictly exclusive tab layouts — a top strip or a vertical sidebar (Ctrl S) — plus pinned sites, named Spaces, and drag-and-drop or keyboard reordering.',
      'A full-tab first-run setup that opens as a page rather than a modal, with live previews of light / dark / system theme and both tab layouts.',
      'An omnibox (Ctrl L) that searches open tabs, bookmarks, history and keyword shortcuts, with clear HTTP/HTTPS status indicators.',
      'Reading mode, link Peek previews, private tabs on WebKit’s ephemeral data store, and a per-site permissions card for notifications, location, camera, microphone and clipboard.',
      'A built-in content blocker with 15,775 compiled EasyList and EasyPrivacy rules enforced by WebKitGTK’s content-filter engine, plus per-site element hiding.',
      'Sleeping tabs that release their WebKit view after ten idle minutes, and a background importer for bookmarks and history from six other browsers.',
      'Local profile data kept in SQLite under the XDG data directory; appearance and layout settings can be exported and imported.',
    ],
    took: 'Rill taught me how much of a browser is restraint — deciding what not to ship. It is also where I learned to measure before claiming: the repository documents its memory methodology and its caveats, including that the published v1.1.0 AppImage needs glibc 2.44+ while source builds cover older distributions. Saying that plainly is part of the work.',
    links: [
      ['View on GitHub', 'https://github.com/INDAR-Beurre/Rill'],
      ['v1.1.0 release', 'https://github.com/INDAR-Beurre/Rill/releases/tag/v1.1.0'],
    ],
  },

  dynamite: {
    name: 'Dynamite Island',
    kind: 'Wayland panel',
    tagline: 'A Dynamic Island for the MangoWM Wayland compositor, written in pure Rust: one binary, a rounded black pill, and panels that morph out of it.',
    meta: [
      ['Role', 'Design, Rust, Wayland layer-shell integration, motion'],
      ['When', '2026'],
      ['Stack', 'Rust · Wayland (wlr-layer-shell) · D-Bus · optional CLI helpers'],
      ['Target', 'MangoWM 0.18.3, where it is built and tested'],
      ['Links', '<a href="https://github.com/INDAR-Beurre/dynamite-island" target="_blank" rel="noopener">github.com/INDAR-Beurre/dynamite-island ↗</a>'],
    ],
    figure: {
      kind: 'image',
      src: 'assets/projects/dynamite.png',
      w: 920, h: 710,
      alt: 'Dynamite Settings overview window in monochrome dark grey with a live preview of the black pill.',
      caption: 'Dynamite Settings — the compact overview panel, from the repository’s screenshots. It shares its monochrome surfaces with the island itself.',
    },
    readout: [
      ['36.39 MB', 'measured peak RSS through eight panel transitions (README)'],
      ['1', 'Rust binary — no GTK, Qt or QML inside the island'],
      ['0.18.3', 'MangoWM version it targets and is tested against'],
    ],
    what: 'Dynamite Island replaces the top bar of MangoWM with a single black pill that expands in one controlled bounce. At rest it shows the live clock; hover on the left for workspaces or on the right for tray icons; click and the pill morphs into the panel you asked for. It talks to the rest of the desktop over wlr-layer-shell and D-Bus instead of embedding a toolkit.',
    inside: [
      'Smart top pill: live clock, MangoWM workspaces on the left, tray icons on the right.',
      'A control centre with Wi-Fi, Bluetooth, brightness, volume, notification preview, power actions and a linked display scaler.',
      'Notifications mirror org.freedesktop.Notifications over D-Bus without replacing your daemon; volume and brightness keys expand the pill as an on-screen display.',
      'Music, calendar, clipboard, wallpapers, themes, app launcher and power / lock views, all drawn with the same one-bounce motion and 2 px spacing grid.',
      'Hold-to-speak dictation inside the pill: records while a key is held, transcribes with Gemini, and chunks long speech for reliability.',
      'A display scaler with a live preview and an automatic 15-second revert if you do not confirm.',
      'Optional helpers (nmcli, wpctl, playerctl, cliphist, mmsg and others) degrade to an empty row when missing instead of crashing.',
      'A compact monochrome GTK 4 settings app with a live pill preview, plus a session-lock hook for Hyprlock / PAM.',
    ],
    took: 'Dynamite Island is where I learned to respect a platform: layer-shell surfaces, D-Bus, per-monitor scaling, and a strict spacing grid so every panel feels like the same object. Measuring memory honestly, on a named display configuration, mattered more to me than a rounded claim.',
    links: [['View on GitHub', 'https://github.com/INDAR-Beurre/dynamite-island']],
  },

  beurre: {
    name: 'Beurre',
    kind: 'Developer tool',
    tagline: 'An agentic coding harness for the terminal: buttery-smooth, steerable mid-turn, with live reasoning telemetry and a multi-model relay gateway.',
    meta: [
      ['Role', 'Design, TypeScript runtime, relay integration, test suite'],
      ['When', '2026'],
      ['Stack', 'TypeScript · Bun · OpenAI-compatible relay gateway'],
      ['Licence', 'MIT'],
      ['Links', '<a href="https://github.com/INDAR-Beurre/beurre" target="_blank" rel="noopener">github.com/INDAR-Beurre/beurre ↗</a>'],
    ],
    figure: {
      kind: 'term',
      caption: 'The steering bar pinned to the bottom of the terminal, as shown in Beurre’s README.',
      html: `<span class="t-brass">● Read</span>(~/src/relay.ts) <span class="t-dim">[1.2KB]</span>
<span class="t-brass">⣟ Thinking</span> <span class="t-dim">(~180 tokens • 2.4s): Analyzing SSE stream buffer flush...</span>
<span class="t-dim">──────────────────────────────────────────────────────────────</span>
<span class="t-lime">&gt; Type a message to steer agent</span> <span class="t-dim">(Esc to cancel)...</span>
<span class="t-dim">──────────────────────────────────────────────────────────────</span>
<span class="t-dim">esc to cancel • enter to steer • shift+tab effort</span>     <span class="t-brass">admin · GLM 5.3 Flash · high · ∞</span>`,
    },
    readout: [
      ['878', 'tests passing, per the repository’s badge'],
      ['&lt;15 ms', 'cold start on Bun, as reported in the README'],
      ['50+', 'models discoverable live through the relay gateway'],
    ],
    what: 'Beurre (French for butter) is an agentic coding harness that runs in your terminal on Bun. Its steering bar stays responsive while the model thinks, generates or runs tools, so you can correct course mid-turn instead of killing the process. Relay is the single provider boundary for chat, search and images, and the lightweight OMP agent core handles the turn loop, streaming events, tool dispatch and steering.',
    inside: [
      'Interactive steering: inject corrections mid-turn without stopping the run — Esc cancels, Enter steers, Shift+Tab changes effort.',
      'A sliding reasoning drawer plus velocity telemetry: tokens per second, token estimates and elapsed timers.',
      'Inline unified diffs for every edit / write tool call, with ANSI boundary clamping so resizing the terminal cannot corrupt the screen.',
      'Relay gateway integration: live model discovery (/v1/models) across more than 50 models, provider health checks, web search and image generation behind one OpenAI-compatible boundary.',
      'Turbo Boost (/boost): flagship reasoning models, automatic detection of the project’s test command, and up to three bounded self-correction turns when tests fail.',
      'A “Butter Melt” compactor that condenses earlier turns while keeping file-change logs and test results in context.',
      'Lifecycle hooks (shell commands at prompt and tool events; a pre-tool hook can block a call), named subagents and model personas, and slash commands for git history, reviews and blames.',
      'Installs with one line, or runs instantly via bunx github:INDAR-Beurre/beurre.',
    ],
    took: 'Beurre is where I learned how much of a good CLI is state management: keeping a streaming model turn, a keypress loop and a redrawing terminal from stepping on each other. The 878-test suite exists because a harness that edits other people’s code has to be predictable first and clever second.',
    links: [['View on GitHub', 'https://github.com/INDAR-Beurre/beurre']],
  },

  modelbench: {
    name: 'ModelBench',
    kind: 'Web app',
    tagline: 'Upload generated web projects, host them on GitHub, let a blind LLM judge score them, and compare every model on the same prompt.',
    meta: [
      ['Role', 'Design, Next.js app, judging engine, GitHub deployer'],
      ['When', '2026'],
      ['Stack', 'Next.js 14 (App Router) · TypeScript · Tailwind CSS · OpenAI Node SDK · GitHub REST API'],
      ['Judge providers', 'Groq and xAI Grok, behind server-only API routes'],
      ['Links', '<a href="https://github.com/INDAR-Beurre/modelbench" target="_blank" rel="noopener">github.com/INDAR-Beurre/modelbench ↗</a>'],
    ],
    figure: {
      kind: 'pipeline',
      caption: 'The four steps of the pipeline, as documented in the repository’s README.',
      items: [
        ['Upload', 'A single HTML page or a full Vite / Next.js codebase, dropped in from the upload page.'],
        ['Host', 'A server-side route pushes the project to GitHub through the REST API; HTML projects can be published with GitHub Pages.'],
        ['Judge', 'A blind LLM judge — Groq or xAI Grok — scores each project 1–10 across design, code quality and feature completeness, then adds up the totals.'],
        ['Rank', 'An aggregated leaderboard groups projects by prompt so different models can be compared on the same task.'],
      ],
    },
    readout: [
      ['1–10', 'score per judged dimension'],
      ['Server-only', 'judge and deploy routes keep API keys out of the browser bundle'],
      ['2', 'judge providers — Groq and xAI Grok — behind one interface'],
    ],
    what: 'ModelBench answers a simple question: when several models generate the same website prompt, which one actually did it better? It is a Next.js App Router application where you upload generated projects, host them automatically on GitHub, have a blind LLM judge score them, and read the results on a live leaderboard grouped by prompt.',
    inside: [
      'Upload page that accepts a single HTML file or a whole Vite / Next.js folder tree.',
      'A GitHub deployer in a server-only API route (POST /api/deploy) that pushes projects using the REST API.',
      'A judging engine kept in one file (lib/judge.ts): a “Senior Frontend QA Engineer” persona, a strict JSON output schema, and a parser that clamps every score to its valid range.',
      'Provider-agnostic LLM client (lib/llm.ts) for Groq and xAI Grok, with a model catalogue and per-model base URL overrides — adding a provider is a few lines.',
      'Leaderboard with per-model ranking and prompt-grouped panels so models are compared like for like.',
      'Keys can come from server environment variables or from a Settings panel; they are stored per browser and only sent in request bodies to /api/test and /api/judge, never echoed back.',
      'A connection-test action so you can confirm your keys before uploading anything.',
    ],
    took: 'ModelBench pushed me to think about trust in two directions at once: keeping API keys and prompts on the server, and making an automated judge feel fair by hiding which model made which project. It was also a good lesson in designing around a single strict JSON contract — once the judge output parsed reliably, everything else became easy.',
    links: [['View on GitHub', 'https://github.com/INDAR-Beurre/modelbench']],
  },

  facts: {
    name: 'MindBlown Facts',
    kind: 'YouTube channel',
    tagline: 'One mind-blowing science fact a day, written for a vertical screen. Sixty Shorts published since 9 November 2026.',
    meta: [
      ['Role', 'Research, scripting, voice / edit, publishing'],
      ['When', 'Since 9 November 2026 — daily'],
      ['Format', 'YouTube Shorts, one fact per episode'],
      ['Topics', 'Space, the body, the brain'],
      ['Links', '<a href="https://www.youtube.com/@MindBlownFactDaily" target="_blank" rel="noopener">youtube.com/@MindBlownFactDaily ↗</a>'],
    ],
    figure: {
      kind: 'shorts',
      caption: 'Three real uploads from the channel.',
      items: [
        ['assets/shorts/coldest.jpg', 'https://www.youtube.com/shorts/TUfE_1kytkM', 'The Coldest Place Known Is Colder Than Space Itself', '2 Dec 2026'],
        ['assets/shorts/galaxy.jpg', 'https://www.youtube.com/shorts/YjSRYqpYlFI', 'The Galaxy Has Not Finished One Year Since Humans Appeared', '4 Dec 2026'],
        ['assets/shorts/insult.jpg', 'https://www.youtube.com/shorts/o8pmQEAEb4A', 'One Insult Can Outweigh Ten Compliments', '7 Dec 2026'],
      ],
    },
    readout: [
      ['60', 'Shorts published'],
      ['Daily', 'publishing cadence since 9 November 2026'],
      ['1', 'surprising fact per episode'],
    ],
    what: 'MindBlown Facts is my daily science and psychology Shorts channel. Each episode takes one surprising fact — usually about space, the body or the brain — and turns it into a short vertical video with one clear line of narration and on-screen text that carries the idea even with the sound off.',
    inside: [
      'Research and fact-checking for every episode, with sources chosen before a script is written.',
      'Scripts written to land in under a minute: one idea, one twist, one line you want to repeat to someone.',
      'Vertical-first visuals with large on-screen captions — recent examples include “The Coldest Place Known Is Colder Than Space Itself”, “The Galaxy Has Not Finished One Year Since Humans Appeared” and “One Insult Can Outweigh Ten Compliments”.',
      'A daily publishing habit kept alongside school since 9 November 2026 — sixty uploads and counting.',
    ],
    took: 'Posting every single day is a different discipline from building software: no pull requests, no tests, just a deadline that resets every 24 hours. It has made me faster at research, tighter at writing, and much harder to embarrass with a blank page.',
    links: [['Open the channel', 'https://www.youtube.com/@MindBlownFactDaily']],
  },
};

/* ───────────────────────────── DOM handles & helpers ───────────────────────────── */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const store = {
  get(key) { try { return localStorage.getItem(key); } catch (_) { return null; } },
  set(key, val) { try { localStorage.setItem(key, val); } catch (_) { /* storage blocked */ } },
};

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = !!(navigator.connection && navigator.connection.saveData);

const body = document.body;
const root = document.documentElement;
const canvas = $('#scene');
const labelsRoot = $('#labels');
const dialog = $('#casefile');
const sheet = $('#sheet');
const modeBtn = $('#mode-btn');
const soundBtn = $('#sound-btn');
const soundState = $('#sound-state');
const open3dBtn = $('#open-3d');

let scene = null;
let glStarting = false;
let glFailed = false;
let activeCase = null;
let lastOpener = null;
let heroVisible = true;
let railHover = null;
const labelEls = new Map();
const labelSizes = new Map();

/* ───────────────────────────── Case file sheet ───────────────────────────── */

function figureHTML(p) {
  const f = p.figure;
  if (!f) return '';
  if (f.kind === 'image') {
    return `<figure class="sheet__figure">
      <img src="${f.src}" width="${f.w}" height="${f.h}" alt="${f.alt}" decoding="async">
      <figcaption>${f.caption}</figcaption>
    </figure>`;
  }
  if (f.kind === 'term') {
    return `<figure class="sheet__figure">
      <pre class="term" tabindex="0" aria-label="Terminal excerpt from Beurre">${f.html}</pre>
      <figcaption>${f.caption}</figcaption>
    </figure>`;
  }
  if (f.kind === 'pipeline') {
    return `<figure class="sheet__figure">
      <ol class="pipeline">${f.items.map(([t, d]) => `<li><div><b>${t}</b><span>${d}</span></div></li>`).join('')}</ol>
      <figcaption>${f.caption}</figcaption>
    </figure>`;
  }
  if (f.kind === 'shorts') {
    return `<figure class="sheet__figure">
      <div class="shorts-row">${f.items.map(([src, href, title]) => `<a href="${href}" target="_blank" rel="noopener" aria-label="${title} — opens on YouTube"><img src="${src}" alt="${title} — MindBlown Facts Short thumbnail" loading="lazy" width="576" height="1024"></a>`).join('')}</div>
      <figcaption>${f.caption}</figcaption>
    </figure>`;
  }
  return '';
}

function sheetHTML(id) {
  const p = PROJECTS[id];
  const idx = ORDER.indexOf(id);
  const prev = ORDER[(idx + ORDER.length - 1) % ORDER.length];
  const next = ORDER[(idx + 1) % ORDER.length];
  const backLabel = body.dataset.mode === 'index' ? 'Back to the index' : 'Back to the observatory';
  return `
  <header class="sheet__bar">
    <span class="sheet__label">Case file ${String(idx + 1).padStart(2, '0')} / ${String(ORDER.length).padStart(2, '0')} — ${p.kind}</span>
    <button class="sheet__close" type="button" data-close aria-label="Close case file">Close <span aria-hidden="true">×</span></button>
  </header>
  <h2 class="sheet__title" id="case-title">${p.name}</h2>
  <p class="sheet__tagline">${p.tagline}</p>
  <dl class="sheet__meta">${p.meta.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
  ${figureHTML(p)}
  <div class="readout" role="group" aria-label="Key numbers">${p.readout.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  <section class="sheet__section"><h3>What it is</h3><p>${p.what}</p></section>
  <section class="sheet__section"><h3>What’s inside</h3><ul class="sheet__list">${p.inside.map((t) => `<li>${t}</li>`).join('')}</ul></section>
  <section class="sheet__section"><h3>What I took from it</h3><p>${p.took}</p></section>
  <nav class="sheet__nav" aria-label="More case files">
    <button type="button" data-nav="prev"><em>← Previous</em><b>${PROJECTS[prev].name}</b></button>
    <button type="button" data-nav="next"><em>Next →</em><b>${PROJECTS[next].name}</b></button>
  </nav>
  <div class="sheet__end">
    <button type="button" data-close>← ${backLabel}</button>
    <span>${p.links.map(([label, href]) => `<a href="${href}" target="_blank" rel="noopener">${label} ↗</a>`).join(' &nbsp;·&nbsp; ')}</span>
  </div>`;
}

function syncURL() {
  try {
    const url = new URL(location.href);
    if (activeCase) url.searchParams.set('case', activeCase);
    else url.searchParams.delete('case');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  } catch (_) { /* file:// or sandboxed frame */ }
}

function openCase(id, opts = {}) {
  const { opener = null, focusDir = null, silent = false } = opts;
  if (!PROJECTS[id]) return;
  const wasOpen = dialog.open;
  if (!wasOpen) {
    lastOpener = opener || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  }
  activeCase = id;
  sheet.innerHTML = sheetHTML(id);

  if (!wasOpen) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    body.classList.add('case-open');
  }
  sheet.scrollTop = 0;
  if (scene) scene.focus(id);
  if (!silent) sound.open();
  if (wasOpen) {
    const el = focusDir ? dialog.querySelector(`[data-nav="${focusDir}"]`) : dialog.querySelector('.sheet__close');
    if (el) el.focus({ preventScroll: true });
  }
  syncURL();
}

function closeCase() {
  if (!dialog.open) return;
  if (typeof dialog.close === 'function') dialog.close();
  else { dialog.removeAttribute('open'); onDialogClosed(); }
}

function onDialogClosed() {
  if (!dialog.open) body.classList.remove('case-open');
  activeCase = null;
  if (scene) scene.unfocus();
  syncURL();
  sound.close();
  const back = lastOpener && lastOpener.isConnected && typeof lastOpener.focus === 'function' ? lastOpener : null;
  lastOpener = null;
  if (back) back.focus({ preventScroll: true });
}

dialog.addEventListener('close', onDialogClosed);
dialog.addEventListener('cancel', () => { sound.close(); });
dialog.addEventListener('click', (e) => {
  const t = e.target instanceof Element ? e.target : null;
  if (!t) return;
  if (t.closest('#case-back') || t.closest('[data-close]')) {
    e.preventDefault();
    closeCase();
    return;
  }
  const nav = t.closest('[data-nav]');
  if (nav) {
    const dir = nav.getAttribute('data-nav');
    const i = ORDER.indexOf(activeCase);
    const nextId = ORDER[(i + (dir === 'next' ? 1 : ORDER.length - 1)) % ORDER.length];
    openCase(nextId, { focusDir: dir });
  }
});

/* every element with data-open opens its case file */
document.addEventListener('click', (e) => {
  const t = e.target instanceof Element ? e.target.closest('[data-open]') : null;
  if (!t) return;
  const id = t.getAttribute('data-open');
  if (!PROJECTS[id]) return;
  e.preventDefault();
  sound.unlock();
  openCase(id, { opener: t });
});

/* ───────────────────────────── Synthesized UI tones ───────────────────────────── */

const sound = (() => {
  let ctx = null;
  let enabled = store.get('obs-sound') === 'on';
  let lastHover = 0;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, { dur = 0.09, type = 'sine', gain = 0.05, when = 0, glideTo = 0 } = {}) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + when;
      const osc = c.createOscillator();
      const gainNode = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
      gainNode.gain.setValueAtTime(0.0001, t0);
      gainNode.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gainNode).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch (_) { /* audio is a nicety, never a blocker */ }
  }

  return {
    get enabled() { return enabled; },
    unlock() { ensure(); },
    setEnabled(on) {
      enabled = !!on;
      store.set('obs-sound', enabled ? 'on' : 'off');
      if (enabled) {
        ensure();
        tone(587.33, { dur: 0.12, gain: 0.05 });
        tone(880, { dur: 0.16, gain: 0.042, when: 0.09 });
      }
    },
    hover() {
      const now = performance.now();
      if (now - lastHover < 80) return;
      lastHover = now;
      tone(1174.7, { dur: 0.045, type: 'triangle', gain: 0.016 });
    },
    open() {
      tone(392, { dur: 0.14, gain: 0.05 });
      tone(587.33, { dur: 0.22, gain: 0.045, when: 0.08 });
    },
    close() {
      tone(523.25, { dur: 0.12, gain: 0.04 });
      tone(349.23, { dur: 0.2, gain: 0.036, when: 0.07 });
    },
  };
})();

function syncSoundBtn() {
  soundBtn.setAttribute('aria-pressed', sound.enabled ? 'true' : 'false');
  soundState.textContent = sound.enabled ? 'on' : 'off';
}
soundBtn.addEventListener('click', () => {
  sound.setEnabled(!sound.enabled);
  syncSoundBtn();
});
syncSoundBtn();

/* ───────────────────────────── Floating labels ───────────────────────────── */

function buildLabels() {
  ORDER.forEach((id) => {
    const el = document.createElement('span');
    el.className = 'label';
    el.dataset.id = id;
    el.textContent = PROJECTS[id].name;
    labelsRoot.appendChild(el);
    labelEls.set(id, el);
  });
}
buildLabels();

let hoverFromScene = null;

function handleProjection(list) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const items = [];
  for (const it of list) {
    if (!it.on) continue;
    const el = labelEls.get(it.id);
    if (!el) continue;
    let sz = labelSizes.get(it.id);
    if (!sz) {
      const w = el.offsetWidth;
      if (w > 0) { sz = { w, h: el.offsetHeight }; labelSizes.set(it.id, sz); }
      else sz = { w: 112, h: 28 };
    }
    items.push({ id: it.id, x: it.x, y: it.y, w: sz.w, h: sz.h, tx: it.x - sz.w / 2, ty: it.y - 12 - sz.h });
  }
  // de-overlap: push later labels downwards
  items.sort((a, b) => a.ty - b.ty);
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.tx < b.tx + b.w + 10 && b.tx < a.tx + a.w + 10 && b.ty < a.ty + a.h + 8 && a.ty < b.ty + b.h + 8) {
          b.ty = a.ty + a.h + 8;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  const hot = hoverFromScene || railHover;
  const visible = new Set();
  for (const it of items) {
    const el = labelEls.get(it.id);
    const tx = Math.max(10, Math.min(W - it.w - 10, it.tx));
    const ty = Math.max(64, Math.min(H - 116 - it.h, it.ty));
    el.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(ty)}px, 0)`;
    visible.add(it.id);
  }
  labelEls.forEach((el, id) => {
    el.classList.toggle('is-visible', visible.has(id));
    el.classList.toggle('is-hot', visible.has(id) && hot === id);
  });
}

/* ───────────────────────────── Observatory bootstrap ───────────────────────────── */

function setGl(state) {
  body.dataset.gl = state;
}

function handleSceneHover(id) {
  hoverFromScene = id;
  if (id) sound.hover();
}

function handleSceneSelect(id) {
  sound.unlock();
  if (!id) { closeCase(); return; }
  const opener = document.querySelector(`.rail [data-open="${id}"]`);
  openCase(id, { opener: opener instanceof HTMLElement ? opener : null });
}

function handleSceneFail(err) {
  console.warn('[observatory] WebGL stopped — showing the poster instead.', err);
  glFailed = true;
  if (scene) {
    try { scene.dispose(); } catch (_) { /* already gone */ }
    scene = null;
  }
  setGl('off');
}

async function startObservatory() {
  if (scene) {
    if (heroVisible && !document.hidden) scene.resume();
    setGl('on');
    return;
  }
  if (glStarting || glFailed) return;
  glStarting = true;
  setGl('loading');
  try {
    // canvas text uses the two self-hosted families, so let them settle first (briefly)
    if (document.fonts && document.fonts.load) {
      const loads = [
        document.fonts.load('600 20px "Bricolage Grotesque"'),
        document.fonts.load('700 20px "Bricolage Grotesque"'),
        document.fonts.load('600 20px "Instrument Sans"'),
      ].map((p) => p.catch(() => null));
      await Promise.race([Promise.all(loads), new Promise((res) => setTimeout(res, 1400))]);
    }
    const mod = await import('./scene.js');
    const inst = mod.createObservatory(canvas, {
      reducedMotion: prefersReduced,
      onHover: handleSceneHover,
      onSelect: handleSceneSelect,
      onProjection: handleProjection,
      onFail: handleSceneFail,
    });
    if (!inst) { glFailed = true; setGl('off'); return; }
    scene = inst;
    window.__observatory = inst; // handy for debugging from the console
    setGl('on');
    if (!heroVisible || document.hidden || body.dataset.mode !== 'observatory') scene.pause();
    if (activeCase) scene.focus(activeCase);
  } catch (err) {
    console.warn('[observatory] 3D view unavailable — falling back to the poster.', err);
    glFailed = true;
    scene = null;
    setGl('off');
  } finally {
    glStarting = false;
  }
}

/* ───────────────────────────── Modes ───────────────────────────── */

function setMode(mode, { persist = true } = {}) {
  mode = mode === 'index' ? 'index' : 'observatory';
  body.dataset.mode = mode;
  modeBtn.setAttribute('aria-pressed', mode === 'index' ? 'true' : 'false');
  if (persist) store.set('obs-mode', mode);
  labelSizes.clear();
  if (mode === 'index') {
    if (scene) scene.pause();
  } else {
    startObservatory();
  }
}

modeBtn.addEventListener('click', () => {
  sound.unlock();
  setMode(body.dataset.mode === 'index' ? 'observatory' : 'index');
});
if (open3dBtn) {
  open3dBtn.addEventListener('click', () => {
    sound.unlock();
    setMode('observatory');
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  });
}

/* ───────────────────────────── Clock, year, observers ───────────────────────────── */

const clockEl = $('#clock');
let clockFmt = null;
try {
  clockFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hour12: false });
} catch (_) { clockFmt = null; }
function tickClock() {
  if (!clockEl) return;
  const d = new Date();
  clockEl.textContent = clockFmt
    ? clockFmt.format(d)
    : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
tickClock();
setInterval(tickClock, 15000);

const yearEl = $('#year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

const stageEl = $('#observatory');
if ('IntersectionObserver' in window && stageEl) {
  const io = new IntersectionObserver((entries) => {
    const e = entries[0];
    heroVisible = !!e && e.isIntersecting && e.intersectionRatio > 0.02;
    if (scene && body.dataset.mode === 'observatory') {
      if (heroVisible && !document.hidden) scene.resume();
      else scene.pause();
    }
  }, { threshold: [0, 0.05, 0.25] });
  io.observe(stageEl);
}

document.addEventListener('visibilitychange', () => {
  if (!scene) return;
  if (document.hidden) scene.pause();
  else if (heroVisible && body.dataset.mode === 'observatory') scene.resume();
});

window.addEventListener('resize', () => { labelSizes.clear(); }, { passive: true });

/* rail buttons cross-highlight their label */
$$('.rail [data-open]').forEach((b) => {
  const id = b.getAttribute('data-open');
  b.addEventListener('pointerenter', () => { railHover = id; sound.hover(); });
  b.addEventListener('pointerleave', () => { if (railHover === id) railHover = null; });
  b.addEventListener('focus', () => { railHover = id; });
  b.addEventListener('blur', () => { if (railHover === id) railHover = null; });
});

/* ───────────────────────────── Start ───────────────────────────── */

const params = new URLSearchParams(location.search);
const urlMode = params.get('view');
const storedMode = store.get('obs-mode');
let initialMode;
if (urlMode === 'index' || urlMode === 'observatory') initialMode = urlMode;
else if (storedMode === 'index' || storedMode === 'observatory') initialMode = storedMode;
else initialMode = prefersReduced || saveData ? 'index' : 'observatory';

setMode(initialMode, { persist: !(urlMode === 'index' || urlMode === 'observatory') });

const caseParam = params.get('case');
if (caseParam && PROJECTS[caseParam]) {
  const fromHash = false;
  openCase(caseParam, { silent: true, opener: null, fromHash });
}
