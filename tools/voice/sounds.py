"""Makes sounds/*.mp3: the calculator's heaving noises (Kokoro, then gargled) and his computer voice (eSpeak NG, which comes with kokoro-onnx).

python tools/voice/sounds.py MODEL.onnx VOICES.bin
"""
import ctypes, os, re, subprocess, sys
import numpy as np, soundfile as sf
import espeakng_loader
from kokoro_onnx import Kokoro

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sounds')
HEAVES = [('heave-1', 'am_puck', 'hˈʌːːɹk!'), ('heave-2', 'am_puck', 'blˈɛːːːɡh!'), ('heave-3', 'am_puck', 'blˈɑːːːɹɡh!')]
ROBOT = [('tummy', "Yo! Please don't play again. My tummy, hurts.")]
# What he moans before he heaves. The game's list is SICK in js/calc.js: name, words, seconds.
MOANS = [('oh-no', 'Oh, no.'), ('oh-boy', 'Oh, boy.'), ('gee-golly', 'Oh, gee golly.'), ('not-again', 'Oh, not again.'), ('why-me', 'Why, me?'), ('uh-oh', 'Uh oh!'), ('here-it-comes', 'Here it comes!'), ('not-so-good', "I don't feel so good."), ('too-much-math', 'Too much math!'),
         ('stand-back', 'Everybody, stand back!'), ('mommy', 'I want my mommy!'), ('compute', 'This does not compute!'), ('rumble', 'My tummy is rumbling!'), ('green', 'Am I turning green?'),
         ('buttons', 'Uh oh. My buttons, feel funny.'), ('numbers', 'Oh no. I think I ate too many numbers.'), ('bucket', 'Does anyone have a bucket? A big one?'), ('flip-flops', 'My batteries are doing flip flops.'),
         ('googly', 'Great googly moogly, here it comes!'), ('last-seven', "I knew I shouldn't have had that last seven."), ('overload', 'Error, error, tummy overload!'), ('decimal', 'Hold my decimal point.'), ('pickles', 'Oh sweet pickles, not the coins again.'), ('mama', 'Mama calculator warned me about this.')]

# What he shouts when Yo is right: silly-1.mp3 and so on, in the order of the game's list, SILLY in js/calc.js.
SILLY = re.findall(r"'([^']+)'", re.search(r"const SILLY = \[(.*?)\];", open(os.path.join(OUT, '../js/calc.js'), encoding='utf8').read())[1])


def save(name, a, rate, extra='anull'):
    a = a / np.abs(a).max() * .9; os.makedirs(OUT, exist_ok=True); w = f'{OUT}/{name}.wav'; sf.write(w, a, rate)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', extra, '-ac', '1', '-ar', '24000', '-b:a', '56k', '-map_metadata', '-1', f'{OUT}/{name}.mp3'], check=True); os.remove(w); print(name, round(len(a) / rate, 2), 's')


def trim(a):
    m = np.abs(a) > .03 * np.abs(a).max(); return a[np.argmax(m):len(a) - np.argmax(m[::-1])]


def heave(K, name, voice, ph):
    a, r = K.create(ph, voice=voice, speed=.75, lang='en-us', is_phonemes=True); a = trim(a); t = np.arange(len(a)) / r
    a = a * (1 - .55 * (.5 + .5 * np.sin(2 * np.pi * (24 + 6 * np.sin(5 * t)) * t)))  # the gargle
    n = np.random.default_rng(3).normal(0, 1, len(a)); env = np.convolve(np.abs(a), np.ones(600) / 600, 'same'); a = np.tanh(2.2 * (a / np.abs(a).max() + .35 * n * env / np.abs(a).max()))
    g = int(.16 * r); gasp = np.random.default_rng(4).normal(0, 1, g) * np.linspace(0, 1, g) ** 2 * .22; k = np.linspace(0, 1, 400); a[:400] *= k; a[-2400:] *= np.linspace(1, 0, 2400)
    save(name, np.concatenate([gasp, a]), r, 'highpass=f=220,equalizer=f=900:t=q:w=1:g=5')


def robot(name, text, sad=False, glad=False):
    L = ctypes.CDLL(espeakng_loader.get_library_path()); rate = L.espeak_Initialize(2, 0, espeakng_loader.get_data_path().encode(), 0); parts = []
    CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)
    cb = CB(lambda w, n, e: (parts.append(np.ctypeslib.as_array(w, (n,)).copy()) if w and n else None, 0)[1]); L.espeak_SetSynthCallback(cb); L.espeak_SetVoiceByName(b'en-us')
    for k, v in ((1, 100 if sad else 112 if glad else 125), (3, 56 if sad else 60 if glad else 45), (4, 70 if sad else 75 if glad else 0), (2, 100)): L.espeak_SetParameter(k, v, 0)  # speed, pitch, ups and downs, volume
    b = text.encode(); L.espeak_Synth(b, len(b) + 1, 0, 1, 0, 1, None, None); L.espeak_Synchronize(); a = trim(np.concatenate(parts).astype(float) / 32768); t = np.arange(len(a)) / rate
    if sad:  # a shaky voice that sinks at the end
        n = int(len(a) * 1.05); speed = (1 + .028 * np.sin(2 * np.pi * 6.5 * np.arange(n) / rate)) * np.linspace(1.04, .9, n); a = np.interp(np.cumsum(speed), np.arange(len(a)), a, right=0); a = trim(a); t = np.arange(len(a)) / rate; a = a * (.88 + .12 * np.sin(2 * np.pi * 6.5 * t + 1))
    a = a * (.88 + .12 * np.sin(2 * np.pi * 50 * t)); save(name, a, rate, 'highpass=f=180,acompressor=threshold=.05:ratio=6:attack=3:release=60:makeup=6,alimiter=limit=.9')


if __name__ == '__main__':
    K = Kokoro(sys.argv[1], sys.argv[2])
    for h in HEAVES: heave(K, *h)
    for x in ROBOT: robot(*x)
    for x in MOANS: robot(*x, sad=True)
    for i, t in enumerate(SILLY, 1): robot(f'silly-{i}', t, glad=True)
