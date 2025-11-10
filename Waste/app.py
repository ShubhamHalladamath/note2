#!/usr/bin/env python3
"""
Simple Flask API that accepts a YouTube URL and returns transcript text.

Endpoint:
  POST /transcribe
  JSON body: { "url": "<youtube-url-or-id>", "model": "small", "keep_audio": false }

Requirements:
 - ffmpeg (system), yt-dlp, faster-whisper, youtube-transcript-api, flask
 - On first run faster-whisper will download model weights (hundreds of MB).
 - This runs synchronously (the request will wait until transcription completes).
"""

from flask import Flask, request, jsonify
import tempfile
import os
import subprocess
from pathlib import Path
from typing import Optional, Tuple, List

app = Flask(__name__)

# ------------------ Helper: video id ------------------
def get_video_id(url_or_id: str) -> str:
    if "youtube.com" in url_or_id or "youtu.be" in url_or_id:
        if "v=" in url_or_id:
            return url_or_id.split("v=")[1].split("&")[0]
        elif "youtu.be/" in url_or_id:
            return url_or_id.split("youtu.be/")[1].split("?")[0]
    return url_or_id

# ------------------ Captions check (hardcoded variants + auto-translate) ------------------
def try_youtube_captions(video_id: str) -> Optional[dict]:
    """
    Try to fetch YouTube captions with a robust, hard-coded preference list.
    This function:
      - prefers English captions (many region variants)
      - then prefers Hindi captions (manual / auto)
      - will attempt YouTube server-side translation -> English if only non-English tracks exist
      - falls back to returning any available track if translation isn't possible

    Returns dict or None. Returned dict fields:
      - source: descriptive source label
      - language: returned language code (will be "en" if translated)
      - translated_from: original language code if a translation was performed (optional)
      - text: full transcript text
      - segments: the raw fetched segments (could be list of dicts or objects)
    """
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
    except Exception as e:
        print("youtube_transcript_api import failed:", e)
        return None

    try:
        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
    except Exception as e:
        print("list_transcripts failed:", e)
        return None

    # Hard-coded variant lists (many common variants included)
    english_variants = [
        "en", "en-US", "en-IN","en-GB","en-AU", "en-CA", "en-NZ", "en-ZA"
    ]
    hindi_variants = ["hi", "hi-IN"]


    # Helper: safely extract text whether segment is dict-like or object-like
    def _seg_text_safe(seg):
        if isinstance(seg, dict):
            return seg.get("text", "")
        text = getattr(seg, "text", None)
        if text is not None:
            return text
        # Fallback
        return str(seg)

    def _fetch_and_pack(t_obj, label, translated_from=None):
        try:
            fetched = t_obj.fetch()
        except Exception as e:
            print(f"fetch failed for {label}: {e}")
            return None
        text = " ".join(_seg_text_safe(s) for s in fetched)
        out = {
            "source": label,
            "language": getattr(t_obj, "language_code", "?"),
            "text": text,
            "segments": fetched
        }
        if translated_from:
            out["translated_from"] = translated_from
            # since translated_to english, override language to en for consumer ease
            out["language"] = "en"
        return out

    # 1) English manual (many variants)
    try:
        t = transcript_list.find_manually_created_transcript(english_variants)
        r = _fetch_and_pack(t, "captions-en-manual")
        if r:
            print("Found English (manual).")
            return r
    except Exception:
        pass

    # 2) English generated (auto)
    try:
        t = transcript_list.find_generated_transcript(english_variants)
        r = _fetch_and_pack(t, "captions-en-auto")
        if r:
            print("Found English (auto).")
            return r
    except Exception:
        pass

    # # 3) Hindi manual
    # try:
    #     t = transcript_list.find_manually_created_transcript(hindi_variants)
    #     r = _fetch_and_pack(t, "captions-hi-manual")
    #     if r:
    #         print("Found Hindi (manual).")
    #         # Attempt server-side translation to English (YouTube) and return that if possible
    #         try:
    #             t_trans = t.translate("en")
    #             r_trans = _fetch_and_pack(t_trans, "captions-hi-manual-translated-to-en", translated_from=getattr(t, "language_code", "hi"))
    #             if r_trans:
    #                 print("Translated Hindi(manual) -> English (via YouTube).")
    #                 return r_trans
    #         except Exception as e:
    #             print("Translation of Hindi(manual) failed or not supported:", e)
    #         return r
    # except Exception:
    #     pass

    # # 4) Hindi auto-generated
    # try:
    #     t = transcript_list.find_generated_transcript(hindi_variants)
    #     r = _fetch_and_pack(t, "captions-hi-auto")
    #     if r:
    #         print("Found Hindi (auto).")
    #         try:
    #             t_trans = t.translate("en")
    #             r_trans = _fetch_and_pack(t_trans, "captions-hi-auto-translated-to-en", translated_from=getattr(t, "language_code", "hi"))
    #             if r_trans:
    #                 print("Translated Hindi(auto) -> English (via YouTube).")
    #                 return r_trans
    #         except Exception as e:
    #             print("Translation of Hindi(auto) failed or not supported:", e)
    #         return r
    # except Exception:
    #     pass

    # 5) If no english/hindi found: iterate any available transcript and try to translate to English
    # try:
    #     for t in transcript_list:  # transcript_list is iterable
    #         src_lang = getattr(t, "language_code", "?")
    #         # Attempt to fetch original first (some items may be fetched directly)
    #         try:
    #             r_orig = _fetch_and_pack(t, f"captions-{src_lang}-fetched")
    #             if r_orig:
    #                 # Try to translate this track to English using YouTube (server-side)
    #                 try:
    #                     t_trans = t.translate("en")
    #                     r_trans = _fetch_and_pack(t_trans, f"captions-{src_lang}-translated-to-en", translated_from=src_lang)
    #                     if r_trans:
    #                         print(f"Translated {src_lang} -> English (via YouTube).")
    #                         return r_trans
    #                 except Exception as e_t:
    #                     # translation may not be supported; we will continue and may return the original as fallback
    #                     print(f"Could not translate track {src_lang}: {e_t}")
    #                     # As a fallback, return the original fetched (non-translated) if nothing better found later
    #                     return r_orig
    #         except Exception as e_fetch:
    #             print(f"Could not fetch or process track {src_lang}: {e_fetch}")
    #             continue
    # except Exception as e:
    #     print("Fallback translation loop failed:", e)

    # # 6) Final fallback: return any available track without translation (first that fetches)
    # try:
    #     for t in transcript_list:
    #         try:
    #             r_any = _fetch_and_pack(t, f"captions-{getattr(t,'language_code','?')}-fetched-final")
    #             if r_any:
    #                 print(f"Returning available track: {r_any['source']}")
    #                 return r_any
    #         except Exception:
    #             continue
    # except Exception:
    #     pass

    # nothing usable
    return None

