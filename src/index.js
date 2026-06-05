export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // API: transcribe
    if (url.pathname === '/api/transcribe' && request.method === 'POST') {
      try {
        const { videoUrl } = await request.json();
        if (!videoUrl) {
          return json({ error: 'No video URL provided' }, 400);
        }

        // Step 1: Download video
        const videoResponse = await fetch(videoUrl, {
          headers: { 'User-Agent': 'ClipScriber/1.0' },
        });

        if (!videoResponse.ok) {
          return json({ error: `Failed to fetch video: ${videoResponse.status}` }, 400);
        }

        // Step 2: Get audio data (CF AI Whisper accepts common formats)
        const audioData = await videoResponse.arrayBuffer();

        // Step 3: Transcribe with CF Workers AI
        const transcription = await env.AI.run('@cf/openai/whisper', {
          audio: [...new Uint8Array(audioData)],
        });

        return json({
          success: true,
          text: transcription.text,
          segments: transcription.segments || [],
        });

      } catch (err) {
        return json({ error: err.message }, 500);
      }
    }

    // Fallback: serve static site
    return env.ASSETS.fetch(request);
  },
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
