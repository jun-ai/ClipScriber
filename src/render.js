import { PAGES } from './pages.js';

const API_BASE = 'https://api.clipscriber.com';
const SITE = 'https://clipscriber.com';

// Build the shared CSS + scripts
const SHARED_CSS = `
  :root {
    --bg: #0D1117;
    --surface: #161B22;
    --surface-elevated: #1C2333;
    --text: #E6EDF3;
    --text-muted: #8B949E;
    --primary: #00D4AA;
    --accent: #FFA726;
    --border: rgba(255,255,255,0.08);
    --radius: 12px;
    --radius-lg: 16px;
    --shadow-glow: 0 0 32px rgba(0, 212, 170, 0.15);
  }

  body {
    font-family: 'Source Sans 3', 'DM Sans', system-ui, -apple-system, sans-serif;
    background-color: #0D1117;
    /* Mesh gradient: 3 soft radial blobs for depth */
    background-image:
      radial-gradient(at 12% 18%, rgba(0, 212, 170, 0.10) 0px, transparent 50%),
      radial-gradient(at 88% 12%, rgba(255, 167, 38, 0.08) 0px, transparent 50%),
      radial-gradient(at 50% 95%, rgba(0, 212, 170, 0.06) 0px, transparent 60%);
    background-attachment: fixed;
  }
  body::before {
    /* Subtle SVG noise overlay (taste-frontend rule 5 — texture). pointer-events: none so it never blocks clicks; z-index 50 keeps it above content but below sticky header (z-50+1) */
    content: '';
    position: fixed; inset: 0; pointer-events: none; z-index: 1;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.06 0'/></filter><rect width='200' height='200' filter='url(%23n)'/></svg>");
    opacity: 0.5;
    mix-blend-mode: overlay;
  }
  /* Make sure main content sits above the noise overlay */
  main, nav, footer, #tool, section { position: relative; z-index: 2; }
  h1, h2, h3, .display {
    /* Custom display font */
    font-family: 'DM Sans', system-ui, sans-serif;
    letter-spacing: -0.02em;
  }
  h1 { letter-spacing: -0.035em; }

  /* Code/monospace: JetBrains Mono for tech feel (skill design system) */
  code, pre, kbd, samp, .font-mono {
    font-family: 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  }
  /* Hierarchy: hero/H1 用 Playfair-style 衬线感,body 用 Source Sans 3,h2/h3 用 DM Sans */
  /* 字体混排:DM Sans (sans) for headings + Source Sans 3 (sans) for body —— 经典低对比 sans-pairing */
  /* 强化对比用 hero h1 加大字号 + negative letter-spacing */

  .gradient-text { background: linear-gradient(135deg, #00D4AA, #FFA726); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .gradient-bg { background: linear-gradient(135deg, #00D4AA, #00B894); }

  /* 价格层级强化(类比 BG Vanish 改造):Pro 卡片价格字号放大、emerald 强调;其他保持 */
  .price-display {
    font-size: 2.25rem; /* text-4xl 默认 */
    line-height: 1;
    font-weight: 800;
    color: #E6EDF3;
    letter-spacing: -0.02em;
    display: inline-flex;
    align-items: baseline;
    gap: 2px;
  }
  .price-display .currency {
    font-size: 1.25rem;
    color: #8B949E;
    font-weight: 700;
  }
  .price-display .cents {
    font-size: 1.5rem;
    color: rgba(230, 237, 243, 0.7);
    font-weight: 700;
  }
  .price-display .period {
    font-size: 1rem;
    color: #8B949E;
    font-weight: 400;
    margin-left: 4px;
  }
  /* Pro / "Best Value" 卡片价格强化版 */
  .pricing-card.popular .price-display,
  .price-display.is-popular {
    font-size: 3rem; /* text-5xl */
    font-weight: 900;
    color: #00D4AA; /* emerald */
    letter-spacing: -0.03em;
  }
  .pricing-card.popular .price-display .currency,
  .price-display.is-popular .currency {
    color: rgba(0, 212, 170, 0.6);
  }
  .pricing-card.popular .price-display .cents,
  .price-display.is-popular .cents {
    color: #6EE7B7; /* emerald-300 */
  }

  /* Feature / pricing card hover (taste-frontend rule 3) */
  .lift-card {
    transition: transform 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
  }
  .lift-card:hover {
    transform: translateY(-3px);
    border-color: rgba(74, 148, 248, 0.35) !important;
    box-shadow: var(--shadow-glow);
  }

  /* Scroll-triggered fade-in (taste-frontend rule 6) */
  .fade-in { opacity: 0; transform: translateY(10px); transition: opacity 600ms ease, transform 600ms ease; }
  .fade-in.visible { opacity: 1; transform: translateY(0); }

  /* Visible focus rings on dark bg (impeccable rule 1 — a11y) */
  *:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
    border-radius: 8px;
  }
  button:focus-visible, a:focus-visible { outline-offset: 3px; }

  /* Brand selection color (taste-frontend rule 5 — small detail) */
  ::selection { background: var(--primary); color: #0D1117; }

  /* Toast (replaces alert() — impeccable rule 6) */
  .toast {
    position: fixed; left: 50%; bottom: 28px;
    transform: translateX(-50%) translateY(20px);
    background: var(--surface-elevated);
    border: 1px solid var(--border);
    color: var(--text);
    padding: 12px 20px; border-radius: 8px;
    box-shadow: 0 12px 36px rgba(0,0,0,0.5);
    z-index: 100;
    opacity: 0;
    transition: opacity 220ms ease, transform 220ms ease;
    font-size: 14px;
    max-width: min(420px, 90vw);
    display: flex; align-items: center; gap: 10px;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  .toast.error { border-color: rgba(239, 68, 68, 0.5); }
  .toast.success { border-color: rgba(34, 197, 94, 0.5); }
  .toast .toast-icon { flex: 0 0 18px; width: 18px; height: 18px; }

  /* Legal content (Privacy / Terms) — readable plain-HTML styling */
  .legal-content h2 {
    color: var(--text);
    font-size: 1.5rem;
    font-weight: 700;
    margin-top: 2.5rem;
    margin-bottom: 1rem;
    letter-spacing: -0.02em;
  }
  .legal-content p {
    color: var(--text-muted);
    margin-bottom: 1rem;
    line-height: 1.75;
  }
  .legal-content ul {
    color: var(--text-muted);
    margin-bottom: 1rem;
    padding-left: 1.5rem;
    list-style: disc;
  }
  .legal-content li {
    margin-bottom: 0.5rem;
    line-height: 1.7;
  }
  .legal-content a {
    color: var(--primary);
    text-decoration: underline;
  }
  .legal-content a:hover { color: var(--accent); }
  .legal-content strong { color: var(--text); font-weight: 600; }
  .legal-content .contact-block {
    color: var(--text-muted);
    background: var(--surface);
    padding: 1.25rem 1.5rem;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border);
    margin-top: 1.5rem;
  }

  /* Respect reduced motion (impeccable rule 1 — a11y) */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
    .fade-in { opacity: 1; transform: none; }
    .lift-card:hover { transform: none; }
  }
`;

// Shared head (Tailwind, meta tags, favicon, etc.)
function renderHead(page, opts = {}, env = {}) {
  const googleVerify = env.GOOGLE_SITE_VERIFICATION || '';
  const bingVerify = env.BING_SITE_VERIFICATION || '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${page.title}</title>
  <meta name="description" content="${page.description}">
  ${opts.noindex ? '<meta name="robots" content="noindex,nofollow">' : ''}
  ${opts.noCanonical ? '' : `<link rel="canonical" href="${SITE}${currentPath()}">`}
  ${googleVerify ? `<meta name="google-site-verification" content="${googleVerify}">` : ''}
  ${bingVerify ? `<meta name="msvalidate.01" content="${bingVerify}">` : ''}

  <!-- Favicon -->
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">

  <!-- Fonts (ui-ux-pro-max rule 3 — type pair) -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;600;700;800&family=Source+Sans+3:wght@400;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">

  <!-- Open Graph -->
  <meta property="og:title" content="${page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${SITE}${currentPath()}">
  <meta property="og:site_name" content="ClipScriber">
  <meta property="og:image" content="${SITE}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="ClipScriber — Transcribe Video to Text">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${page.title}">
  <meta name="twitter:description" content="${page.description}">
  <meta name="twitter:image" content="${SITE}/og-image.png">

  <!-- JSON-LD -->
  <script type="application/ld+json">
  ${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'ClipScriber',
    url: SITE + currentPath(),
    description: page.description,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'All',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  })}
  </script>

  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            brand: { 50: '#f0f5ff', 100: '#e0ebff', 200: '#b8d4fe', 300: '#7cb4fc', 400: '#4a94f8', 500: '#2563eb', 600: '#1d4ed8', 700: '#1e3a8a', 800: '#1e2d5c', 900: '#172040', 950: '#0d1326' }
          }
        }
      }
    }
  </script>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
  <script>if (window.mermaid) { mermaid.initialize({ startOnLoad: false, theme: 'dark', themeVariables: { primaryColor: '#1e3a8a', primaryTextColor: '#e0ebff', lineColor: '#4a94f8', background: '#0d1326' } }); }</script>
  <style>${SHARED_CSS}</style>
