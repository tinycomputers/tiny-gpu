"""Natural narration: each sentence synthesized separately, then joined with
human-length pauses and loudness-normalized. Writes src/vo.json with word timings."""
import asyncio, json, os, subprocess, tempfile
import edge_tts

VOICE = "en-US-AndrewNeural"
RATE, PITCH = "-6%", "-3Hz"
SR = 24000
# (sentence, pause-after-seconds). Commas get short breaths, sentence ends get longer pauses.
SCENES = {
 "s1": [("Ever wondered what a GPU is really doing?", 0.75), ("Thousands of threads run at once.", 0.4)],
 "s2": [("Meet TinyGPU.", 0.5), ("It's a tiny, educational GPU simulator,", 0.14), ("written entirely in Python.", 0.4)],
 "s3": [("Write your kernel in simple assembly.", 0.4), ("Set, add, load, store, branch, sync.", 0.45), ("Every thread runs the same program,", 0.14), ("each with its own registers.", 0.4)],
 "s4": [("Then press run, and watch it think.", 0.45), ("Registers, memory, and program counters,", 0.14), ("cycle by cycle, as live heatmaps.", 0.4)],
 "s5": [("Here, eight threads sort sixteen numbers", 0.12), ("in just forty cycles.", 0.45), ("Synchronized, barrier by barrier.", 0.4)],
 "s6": [("Vector add.", 0.35), ("Parallel reduction.", 0.35), ("Shared memory sums.", 0.45), ("Export any run as a GIF,", 0.14), ("and share what you learn.", 0.4)],
 "s7": [("No heavy dependencies.", 0.35), ("One install, one command.", 0.45), ("That's TinyGPU.", 0.4), ("See how GPUs really think.", 0.4), ("Try it today.", 0.2)],
}
WORK = os.environ.get("VO_WORK", tempfile.mkdtemp(prefix="vo_"))

def dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))

async def synth(text, path):
    words, data = [], b""
    for attempt in range(8):
        try:
            words, data = [], b""
            com = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH, boundary="WordBoundary")
            async for c in com.stream():
                if c["type"] == "audio":
                    data += c["data"]
                elif c["type"] == "WordBoundary":
                    words.append({"text": c["text"], "start": c["offset"] / 1e7, "end": (c["offset"] + c["duration"]) / 1e7})
            if data:
                break
        except Exception:
            await asyncio.sleep(2)
    open(path, "wb").write(data)
    return words

def silence(sec, path):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{sec}",
                    "-c:a", "libmp3lame", "-b:a", "96k", path], check=True)

async def main():
    out = {}
    for k, sents in SCENES.items():
        parts, words, t = [], [], 0.0
        for i, (text, pause) in enumerate(sents):
            seg = os.path.join(WORK, f"{k}_{i}.mp3")
            w = await synth(text, seg)
            for x in w:
                words.append({"text": x["text"], "start": t + x["start"], "end": t + x["end"]})
            d = dur(seg)
            parts.append(seg)
            t += d
            if i < len(sents) - 1 or True:
                sil = os.path.join(WORK, f"{k}_{i}_sil.mp3")
                silence(pause, sil)
                parts.append(sil)
                t += pause
        lst = os.path.join(WORK, f"{k}_list.txt")
        open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                        "-af", "loudnorm=I=-16:TP=-1.5:LRA=9", "-ar", str(SR), "-ac", "1", "-b:a", "160k",
                        f"public/audio/{k}.mp3"], check=True)
        real = dur(f"public/audio/{k}.mp3")
        out[k] = {"text": " ".join(s for s, _ in sents), "duration": real, "words": words}
        print(k, round(real, 2), len(words), "words")
    json.dump(out, open("src/vo.json", "w"), indent=1)

asyncio.run(main())
