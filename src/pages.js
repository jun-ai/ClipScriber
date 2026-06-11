// Page configurations for ClipScriber
// Each page: { title, description, h1, h2, hero }
export const PAGES = {
  '/': {
    title: 'Transcribe Video to Text — Free Online AI Tool | ClipScriber',
    description: 'Turn YouTube, TikTok & Instagram videos into text instantly. Free AI transcription with auto chapters, mind maps, and smart Q&A. No sign-up.',
    h1: 'Paste a Link.<br>Get the Text.<br><span class="gradient-text">Let AI Do the Rest.</span>',
    h2: 'Free online video transcription — YouTube, TikTok, Instagram. AI chapters, mind maps, and smart Q&A built in.',
    features: [
      { icon: '⏱', title: 'AI Chapters — Auto Timestamps', text: 'We split your transcript into named chapters. Jump to the part you actually need, not scrub blindly.' },
      { icon: '🧠', title: 'Mind Map View', text: 'Visualize any video\'s structure as an interactive mind map. Perfect for studying and content planning.' },
      { icon: '💬', title: 'Smart Q&A', text: 'Ask questions about the video. "What\'s the main argument?" Get answers in seconds.' },
    ],
  },
  '/transcribe-tiktok': {
    title: 'Transcribe TikTok Video to Text — Free | ClipScriber',
    description: 'AI-powered TikTok transcription. Get accurate text from any TikTok video in seconds. Free, no watermark, no sign-up required.',
    h1: 'Transcribe TikTok Videos<br><span class="gradient-text">in Seconds</span>',
    h2: 'AI-powered TikTok transcription that actually works. Upload a video or paste a link, get accurate text in seconds. Free forever.',
    features: [
      { icon: '🎵', title: 'All TikTok Videos', text: 'Works with every TikTok video, including Reels, Duets, Stitches, and long-form. No restrictions.' },
      { icon: '🌍', title: '100+ Languages', text: 'Auto-detects and transcribes any language spoken in the video. Perfect for international creators.' },
      { icon: '⏱️', title: 'Timestamps Included', text: 'Get word-level timestamps for SRT subtitles, video editing, or finding specific moments.' },
    ],
  },
  '/tiktok-to-text': {
    title: 'TikTok to Text Converter — Free Online | ClipScriber',
    description: 'Free TikTok to text converter. Paste a TikTok link or upload a video, get accurate text in seconds. Powered by AI.',
    h1: 'Convert TikTok Videos<br><span class="gradient-text">to Text Instantly</span>',
    h2: 'The fastest way to get text from TikTok videos. Upload a file or paste a link, get your transcription in seconds. 100% free.',
    features: [
      { icon: '📱', title: 'No App Required', text: 'Works in your browser. No downloads, no extensions, no shady software. Just open and use.' },
      { icon: '🎯', title: 'Word-Perfect', text: 'AI transcription that captures every word including slang, accents, and multiple speakers.' },
      { icon: '📋', title: 'Copy & Paste', text: 'Get your text in a clean format ready to paste into TikTok captions, blog posts, or anywhere.' },
    ],
  },
  '/transcribe-instagram': {
    title: 'Instagram Reel to Text — Free Transcriber | ClipScriber',
    description: 'AI-powered Instagram Reel transcription. Convert any Reel to text instantly. Free, fast, accurate. No sign-up required.',
    h1: 'Transcribe Instagram Reels<br><span class="gradient-text">in Seconds</span>',
    h2: 'Get text from any Instagram Reel in seconds. Upload the video or paste a link. Free, accurate, and 100% private.',
    features: [
      { icon: '📸', title: 'Reels & Stories', text: 'Works with Instagram Reels, Stories, and IGTV. Get text from any video on the platform.' },
      { icon: '🗣️', title: 'Speaker Detection', text: 'AI identifies different speakers in the video. Perfect for interviews and podcast clips.' },
      { icon: '🔒', title: '100% Private', text: 'Your videos are processed instantly and never stored. We don\'t save or share anything.' },
    ],
  },
  '/youtube-to-text': {
    title: 'YouTube to Text Converter — Free Online | ClipScriber',
    description: 'Free YouTube transcription tool. Get text from any YouTube video, including long videos, lectures, podcasts. No sign-up.',
    h1: 'YouTube Video to Text<br><span class="gradient-text">in One Click</span>',
    h2: 'Convert any YouTube video to text instantly. Perfect for lectures, podcasts, tutorials, and long-form content. Free forever.',
    features: [
      { icon: '⏰', title: 'Any Length', text: 'From 30-second Shorts to 3-hour lectures. No length limits, no restrictions.' },
      { icon: '🎓', title: 'Lecture-Ready', text: 'Get clean, formatted text perfect for notes, study guides, and blog posts.' },
      { icon: '🔍', title: 'Searchable Text', text: 'Find any moment in the video by searching the transcript. Hours of video become scannable.' },
    ],
  },
  '/transcribe-youtube': {
    title: 'Transcribe YouTube Video to Text — Free | ClipScriber',
    description: 'AI-powered YouTube transcription. Convert any YouTube video to clean text in seconds — Shorts, lectures, podcasts. Free, no sign-up.',
    h1: 'Transcribe YouTube Videos<br><span class="gradient-text">in Seconds</span>',
    h2: 'Get accurate text from any YouTube video — Shorts, lectures, podcasts, tutorials. Paste a link, get text. Free forever.',
    features: [
      { icon: '📺', title: 'All YouTube Videos', text: 'Works with Shorts, regular videos, long lectures, live streams (after VOD), and YouTube Music.' },
      { icon: '⏱️', title: 'Timestamped Output', text: 'Every line carries its timestamp — perfect for SRT subtitles, video editing, and finding key moments.' },
      { icon: '🌐', title: '100+ Languages', text: 'Auto-detects English, Spanish, Mandarin, Japanese, Arabic and 95 more — no manual selection needed.' },
    ],
  },
  '/transcribe-twitter': {
    title: 'Transcribe Twitter (X) Video to Text — Free | ClipScriber',
    description: 'Free AI transcription for Twitter / X videos. Convert any tweet video or clip to text in seconds. No sign-up, no watermark.',
    h1: 'Transcribe Twitter (X) Videos<br><span class="gradient-text">in Seconds</span>',
    h2: 'Paste a tweet URL and get clean text from any Twitter / X video clip. Free, instant, and 100% private.',
    features: [
      { icon: '🐦', title: 'All Tweet Videos', text: 'Works with native Twitter videos, X video posts, embedded clips, and Spaces recordings.' },
      { icon: '⚡', title: 'Built for Short Clips', text: 'Optimized for the 30s-3min clip length that dominates Twitter. Results in under 10 seconds.' },
      { icon: '📋', title: 'Quote-Ready', text: 'Clean text ready to quote, screenshot, or paste into replies. No filler, no timestamps by default.' },
    ],
  },
  '/transcribe-facebook': {
    title: 'Transcribe Facebook Video to Text — Free | ClipScriber',
    description: 'Free Facebook video transcription. Convert FB videos, Reels, and Stories to text instantly. No sign-up, no app required.',
    h1: 'Transcribe Facebook Videos<br><span class="gradient-text">in Seconds</span>',
    h2: 'Paste any Facebook video URL and get clean, accurate text. Works with Reels, Stories, Watch, and feed videos. Free forever.',
    features: [
      { icon: '👥', title: 'All FB Video Types', text: 'Works with Facebook Reels, Stories, Watch tab videos, feed videos, and Live recordings.' },
      { icon: '🗣️', title: 'Speaker Detection', text: 'AI separates different speakers — perfect for interviews, panel discussions, and Facebook Live.' },
      { icon: '🔒', title: 'Private & Secure', text: 'Videos processed in memory and deleted within minutes. We never store or share your content.' },
    ],
  },
  '/transcribe-linkedin': {
    title: 'Transcribe LinkedIn Video to Text — Free | ClipScriber',
    description: 'Free AI transcription for LinkedIn videos. Convert LinkedIn native videos and posts to clean text. Great for thought-leadership repurposing.',
    h1: 'Transcribe LinkedIn Videos<br><span class="gradient-text">in Seconds</span>',
    h2: 'Get clean text from any LinkedIn video for repurposing into articles, carousels, and quotes. Free, professional, accurate.',
    features: [
      { icon: '💼', title: 'Native LinkedIn Video', text: 'Works with LinkedIn native uploads, video posts, articles with video, and event recordings.' },
      { icon: '✍️', title: 'Article-Ready Format', text: 'Output is clean prose — drop directly into LinkedIn articles, newsletters, or Notion docs.' },
      { icon: '🎯', title: 'Accent-Tuned', text: 'AI handles the corporate / professional accent spectrum well — including non-native English speakers.' },
    ],
  },
  '/tools': {
    title: 'All Video Tools — Transcription, Download, Conversion | ClipScriber',
    description: 'Free online video tools: transcribe any video to text, download TikTok without watermark, extract MP3 audio, generate SRT subtitles. One toolkit.',
    h1: 'All Video Tools<br><span class="gradient-text">in One Place</span>',
    h2: 'Free, no sign-up, no watermarks. Pick a tool below — or paste any video link above to start transcribing instantly.',
    features: [
      { icon: '🎬', title: 'Transcribe Any Video', text: 'Paste a link from YouTube, TikTok, Instagram, Twitter, Facebook, or LinkedIn. Get clean text in seconds.' },
      { icon: '🎵', title: 'Extract Audio (MP3)', text: 'Pull the highest-quality audio from any TikTok or Instagram video for samples, remixes, or saving the sound.' },
      { icon: '📥', title: 'Download Without Watermark', text: 'Save TikTok videos in HD quality, stripped of the watermark logo. Clean files ready to repost.' },
      { icon: '📝', title: 'Generate SRT Subtitles', text: 'Get word-level timestamped subtitles you can upload directly to YouTube, TikTok, or any video editor.' },
      { icon: '🌍', title: '100+ Languages', text: 'Auto-detect and transcribe English, Spanish, French, Mandarin, Japanese, Korean, Arabic and 95 more.' },
      { icon: '🔒', title: 'Private & Secure', text: 'Videos are processed in memory and deleted within minutes. We never store, share, or train on your content.' },
    ],
  },
  '/blog': {
    title: 'Blog — Video Transcription Tips & How-Tos | ClipScriber',
    description: 'Practical guides on video transcription, repurposing content across platforms, building study notes from lectures, and AI tools for creators.',
    h1: 'ClipScriber Blog',
    isLegal: true,
    content: `
      <p class="text-gray-400 italic mb-8">Coming soon — we're writing practical guides on video transcription, content repurposing, and creator workflows.</p>

      <h2>Planned Topics</h2>
      <ul>
        <li><strong>Repurposing TikToks into blog posts</strong> — turn a 30s clip into a 500-word SEO article in 10 minutes.</li>
        <li><strong>Building study notes from lecture videos</strong> — chapter-by-chapter guides from 3-hour MIT OCW lectures.</li>
        <li><strong>Quote-extracting podcast clips</strong> — find the 5 best soundbites in a 90-minute interview.</li>
        <li><strong>Subtitling your own videos</strong> — generate SRT, edit in Subtitle Edit, upload to YouTube.</li>
        <li><strong>Multi-language content strategy</strong> — transcribe once, publish in 5 languages.</li>
        <li><strong>AI accuracy benchmarks</strong> — Whisper vs. alternatives across accents, music, and noise.</li>
      </ul>

      <h2>Get Notified</h2>
      <p>Posts will be linked from <a href="/">ClipScriber's homepage</a> and announced on our Twitter. No email list — we hate spam too.</p>

      <h2>Have a topic in mind?</h2>
      <p>Email <a href="mailto:support@clipscriber.com">support@clipscriber.com</a> with what you'd like to see written.</p>
    `,
  },
  '/tiktok-to-mp3': {
    title: 'TikTok to MP3 Converter — Free Online | ClipScriber',
    description: 'Free TikTok to MP3 converter. Download TikTok audio in high quality. Perfect for remixing, samples, or saving the sound.',
    h1: 'Convert TikTok Videos<br><span class="gradient-text">to MP3 Audio</span>',
    h2: 'Extract MP3 audio from any TikTok video. High quality, fast, and free. Get the sound you need in seconds.',
    features: [
      { icon: '🎧', title: '320kbps Quality', text: 'Get the highest quality MP3 from any TikTok video. Perfect for music production or remixing.' },
      { icon: '💾', title: 'Instant Download', text: 'No waiting, no queues. Your MP3 is ready in seconds after processing.' },
      { icon: '🆓', title: 'Free Forever', text: 'No hidden fees, no sign-up, no email required. Just paste and download.' },
    ],
  },
  '/video-to-text': {
    title: 'Video to Text Online Free — AI Transcription | ClipScriber',
    description: 'Free online video to text converter. Works with any video format. AI-powered, fast, accurate, 100+ languages.',
    h1: 'Convert Any Video<br><span class="gradient-text">to Text</span>',
    h2: 'The universal video to text converter. Works with MP4, MOV, WEBM, and any video format. Free, fast, and accurate.',
    features: [
      { icon: '🎬', title: 'All Formats', text: 'MP4, MOV, WEBM, AVI, MKV — if it\'s a video, we can transcribe it.' },
      { icon: '🚀', title: 'Fast Processing', text: 'Most videos are transcribed in under a minute. Longer files process in the background.' },
      { icon: '🌎', title: '100+ Languages', text: 'Auto-detects the language spoken. Perfect for international content, travel vlogs, and more.' },
    ],
  },
  '/video-to-srt': {
    title: 'Video to SRT Subtitle Generator — Free | ClipScriber',
    description: 'Free SRT subtitle generator. Convert video to timestamped subtitles for YouTube, TikTok, Instagram, and more.',
    h1: 'Generate SRT Subtitles<br><span class="gradient-text">from Any Video</span>',
    h2: 'Create perfectly timed SRT subtitles for your videos. Compatible with YouTube, TikTok, Instagram, and all major platforms.',
    features: [
      { icon: '⏱️', title: 'Word-Level Timing', text: 'Precise timestamps for every word. Edit them in any subtitle editor or upload directly.' },
      { icon: '🎯', title: 'All Platforms', text: 'SRT format works with YouTube, TikTok, Instagram, Vimeo, and every video platform.' },
      { icon: '✏️', title: 'Edit Anywhere', text: 'Download the SRT and edit it in Subtitle Edit, Aegisub, or any text editor.' },
    ],
  },
  '/tiktok-downloader': {
    title: 'TikTok Video Downloader — No Watermark | ClipScriber',
    description: 'Free TikTok video downloader. Save any TikTok video in HD without watermark. No app, no sign-up required.',
    h1: 'Download TikTok Videos<br><span class="gradient-text">Without Watermark</span>',
    h2: 'Save any TikTok video in HD quality without the watermark. No app to install, no sign-up, completely free.',
    features: [
      { icon: '💧', title: 'No Watermark', text: 'Clean video downloads without the TikTok logo. Ready to share or repost on any platform.' },
      { icon: '📺', title: 'HD Quality', text: 'Get the highest quality version of the video. No compression, no quality loss.' },
      { icon: '⚡', title: 'Instant Download', text: 'Paste a link, get a download button. It\'s that simple. Works on any device.' },
    ],
  },
  '/pricing': {
    title: 'Pricing — Free $0, Pro $9.99 | ClipScriber',
    description: 'Start free with 5 transcriptions/month. Pro plan: unlimited + AI chapters, mind maps, and Q&A for $9.99/month.',
    h1: 'Simple, Transparent<br><span class="gradient-text">Pricing</span>',
    h2: 'Free to start. AI features on Pro. Cancel anytime.',
    features: [],
    isPricing: true,
  },
  '/history': {
    title: 'My Transcriptions — ClipScriber',
    description: 'View your transcription history, download past results, and manage your files.',
    h1: 'My<br><span class="gradient-text">Transcriptions</span>',
    h2: 'Your transcription history, always accessible.',
    features: [],
    isHistory: true,
  },
  '/privacy': {
    title: 'Privacy Policy — ClipScriber',
    description: 'How ClipScriber collects, uses, and protects your data. Plain-language policy effective 2026-06-07.',
    h1: 'Privacy Policy',
    isLegal: true,
    content: `
      <p class="text-gray-400 italic mb-8">Last updated: 2026-06-07</p>

      <h2>1. Information We Collect</h2>
      <p>ClipScriber collects the following types of information:</p>
      <ul>
        <li><strong>Account information</strong>: When you sign in with Google, we receive your email address, name, and profile picture from Google.</li>
        <li><strong>Content you submit</strong>: Videos, audio files, and URLs you submit for transcription are processed by our service and deleted within minutes after transcription completes.</li>
        <li><strong>Order information</strong>: When you make a purchase, we store the order details (plan, amount, date, transaction ID) to verify your account tier.</li>
        <li><strong>Usage data</strong>: We log the number of transcriptions per user or IP per day for free-tier quota enforcement. We do not track you across other websites.</li>
      </ul>

      <h2>2. How We Use Your Information</h2>
      <p>We use the information we collect to:</p>
      <ul>
        <li>Provide the transcription service you request</li>
        <li>Authenticate you and manage your account</li>
        <li>Process payments and deliver paid services</li>
        <li>Enforce free-tier usage limits and prevent abuse</li>
        <li>Respond to your support requests</li>
      </ul>
      <p>We do not sell, rent, or trade your personal information to third parties.</p>

      <h2>3. Third-Party Services</h2>
      <p>ClipScriber relies on the following third-party services to operate:</p>
      <ul>
        <li><strong>Cloudflare</strong>: Website hosting, content delivery, and DDoS protection</li>
        <li><strong>Google OAuth</strong>: User authentication</li>
        <li><strong>PayPal</strong> and <strong>Creem</strong>: Payment processing. These services receive your payment information directly; we do not store your credit card or bank details.</li>
        <li><strong>OpenAI Whisper</strong> (via faster-whisper, self-hosted): On-device speech-to-text processing. Audio is processed in memory on our server and is not transmitted to OpenAI's servers.</li>
      </ul>
      <p>Each of these services has its own privacy policy governing the data they collect.</p>

      <h2>4. AI Processing</h2>
      <p>ClipScriber offers AI-powered features (chapters, mind maps, and Q&A) that process your transcription text. For these features:</p>
      <ul>
        <li><strong>MiniMax API</strong>: Transcription text is sent to MiniMax's API (<a href="https://api.minimax.chat/v1">api.minimax.chat</a>) for AI processing. The text is processed in real-time and is not used by MiniMax for model training.</li>
        <li><strong>Accuracy</strong>: AI-generated content (chapters, mind maps, Q&A answers) may contain inaccuracies. Always verify important information independently.</li>
        <li><strong>Opt-out</strong>: AI features are optional. You can use ClipScriber for transcription only without activating any AI feature.</li>
      </ul>

      <h2>5. Data Storage and Retention</h2>
      <p><strong>Uploaded videos and audio</strong>: Processed in memory and deleted within minutes after transcription completes. We do not retain copies.</p>
      <p><strong>Account data</strong>: Stored in our database while your account is active. If you delete your account, we remove your data within 30 days.</p>
      <p><strong>Order history</strong>: Retained for tax and accounting purposes for a minimum of 7 years as required by applicable law.</p>

      <h2>5. Your Rights</h2>
      <p>You have the right to:</p>
      <ul>
        <li>Access the personal data we hold about you</li>
        <li>Request correction of inaccurate data</li>
        <li>Request deletion of your account and associated data</li>
        <li>Export your transcription history</li>
      </ul>
      <p>To exercise any of these rights, contact us at the email address below.</p>

      <h2>6. Cookies</h2>
      <p>ClipScriber uses a single session cookie (cs_session) to keep you signed in. We do not use advertising cookies or third-party tracking cookies.</p>

      <h2>7. Children's Privacy</h2>
      <p>ClipScriber is not intended for children under 13. We do not knowingly collect personal information from children under 13. If you believe a child has provided us with personal information, please contact us.</p>

      <h2>8. Changes to This Policy</h2>
      <p>We may update this Privacy Policy from time to time. We will notify you of material changes by posting the new policy on this page and updating the effective date at the top.</p>

      <h2>9. Contact</h2>
      <p>For privacy-related questions or to exercise your data rights, contact:</p>
      <p class="contact-block">
        YANG JUN<br>
        Email: <a href="mailto:support@clipscriber.com">support@clipscriber.com</a><br>
        Effective date: 2026-06-07
      </p>
    `,
  },
  '/terms': {
    title: 'Terms of Service — ClipScriber',
    description: 'Terms of using ClipScriber video transcription service. Effective 2026-06-07.',
    h1: 'Terms of Service',
    isLegal: true,
    content: `
      <p class="text-gray-400 italic mb-8">Last updated: 2026-06-07</p>

      <h2>1. Service Description</h2>
      <p>ClipScriber is an online service that converts video and audio content into text using AI-based speech recognition. The service is provided on an as-available basis.</p>

      <h2>2. Accounts</h2>
      <p>You may use ClipScriber without an account for up to 2 transcriptions per day. To unlock unlimited transcriptions and additional features, you can sign in with Google and optionally purchase a Pro or Team plan.</p>
      <p>You are responsible for maintaining the security of your account. Notify us immediately if you suspect unauthorized access.</p>

      <h2>3. Acceptable Use</h2>
      <p>You agree not to use ClipScriber to:</p>
      <ul>
        <li>Process content that infringes intellectual property rights or violates applicable laws</li>
        <li>Attempt to circumvent usage limits, rate limits, or payment</li>
        <li>Reverse engineer, decompile, or attempt to extract source code from the service</li>
        <li>Upload malware, viruses, or content designed to disrupt the service</li>
        <li>Use the service in any way that violates Google OAuth or payment provider terms of service</li>
      </ul>
      <p><strong>Third-party content</strong>: When you submit a YouTube, TikTok, Instagram, or other third-party URL, ClipScriber uses yt-dlp (open-source tool) to access publicly available video metadata and audio. You are responsible for obtaining necessary rights or permissions before transcribing third-party videos.</p>

      <h2>4. AI Features</h2>
      <p>ClipScriber offers AI-powered features (AI Chapters, Mind Maps, and Q&A). These features use MiniMax API to process transcription text. AI-generated content may contain inaccuracies — always verify results independently.</p>
      <p>AI Q&A is a Pro-tier feature. Free users receive limited AI access.</p>

      <h2>5. Paid Plans and Refunds</h2>
      <p>Pro and Team plans are billed as one-time monthly payments. By purchasing a plan, you agree to pay the listed price in your selected currency.</p>
      <p><strong>All sales are final. We do not offer refunds for partial months, unused capacity, or dissatisfaction with the service.</strong></p>
      <p>If a payment is processed but you do not receive the corresponding tier upgrade, contact us at the email below and we will resolve the issue.</p>

      <h2>6. Service Availability</h2>
      <p>ClipScriber is provided on an as-available basis. We do not guarantee uninterrupted access or specific uptime. The free tier may be rate-limited, throttled, or suspended at our discretion to ensure fair use and service stability.</p>

      <h2>7. Intellectual Property</h2>
      <p>The ClipScriber name, logo, website design, and underlying code are owned by YANG JUN.</p>
      <p>You retain ownership of the content you submit. We claim no rights over videos, audio, or text you transcribe. Transcription results are returned to you and not reused, republished, or used to train models.</p>

      <h2>8. Disclaimer of Warranties</h2>
      <p>THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.</p>
      <p>We do not warrant that transcription results will be accurate, complete, or error-free. AI-based transcription may produce errors especially with poor audio quality, heavy accents, technical jargon, or multiple speakers.</p>

      <h2>9. Limitation of Liability</h2>
      <p>TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL CLIPSCRIBER, ITS OPERATOR, OR ITS AFFILIATES BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, DATA, OR GOODWILL, ARISING OUT OF OR RELATING TO YOUR USE OF THE SERVICE.</p>
      <p>Our total liability for any claim arising from the service shall not exceed the amount you paid us in the 12 months preceding the claim, or USD $100, whichever is greater.</p>

      <h2>10. Changes to These Terms</h2>
      <p>We may update these Terms of Service from time to time. Material changes will be communicated by posting updated terms on this page and updating the effective date. Continued use of the service after changes constitutes acceptance of the new terms.</p>

      <h2>11. Governing Law</h2>
      <p>These Terms are governed by the laws of the jurisdiction in which the operator resides, without regard to conflict of law principles.</p>

      <h2>12. Contact</h2>
      <p>For questions about these Terms, contact:</p>
      <p class="contact-block">
        YANG JUN<br>
        Email: <a href="mailto:support@clipscriber.com">support@clipscriber.com</a><br>
        Effective date: 2026-06-07
      </p>
    `,
  },
};

export default PAGES;
