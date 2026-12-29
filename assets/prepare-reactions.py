import base64
import io
import json
import sys
import wave
import zipfile
from pathlib import Path

import numpy as np


TAKES = {
    'meera': {'happy': (.66, 2.18), 'sad': (.32, 2.42), 'amazed': (.46, 2.40)},
    'lata': {'happy': (.42, 2.89), 'sad': (.37, 1.96), 'amazed': (.48, 1.88)},
    'arjun': {'happy': (.67, 1.97), 'sad': (.59, 2.05), 'amazed': (.54, 2.13)},
    'raman': {'happy': (.56, 2.36), 'sad': (.16, 3.40), 'amazed': (.19, 2.16)},
}
RATE = 48000


def prepare(source, start, end):
    with wave.open(io.BytesIO(source)) as recording:
        if (recording.getnchannels(), recording.getsampwidth(), recording.getframerate()) != (1, 2, RATE):
            raise ValueError('Expected the studio export: mono, 16-bit PCM, 48 kHz')
        recording.setpos(round(start * RATE))
        samples = recording.readframes(round((end - start) * RATE))
    signal = np.frombuffer(samples, dtype='<i2').astype(float) / 32768
    if len(signal) != round((end - start) * RATE):
        raise ValueError('Take too short for its edit points')

    frequencies = np.fft.rfftfreq(len(signal), 1 / RATE)
    band = np.interp(frequencies, [0, 45, 98, 10100, 11700, RATE / 2], [0, 0, 1, 1, 0, 0])
    clip = np.fft.irfft(np.fft.rfft(signal) * band)[::2].copy()
    power = np.mean(clip.reshape(-1, RATE // 200) ** 2, axis=1)
    active = power[power > power.max() * .003]
    if not active.size:
        raise ValueError('Silent recording')
    clip *= .125 / np.sqrt(active.mean())
    peaks = np.abs(clip) > .70
    clip[peaks] = np.sign(clip[peaks]) * (.70 + .19 * np.tanh((np.abs(clip[peaks]) - .70) / .19))
    clip[:240] *= np.linspace(0, 1, 240)
    clip[-1200:] *= np.linspace(1, 0, 1200)
    return base64.b64encode(np.rint(clip * 32767).astype('<i2')).decode('ascii')


def build(archive):
    pack = {'sampleRate': RATE // 2}
    with zipfile.ZipFile(archive) as studio:
        clips = json.loads(studio.read('manifest.json'))['clips']
        for name, moods in TAKES.items():
            pack[name] = {}
            for mood, bounds in moods.items():
                label = 'mad' if mood == 'sad' else mood
                matches = [item for item in clips if item['voice'] == name and item['mood'] == label]
                if len(matches) != 1:
                    raise ValueError(f'Expected exactly one {name} / {label} take')
                pack[name][mood] = prepare(studio.read(matches[0]['path']), *bounds)
    output = Path(__file__).resolve().parent.parent / 'js' / 'reactions.js'
    output.write_text('const reactions = ' + json.dumps(pack, indent=2) + ';\n', encoding='utf-8')


if __name__ == '__main__':
    build(sys.argv[1])
