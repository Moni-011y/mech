import asyncio, sys, edge_tts
LINES = [
 "Reverse Engineering processல, முதல்ல existing componentஅ identify பண்ணி, அதோட conditionஅ inspect பண்ணுவோம்.",
 "அதுக்கு அப்புறம், componentஓட dimensions, shape, geometry எல்லாத்தையும் accurateஆ measure பண்ணி analyze பண்ணுவோம்.",
 "Measure பண்ண details use பண்ணி, CAD softwareல original componentஓட 3D modelஅ recreate பண்ணுவோம்.",
 "இப்படி recreate பண்ண modelஅ original componentஓட compare பண்ணி verify பண்ணுவோம்.",
 "இதுதான் Reverse Engineering!",
]
voice = sys.argv[1]; rates = sys.argv[2].split(',')
async def main():
    for i, (t, r) in enumerate(zip(LINES, rates), 1):
        await edge_tts.Communicate(t, voice, rate=r).save(f"audio/{voice}_{i}.mp3")
asyncio.run(main())
