"""Records the reels with Kokoro, an open (Apache 2.0) voice. Usage: python tools/voice.py todo.json SHARD SHARDS -> out/*.mp3 and out/times-SHARD.json"""
import json, os, re, subprocess, sys, warnings
import numpy as np
warnings.filterwarnings("ignore")
from kokoro import KPipeline
RATE = 24000
todo = json.load(open(sys.argv[1])); shard, shards = int(sys.argv[2]), int(sys.argv[3])
mine = todo[shard::shards]; os.makedirs("out", exist_ok=True)
EN = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M"); HI = None
# Indian words and names, said the way they are said here.
SOUND = {"lakh": "lˈɑk", "lakhs": "lˈɑks", "Naval": "nəvˈɑl", "Gita": "ɡˈitɑ", "Kabir": "kəbˈiɹ", "Tulsidas": "tˌʊlsidˈɑs", "Ramana": "ɹˈʌmənə", "Maharshi": "məhˈɑɹʃi",
         "Maharaj": "mˌʌhəɹˈɑʤ", "Nisargadatta": "nɪsˌɑɹɡədˈʌtə", "Osho": "ˈOʃO", "Goenka": "ɡOˈɛŋkə", "Ambani": "ʌmbˈɑni", "Upanishad": "ʊpˈʌnɪʃˌʌd", "Satsang": "sˈʌtsˌʌŋ"}
WORD = re.compile(r"\b(" + "|".join(sorted(SOUND, key=len, reverse=True)) + r")\b")
def speak(text, lang):
    global HI
    if lang == "hi-IN":
        HI = HI or KPipeline(lang_code="h", repo_id="hexgrad/Kokoro-82M")
        parts = [r.audio for r in HI(text, voice="hf_alpha", speed=0.85)]
    elif lang == "en-IN":
        parts = [r.audio for r in EN(WORD.sub(lambda m: f"[{m[1]}](/{SOUND[m[1]]}/)", text), voice="af_heart", speed=0.94)]
    else:
        return None  # no voice for this script: the English below it is read
    a = np.concatenate([np.asarray(p, dtype=np.float32) for p in parts if p is not None]) if parts else np.zeros(0, np.float32)
    loud = np.flatnonzero(np.abs(a) > 0.006)
    return a[max(0, loud[0] - 900): loud[-1] + 1800] if len(loud) else np.zeros(0, np.float32)
times = {}
for n, (key, lines) in enumerate(mine):
    try:
        out, at, last = [np.zeros(int(.15 * RATE), np.float32)], [], None; pos = len(out[0])
        for role, text, lang in lines:
            a = speak(text, lang)
            if a is None: at.append(round(pos / RATE, 2)); continue
            if last: g = np.zeros(int({"lead": .75, "take": .3}.get(role, .3 if role == last else .55) * RATE), np.float32); out.append(g); pos += len(g)
            at.append(round(pos / RATE, 2)); out.append(a); pos += len(a); last = role
        out.append(np.zeros(int(.4 * RATE), np.float32)); pcm = np.concatenate(out)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-af", "volume=1.5dB,alimiter=limit=0.95", "-c:a", "libmp3lame", "-b:a", "40k", f"out/{key}.mp3"], input=pcm.tobytes(), check=True)
        times[key] = at
        print(n + 1, "/", len(mine), key, round(len(pcm) / RATE, 1), "s", flush=True)
    except Exception as e: print("skip", key, repr(e)[:200], flush=True)
json.dump(times, open(f"out/times-{shard}.json", "w"))
if mine and not times: sys.exit("nothing was recorded")
