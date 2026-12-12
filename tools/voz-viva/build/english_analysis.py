"""Shared Voz Viva pitch analysis for offline diction preparation."""
from base64 import b64encode
from math import gcd
import numpy as np
from scipy import signal,ndimage
RATE=32000
ANALYSIS_RATE=12000
HOP=120
def resample(samples, source_rate, target_rate):
    divisor = gcd(source_rate, target_rate)
    return signal.resample_poly(samples, target_rate // divisor, source_rate // divisor)

def pitch_tracks(samples):
    x = resample(samples, RATE, ANALYSIS_RATE)
    frame_size = 600
    padded = np.pad(x, (frame_size // 2,) * 2)
    frames = np.lib.stride_tricks.sliding_window_view(padded, frame_size)[::HOP]
    centered = frames - frames.mean(axis=1, keepdims=True)
    cumulative = np.pad(np.cumsum(centered ** 2, axis=1), ((0, 0), (1, 0)))
    spectrum = np.fft.rfft(centered, n=2048, axis=1)
    acf = np.fft.irfft(np.abs(spectrum) ** 2, axis=1)
    lags = np.arange(1, 190)
    squared = cumulative[:, [frame_size]] - cumulative[:, lags] + cumulative[:, frame_size - lags]
    diff = np.maximum(0, (squared - 2 * acf[:, lags]) / (frame_size - lags))
    normalized = diff * lags / np.maximum(1e-12, np.cumsum(diff, axis=1))
    rms = np.sqrt(np.mean(frames ** 2, axis=1))
    pitch = np.zeros(len(frames))
    min_rms = max(.0004, np.percentile(rms, 95) * .055)

    for index, row in enumerate(normalized):
        if rms[index] < min_rms:
            continue
        options = np.where((row[12:-1] < row[11:-2]) & (row[12:-1] <= row[13:]))[0] + 12
        if not options.size:
            continue
        reliable = options[row[options] < .19]
        choice = reliable[0] if reliable.size else options[np.argmin(row[options])]
        if row[choice] > .39:
            continue
        left, middle, right = row[choice - 1:choice + 2]
        shift = .5 * (left - right) / max(1e-10, left + right - 2 * middle)
        pitch[index] = ANALYSIS_RATE / (choice + 1 + shift)
    times = np.arange(len(pitch)) * HOP / ANALYSIS_RATE
    return times, pitch, rms

def midi_of(hz):
    return 69 + 12 * np.log2(np.maximum(hz, .001) / 440)

def hz_of(midi):
    return 440 * 2 ** ((midi - 69) / 12)

def span_ranges(mask):
    switches = np.diff(np.pad(mask.astype(np.int8), (1, 1)))
    return list(zip(np.where(switches == 1)[0], np.where(switches == -1)[0]))

def pitch_marks(audio, times, pitch, start, root):
    native_hz = hz_of(root)
    # Stronger waveform peaks provide stable phase references across adjacent grains.
    top = min(2100, native_hz * 3.5)
    base = signal.sosfiltfilt(signal.butter(2, [max(41, native_hz * .55), top],
                                           btype="bandpass", fs=RATE, output="sos"), audio)
    if np.percentile(base, 99) < abs(np.percentile(base, 1)):
        base = -base
    frames = np.arange(0, len(audio) / RATE + .012, .010)
    measured = np.interp(frames + start, times, pitch)
    valid = (measured > native_hz * .66) & (measured < native_hz * 1.55)
    fraction = np.mean(valid)
    smoothed = np.full(len(frames), native_hz)
    if valid.any():
        smoothed = np.interp(frames, frames[valid], measured[valid])
        smoothed = ndimage.median_filter(smoothed, size=5)
    periods = RATE / smoothed

    def period_at(position):
        return periods[min(len(periods) - 1, max(0, round(position * 100 / RATE)))]

    center = len(audio) // 2
    half = int(period_at(center) * .65)
    first = max(0, center - half)
    anchor = first + int(np.argmax(base[first:min(len(base), center + half + 1)]))

    def marks_from(anchor, direction):
        marks = []
        mark = anchor
        while True:
            period = period_at(mark)
            predicted = mark + direction * period
            if predicted < period * .4 or predicted >= len(base) - period * .4:
                return marks
            lo = max(0, round(predicted - .18 * period))
            hi = min(len(base), round(predicted + .18 * period) + 1)
            mark = lo + int(np.argmax(base[lo:hi]))
            marks.append(mark)

    marks = np.array([*reversed(marks_from(anchor, -1)), anchor, *marks_from(anchor, 1)], dtype=np.int32)
    intervals = np.diff(marks).astype("<u2")
    return int(marks[0]), b64encode(intervals.tobytes()).decode("ascii"), round(float(fraction), 2)
