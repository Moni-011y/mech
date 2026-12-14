# Voice-over for the Specialized Wheelchair demo video (one clip per scene, natural speed).
# usage: python wheelchair_tts.py ta-IN-PallaviNeural
import asyncio, sys, edge_tts

LINES = [
    "இது ஒரு Specialized Wheelchair. Lightweight aluminium frame, ergonomic seat, பெரிய rear wheels, front swivel casters எல்லாமே இதுல இருக்கு.",
    "இதோட முக்கியமான innovation, seatக்கு கீழ இருக்கிற foldable X-linkage. ரெண்டு cross members, ஒரே central pivot pin-ல connect ஆகியிருக்கு.",
    "Seat rails-அ மேல தூக்கும்போது, scissor mechanism close ஆகுது. ரெண்டு side frames-உம் ஒரே நேரத்துல உள்ள நகருது, footplates மேல fold ஆகுது.",
    "Fold பண்ணதுக்கு அப்புறம், wheelchair-ஓட width, அறுநூற்று இருபத்திரண்டு millimetre-ல இருந்து, முன்னூற்று இரண்டு millimetre-ஆ குறையுது. Car boot-ல வைக்கவும், எடுத்துட்டுப் போகவும் ரொம்ப easy.",
    "Seat rails-அ கீழ அழுத்தினா, frame திரும்ப open ஆகி, use பண்ண ready-ஆன rigid wheelchair-ஆ மாறிடும். இதுதான் Specialized Wheelchair Development!",
]

voice = sys.argv[1] if len(sys.argv) > 1 else "ta-IN-PallaviNeural"


async def main():
    for i, text in enumerate(LINES, 1):
        await edge_tts.Communicate(text, voice, rate="+0%").save(f"audio/wc_{i}.mp3")


asyncio.run(main())
