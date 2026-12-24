"""Records voice/script.json with Kokoro (open voice model, Apache 2.0) into voice/<group>-<n>.mp3 and voice/lines.json.

pip install kokoro-onnx soundfile; get kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases.
python tools/voice/record.py MODEL.onnx VOICES.bin CLIP_FOLDER
Clips stay in CLIP_FOLDER, so only new or changed lines are recorded again.
"""
import hashlib, json, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np, soundfile as sf

MODEL, VOICES, CLIPS = sys.argv[1:4]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
VOICE, SPEED, RATE, PACK, SHORT = 'af_heart', .92, 24000, 60, 14  # PACK: lines in one file. SHORT: a line this short keeps more room around it, so a soft first or last sound is not cut
# Spelled for the eye in the game, spelled for the ear here.
SAY = {'heeelp!': 'Help!', 'brrr!': 'Burr!', 'waaah!': 'Wah!', 'ahhh!': 'Ah!', 'oooo-weee-ooo!': 'Ooh, wee, ooh!', 'uh huh.': 'Uh-huh.', 'a lg tv': 'an LG TV'}
KEEP = {'TV', 'LG', 'UFO', 'I', 'A'}


def spoken(s):
    s = re.sub(r'[“”"]', '', s).replace('’', "'").replace('…', '...')
    for a, b in SAY.items():
        s = re.sub(re.escape(a), b, s, flags=re.I)
    s = re.sub(r"\b[A-Z]{2,}\b", lambda m: m[0] if m[0] in KEEP else m[0].lower(), s)
    return s[0].upper() + s[1:]


def clip(s):
    return os.path.join(CLIPS, hashlib.sha1(f'{VOICE} {SPEED} {spoken(s)}{" short" if len(s) < SHORT else ""}'.encode()).hexdigest()[:16] + '.mp3')


def start():
    global K
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    o = ort.SessionOptions(); o.intra_op_num_threads = 1
    K = Kokoro.from_session(ort.InferenceSession(MODEL, o, providers=['CPUExecutionProvider']), VOICES)


def record(s):
    a, r = K.create(spoken(s), voice=VOICE, speed=SPEED, lang='en-us')
    loud = np.abs(a) > .012 * max(np.abs(a).max(), .1)
    i, j = np.argmax(loud), len(a) - np.argmax(loud[::-1])
    before, after = (.08, .16) if len(s) < SHORT else (.02, .05)
    a = a[max(0, i - int(before * r)):min(len(a), j + int(after * r))]
    n = int(.008 * r); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    a = a * min(.9 / np.abs(a).max(), .1 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)))  # the same loudness for every line
    f = clip(s); sf.write(f + '.wav', a, r)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-ac', '1', '-ar', str(RATE), '-b:a', '40k', '-map_metadata', '-1', '-f', 'mp3', f + '.part'], check=True)
    os.remove(f + '.wav'); os.replace(f + '.part', f)


if __name__ == '__main__':
    os.makedirs(CLIPS, exist_ok=True)
    script = json.load(open(f'{ROOT}/voice/script.json'))
    todo = list({clip(s): s for g in script.values() for _, s in g if not os.path.exists(clip(s))}.values())
    print(len(todo), 'lines to record', flush=True)
    if todo:
        with Pool(os.cpu_count(), start) as p:
            for n, _ in enumerate(p.imap_unordered(record, todo, 4), 1):
                if n % 200 == 0: print(n, flush=True)
    for f in os.listdir(f'{ROOT}/voice'):
        if f.endswith('.mp3'): os.remove(f'{ROOT}/voice/{f}')
    out, total = {}, 0
    for g, rows in script.items():
        for i in range(0, len(rows), PACK):
            name, data = f'{g}-{i // PACK + 1}', [open(clip(s), 'rb').read() for _, s in rows[i:i + PACK]]
            open(f'{ROOT}/voice/{name}.mp3', 'wb').write(b''.join(data)); total += sum(map(len, data))
            out[name] = [[k, len(d)] for (k, _), d in zip(rows[i:i + PACK], data)]
    json.dump(out, open(f'{ROOT}/voice/lines.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'packs', round(total / 1e6, 1), 'MB')
