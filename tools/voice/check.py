"""Listens to every clip with a speech recognizer and lists the ones that sound different from their text.

pip install sherpa-onnx rapidfuzz numpy; get sherpa-onnx-whisper-base.en from github.com/k2-fsa/sherpa-onnx/releases (asr-models).
python tools/voice/check.py WHISPER_FOLDER
"""
import json, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
from rapidfuzz.distance import Levenshtein as L

W, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
PART, PARTS = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1)
NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split()
plain = lambda s: re.sub(r'[^a-z0-9]', '', re.sub(r'\b(%s)\b' % '|'.join(NUM), lambda m: str(NUM.index(m[0])), s.lower().replace('×', ' times ')))


def start():
    global R
    import sherpa_onnx
    R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f'{W}/base.en-encoder.int8.onnx', decoder=f'{W}/base.en-decoder.int8.onnx', tokens=f'{W}/base.en-tokens.txt', num_threads=1)


def hear(row):
    text, pack, at, size = row
    data = open(f'{ROOT}/voice/{pack}.mp3', 'rb').read()[at:at + size]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], input=data, capture_output=True).stdout
    a, best = np.frombuffer(raw, np.float32), (9e9, '')
    for before, after in ((.3, .5), (.8, 1.2), (.1, 2.5), (1.5, .3)):  # the recognizer stumbles on short clips, so give it a few tries
        s = R.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(int(before * 16000), np.float32), a, np.zeros(int(after * 16000), np.float32)])); R.decode_stream(s)
        got = s.result.text.strip(); best = min(best, (L.distance(plain(text), plain(got)), got))
        if best[0] <= max(1, len(plain(text)) * .15): break
    return pack, text, best[1], len(a) / 16000


if __name__ == '__main__':
    words, rows = {k: s for g in json.load(open(f'{ROOT}/voice/script.json')).values() for k, s in g}, []
    for pack, L_ in json.load(open(f'{ROOT}/voice/lines.json')).items():
        at = 0
        for k, n in L_: rows.append((words[k], pack, at, n)); at += n
    secs = bad = 0
    with Pool(os.cpu_count(), start) as p:
        for pack, text, got, s in p.imap(hear, rows[PART::PARTS], 4):
            secs += s; a, b = plain(text), plain(got); d = L.distance(a, b)
            if d > max(1, len(a) * .15): bad += 1; print(f'{pack} | {text} | {got} | {s:.1f}s', flush=True)
    print(len(rows[PART::PARTS]), 'clips,', round(secs / 60, 1), 'minutes,', bad, 'to look at')
