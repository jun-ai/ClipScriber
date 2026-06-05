import { PAGES } from './pages.js';

const API_BASE = 'https://api.clipscriber.com';
const SITE = 'https://clipscriber.com';

// Build the shared CSS + scripts
const SHARED_CSS = `
  .gradient-text { background: linear-gradient(135deg, #2563eb, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .gradient-bg { background: linear-gradient(135deg, #2563eb, #7c3aed); }
`;

// Shared head (Tailwind, meta tags, favicon, etc.)
function renderHead(page) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${page.title}</title>
  <meta name="description" content="${page.description}">
  <link rel="canonical" href="${SITE}${currentPath()}">

  <!-- Open Graph -->
  <meta property="og:title" content="${page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${SITE}${currentPath()}">
  <meta property="og:site_name" content="ClipScriber">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${page.title}">
  <meta name="twitter:description" content="${page.description}">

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
  <style>${SHARED_CSS}</style>
</head>
<body class="bg-brand-950 text-white min-h-screen font-sans antialiased">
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
        <div id="userArea">
          <a href="/api/auth/login" id="signInBtn"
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
            <div id="userMenuDropdown" class="hidden absolute right-0 top-full mt-2 bg-brand-900 border border-brand-700 rounded-xl shadow-2xl py-2 min-w-[200px] z-50">
              <div class="px-4 py-2 border-b border-brand-800">
                <div id="menuName" class="text-sm font-semibold text-white truncate"></div>
                <div id="menuEmail" class="text-xs text-gray-500 truncate"></div>
              </div>
              <a href="/pricing" class="block px-4 py-2 text-sm text-gray-300 hover:bg-brand-800 hover:text-white transition">Upgrade plan</a>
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
  return `
  <div id="tool" class="max-w-2xl mx-auto">
    <div class="flex justify-center gap-2 mb-4">
      <button onclick="switchMode('url')" id="tabUrl" class="px-4 py-2 rounded-lg text-sm font-medium bg-brand-500 text-white transition">Paste Link</button>
      <button onclick="switchMode('upload')" id="tabUpload" class="px-4 py-2 rounded-lg text-sm font-medium bg-brand-900 text-gray-400 hover:text-white border border-brand-700 transition">Upload File</button>
    </div>
    <div id="modeUrl">
      <div class="flex gap-3">
        <input id="videoUrl" type="url" placeholder="Paste TikTok, Instagram, or YouTube link here..."
          class="flex-1 bg-brand-900 border border-brand-700 rounded-xl px-5 py-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition text-base">
        <button id="transcribeBtn" onclick="transcribeUrl()"
          class="gradient-bg px-8 py-4 rounded-xl font-semibold text-white hover:opacity-90 transition disabled:opacity-50 whitespace-nowrap">Transcribe</button>
      </div>
      <p class="text-xs text-gray-500 mt-3">Supports: TikTok · Instagram Reels · YouTube · X/Twitter · Reddit</p>
      <p id="usageIndicator" class="text-xs text-gray-500 mt-1"></p>
    </div>
    <div id="modeUpload" class="hidden">
      <label for="fileInput" class="block bg-brand-900 border-2 border-dashed border-brand-700 hover:border-brand-500 rounded-xl p-10 text-center cursor-pointer transition">
        <div class="text-4xl mb-3">📁</div>
        <p class="text-gray-300 font-medium mb-1">Drop video file here or click to browse</p>
        <p class="text-xs text-gray-500">MP4, MOV, WEBM, AVI, MKV, MP3, WAV, M4A — max 100MB</p>
        <input id="fileInput" type="file" accept="video/*,audio/*,.mp4,.mov,.webm,.avi,.mkv,.flv,.mp3,.wav,.m4a,.aac,.ogg,.flac" class="hidden" onchange="onFileSelected(event)">
      </label>
      <div id="fileInfo" class="hidden mt-3 bg-brand-900/50 border border-brand-800 rounded-xl px-4 py-3 flex items-center justify-between">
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
    <div id="result" class="hidden bg-brand-900/50 border border-brand-800 rounded-xl p-6 text-left mt-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-semibold text-gray-400 uppercase tracking-wider">Transcription</h3>
        <div class="flex items-center gap-3">
          <span id="resultMeta" class="hidden text-xs text-gray-500"></span>
          <button onclick="downloadResult('txt')" id="downloadTxt" class="hidden text-sm text-brand-400 hover:text-brand-300 transition">⬇ TXT</button>
          <button onclick="downloadResult('srt')" id="downloadSrt" class="hidden text-sm text-brand-400 hover:text-brand-300 transition">⬇ SRT</button>
          <button onclick="copyText()" class="text-sm text-brand-400 hover:text-brand-300 transition">Copy</button>
        </div>
      </div>
      <div id="transcriptionText" class="text-gray-200 leading-relaxed whitespace-pre-wrap"></div>
    </div>
    <div id="error" class="hidden bg-red-900/20 border border-red-800 rounded-xl p-6 text-left mt-6">
      <p class="text-red-400 font-medium" id="errorText"></p>
    </div>
  </div>
  `;
}

