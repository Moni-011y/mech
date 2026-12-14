# Builds the scene timeline from the real voice-over clip lengths, so every line plays in full
# (the video stretches to fit the narration, never the other way round).
# Writes audio/wc_timing.json, read by both wheelchair-scene.js and the ffmpeg mux step.
import json, subprocess

LEAD = 0.6         # silence before each line, scene settles first
TAIL = 0.8         # pause after each line before the next scene
FINAL_HOLD = 3.4   # cinematic hold after the last line

durs = []
for i in range(1, 6):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"audio/wc_{i}.mp3",
    ])
    durs.append(float(out.decode().strip()))

start, voice, end = [], [], []
t = 0.0
for i, d in enumerate(durs):
    start.append(round(t, 3))
    voice.append(round(t + LEAD, 3))
    t = t + LEAD + d + (FINAL_HOLD if i == len(durs) - 1 else TAIL)
    end.append(round(t, 3))

timing = {"durations": durs, "start": start, "voice": voice, "end": end, "total": round(t, 3)}
json.dump(timing, open("audio/wc_timing.json", "w"), indent=2)
print(json.dumps(timing))
