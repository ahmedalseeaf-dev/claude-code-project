"""Generate per-scene voice + word timings with edge-tts.

usage: python3 tools/tts.py <script.json> <out_dir> [rate]
writes <out_dir>/scene-<n>.mp3 and <out_dir>/timings.json
"""
import asyncio, json, sys, pathlib, subprocess

async def synth(text, voice, rate, mp3_path):
    import os
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    com = __import__("edge_tts").Communicate(text, voice, rate=rate, boundary="WordBoundary", proxy=proxy)
    words, audio = [], bytearray()
    async for chunk in com.stream():
        if chunk["type"] == "audio":
            audio += chunk["data"]
        elif chunk["type"] == "WordBoundary":
            words.append({
                "text": chunk["text"],
                "start": chunk["offset"] / 1e7,
                "end": (chunk["offset"] + chunk["duration"]) / 1e7,
            })
    mp3_path.write_bytes(bytes(audio))
    return words

def probe(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "default=nw=1:nk=1", str(path)])
    return float(out)

async def main():
    script = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    rate = sys.argv[3] if len(sys.argv) > 3 else script.get("rate", "+0%")
    voice = script.get("voice", "ar-IQ-BasselNeural")
    result = []
    for i, scene in enumerate(script["scenes"]):
        mp3 = out / f"scene-{i}.mp3"
        words = await synth(scene["say"], voice, rate, mp3)
        result.append({"audio": mp3.name, "duration": probe(mp3), "words": words})
        print(f"scene {i}: {result[-1]['duration']:.2f}s, {len(words)} words", file=sys.stderr)
    (out / "timings.json").write_text(json.dumps({"voice": voice, "rate": rate, "scenes": result},
                                                 ensure_ascii=False, indent=1), encoding="utf-8")

asyncio.run(main())