# ------------------ yt-dlp download ------------------
def download_audio_yt_dlp(url: str, target_dir: str) -> str:
    out_template = os.path.join(target_dir, "ytdl_audio.%(ext)s")
    cmd = ["yt-dlp", "--no-playlist", "-f", "bestaudio", "-o", out_template, url]
    subprocess.run(cmd, check=True)
    files = list(Path(target_dir).glob("ytdl_audio.*"))
    if not files:
        raise FileNotFoundError("yt-dlp produced no audio")
    return str(files[0])

# ------------------ ffmpeg convert ------------------
def convert_to_wav(input_path: str, output_path: str, sample_rate: int = 16000):
    cmd = ["ffmpeg", "-y", "-i", input_path, "-ar", str(sample_rate), "-ac", "1", "-vn", output_path]
    subprocess.run(cmd, check=True)

# ------------------ faster-whisper init + transcribe ------------------
def choose_compute_type_and_init(model_name: str, device: str):
    from faster_whisper import WhisperModel
    tried = []
    for compute in ("float16", "int8_float16", "int8", "float32"):
        try:
            model = WhisperModel(model_name, device=device, compute_type=compute)
            return model, compute
        except Exception as e:
            tried.append((compute, str(e)))
    raise RuntimeError(f"No supported compute types on device {device}. Tried: {tried}")

def init_model_try_devices(model_name: str, preferred_devices=("mps", "cpu")) -> Tuple[object,str,str]:
    for device in preferred_devices:
        try:
            model, compute = choose_compute_type_and_init(model_name, device)
            return model, device, compute
        except Exception:
            continue
    raise RuntimeError("No supported device found")

def transcribe_with_whisper(wav_path: str, model_name: str = "small"):
    from faster_whisper import WhisperModel  # ensure import
    model, device, compute = init_model_try_devices(model_name, preferred_devices=("mps","cpu"))
    segments, info = model.transcribe(wav_path, task="translate")
    # join text supporting either object-like or dict-like segments
    text_parts = []
    for s in segments:
        if isinstance(s, dict):
            text_parts.append(s.get("text", ""))
        else:
            text_parts.append(getattr(s, "text", "") or str(s))
    text = "".join(text_parts)
    return {"source":"whisper", "text": text, "segments": segments, "device": device, "compute_type": compute}

# ------------------ API endpoint ------------------
@app.route("/transcribe", methods=["POST"])
def transcribe_endpoint():
    payload = request.get_json(force=True)
    if not payload or "url" not in payload:
        return jsonify({"status":"error","error":"Missing 'url' in JSON body"}), 400

    url = payload["url"]
    model = payload.get("model", "small")
    keep_audio = bool(payload.get("keep_audio", False))
    video_id = get_video_id(url)

    # 1) try captions (this function is now hard-coded to attempt translations server-side)
    captions = try_youtube_captions(video_id)
    if captions:
        # return captions; include translated_from if present
        resp = {
            "status":"ok",
            "source": captions.get("source"),
            "language": captions.get("language"),
            "device": "-",
            "compute_type": "-",
            "text": captions.get("text")
        }
        if "translated_from" in captions:
            resp["translated_from"] = captions["translated_from"]
        return jsonify(resp), 200
    
    # 2) fallback: download audio + transcribe
    with tempfile.TemporaryDirectory() as tmpdir:
        try:
            audio_file = download_audio_yt_dlp(url, tmpdir)
            wav_path = os.path.join(tmpdir, "audio_16k_mono.wav")
            convert_to_wav(audio_file, wav_path)
            result = transcribe_with_whisper(wav_path, model_name=model)
            # optionally persist audio
            if keep_audio:
                dest = os.path.join(os.getcwd(), os.path.basename(audio_file))
                try:
                    os.replace(audio_file, dest)
                except Exception:
                    pass
            return jsonify({
                "status":"ok",
                "source": result.get("source"),
                "language": "en",  # whisper translate -> english
                "device": result.get("device"),
                "compute_type": result.get("compute_type"),
                "text": result.get("text")
            }), 200
        except subprocess.CalledProcessError as e:
            return jsonify({"status":"error","error":"yt-dlp or ffmpeg failed: "+str(e)}), 500
        except Exception as e:
            return jsonify({"status":"error","error": str(e)}), 500

# ------------------ run ------------------
if __name__ == "__main__":
    # in dev: set FLASK_ENV=development to get auto-reload / debug
    app.run(host="0.0.0.0", port=5001)