// Hero section
function renderHero(page) {
  return `
  <section class="max-w-4xl mx-auto px-4 pt-20 pb-12 text-center">
    <h1 class="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight mb-6">${page.h1}</h1>
    <p class="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-12">${page.h2}</p>
  </section>
  `;
}

// Features grid (3 cards)
function renderFeatures(page) {
  if (!page.features || page.features.length === 0) return '';
  const cards = page.features.map(f => `
    <div class="bg-brand-900/30 border border-brand-800/50 rounded-2xl p-8">
      <div class="w-12 h-12 gradient-bg rounded-xl flex items-center justify-center mb-5 text-xl">${f.icon}</div>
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
  return `
  <section class="max-w-4xl mx-auto px-4 py-16 text-center border-t border-brand-800/50">
    <h2 class="text-3xl font-bold mb-4">How It Works</h2>
    <p class="text-gray-400 mb-12">Three steps from video to text.</p>
    <div class="grid md:grid-cols-3 gap-6">
      <div><div class="text-4xl mb-4">1️⃣</div><h4 class="font-semibold mb-2">Paste Link</h4><p class="text-gray-400 text-sm">Copy the video URL from TikTok, Instagram, or YouTube</p></div>
      <div><div class="text-4xl mb-4">2️⃣</div><h4 class="font-semibold mb-2">Click Transcribe</h4><p class="text-gray-400 text-sm">Our AI downloads the audio and processes it instantly</p></div>
      <div><div class="text-4xl mb-4">3️⃣</div><h4 class="font-semibold mb-2">Get Text</h4><p class="text-gray-400 text-sm">Read, copy, or download your transcription in seconds</p></div>
    </div>
  </section>
  `;
}

// Pricing section (for /pricing)
function renderPricing() {
  return `
  <section class="max-w-6xl mx-auto px-4 py-20">
    <div class="grid md:grid-cols-3 gap-8">
      <div class="bg-brand-900/30 border border-brand-800/50 rounded-2xl p-8">
        <h3 class="text-2xl font-bold mb-2">Free</h3>
        <div class="text-4xl font-extrabold mb-6">$0<span class="text-base font-normal text-gray-400">/forever</span></div>
        <ul class="space-y-3 text-gray-300 mb-8">
          <li>✅ 2 transcriptions per day</li>
          <li>✅ Up to 30 min per video</li>
          <li>✅ 100+ languages</li>
          <li>✅ Copy to clipboard</li>
        </ul>
        <a href="/" class="block text-center bg-brand-800 hover:bg-brand-700 px-6 py-3 rounded-lg font-semibold transition">Get Started</a>
      </div>
      <div class="bg-brand-900/30 border-2 border-brand-500 rounded-2xl p-8 relative">
        <div class="absolute -top-3 left-1/2 -translate-x-1/2 gradient-bg text-xs font-bold px-3 py-1 rounded-full">MOST POPULAR</div>
        <h3 class="text-2xl font-bold mb-2">Pro</h3>
        <div class="text-4xl font-extrabold mb-6">$8<span class="text-base font-normal text-gray-400">/month</span></div>
        <ul class="space-y-3 text-gray-300 mb-8">
          <li>✅ Unlimited transcriptions</li>
          <li>✅ Up to 3 hours per video</li>
          <li>✅ SRT subtitle export</li>
          <li>✅ Priority speed (5x faster)</li>
          <li>✅ No ads, ever</li>
        </ul>
        <button onclick="buyPlan('pro')" class="block w-full text-center gradient-bg px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition">Buy with PayPal</button>
      </div>
      <div class="bg-brand-900/30 border border-brand-800/50 rounded-2xl p-8">
        <h3 class="text-2xl font-bold mb-2">Team</h3>
        <div class="text-4xl font-extrabold mb-6">$20<span class="text-base font-normal text-gray-400">/month</span></div>
        <ul class="space-y-3 text-gray-300 mb-8">
          <li>✅ Everything in Pro</li>
          <li>✅ 5 team seats included</li>
          <li>✅ Shared transcription history</li>
          <li>✅ API access (10K calls/mo)</li>
          <li>✅ Priority support</li>
        </ul>
        <button onclick="buyPlan('team')" class="block w-full text-center bg-brand-800 hover:bg-brand-700 px-6 py-3 rounded-lg font-semibold transition">Buy with PayPal</button>
      </div>
    </div>
    <p class="text-center text-gray-500 text-sm mt-8">Sign in with Google to purchase. Cancel anytime. No subscriptions — one-time monthly payment.</p>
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
  };

  const pageFaqs = faqs[currentPath()] || [];
  if (pageFaqs.length === 0) return '';

  const faqItems = pageFaqs.map(faq => `
    <details class="bg-brand-900/30 border border-brand-800/50 rounded-xl p-6 mb-3">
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
    <a href="#tool" class="gradient-bg inline-block px-8 py-4 rounded-xl font-semibold text-white hover:opacity-90 transition">Try ClipScriber Now</a>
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
          <a href="/tiktok-to-text" class="hover:text-gray-300 transition">TikTok to Text</a>
          <a href="/transcribe-instagram" class="hover:text-gray-300 transition">Instagram Reel to Text</a>
          <a href="/youtube-to-text" class="hover:text-gray-300 transition">YouTube to Text</a>
          <a href="/video-to-srt" class="hover:text-gray-300 transition">SRT Generator</a>
          <a href="/pricing" class="hover:text-gray-300 transition">Pricing</a>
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

    // ---------- PayPal flow ----------
    async function buyPlan(planId) {
      if (!currentUser) {
        // Redirect to Google login first; PayPal will require auth on return
        window.location.href = API_BASE + '/api/auth/login';
        return;
      }
      try {
        const res = await fetch(API_BASE + '/api/paypal/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ planId: planId }),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Failed to start checkout');
          return;
        }
        if (data.approveUrl) {
          window.location.href = data.approveUrl;
        } else {
          alert('No approval URL returned');
        }
      } catch (e) {
        alert('Network error: ' + e.message);
      }
    }

    // ---------- Return URL handlers ----------
    (function() {
      const params = new URLSearchParams(window.location.search);
      const authFlag = params.get('auth');
      const paypalFlag = params.get('paypal');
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
              alert('🎉 Payment successful! You are now on the ' + (data.tier === 'pro' ? '⚡ Pro' : '🚀 Team') + ' plan.');
            } else {
              alert('Payment verification failed: ' + (data.error || 'Unknown error'));
            }
          } catch (e) {
            alert('Payment verification error: ' + e.message);
          }
          const url = new URL(window.location.href);
          url.searchParams.delete('paypal');
          url.searchParams.delete('token');
          window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : ''));
        })();
      } else if (paypalFlag === 'cancel') {
        alert('Payment was cancelled.');
        const url = new URL(window.location.href);
        url.searchParams.delete('paypal');
        url.searchParams.delete('token');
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
      document.getElementById('downloadSrt').classList.remove('hidden');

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
                        : stage === 'transcribing' ? 'Transcribing with AI'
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

// Main render function
export function renderPage(path) {
  _currentPath = path;
  const page = PAGES[path] || PAGES['/'];

  if (page.isPricing) {
    return renderHead(page)
      + renderHeader()
      + renderHero(page)
      + renderTool()
      + renderPricing()
      + renderFooter()
      + renderScripts();
  }

  return renderHead(page)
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

export { renderSitemap, renderRobots };
