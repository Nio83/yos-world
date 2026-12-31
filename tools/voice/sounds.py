"""Makes sounds/*.mp3: the calculator's heaving noises (Kokoro, then gargled) and his computer voice.

python tools/voice/sounds.py MODEL.onnx VOICES.bin
"""
import os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sounds')
HEAVES = [('heave-1', 'am_puck', 'hˈʌːːɹk!'), ('heave-2', 'am_puck', 'blˈɛːːːɡh!'), ('heave-3', 'am_puck', 'blˈɑːːːɹɡh!')]
ROBOT = [('tummy', "Yo! Please don't play again. My tummy hurts.")]
# What he moans before he heaves. The game's list is SICK in js/calc.js: name, words, seconds.
MOANS = [('oh-no', 'Oh no, oh no.'), ('oh-boy', 'Oh boy, here we go again.'), ('gee-golly', 'Oh gee. Oh golly.'), ('not-again', 'Oh, not again.'), ('why-me', 'Why me?'), ('uh-oh', "Uh oh, something's coming up!"), ('here-it-comes', 'Here it comes!'), ('not-so-good', "I don't feel so good."), ('too-much-math', 'Too much math!'),
         ('stand-back', 'Everybody, stand back!'), ('mommy', 'I want my mommy!'), ('compute', 'This does not compute!'), ('rumble', 'My tummy is rumbling!'), ('green', 'Am I turning green?'),
         ('buttons', 'Uh oh. My buttons feel funny.'), ('numbers', 'Oh no. I think I ate too many numbers.'), ('bucket', 'Does anyone have a bucket? A big one?'), ('flip-flops', 'My batteries are doing flip flops.'),
         ('googly', 'Great googly moogly, here it comes!'), ('last-seven', "I knew I shouldn't have had that last seven."), ('overload', 'Error, error, tummy overload!'), ('decimal', 'Hold my decimal point.'), ('pickles', 'Oh sweet pickles, not the coins again.'), ('mama', 'Mama calculator warned me about this.')]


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


def robot(K, name, text):
    """A real voice with an even computer buzz on top. An all-computer voice (eSpeak) was too hard to understand."""
    a, r = K.create(text, voice='am_fenrir', speed=.6 if len(text) < 18 else .74, lang='en-us'); a = trim(a); a = a / np.abs(a).max()
    n, hop = 1024, r // 105; w = np.hanning(n); p = np.concatenate([np.zeros(n // 2), a, np.zeros(n)]); o = np.zeros(len(p) + n)
    for i in range(0, len(p) - n, hop): o[i:i + n] += np.fft.fftshift(np.fft.irfft(np.abs(np.fft.rfft(p[i:i + n] * w)))) * w
    o = o[n // 2:n // 2 + len(a)]; a = .4 * a + .6 * o / np.abs(o).max(); t = np.arange(len(a)) / r
    save(name, a * (.92 + .08 * np.sin(2 * np.pi * 6 * t)), r, 'acompressor=threshold=.1:ratio=4:attack=5:release=80:makeup=3,alimiter=limit=.9')


if __name__ == '__main__':
    K = Kokoro(sys.argv[1], sys.argv[2])
    for h in HEAVES: heave(K, *h)
    for x in ROBOT: robot(K, *x)
    for x in MOANS: robot(K, *x)
