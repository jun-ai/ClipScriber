"""ClipScriber Download API — URL download + file upload with proxy support."""
import os
import json
import base64
import tempfile
import subprocess
from pathlib import Path
from flask import Flask, request, jsonify

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB
YT_DLP = "/root/projects/clipscriber/venv/bin/yt-dlp"
DOWNLOAD_DIR = Path("/tmp/clipscriber-downloads")
DOWNLOAD_DIR.mkdir(exist_ok=True)

# Read proxy from env — e.g. "http://user:pass@ip:port"
PROXY = os.getenv("TIKTOK_PROXY", "").strip()


@app.route("/health")
def health():
    return jsonify({
        "status": "ok",
        "ytdlp": _ytdlp_version(),
        "proxy_configured": bool(PROXY),
        "proxy_host": PROXY.split("@")[-1] if PROXY else "none",  # Don't leak credentials
    })


@app.route("/api/download", methods=["POST"])
def download():
    """Download audio from a video URL using yt-dlp."""
    data = request.get_json()
    url = data.get("url", "").strip()
    if not url:
        return jsonify({"error": "Missing url"}), 400

    try:
        audio_path, title = _download_audio_ytdlp(url)
        with open(audio_path, "rb") as f:
            audio_bytes = f.read()
        os.unlink(audio_path)

        return jsonify({
            "success": True,
            "title": title,
            "size": len(audio_bytes),
            "audio_b64": base64.b64encode(audio_bytes).decode("ascii"),
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/upload", methods=["POST"])
def upload():
    """Accept direct file upload, extract audio, return base64."""
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "Empty filename"}), 400

    try:
        suffix = Path(file.filename).suffix or ".mp4"
        with tempfile.NamedTemporaryFile(suffix=suffix, dir=str(DOWNLOAD_DIR), delete=False) as tmp:
            file.save(tmp.name)
            input_path = tmp.name

        out_path = input_path + ".mp3"
        subprocess.run([
            "ffmpeg", "-y", "-i", input_path,
            "-vn", "-acodec", "libmp3lame", "-ab", "128k",
            "-ar", "44100", out_path
        ], capture_output=True, timeout=60, check=True)

        with open(out_path, "rb") as f:
            audio_bytes = f.read()

        os.unlink(input_path)
        os.unlink(out_path)

        return jsonify({
            "success": True,
            "title": file.filename,
            "size": len(audio_bytes),
            "audio_b64": base64.b64encode(audio_bytes).decode("ascii"),
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


def _download_audio_ytdlp(url: str) -> tuple[str, str]:
    """Download audio using yt-dlp, with optional residential proxy."""
    with tempfile.NamedTemporaryFile(
        suffix=".mp3", dir=str(DOWNLOAD_DIR), delete=False
    ) as tmp:
        out_template = tmp.name.replace(".mp3", ".%(ext)s")

    cmd = [
        YT_DLP,
        "-x", "--audio-format", "mp3", "--audio-quality", "128K",
        "-o", out_template,
        "--no-playlist", "--max-filesize", "50m",
        "--socket-timeout", "30",
    ]

    # Add proxy if configured
    if PROXY:
        cmd.extend(["--proxy", PROXY])

    cmd.append(url)

    result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)

    if result.returncode != 0:
        for f in DOWNLOAD_DIR.glob(f"{Path(out_template).stem}*"):
            f.unlink()
        raise RuntimeError(f"Download failed: {result.stderr[:300]}")

    actual_files = list(DOWNLOAD_DIR.glob(f"{Path(out_template).stem}*"))
    if not actual_files:
        raise RuntimeError("No output file found")

    return str(actual_files[0]), "Downloaded audio"


def _ytdlp_version() -> str:
    try:
        result = subprocess.run([YT_DLP, "--version"], capture_output=True, text=True, timeout=5)
        return result.stdout.strip()
    except Exception:
        return "unknown"


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8765, debug=False)