</head>
<body class="text-white min-h-screen antialiased">
`;
}

let _currentPath = '/';
function currentPath() { return _currentPath; }

// Shared header
function renderHeader() {
  return `
  <!-- Nav -->
  <nav class="border-b border-brand-800/50 backdrop-blur-sm bg-brand-950/80 sticky top-0 z-50">
    <div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
      <a href="/" class="text-xl font-bold tracking-tight"><span class="gradient-text">ClipScriber</span></a>
      <div class="flex items-center gap-4 text-sm text-gray-400">
        <a href="/pricing" class="hover:text-white transition hidden sm:inline">Pricing</a>
        <a href="/history" class="hover:text-white transition hidden sm:inline">History</a>
        <div id="userArea">
          <a href="https://api.clipscriber.com/api/auth/login" id="signInBtn"
             class="text-gray-300 hover:text-white transition flex items-center gap-2">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>Sign in</span>
          </a>
          <div id="userMenu" class="hidden relative">
            <button id="userMenuBtn" class="flex items-center gap-2 text-gray-300 hover:text-white transition">
              <img id="userAvatar" src="" alt="" referrerpolicy="no-referrer"
                   class="w-7 h-7 rounded-full border border-brand-700 object-cover"
                   onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex'">
              <span id="userAvatarFallback" class="w-7 h-7 rounded-full bg-brand-700 items-center justify-center text-xs font-semibold" style="display:none">?</span>
              <span id="userTier" class="hidden text-xs px-2 py-0.5 rounded-full bg-brand-800 text-brand-200">Free</span>
              <svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>
            </button>
            <div id="userMenuDropdown" class="hidden absolute right-0 top-full mt-2 bg-brand-900 border border-brand-700 rounded-lg shadow-2xl py-2 min-w-[200px] z-50">
              <div class="px-4 py-2 border-b border-brand-800">
                <div id="menuName" class="text-sm font-semibold text-white truncate"></div>
                <div id="menuEmail" class="text-xs text-gray-500 truncate"></div>
              </div>
              <a href="/pricing" class="block px-4 py-2 text-sm text-gray-300 hover:bg-brand-800 hover:text-white transition">Upgrade plan</a>
              <a href="/history" class="block px-4 py-2 text-sm text-gray-300 hover:bg-brand-800 hover:text-white transition">My History</a>
              <button onclick="signOut()" class="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-brand-800 hover:text-white transition">Sign out</button>
            </div>
          </div>
        </div>
        <a href="#tool" class="gradient-bg text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition hidden sm:inline-block">Try Free</a>
      </div>
    </div>
  </nav>
  `;
}

// Input tool box (URL paste / file upload)
function renderTool() {
  // Platform logo SVGs (inline, no external deps)
  const PLATFORM_ICONS = {
    tiktok:    '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.83a8.16 8.16 0 0 0 4.77 1.52V6.93a4.85 4.85 0 0 1-1.84-.24Z"/></svg>',
    instagram: '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
    youtube:   '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg>',
    x:         '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    reddit:    '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.74a1.41 1.41 0 0 1 1.39 1.42 1.41 1.41 0 0 1-1.39 1.41 1.41 1.41 0 0 1-1.4-1.41 1.41 1.41 0 0 1 1.4-1.42zM12 5.17c2.5 0 4.78 1.04 6.36 2.7.78-.25 1.62-.13 2.27.5.91.91.94 2.4.13 3.36a2.95 2.95 0 0 1-.07 3.55c-1.06 1.5-2.78 2.62-4.74 3.13-1.96.51-4.06.51-6.02 0-1.96-.51-3.68-1.63-4.74-3.13a2.95 2.95 0 0 1-.07-3.55 2.7 2.7 0 0 1 .13-3.36c.65-.63 1.49-.75 2.27-.5A8.74 8.74 0 0 1 12 5.17zm-2.4 6.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm4.8 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm-5.6 4.5c.6.7 1.7 1.2 3.2 1.2s2.6-.5 3.2-1.2a.4.4 0 1 0-.6-.5c-.5.5-1.3.9-2.6.9s-2.1-.4-2.6-.9a.4.4 0 0 0-.6.5z"/></svg>',
  };
  const platformBadges = [
    { name: 'TikTok',    icon: PLATFORM_ICONS.tiktok },
    { name: 'Instagram', icon: PLATFORM_ICONS.instagram },
    { name: 'YouTube',   icon: PLATFORM_ICONS.youtube },
    { name: 'X',         icon: PLATFORM_ICONS.x },
    { name: 'Reddit',    icon: PLATFORM_ICONS.reddit },
  ];
  const platformRow = `
    <div class="flex flex-wrap items-center justify-center gap-2 mb-6">
      ${platformBadges.map(p => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300">
          ${p.icon}<span>${p.name}</span>
        </span>
      `).join('')}
      <span class="text-xs text-gray-500">+ more</span>
    </div>
  `;
  return `
  <div id="tool" class="max-w-2xl mx-auto">
    ${platformRow}
    <div class="flex justify-center gap-2 mb-4">
      <button onclick="switchMode('url')" id="tabUrl" class="px-4 py-2 rounded-lg text-sm font-medium bg-brand-500 text-white transition">Paste Link</button>
      <button onclick="switchMode('upload')" id="tabUpload" class="px-4 py-2 rounded-lg text-sm font-medium bg-brand-900 text-gray-400 hover:text-white border border-brand-700 transition">Upload File</button>
    </div>
    <div id="modeUrl">
      <div class="flex gap-3">
        <input id="videoUrl" type="url" placeholder="Paste TikTok, Instagram, or YouTube link here..."
          class="flex-1 bg-brand-900 border border-brand-700 rounded-lg px-5 py-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition text-base">
        <button id="transcribeBtn" onclick="transcribeUrl()"
          class="gradient-bg px-8 py-4 rounded-lg font-semibold text-white hover:opacity-90 transition disabled:opacity-50 whitespace-nowrap">Transcribe</button>
      </div>
      <p id="usageIndicator" class="text-xs text-gray-500 mt-3"></p>
    </div>
    <div id="modeUpload" class="hidden">
      <label for="fileInput" class="lift-card block bg-brand-900/30 border-2 border-dashed border-brand-700 hover:border-brand-500 rounded-2xl p-10 text-center cursor-pointer transition">
        <div class="w-14 h-14 mx-auto mb-4 gradient-bg rounded-2xl flex items-center justify-center text-white shadow-lg">
          <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
        </div>
        <p class="text-gray-200 font-medium mb-1">Drop video file here or click to browse</p>
        <p class="text-xs text-gray-500">MP4, MOV, WEBM, AVI, MKV, MP3, WAV, M4A — max 100MB</p>
        <input id="fileInput" type="file" accept="video/*,audio/*,.mp4,.mov,.webm,.avi,.mkv,.flv,.mp3,.wav,.m4a,.aac,.ogg,.flac" class="hidden" onchange="onFileSelected(event)">
      </label>
      <div id="fileInfo" class="hidden mt-3 bg-brand-900/50 border border-brand-800 rounded-lg px-4 py-3 flex items-center justify-between">
        <span id="fileName" class="text-sm text-gray-300"></span>
        <button onclick="transcribeUpload()" id="uploadBtn" class="gradient-bg px-6 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition disabled:opacity-50">Transcribe File</button>
      </div>
    </div>
  </div>
  <div id="status" class="mt-8 hidden">
    <div id="loading" class="flex items-center justify-center gap-3 text-gray-400">
      <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
      <span id="statusText">Downloading and transcribing...</span>
    </div>
    <div id="result" class="hidden bg-brand-900/50 border border-brand-800 rounded-2xl p-6 text-left mt-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-semibold text-gray-400 uppercase tracking-wider">Transcription</h3>
        <div class="flex items-center gap-3">
          <span id="resultMeta" class="hidden text-xs text-gray-500"></span>
          <button onclick="downloadResult('txt')" id="downloadTxt" class="hidden text-sm text-brand-400 hover:text-brand-300 transition">⬇ TXT</button>
          <button onclick="downloadResult('srt')" id="downloadSrt" class="hidden text-sm text-brand-400 hover:text-brand-300 transition">⬇ SRT</button>
          <button onclick="downloadResult('vtt')" id="downloadVtt" class="hidden text-sm text-brand-400 hover:text-brand-300 transition">⬇ VTT</button>
          <button onclick="downloadResult('docx')" id="downloadDocx" class="hidden text-sm text-brand-400 hover:text-brand-300 transition">⬇ DOCX</button>
          <button onclick="copyText()" class="text-sm text-brand-400 hover:text-brand-300 transition">Copy</button>
        </div>
      </div>
      <div id="transcriptionText" class="text-gray-200 leading-relaxed whitespace-pre-wrap mb-6"></div>

      <!-- Smart Features -->
      <div class="border-t border-brand-700 pt-4 mt-4">
        <h4 class="text-xs uppercase tracking-wider text-gray-500 mb-3">Smart Features</h4>
        <div class="flex flex-wrap gap-2">
          <button onclick="generateChapters()" id="btnChapters" class="text-sm px-4 py-2 rounded-lg bg-brand-900 border border-brand-700 text-gray-300 hover:border-emerald-500 hover:text-emerald-300 transition disabled:opacity-50">📑 Chapters</button>
          <button onclick="generateMindmap()" id="btnMindmap" class="text-sm px-4 py-2 rounded-lg bg-brand-900 border border-brand-700 text-gray-300 hover:border-emerald-500 hover:text-emerald-300 transition disabled:opacity-50">🧠 Mind Map</button>
          <div class="flex gap-2 flex-1 min-w-[200px]">
            <input id="aiQuestion" type="text" placeholder="Ask about this video..." class="flex-1 bg-brand-900 border border-brand-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 disabled:opacity-50">
            <button onclick="askQuestion()" id="btnQa" class="text-sm px-4 py-2 rounded-lg bg-brand-900 border border-brand-700 text-gray-300 hover:border-emerald-500 hover:text-emerald-300 transition disabled:opacity-50">💬 Ask</button>
          </div>
        </div>
        <div id="aiResult" class="hidden mt-4"></div>
      </div>
    </div>
    <div id="error" class="hidden bg-red-900/20 border border-red-800 rounded-2xl p-6 text-left mt-6">
      <p class="text-red-400 font-medium" id="errorText"></p>
    </div>
  </div>
  `;
}

// Hero section
function renderHero(page) {
  // Bento 风格 Hero:左文 + 右工具预览卡片
  return `
  <section class="max-w-6xl mx-auto px-4 pt-16 pb-12">
    <div class="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
      <!-- 左:H1 + 副标题 + 信任点 -->
      <div class="text-center lg:text-left">
        <h1 class="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight mb-6">${page.h1}</h1>
        <p class="text-lg md:text-xl text-gray-400 max-w-2xl lg:max-w-none mx-auto lg:mx-0 mb-6">${page.h2}</p>
        <!-- Mini Trust Strip —— 在 Hero 加信任点 + 平台 chip -->
        <div class="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-sm text-gray-400 mb-8">
          <span class="inline-flex items-center gap-1.5"><span class="text-emerald-400">⚡</span> 5 sec avg</span>
          <span class="inline-flex items-center gap-1.5"><span class="text-amber-400">🔒</span> Private</span>
          <span class="inline-flex items-center gap-1.5"><span class="text-blue-400">🌐</span> 100+ languages</span>
        </div>
        <a href="#tool" class="inline-flex items-center gap-2 gradient-bg px-7 py-3.5 rounded-lg font-semibold text-white hover:opacity-90 transition shadow-lg shadow-emerald-500/20">
          Try ClipScriber Free
          <span class="inline-block transition-transform group-hover:translate-x-0.5">→</span>
        </a>
      </div>
      <!-- 右:Bento 工具预览卡片 -->
      <div class="relative">
        <div class="bg-surface-elevated border border-white/10 rounded-2xl p-6 shadow-2xl shadow-emerald-500/5">
          <!-- 模拟 URL input -->
          <div class="flex items-center gap-2 bg-black/40 border border-white/10 rounded-lg px-3 py-2.5 mb-4">
            <svg class="w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <span class="text-gray-500 text-sm flex-1">Paste TikTok / YouTube link...</span>
            <span class="text-xs text-emerald-400 font-mono">READY</span>
          </div>
          <!-- 平台 chip -->
          <div class="flex flex-wrap gap-2 mb-4">
            <span class="text-xs bg-white/5 border border-white/10 rounded-full px-2.5 py-1 text-gray-300">TikTok</span>
            <span class="text-xs bg-white/5 border border-white/10 rounded-full px-2.5 py-1 text-gray-300">Instagram</span>
            <span class="text-xs bg-white/5 border border-white/10 rounded-full px-2.5 py-1 text-gray-300">YouTube</span>
            <span class="text-xs bg-white/5 border border-white/10 rounded-full px-2.5 py-1 text-gray-300">X</span>
            <span class="text-xs bg-white/5 border border-white/10 rounded-full px-2.5 py-1 text-gray-300">+12 more</span>
          </div>
          <!-- 模拟进度条 -->
          <div class="mb-3">
            <div class="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>Transcribing...</span>
              <span class="font-mono text-emerald-400">3.2s</span>
            </div>
            <div class="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div class="h-full gradient-bg rounded-full" style="width: 68%"></div>
            </div>
          </div>
          <!-- 模拟输出预览 -->
          <div class="bg-black/30 border border-white/5 rounded-lg p-3 font-mono text-xs text-gray-400 leading-relaxed">
            <span class="text-emerald-400">[00:00]</span> Hey everyone, welcome back to the channel...<br>
            <span class="text-emerald-400">[00:04]</span> Today we're going to talk about three things...
          </div>
        </div>
        <!-- 浮动小角标:5 free / day -->
        <div class="absolute -top-3 -right-3 gradient-bg text-xs font-bold px-3 py-1.5 rounded-full shadow-lg text-white hidden sm:block">
          🎉 5 free / day
        </div>
        <!-- 浮动小角标:TXT+SRT+VTT+DOCX -->
        <div class="absolute -bottom-3 -left-3 bg-amber-500 text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg hidden sm:block">
          TXT · SRT · VTT · DOCX
        </div>
      </div>
    </div>
  </section>
  `;
}

// Features grid (3 cards)
function renderFeatures(page) {
  if (!page.features || page.features.length === 0) return '';
  const cards = page.features.map(f => `
    <div class="fade-in lift-card bg-brand-900/30 border border-brand-800/50 rounded-2xl p-8">
      <div class="w-12 h-12 gradient-bg rounded-2xl flex items-center justify-center mb-5 text-xl shadow-lg">${f.icon}</div>
      <h3 class="text-lg font-semibold mb-3">${f.title}</h3>
      <p class="text-gray-400 leading-relaxed">${f.text}</p>
    </div>
  `).join('');
  return `
  <section class="max-w-6xl mx-auto px-4 py-16">
    <div class="grid md:grid-cols-3 gap-8">${cards}</div>
  </section>
  `;
}

// How it works (only on home + some pages)
function renderHowItWorks() {
  // Lucide-style SVG icons (taste-frontend rule 5 — replace emoji iconography)
  const ICONS = {
    paste: '<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    wand:  '<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h0"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/></svg>',
    doc:   '<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>',
  };
  const steps = [
    { icon: ICONS.paste, title: 'Paste Link', text: 'Copy the video URL from TikTok, Instagram, or YouTube' },
    { icon: ICONS.wand,  title: 'Click Transcribe', text: 'Our AI downloads the audio and processes it instantly' },
    { icon: ICONS.doc,   title: 'Get Text', text: 'Read, copy, or download your transcription in seconds' },
  ];
  const cards = steps.map((s, i) => `
    <div class="fade-in lift-card bg-brand-900/30 border border-brand-800/50 rounded-2xl p-8">
      <div class="w-14 h-14 gradient-bg rounded-2xl flex items-center justify-center mb-5 text-white shadow-lg">${s.icon}</div>
      <div class="text-xs font-mono text-brand-300 mb-2 tracking-widest">STEP 0${i+1}</div>
      <h4 class="font-semibold text-lg mb-2">${s.title}</h4>
      <p class="text-gray-400 text-sm leading-relaxed">${s.text}</p>
    </div>
  `).join('');
  return `
  <section class="max-w-6xl mx-auto px-4 py-20 border-t border-brand-800/50">
    <div class="text-center mb-12">
      <h2 class="text-3xl md:text-4xl font-bold mb-3">How It Works</h2>
      <p class="text-gray-400">Three steps from video to text.</p>
    </div>
    <div class="grid md:grid-cols-3 gap-6">${cards}</div>
  </section>
  `;
}

// Pricing section (for /pricing)
function renderPricing() {
  return `
  <section class="max-w-6xl mx-auto px-4 py-20">
    <div class="grid md:grid-cols-3 gap-6">
      <div class="fade-in lift-card bg-brand-900/30 border border-brand-800/50 rounded-2xl p-8">
        <h3 class="text-2xl font-bold mb-2">Free</h3>
        <div class="price-display mb-6"><span class="currency">$</span>0<span class="period">/forever</span></div>
        <ul class="space-y-3 text-gray-300 mb-8">
          <li>✅ 5 transcriptions per day</li>
          <li>✅ Chapters (5/month)</li>
          <li>✅ Mind Maps (1/month)</li>
          <li>✅ TXT export</li>
          <li>✅ 100+ languages</li>
        </ul>
        <a href="/" class="block text-center bg-brand-800 hover:bg-brand-700 px-6 py-3 rounded-lg font-semibold transition">Start Free</a>
      </div>
      <div class="fade-in lift-card pricing-card popular bg-brand-900/30 border-2 border-emerald-500 rounded-2xl p-8 relative">
        <div class="absolute -top-3 left-1/2 -translate-x-1/2 gradient-bg text-xs font-bold px-3 py-1 rounded-full shadow-lg">BEST VALUE</div>
        <h3 class="text-2xl font-bold mb-2">Pro</h3>
        <div class="price-display is-popular mb-6"><span class="currency">$</span>8<span class="period">/month</span></div>
        <ul class="space-y-3 text-gray-300 mb-8">
          <li>✅ Unlimited transcriptions</li>
          <li>✅ Unlimited Chapters</li>
          <li>✅ Unlimited Mind Maps</li>
          <li>✅ 50 Smart Q&A / month</li>
          <li>✅ TXT + SRT + VTT + Word export</li>
          <li>✅ Priority processing</li>
          <li>✅ Email support</li>
        </ul>
        <div class="space-y-2" data-pricing-buttons data-plan="pro">
          <button data-provider="paypal" onclick="buyPlan('pro', 'paypal')" class="provider-btn block w-full text-center gradient-bg px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition">Pay with PayPal</button>
          <button data-provider="creem" onclick="buyPlan('pro', 'creem')" class="provider-btn block w-full text-center bg-emerald-600 hover:bg-emerald-500 px-6 py-3 rounded-lg font-semibold transition">Pay with Creem</button>
          <button data-provider="lemonsqueezy" onclick="buyPlan('pro', 'lemonsqueezy')" class="provider-btn block w-full text-center bg-amber-500 hover:bg-amber-400 text-black px-6 py-3 rounded-lg font-semibold transition">Pay with Lemon Squeezy</button>
        </div>
      </div>
      <div class="fade-in lift-card bg-brand-900/30 border border-purple-500/50 rounded-2xl p-8">
        <h3 class="text-2xl font-bold mb-2">Team</h3>
        <div class="price-display mb-6"><span class="currency">$</span>20<span class="period">/month</span></div>
        <ul class="space-y-3 text-gray-300 mb-8">
          <li>✅ Everything in Pro</li>
          <li>✅ Up to 5 members</li>
          <li>✅ Shared transcription history</li>
          <li>✅ Unlimited Smart Q&A</li>
          <li>✅ Priority email support</li>
        </ul>
        <div class="space-y-2" data-pricing-buttons data-plan="team">
          <button data-provider="paypal" onclick="buyPlan('team', 'paypal')" class="provider-btn block w-full text-center gradient-bg px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition">Pay with PayPal</button>
          <button data-provider="creem" onclick="buyPlan('team', 'creem')" class="provider-btn block w-full text-center bg-emerald-600 hover:bg-emerald-500 px-6 py-3 rounded-lg font-semibold transition">Pay with Creem</button>
          <button data-provider="lemonsqueezy" onclick="buyPlan('team', 'lemonsqueezy')" class="provider-btn block w-full text-center bg-amber-500 hover:bg-amber-400 text-black px-6 py-3 rounded-lg font-semibold transition">Pay with Lemon Squeezy</button>
        </div>
      </div>
    </div>
    <p id="paymentMethodsText" class="text-center text-gray-500 text-sm mt-8">Sign in with Google to purchase. Cancel anytime — no subscriptions, one-time monthly payment.</p>
  </section>
  `;
}

// FAQ section (for tool pages — helps with SEO)
function renderFAQ(page) {
  const faqs = {
    '/transcribe-tiktok': [
      { q: 'How accurate is the TikTok transcription?', a: 'Our AI uses OpenAI Whisper, which achieves 95%+ accuracy on clear English speech. Accuracy may vary with background music, accents, or poor audio quality.' },
      { q: 'Can I transcribe TikToks in other languages?', a: 'Yes! We support 100+ languages including Spanish, French, German, Japanese, Korean, Chinese, Arabic, and many more. The AI auto-detects the language.' },
      { q: 'How long does it take to transcribe a TikTok?', a: 'Most TikTok videos (15-60 seconds) are transcribed in under 10 seconds. Longer videos take proportionally longer.' },
    ],
    '/tiktok-to-text': [
      { q: 'Is this TikTok to text converter really free?', a: 'Yes! We offer 2 free transcriptions per day, no sign-up required. For unlimited use, our Pro plan is $8/month.' },
      { q: 'Do you save the videos I upload?', a: 'No. Videos are processed instantly and never stored on our servers. We value your privacy.' },
      { q: 'Can I use the text commercially?', a: 'Yes, the text you generate is yours to use however you like, including commercially.' },
    ],
    '/transcribe-instagram': [
      { q: 'Does this work with Instagram Reels and Stories?', a: 'Yes, our tool works with all Instagram video formats including Reels, Stories, IGTV, and feed videos.' },
      { q: 'How accurate is Instagram Reel transcription?', a: 'Our AI is trained on diverse audio and achieves 95%+ accuracy on clear speech, including casual/conversational Instagram content.' },
    ],
    '/youtube-to-text': [
      { q: 'How long of a YouTube video can I transcribe?', a: 'Free plan: up to 30 minutes. Pro plan: up to 3 hours. Team plan: no length limit.' },
      { q: 'Can I download the transcript as SRT subtitles?', a: 'SRT export is available on the Pro and Team plans. You can copy plain text on the free plan.' },
    ],
    '/tiktok-to-mp3': [
      { q: 'What quality is the MP3?', a: 'We extract the highest quality audio available, typically 128kbps MP3. Perfect for music samples, remixes, and personal use.' },
      { q: 'Is it legal to download TikTok audio?', a: 'TikTok audio is for personal use. Always respect copyright and the original creator\'s rights.' },
    ],
    '/video-to-text': [
      { q: 'What video formats do you support?', a: 'MP4, MOV, WEBM, AVI, MKV, FLV, and any modern video format. Files up to 100MB on the free plan.' },
      { q: 'Can you transcribe videos in languages other than English?', a: 'Yes! We support 100+ languages with auto-detection. Just upload your video and we\'ll handle the rest.' },
    ],
    '/video-to-srt': [
      { q: 'What format is the SRT file?', a: 'Standard SubRip (.srt) format with timestamps in HH:MM:SS,mmm format. Compatible with YouTube, TikTok, Instagram, and all major platforms.' },
      { q: 'Can I edit the subtitles after generation?', a: 'Yes! Download the SRT file and edit it in any text editor, Subtitle Edit, or Aegisub.' },
    ],
    '/tiktok-downloader': [
      { q: 'Are the videos really watermark-free?', a: 'Yes! Our downloader extracts the original video file before TikTok adds the watermark logo. You get the clean version.' },
      { q: 'What quality are the downloads?', a: 'HD quality (720p or 1080p depending on the source video). No compression, no quality loss.' },
    ],
    '/transcribe-youtube': [
      { q: 'Can I transcribe long YouTube lectures?', a: 'Yes — Shorts and regular videos are unlimited on Free. Lectures over 30 minutes work best on Pro, where there is no length cap.' },
      { q: 'Does it work with YouTube Shorts?', a: 'Yes, Shorts, regular videos, YouTube Music, and VOD-archived live streams all work. Auto-detects language and includes timestamps.' },
      { q: 'Can I download the result as SRT subtitles?', a: 'SRT export is included on Pro. On Free, copy the timestamped text and paste into any subtitle editor (Subtitle Edit, Aegisub).' },
    ],
    '/transcribe-twitter': [
      { q: 'Does this work with X / Twitter Spaces?', a: 'Yes — Spaces that have been archived to a recording are supported. Live Spaces are not (no public audio source yet).' },
      { q: 'How long of a Twitter video can I transcribe?', a: 'Free plan handles clips up to 3 minutes (covers 95% of tweets). Pro has no length cap and processes long Spaces recordings.' },
    ],
    '/transcribe-facebook': [
      { q: 'Does this work with private Facebook videos?', a: 'No — only public videos are supported. We cannot access private posts or Friends-only content for privacy reasons.' },
      { q: 'Can it transcribe Facebook Live recordings?', a: 'Yes — once a Live ends and Facebook archives it to the Watch tab, the recording is transcribable like any other public FB video.' },
    ],
    '/transcribe-linkedin': [
      { q: 'Can I transcribe LinkedIn Learning courses?', a: 'No — LinkedIn Learning videos are behind a paywall and DRM-protected. We only support publicly accessible native LinkedIn video posts.' },
      { q: 'Does it work with LinkedIn audio events?', a: 'Audio-only events are supported when the audio is publicly accessible. The transcript comes out as a clean article-style document.' },
    ],
  };

  const pageFaqs = faqs[currentPath()] || [];
  if (pageFaqs.length === 0) return '';

  const faqItems = pageFaqs.map(faq => `
    <details class="bg-brand-900/30 border border-brand-800/50 rounded-2xl p-6 mb-3">
      <summary class="font-semibold text-lg cursor-pointer">${faq.q}</summary>
      <p class="text-gray-400 mt-3 leading-relaxed">${faq.a}</p>
    </details>
  `).join('');

  return `
  <section class="max-w-3xl mx-auto px-4 py-16 border-t border-brand-800/50">
    <h2 class="text-3xl font-bold mb-8 text-center">Frequently Asked Questions</h2>
    <div>${faqItems}</div>
  </section>
  `;
}

// CTA section
function renderCTA() {
  return `
  <section class="max-w-4xl mx-auto px-4 py-16 text-center border-t border-brand-800/50">
    <h2 class="text-3xl font-bold mb-4">Ready to Get Started?</h2>
    <p class="text-gray-400 mb-8">Free to start. No credit card. No sign-up.</p>
    <a href="#tool" class="gradient-bg inline-block px-8 py-4 rounded-lg font-semibold text-white hover:opacity-90 transition">Try ClipScriber Now</a>
  </section>
  `;
}

function renderHistory() {
  return `
  <section class="max-w-4xl mx-auto px-4 py-12">
    <!-- Login prompt (hidden when logged in) -->
    <div id="historyLogin" class="hidden text-center py-20">
      <div class="text-6xl mb-4">🔒</div>
      <h3 class="text-xl font-bold mb-2">Sign in to view your history</h3>
      <p class="text-gray-400 mb-6">Your transcription history is saved when you're logged in.</p>
      <a href="https://api.clipscriber.com/api/auth/login"
         class="gradient-bg inline-block px-6 py-3 rounded-lg font-semibold text-white hover:opacity-90 transition">
        Sign in with Google
      </a>
    </div>
    <!-- History list (hidden when logged out) -->
    <div id="historyContent" class="hidden">
      <div id="historyLoading" class="text-center py-12 text-gray-500">Loading...</div>
      <div id="historyEmpty" class="hidden text-center py-20">
        <div class="text-6xl mb-4">📝</div>
        <h3 class="text-xl font-bold mb-2">No transcriptions yet</h3>
        <p class="text-gray-400 mb-6">Your completed transcriptions will appear here.</p>
        <a href="/" class="gradient-bg inline-block px-6 py-3 rounded-lg font-semibold text-white hover:opacity-90 transition">Try it now</a>
      </div>
      <div id="historyList" class="hidden space-y-3"></div>
    </div>
    <!-- Detail view (hidden by default) -->
    <div id="historyDetail" class="hidden"></div>
  </section>
  `;
}

// Shared footer
function renderFooter() {
  return `
  <footer class="border-t border-brand-800/50 py-12">
    <div class="max-w-6xl mx-auto px-4">
      <div class="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-500">
        <div>© 2026 ClipScriber. All rights reserved.</div>
        <div class="flex gap-6">
          <a href="/transcribe-tiktok" class="hover:text-gray-300 transition">TikTok Transcription</a>
          <a href="/transcribe-instagram" class="hover:text-gray-300 transition">Instagram Reel to Text</a>
          <a href="/transcribe-youtube" class="hover:text-gray-300 transition">YouTube Transcription</a>
          <a href="/transcribe-twitter" class="hover:text-gray-300 transition">Twitter (X) Transcription</a>
          <a href="/transcribe-facebook" class="hover:text-gray-300 transition">Facebook Transcription</a>
          <a href="/transcribe-linkedin" class="hover:text-gray-300 transition">LinkedIn Transcription</a>
          <a href="/tiktok-to-mp3" class="hover:text-gray-300 transition">TikTok to MP3</a>
          <a href="/video-to-srt" class="hover:text-gray-300 transition">Video to SRT</a>
          <a href="/tools" class="hover:text-gray-300 transition">Tools</a>
          <a href="/pricing" class="hover:text-gray-300 transition">Pricing</a>
          <a href="/blog" class="hover:text-gray-300 transition">Blog</a>
          <a href="/privacy" class="hover:text-gray-300 transition">Privacy</a>
          <a href="/terms" class="hover:text-gray-300 transition">Terms</a>
        </div>
      </div>
    </div>
  </footer>
  `;
}

// Shared scripts (transcription logic)
function renderScripts() {
  return `
  <script>
    const API_BASE = 'https://api.clipscriber.com';

    // ---------- Toast (replaces alert() — impeccable rule 6) ----------
    function toast(message, type) {
      type = type || 'info';
      const existing = document.getElementById('appToast');
      if (existing) existing.remove();
      const el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'toast ' + type;
      const icons = {
        success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
        error:   '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
        info:    '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#4a94f8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
      };
      el.innerHTML = (icons[type] || icons.info) + '<span>' + message + '</span>';
      document.body.appendChild(el);
      // Force reflow then add show class for transition
      void el.offsetWidth;
      el.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 250); }, 3200);
    }

    // ---------- Scroll-triggered fade-in (taste-frontend rule 6) ----------
    (function initFadeIn() {
      if (!('IntersectionObserver' in window)) {
        document.querySelectorAll('.fade-in').forEach(el => el.classList.add('visible'));
        return;
      }
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e, i) => {
          if (e.isIntersecting) {
            // Stagger siblings within the same parent
            const parent = e.target.parentElement;
            const siblings = parent ? Array.from(parent.querySelectorAll('.fade-in')) : [];
            const idx = siblings.indexOf(e.target);
            setTimeout(() => e.target.classList.add('visible'), Math.max(0, idx) * 80);
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
      document.querySelectorAll('.fade-in').forEach(el => io.observe(el));
    })();

    let selectedFile = null;
    let currentUser = null;  // null when signed out; {google_id, email, name, picture, tier} when signed in

    // ---------- Auth state ----------
    async function checkAuth() {
      try {
        const res = await fetch(API_BASE + '/api/auth/me', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) { currentUser = null; renderUser(); return; }
        const data = await res.json();
        currentUser = data.user;
        renderUser();
      } catch (e) { currentUser = null; renderUser(); }
    }

    function renderUser() {
      const signInBtn = document.getElementById('signInBtn');
      const userMenu = document.getElementById('userMenu');
      if (!signInBtn || !userMenu) return;
      if (currentUser) {
        signInBtn.classList.add('hidden');
        userMenu.classList.remove('hidden');
        const avatar = document.getElementById('userAvatar');
        const fallback = document.getElementById('userAvatarFallback');
        if (currentUser.picture) {
          avatar.src = currentUser.picture;
          avatar.style.display = '';
          if (fallback) fallback.style.display = 'none';
        } else if (fallback) {
          avatar.style.display = 'none';
          fallback.style.display = 'inline-flex';
          fallback.textContent = (currentUser.name || currentUser.email || '?')[0].toUpperCase();
        }
        const tierEl = document.getElementById('userTier');
        if (tierEl) {
          const tier = currentUser.tier || 'free';
          tierEl.textContent = tier === 'free' ? 'Free' : (tier === 'pro' ? '⚡ Pro' : '🚀 Team');
          tierEl.className = 'text-xs px-2 py-0.5 rounded-full ' +
            (tier === 'pro' ? 'bg-yellow-500/20 text-yellow-200 border border-yellow-500/30' :
             tier === 'team' ? 'bg-purple-500/20 text-purple-200 border border-purple-500/30' :
             'bg-brand-800 text-brand-200');
        }
        const menuName = document.getElementById('menuName');
        const menuEmail = document.getElementById('menuEmail');
        if (menuName) menuName.textContent = currentUser.name || 'User';
        if (menuEmail) menuEmail.textContent = currentUser.email || '';
      } else {
        signInBtn.classList.remove('hidden');
        userMenu.classList.add('hidden');
      }
    }

    async function signOut() {
      try {
        await fetch(API_BASE + '/api/auth/logout', { method: 'POST', credentials: 'include' });
      } catch (e) { /* ignore */ }
      currentUser = null;
      renderUser();
      refreshUsage();
      // Close any open dropdown
      const dd = document.getElementById('userMenuDropdown');
      if (dd) dd.classList.add('hidden');
    }

    // User menu dropdown toggle (delegated)
    document.addEventListener('click', function(ev) {
      const btn = document.getElementById('userMenuBtn');
      const dd = document.getElementById('userMenuDropdown');
      if (!btn || !dd) return;
      if (btn.contains(ev.target)) {
        dd.classList.toggle('hidden');
      } else if (!dd.contains(ev.target)) {
        dd.classList.add('hidden');
      }
    });

    checkAuth();

    // ---------- Hide payment buttons for unconfigured providers ----------
    // The pricing page renders 4 buttons (PayPal + Creem × Pro/Team). For
    // each provider, hit /health (Flask backend) and hide that provider's
    // buttons if not configured. If only one is configured, promote it to
    // the primary gradient style. If neither, show a "coming soon" message.
    (function applyProviderVisibility() {
      const containers = document.querySelectorAll('[data-pricing-buttons]');
      if (!containers.length) return;
      fetch(API_BASE + '/health', { cache: 'no-store' })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(h) {
          if (!h) return;  // health endpoint unreachable — leave both visible
          const paypalOn = !!h.paypal_configured;
          const creemOn  = !!h.creem_configured;
          const lsOn     = !!h.lemonsqueezy_configured;
          const anyOn = paypalOn || creemOn || lsOn;
          const exactlyOne = (paypalOn ? 1 : 0) + (creemOn ? 1 : 0) + (lsOn ? 1 : 0) === 1;  // exactly one

          // Update payment-methods footer text to match configured providers
          const methodsParts = [];
          if (paypalOn) methodsParts.push('PayPal');
          if (creemOn)  methodsParts.push('Creem (card, Google Pay, Alipay)');
          if (lsOn)     methodsParts.push('Lemon Squeezy');
          const methodsEl = document.getElementById('paymentMethodsText');
          if (methodsEl) {
            const base = 'Sign in with Google to purchase. Cancel anytime — no subscriptions, one-time monthly payment.';
            methodsEl.textContent = methodsParts.length > 0
              ? base + ' Accepts ' + methodsParts.join(', ') + '.'
              : base;
          }

          if (anyOn) {
            containers.forEach(function(box) {
              // hide unconfigured provider buttons
              box.querySelectorAll('[data-provider]').forEach(function(btn) {
                const prov = btn.getAttribute('data-provider');
                if (prov === 'creem'  && !creemOn)  btn.style.display = 'none';
                if (prov === 'lemonsqueezy' && !lsOn) btn.style.display = 'none';
              });
              // if only one provider is configured, promote it to gradient primary
              if (exactlyOne) {
                const survivor = box.querySelector('[data-provider]:not([style*="display: none"])');
                if (survivor) {
                  survivor.classList.add('gradient-bg');
                  survivor.classList.remove('bg-brand-800', 'bg-emerald-600', 'bg-amber-500');
                }
              }
              // if zero configured, replace the whole button area with a notice
              if (!anyOn) {
                box.innerHTML = '<p class="text-center text-gray-500 text-sm">Payment is being set up. Check back soon.</p>';
              }
            });
          }
        })
        .catch(function() { /* network blip — keep default rendering */ });
    })();

    // ---------- PayPal / Creem flow ----------
    async function buyPlan(planId, provider) {
      provider = provider || 'paypal';
      if (!currentUser) {
        // Redirect to Google login first; the buy action will be lost, but the
        // user lands on /pricing and can click again. Good enough for MVP.
        window.location.href = API_BASE + '/api/auth/login';
        return;
      }
      const endpoint = provider === 'creem'
        ? '/api/creem/create-checkout'
        : provider === 'lemonsqueezy'
        ? '/api/lemonsqueezy/create-checkout'
        : '/api/paypal/create-order';
      const urlKey = provider === 'creem' || provider === 'lemonsqueezy' ? 'checkoutUrl' : 'approveUrl';
      const idKey = provider === 'creem' || provider === 'lemonsqueezy' ? 'checkoutId' : 'orderId';
      try {
        const res = await fetch(API_BASE + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ planId: planId }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast(data.error || 'Failed to start checkout', 'error');
          return;
        }
        if (data[urlKey]) {
          window.location.href = data[urlKey];
        } else {
          toast('No checkout URL returned', 'error');
        }
      } catch (e) {
        toast('Network error: ' + e.message, 'error');
      }
    }

    // ---------- Return URL handlers ----------
    (function() {
      const params = new URLSearchParams(window.location.search);
      const authFlag = params.get('auth');
      const paypalFlag = params.get('paypal');
      const creemFlag = params.get('creem');
      const lsFlag = params.get('ls');
      const token = params.get('token');  // PayPal order id

      if (authFlag === 'success') {
        // Just signed in via Google — refresh user state
        checkAuth();
        // Clean URL
        const url = new URL(window.location.href);
        url.searchParams.delete('auth');
        window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
      }

      if (paypalFlag === 'success' && token) {
        (async function() {
          try {
            const res = await fetch(API_BASE + '/api/paypal/capture-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ orderId: token }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
              // Refresh user state to pick up new tier
              await checkAuth();
              refreshUsage();
              toast('🎉 Payment successful! You are now on the ' + (data.tier === 'pro' ? '⚡ Pro' : '🚀 Team') + ' plan.', 'success');
            } else {
              toast('Payment verification failed: ' + (data.error || 'Unknown error'), 'error');
            }
          } catch (e) {
            toast('Payment verification error: ' + e.message, 'error');
          }
          const url = new URL(window.location.href);
          url.searchParams.delete('paypal');
          url.searchParams.delete('token');
          window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
        })();
      } else if (paypalFlag === 'cancel') {
        toast('Payment was cancelled.', 'info');
        const url = new URL(window.location.href);
        url.searchParams.delete('paypal');
        url.searchParams.delete('token');
        window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
      }

      if (creemFlag === 'success') {
        // Creem webhook is the source of truth — it may have fired before or
        // after this return URL. Poll /api/auth/me a few times waiting for tier
        // to upgrade. If still not upgraded after 5s, the user can contact support.
        (async function() {
          const url = new URL(window.location.href);
          url.searchParams.delete('creem');
          window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
          let upgraded = false;
          for (let i = 0; i < 8; i++) {
            await checkAuth();
            if (currentUser && (currentUser.tier === 'pro' || currentUser.tier === 'team')) {
              upgraded = true;
              break;
            }
            await new Promise(r => setTimeout(r, 1500));
          }
          if (upgraded) {
            refreshUsage();
            toast('🎉 Payment successful! You are now on the ' + (currentUser.tier === 'pro' ? '⚡ Pro' : '🚀 Team') + ' plan.', 'success');
          } else {
            toast('Payment received — finalizing your upgrade. Refresh in a few seconds.', 'info');
          }
        })();
      } else if (creemFlag === 'cancel') {
        toast('Payment was cancelled.', 'info');
        const url = new URL(window.location.href);
        url.searchParams.delete('creem');
        window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
      }

      if (lsFlag === 'success') {
        // LS webhook is the source of truth. Poll /api/auth/me a few times
        // waiting for tier to upgrade.
        (async function() {
          const url = new URL(window.location.href);
          url.searchParams.delete('ls');
          window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
          let upgraded = false;
          for (let i = 0; i < 8; i++) {
            await checkAuth();
            if (currentUser && (currentUser.tier === 'pro' || currentUser.tier === 'team')) {
              upgraded = true;
              break;
            }
            await new Promise(r => setTimeout(r, 1500));
          }
          if (upgraded) {
            refreshUsage();
            toast('🎉 Payment successful! You are now on the ' + (currentUser.tier === 'pro' ? '⚡ Pro' : '🚀 Team') + ' plan.', 'success');
          } else {
            toast('Payment received — finalizing your upgrade. Refresh in a few seconds.', 'info');
          }
        })();
      } else if (lsFlag === 'cancel') {
        toast('Payment was cancelled.', 'info');
        const url = new URL(window.location.href);
        url.searchParams.delete('ls');
        window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
      }
    })();

    // Fetch and render the free-tier usage indicator. Read-only — never increments.
    async function refreshUsage() {
      const el = document.getElementById('usageIndicator');
      if (!el) return;
      try {
        const res = await fetch(API_BASE + '/api/usage', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) { el.textContent = ''; return; }
        const u = await res.json();
        if (u.tier === 'pro' || u.tier === 'team') {
          el.textContent = (u.tier === 'pro' ? '⚡ Pro' : '🚀 Team') + ' — unlimited transcriptions';
          el.className = 'text-xs text-yellow-300 mt-1';
          return;
        }
        if (typeof u.remaining === 'number' && u.remaining > 0) {
          el.textContent = 'Free tier: ' + u.remaining + '/' + u.limit + ' transcriptions remaining today. <a href="/pricing" class="underline hover:text-white">Upgrade to Pro</a>';
          el.className = 'text-xs text-gray-500 mt-1';
        } else {
          el.textContent = 'Daily limit reached. <a href="/pricing" class="underline hover:text-white">Upgrade to Pro</a> for unlimited.';
          el.className = 'text-xs text-amber-400 mt-1';
        }
        const noQuota = typeof u.remaining === 'number' && u.remaining <= 0;
        const btns = ['transcribeBtn', 'uploadBtn'];
        btns.forEach(id => { const b = document.getElementById(id); if (b) b.disabled = noQuota; });
      } catch (e) { el.textContent = ''; }
    }
    refreshUsage();

    function switchMode(mode) {
      const tabUrl = document.getElementById('tabUrl');
      const tabUpload = document.getElementById('tabUpload');
      const modeUrl = document.getElementById('modeUrl');
      const modeUpload = document.getElementById('modeUpload');
      if (mode === 'url') {
        tabUrl.className = 'px-4 py-2 rounded-lg text-sm font-medium bg-brand-500 text-white transition';
        tabUpload.className = 'px-4 py-2 rounded-lg text-sm font-medium bg-brand-900 text-gray-400 hover:text-white border border-brand-700 transition';
        modeUrl.classList.remove('hidden');
        modeUpload.classList.add('hidden');
      } else {
        tabUpload.className = 'px-4 py-2 rounded-lg text-sm font-medium bg-brand-500 text-white transition';
        tabUrl.className = 'px-4 py-2 rounded-lg text-sm font-medium bg-brand-900 text-gray-400 hover:text-white border border-brand-700 transition';
        modeUrl.classList.add('hidden');
        modeUpload.classList.remove('hidden');
      }
      hideResult();
    }

    function onFileSelected(ev) {
      selectedFile = ev.target.files[0];
      if (selectedFile) {
        document.getElementById('fileInfo').classList.remove('hidden');
        document.getElementById('fileName').textContent = selectedFile.name + ' (' + formatSize(selectedFile.size) + ')';
      }
    }

    function formatSize(bytes) {
      if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / 1048576).toFixed(1) + ' MB';
    }

    function hideResult() {
      document.getElementById('status').classList.add('hidden');
    }

    function showLoading(msg) {
      const status = document.getElementById('status');
      document.getElementById('loading').classList.remove('hidden');
      document.getElementById('result').classList.add('hidden');
      document.getElementById('error').classList.add('hidden');
      document.getElementById('statusText').textContent = msg;
      status.classList.remove('hidden');
    }

    function showResult(result) {
      const resultBox = document.getElementById('result');
      const textEl = document.getElementById('transcriptionText');
      const statusEl = document.getElementById('status');

      // Store job data for download
      statusEl.dataset.jobId = result._jobId || '';
      document.getElementById('downloadTxt').classList.remove('hidden');
      const isPaid = currentUser && (currentUser.tier === 'pro' || currentUser.tier === 'team');
      document.getElementById('downloadSrt').classList.toggle('hidden', !isPaid);
      document.getElementById('downloadVtt').classList.toggle('hidden', !isPaid);
      document.getElementById('downloadDocx').classList.toggle('hidden', !isPaid);

      document.getElementById('loading').classList.add('hidden');
      resultBox.classList.remove('hidden');

      // Show text as paragraphs with timestamps
      const text = result.text || '';
      textEl.innerHTML = '<pre style="white-space:pre-wrap;word-break:break-word;font-family:inherit;line-height:1.8">' +
        escapeHtml(text) + '</pre>';

      // Show metadata
      const infoText = (result.language || '') + ' · ' +
        (Math.round((result.duration || 0) / 60) || '?') + ' min · ' +
        (result.segment_count || '?') + ' segments';
      document.getElementById('resultMeta').textContent = infoText;
      document.getElementById('resultMeta').classList.remove('hidden');
    }

    function escapeHtml(s) {
      return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function downloadResult(format) {
      const jobId = document.getElementById('status').dataset.jobId;
      if (!jobId) return;
      window.open(API_BASE + '/api/jobs/' + jobId + '/download/' + format, '_blank');
    }

    function showError(msg) {
      document.getElementById('loading').classList.add('hidden');
      document.getElementById('error').classList.remove('hidden');
      document.getElementById('errorText').textContent = msg;
    }

    async function transcribeUrl() {
      const input = document.getElementById('videoUrl');
      const url = input.value.trim();
      if (!url) return;
      const btn = document.getElementById('transcribeBtn');
      btn.disabled = true;
      try {
        const kickRes = await fetch(API_BASE + '/api/transcribe-async', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: url }),
        });
        const kickData = await kickRes.json();
        if (!kickRes.ok) throw new Error(kickData.error || 'Failed to start');
        refreshUsage();
        showLoading('Downloading and transcribing... (this can take 1-3 min)');
        const result = await pollJob(kickData.job_id);
        result._jobId = kickData.job_id;
        showResult(result);
      } catch (err) {
        showError(err.message + ' Try uploading the video file instead.');
      } finally {
        btn.disabled = false;
      }
    }

    async function transcribeUpload() {
      if (!selectedFile) return;
      const btn = document.getElementById('uploadBtn');
      btn.disabled = true;
      showLoading('Uploading video...');
      try {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const kickRes = await fetch(API_BASE + '/api/transcribe-async', {
          method: 'POST',
          body: formData,
        });
        const kickData = await kickRes.json();
        if (!kickRes.ok) throw new Error(kickData.error || 'Failed to start');
        refreshUsage();
        showLoading('Transcribing... (this can take 1-3 min)');
        const result = await pollJob(kickData.job_id);
        result._jobId = kickData.job_id;
        showResult(result);
      } catch (err) {
        showError(err.message || 'Transcription failed');
      } finally {
        btn.disabled = false;
      }
    }

    async function pollJob(jobId) {
      while (true) {
        await new Promise(r => setTimeout(r, 2000));
        const res = await fetch(API_BASE + '/api/jobs/' + jobId);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Job lookup failed');
        if (data.status === 'done') return data.result;
        if (data.status === 'error') throw new Error(data.error || 'Transcription failed');
        const stage = data.stage || 'processing';
        const elapsed = Math.round(data.elapsed_s || 0);
        const stageText = stage === 'extracting_audio' ? 'Extracting audio'
                        : stage === 'downloading' ? 'Downloading video'
                        : stage === 'transcribing' ? 'Transcribing audio...'
                        : 'Processing';
        document.getElementById('statusText').textContent = stageText + '... (' + elapsed + 's)';
      }
    }

    function copyText() {
      const text = document.getElementById('transcriptionText').textContent;
      navigator.clipboard.writeText(text).then(() => {
        const btn = event.target;
        const original = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = original, 2000);
      });
    }

    // ---------- AI Features ----------
    let _currentJobId = '';

    function _getTranscription() {
      // Try to get transcript from the result area — stored for AI API calls
      return document.getElementById('transcriptionText').textContent || '';
    }

    async function generateChapters() {
      const transcript = _getTranscription();
      if (!transcript) { toast('No transcript available', 'error'); return; }
      const btn = document.getElementById('btnChapters');
      btn.disabled = true; btn.textContent = '⏳ Generating...';
      const aiBox = document.getElementById('aiResult');
      aiBox.classList.remove('hidden');
      aiBox.innerHTML = '<div class="text-gray-400 text-sm">Generating chapters...</div>';
      try {
        const res = await fetch(API_BASE + '/api/ai/chapters', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: transcript }),
        });
        const data = await res.json();
        if (res.status === 402) {
          aiBox.innerHTML = '<div class="bg-amber-900/30 border border-amber-700 rounded-lg p-4"><p class="text-amber-300 text-sm font-medium">🔒 ' +
            escapeHtml(data.error) + '</p><a href="/pricing" class="inline-block mt-2 gradient-bg text-white px-4 py-2 rounded-lg text-sm font-semibold">Upgrade to Pro</a></div>';
          btn.disabled = false; btn.textContent = '📑 Chapters';
          return;
        }
        if (!res.ok) throw new Error(data.error);
        const chapters = data.chapters || [];
        aiBox.innerHTML = '<h5 class="text-sm font-semibold text-emerald-300 mb-3">📑 Chapters</h5>' +
          chapters.map(c => '<div class="bg-brand-950 border border-brand-800 rounded-lg p-3 mb-2"><span class="text-xs text-emerald-400 font-mono">' +
            escapeHtml(c.timestamp) + '</span> <span class="font-medium text-white">' + escapeHtml(c.title) +
            '</span><p class="text-xs text-gray-400 mt-1">' + escapeHtml(c.summary || '') + '</p></div>').join('');
      } catch(e) {
        aiBox.innerHTML = '<div class="text-red-400 text-sm">Chapters: ' + escapeHtml(e.message) + '</div>';
      }
      btn.disabled = false; btn.textContent = '📑 Chapters';
    }

    async function generateMindmap() {
      const transcript = _getTranscription();
      if (!transcript) { toast('No transcript available', 'error'); return; }
      const btn = document.getElementById('btnMindmap');
      btn.disabled = true; btn.textContent = '⏳ Generating...';
      const aiBox = document.getElementById('aiResult');
      aiBox.classList.remove('hidden');
      aiBox.innerHTML = '<div class="text-gray-400 text-sm">Generating mind map...</div>';
      try {
        const res = await fetch(API_BASE + '/api/ai/mindmap', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: transcript }),
        });
        const data = await res.json();
        if (res.status === 402) {
          aiBox.innerHTML = '<div class="bg-amber-900/30 border border-amber-700 rounded-lg p-4"><p class="text-amber-300 text-sm font-medium">🔒 ' +
            escapeHtml(data.error) + '</p><a href="/pricing" class="inline-block mt-2 gradient-bg text-white px-4 py-2 rounded-lg text-sm font-semibold">Upgrade to Pro</a></div>';
          btn.disabled = false; btn.textContent = '🧠 Mind Map';
          return;
        }
        if (!res.ok) throw new Error(data.error);
        const mermaidCode = data.mermaid || 'mindmap\\n  root((Transcript))';
        const title = data.title || 'Mind Map';
        aiBox.innerHTML = '<h5 class="text-sm font-semibold text-emerald-300 mb-3">🧠 ' + escapeHtml(title) + '</h5>' +
          '<div id="mindmapContainer" class="bg-brand-950 border border-brand-800 rounded-lg p-4 overflow-x-auto"></div>';
        // Render mermaid diagram to SVG
        try {
          const renderId = 'mm_' + Date.now();
          const result = await mermaid.render(renderId, mermaidCode);
          document.getElementById('mindmapContainer').innerHTML = result.svg;
        } catch(me) {
          // Fallback: show raw code if mermaid rendering fails
          document.getElementById('mindmapContainer').innerHTML =
            '<pre class="font-mono text-xs text-gray-300 whitespace-pre-wrap">' + escapeHtml(mermaidCode) + '</pre>' +
            '<p class="text-xs text-gray-500 mt-2">Mermaid code — paste into <a href="https://mermaid.live" target="_blank" class="text-emerald-400 underline">mermaid.live</a> to visualize</p>';
        }
      } catch(e) {
        aiBox.innerHTML = '<div class="text-red-400 text-sm">Mind Map: ' + escapeHtml(e.message) + '</div>';
      }
      btn.disabled = false; btn.textContent = '🧠 Mind Map';
    }

    async function askQuestion() {
      const transcript = _getTranscription();
      const question = document.getElementById('aiQuestion').value.trim();
      if (!transcript) { toast('No transcript available', 'error'); return; }
      if (!question) { toast('Type a question first', 'info'); return; }
      const btn = document.getElementById('btnQa');
      btn.disabled = true; btn.textContent = '⏳ ...';
      const aiBox = document.getElementById('aiResult');
      aiBox.classList.remove('hidden');
      aiBox.innerHTML = '<div class="text-gray-400 text-sm">Thinking...</div>';
      try {
        const res = await fetch(API_BASE + '/api/ai/qa', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: transcript, question: question }),
        });
        const data = await res.json();
        if (res.status === 402) {
          aiBox.innerHTML = '<div class="bg-amber-900/30 border border-amber-700 rounded-lg p-4"><p class="text-amber-300 text-sm font-medium">🔒 ' +
            escapeHtml(data.error) + '</p><a href="/pricing" class="inline-block mt-2 gradient-bg text-white px-4 py-2 rounded-lg text-sm font-semibold">Upgrade to Pro</a></div>';
          btn.disabled = false; btn.textContent = '💬 Ask';
          return;
        }
        if (!res.ok) throw new Error(data.error);
        const confidence = data.confidence || 'medium';
        const confColors = { high: 'text-green-400', medium: 'text-yellow-400', low: 'text-gray-400' };
        aiBox.innerHTML = '<h5 class="text-sm font-semibold text-emerald-300 mb-2">💬 Answer</h5>' +
          '<div class="bg-brand-950 border border-brand-800 rounded-lg p-4">' +
          '<p class="text-sm text-gray-200 leading-relaxed">' + escapeHtml(data.answer || '(no answer)') + '</p>' +
          '<p class="text-xs mt-2 ' + (confColors[confidence] || 'text-gray-400') + '">Confidence: ' + confidence + '</p></div>';
      } catch(e) {
        aiBox.innerHTML = '<div class="text-red-400 text-sm">Q&A: ' + escapeHtml(e.message) + '</div>';
      }
      btn.disabled = false; btn.textContent = '💬 Ask';
    }

    // ---------- Transcription History ----------
    function initHistory() {
      const loginEl = document.getElementById('historyLogin');
      const contentEl = document.getElementById('historyContent');
      if (!loginEl || !contentEl) return;  // not on /history page

      if (!currentUser) {
        loginEl.classList.remove('hidden');
        return;
      }
      contentEl.classList.remove('hidden');
      loadHistoryList();
    }

    async function loadHistoryList() {
      const loadingEl = document.getElementById('historyLoading');
      const emptyEl = document.getElementById('historyEmpty');
      const listEl = document.getElementById('historyList');
      try {
        const res = await fetch(API_BASE + '/api/transcriptions', { credentials: 'include' });
        if (!res.ok) throw new Error('Failed to load');
        const data = await res.json();
        if (loadingEl) loadingEl.classList.add('hidden');
        if (!data.items || data.items.length === 0) {
          if (emptyEl) emptyEl.classList.remove('hidden');
          return;
        }
        if (listEl) {
          listEl.classList.remove('hidden');
          listEl.innerHTML = data.items.map(item => {
            const date = new Date(item.created_at + 'Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            const source = item.source_url ? escapeHtml(item.source_url) : escapeHtml(item.source_filename || 'Upload');
            const statusBadge = item.status === 'done'
              ? '<span class="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-300">Done</span>'
              : '<span class="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">Error</span>';
            const dur = item.duration_s ? formatDuration(item.duration_s) : '';
            const lang = item.language || '';
            return '<div class="bg-brand-900 border border-brand-800 rounded-lg p-4 hover:border-brand-600 transition cursor-pointer flex items-center gap-4" onclick="viewHistory(' + item.id + ')">' +
              '<div class="flex-1 min-w-0">' +
                '<div class="text-sm text-white font-medium truncate">' + source + '</div>' +
                '<div class="text-xs text-gray-500 mt-1">' + date + (dur ? ' · ' + dur : '') + (lang ? ' · ' + lang : '') + '</div>' +
              '</div>' +
              '<div>' + statusBadge + '</div>' +
              '<svg viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5 text-gray-500"><path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd"/></svg>' +
            '</div>';
          }).join('');
        }
      } catch(e) {
        if (loadingEl) loadingEl.textContent = 'Error loading history.';
      }
    }

    async function viewHistory(id) {
      const contentEl = document.getElementById('historyContent');
      const detailEl = document.getElementById('historyDetail');
      try {
        const res = await fetch(API_BASE + '/api/transcriptions/' + id, { credentials: 'include' });
        if (!res.ok) throw new Error('Not found');
        const item = await res.json();
        if (contentEl) contentEl.classList.add('hidden');
        if (detailEl) {
          detailEl.classList.remove('hidden');
          const date = new Date(item.created_at + 'Z').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          const source = item.source_url ? escapeHtml(item.source_url) : escapeHtml(item.source_filename || 'Upload');
          detailEl.innerHTML =
            '<button onclick="backToHistoryList()" class="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6">' +
              '<svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4"><path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clip-rule="evenodd"/></svg>' +
              'Back to list</button>' +
            '<div class="bg-brand-900 border border-brand-800 rounded-2xl p-6">' +
              '<div class="flex items-start justify-between gap-4 mb-4">' +
                '<div><div class="text-sm text-gray-400">Source</div><div class="text-white break-all">' + (item.source_url ? '<a href="' + escapeHtml(item.source_url) + '" target="_blank" class="hover:underline text-brand-300">' + source + '</a>' : source) + '</div></div>' +
                '<div class="text-right text-sm text-gray-500">' + date + '</div>' +
              '</div>' +
              (item.language || item.duration_s ? '<div class="flex gap-4 text-xs text-gray-500 mb-4">' + (item.language ? 'Language: ' + item.language : '') + (item.duration_s ? ' · Duration: ' + formatDuration(item.duration_s) : '') + '</div>' : '') +
              '<div class="border-t border-brand-800 pt-4 mb-4">' +
                '<div class="flex items-center justify-between mb-2">' +
                  '<h4 class="text-sm font-semibold text-gray-300">Transcription</h4>' +
                  '<div class="flex gap-2">' +
                    '<button onclick="copyHistoryText(' + id + ')" class="text-xs px-3 py-1.5 rounded-lg bg-brand-800 hover:bg-brand-700 transition text-gray-300">Copy</button>' +
                    '<a href="' + API_BASE + '/api/transcriptions/' + id + '/download/txt" class="text-xs px-3 py-1.5 rounded-lg bg-brand-800 hover:bg-brand-700 transition text-gray-300">TXT</a>' +
                    (currentUser && (currentUser.tier === 'pro' || currentUser.tier === 'team')
                      ? '<a href="' + API_BASE + '/api/transcriptions/' + id + '/download/srt" class="text-xs px-3 py-1.5 rounded-lg bg-brand-800 hover:bg-brand-700 transition text-gray-300">SRT</a>' +
                        '<a href="' + API_BASE + '/api/transcriptions/' + id + '/download/vtt" class="text-xs px-3 py-1.5 rounded-lg bg-brand-800 hover:bg-brand-700 transition text-gray-300">VTT</a>' +
                        '<a href="' + API_BASE + '/api/transcriptions/' + id + '/download/docx" class="text-xs px-3 py-1.5 rounded-lg bg-brand-800 hover:bg-brand-700 transition text-gray-300">DOCX</a>'
                      : '<span class="text-xs px-3 py-1.5 rounded-lg bg-brand-900 text-gray-600">🔒 SRT/VTT/DOCX — <a href="/pricing" class="text-brand-400 underline">Pro</a></span>'
                    ) +
                    '<button onclick="deleteHistory(' + id + ')" class="text-xs px-3 py-1.5 rounded-lg bg-red-900/30 hover:bg-red-900/50 transition text-red-300">Delete</button>' +
                  '</div>' +
                '</div>' +
                '<pre id="historyText" class="text-sm text-gray-200 whitespace-pre-wrap bg-brand-950 rounded-lg p-4 max-h-96 overflow-y-auto">' + escapeHtml(item.text || '') + '</pre>' +
              '</div>' +
            '</div>';
        }
      } catch(e) {
        if (detailEl) detailEl.innerHTML = '<div class="text-red-400 text-center py-12">Error loading transcription.</div>';
      }
    }

    function backToHistoryList() {
      const contentEl = document.getElementById('historyContent');
      const detailEl = document.getElementById('historyDetail');
      if (detailEl) detailEl.classList.add('hidden');
      if (contentEl) contentEl.classList.remove('hidden');
    }

    function copyHistoryText(id) {
      const el = document.getElementById('historyText');
      if (el) navigator.clipboard.writeText(el.textContent).then(() => {
        const btn = el.closest('.border-t').querySelector('button');
        if (btn) { const orig = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = orig, 1500); }
      });
    }

    async function deleteHistory(id) {
      if (!confirm('Delete this transcription?')) return;
      try {
        const res = await fetch(API_BASE + '/api/transcriptions/' + id, { method: 'DELETE', credentials: 'include' });
        if (!res.ok) throw new Error('Failed');
        backToHistoryList();
        loadHistoryList();
      } catch(e) {
        alert('Failed to delete.');
      }
    }

    function formatDuration(s) {
      if (!s) return '';
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return m > 0 ? m + 'm ' + sec + 's' : sec + 's';
    }

    // Run history init after auth check
    const origCheckAuth = checkAuth;
    checkAuth = async function() {
      await origCheckAuth();
      initHistory();
    };
    checkAuth();
  </script>
`;
}

// Sitemap XML
function renderSitemap() {
  const pages = Object.keys(PAGES);
  const urls = pages.map(p => `
  <url>
    <loc>${SITE}${p}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${p === '/' ? '1.0' : '0.8'}</priority>
  </url>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

// Robots.txt
function renderRobots() {
  return `User-agent: *
Allow: /
Sitemap: ${SITE}/sitemap.xml`;
}

// Legal page content (Privacy / Terms) — clean reading layout
function renderLegalContent(page) {
  return `
  <main class="max-w-3xl mx-auto px-6 py-16">
    <h1 class="text-4xl font-extrabold mb-2 text-white">${page.h1}</h1>
    <p class="text-sm text-gray-500 mb-10">${page.meta || 'Effective: 2026-06-07'}</p>
    <div class="legal-content">
      ${page.content}
    </div>
  </main>
  `;
}

// Main render function
export function renderPage(path, env = {}) {
  _currentPath = path;
  const page = PAGES[path] || PAGES['/'];

  if (page.isPricing) {
    return renderHead(page, {}, env)
      + renderHeader()
      + renderHero(page)
      + renderTool()
      + renderPricing()
      + renderFooter()
      + renderScripts();
  }

  if (page.isHistory) {
    return renderHead(page, {}, env)
      + renderHeader()
      + renderHistory()
      + renderFooter()
      + renderScripts();
  }

  if (page.isLegal) {
    return renderHead(page, {}, env)
      + renderHeader()
      + renderLegalContent(page)
      + renderFooter();
  }

  return renderHead(page, {}, env)
    + renderHeader()
    + renderHero(page)
    + renderTool()
    + renderFeatures(page)
    + renderHowItWorks()
    + renderFAQ(page)
    + renderCTA()
    + renderFooter()
    + renderScripts();
}

// 404 page — friendly fallback for unknown paths.
// Status code is set by the Worker; this only renders the HTML body.
function renderNotFound(path) {
  const page = {
    title: '404 — Page Not Found | ClipScriber',
    description: 'The page you are looking for does not exist. Try one of our popular tools below.',
    h1: '404',
    h2: 'Page not found',
  };
  // Escape path for safe display (defense in depth; should already be URL-decoded by URL.pathname)
  const safePath = path.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
  const popular = [
    { href: '/', label: 'Home' },
    { href: '/tiktok-to-text', label: 'TikTok to Text' },
    { href: '/youtube-to-text', label: 'YouTube to Text' },
    { href: '/transcribe-instagram', label: 'Instagram Reel to Text' },
    { href: '/video-to-srt', label: 'Video to SRT' },
    { href: '/pricing', label: 'Pricing' },
  ];
  const links = popular.map(p =>
    `      <a href="${p.href}" class="px-4 py-2 rounded-lg bg-surface border border-border hover:border-primary/40 transition text-sm">${p.label}</a>`
  ).join('\n');
  return renderHead(page, { noindex: true, noCanonical: true })
    + renderHeader()
    + `<main class="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 class="text-7xl md:text-8xl font-extrabold gradient-text mb-4">404</h1>
        <p class="text-xl text-gray-300 mb-2">This page doesn't exist.</p>
        <p class="text-sm text-gray-500 mb-10 font-mono break-all">${safePath}</p>
        <a href="/" class="inline-block px-6 py-3 rounded-lg gradient-bg text-black font-semibold hover:opacity-90 transition mb-12">Go to homepage</a>
        <div class="flex flex-wrap gap-3 justify-center">
${links}
        </div>
      </main>`
    + renderFooter();
}

export { renderSitemap, renderRobots, renderNotFound };
