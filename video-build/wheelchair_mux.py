# Encodes frames/ into the final video and lays each narration clip at its scheduled offset
# (natural speed, never time-stretched), then fades the audio out during the final hold.
# usage: python wheelchair_mux.py <output.mp4>
import json, subprocess, sys

out = sys.argv[1] if len(sys.argv) > 1 else "Specialized_Wheelchair_Patent_Demo.mp4"
tm = json.load(open("audio/wc_timing.json"))
total = tm["total"]

inputs = ["-framerate", "30", "-i", "frames/%04d.jpg"]
for i in range(1, 6):
    inputs += ["-i", f"audio/wc_{i}.mp3"]

chains, labels = [], []
for i, start in enumerate(tm["voice"], 1):
    ms = int(round(start * 1000))
    chains.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}]")
    labels.append(f"[v{i}]")
fade_start = total - 1.6
chains.append(
    "".join(labels)
    + f"amix=inputs=5:normalize=0:dropout_transition=0,apad,atrim=0:{total},afade=t=in:d=0.3,afade=t=out:st={fade_start}:d=1.5[a]"
)

cmd = [
    "ffmpeg", "-y", "-v", "error", *inputs,
    "-filter_complex", ";".join(chains),
    "-map", "0:v", "-map", "[a]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "160k",
    "-t", str(total),
    out,
]
subprocess.check_call(cmd)
print("wrote", out)
