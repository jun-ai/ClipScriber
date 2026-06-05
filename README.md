# ClipScriber

Turn any TikTok, Instagram Reel, or YouTube video into text instantly.

## Stack

- **Frontend**: Cloudflare Pages (static HTML + Tailwind CSS CDN)
- **Backend**: Cloudflare Workers + Workers AI (Whisper)
- **Deploy**: `npx wrangler deploy`

## Local Dev

```bash
npx wrangler dev
```

## Project Structure

```
src/index.js    — Worker (API + static assets)
public/         — Static site (Pages)
wrangler.toml   — CF config
```

## Routes

| Path | Page |
|------|------|
| / | Home — paste link, get text |
| /transcribe-tiktok | TikTok transcription tool |
| /tiktok-to-text | TikTok to text converter |
| /transcribe-instagram | Instagram reel to text |
| /youtube-to-text | YouTube to text converter |
| /tiktok-to-mp3 | TikTok to MP3 converter |
| /video-to-text | Video to text online |
| /video-to-srt | SRT subtitle generator |
| /pricing | Free / Pro $8 / Team $20 |
