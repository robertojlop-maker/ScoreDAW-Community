"""Analyze local classical Guitar Pro scores, including files inside ZIP archives."""
import collections
import io
import json
import pathlib
import statistics
import sys
import zipfile

import guitarpro

GP = {'.gp3', '.gp4', '.gp5'}
INTERVALS = (0, 2, 4, 5, 7, 9, 11)
QUALITY = {'major': {0, 4, 7}, 'minor': {0, 3, 7}, 'dominant7': {0, 4, 7, 10}, 'diminished': {0, 3, 6}}


def instrument(track):
    if track.isPercussionTrack:
        return None
    name = track.name.lower()
    program = track.channel.instrument
    if 'violin' in name or program == 40:
        return 'violin'
    if 'viola' in name or program == 41:
        return 'viola'
    if 'piano' in name or program in range(6):
        return 'piano'
    if program in range(24, 32) or 'guitar' in name:
        return 'guitar'
    return f'program-{program}'


def chords(notes_by_pc):
    scores = []
    for root in range(12):
        for quality, intervals in QUALITY.items():
            pcs = {(root + i) % 12 for i in intervals}
            if len(pcs & notes_by_pc.keys()) < 3:
                continue
            scores.append((sum(notes_by_pc[p] for p in pcs) - .25 * sum(notes_by_pc[p] for p in notes_by_pc.keys() - pcs) - .1 * len(pcs), root, quality))
    return max(scores)[1:] if scores else None


def analyze(score):
    headers = score.measureHeaders
    bars = collections.defaultdict(collections.Counter)
    parts = []
    active = [set() for _ in headers]
    for track in score.tracks:
        role = instrument(track)
        if role is None or track.channel.instrument in range(32, 40):
            continue
        pitches, leaps = collections.Counter(), collections.Counter()
        textures, techniques, motion = (collections.Counter() for _ in range(3))
        bar_notes = []
        previous = None
        for b, measure in enumerate(track.measures):
            beats = collections.defaultdict(list)
            for voice in measure.voices:
                for beat in voice.beats:
                    for note in beat.notes:
                        midi = note.realValue
                        if not 0 <= midi <= 127:
                            continue
                        beats[beat.start].append(midi)
                        pitches[midi] += 1
                        bars[b].update({midi % 12: min(960, beat.duration.time)})
                        for effect in ('bend', 'slide', 'vibrato', 'hammer', 'trill', 'staccato', 'palmMute', 'harmonic'):
                            if getattr(note.effect, effect, None):
                                techniques[effect] += 1
            count = sum(map(len, beats.values()))
            bar_notes.append(count)
            if count:
                active[b].add(role)
            for _, group in sorted(beats.items()):
                textures['chord' if len(set(group)) > 1 else 'single'] += 1
                top = max(group)
                if previous is not None:
                    leaps[top - previous] += 1
                previous = top
            ordered = [g[0] for _, g in sorted(beats.items()) if len(g) == 1]
            if len(ordered) >= 4:
                for i in range(len(ordered) - 3):
                    iv = [(ordered[i+j+1] - ordered[i+j]) % 12 for j in range(3)]
                    if all(x in (3, 4, 5, 7, 8, 9) for x in iv):
                        motion['brokenChordCandidates'] += 1
                    if all(x in (1, 2, 10, 11) for x in iv):
                        motion['stepwiseCandidates'] += 1
        if pitches:
            parts.append(dict(name=track.name, instrument=role, program=track.channel.instrument, range=[min(pitches), max(pitches)],
                              tuning=[s.value for s in track.strings], notes=sum(pitches.values()),
                              barNotes=bar_notes, texture=textures, effects=techniques, motion=motion, intervals=leaps))
    harmony = [chords(bars[b]) for b in range(len(headers))]
    markers = [[i, h.marker.title] for i, h in enumerate(headers) if h.marker]
    return dict(title=score.title, artist=score.artist, tempo=score.tempo, bars=len(headers),
                meters=collections.Counter(f'{h.timeSignature.numerator}/{h.timeSignature.denominator.value}' for h in headers),
                sections=markers, repeats=sum(bool(h.isRepeatOpen or h.repeatClose > 0) for h in headers),
                tracks=parts, harmony=harmony,
                combinedBars=sum(len(a) > 1 for a in active),
                exchanges=sum(bool(a and b and a.isdisjoint(b)) for a, b in zip(active, active[1:])))


def main(root, target):
    rows, errors, skipped = [], [], []
    def record(relative, source):
        try:
            rows.append(dict(file=relative, **analyze(guitarpro.parse(source))))
        except Exception as exc:
            errors.append([relative, str(exc)])
    for p in sorted(root.rglob('*')):
        if not p.is_file():
            continue
        relative = p.relative_to(root).as_posix()
        if p.suffix.lower() in GP:
            record(relative, str(p))
        elif p.suffix.lower() == '.zip':
            try:
                with zipfile.ZipFile(p) as archive:
                    for member in archive.infolist():
                        if member.is_dir():
                            continue
                        label = relative + '!' + member.filename
                        if pathlib.Path(member.filename).suffix.lower() in GP:
                            record(label, io.BytesIO(archive.read(member)))
                        else:
                            skipped.append(label)
            except Exception as exc:
                errors.append([relative, str(exc)])
    summary = {}
    for composer in ('Bach', 'Vivaldi', 'Mozart', 'Beethoven', 'Chopin'):
        scores = [r for r in rows if composer.lower() in r['file'].split('/')[0].lower()]
        if not scores:
            continue
        tracks = [t for r in scores for t in r['tracks']]
        meters = collections.Counter()
        for r in scores:
            meters.update(r['meters'])
        summary[composer] = dict(scores=len(scores), tempoMedian=statistics.median(r['tempo'] for r in scores),
                                 instruments=collections.Counter(t['instrument'] for t in tracks), meters=meters,
                                 overlap=sum(r['combinedBars'] for r in scores), exchanges=sum(r['exchanges'] for r in scores),
                                 medianNotesPerBar=round(statistics.median(sum(t['barNotes']) / len(t['barNotes']) for t in tracks), 2) if tracks else 0)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(dict(method='Guitar Pro transcriptions and reductions. Pitch-class harmony and broken chords are estimates.', summary=summary, scores=rows, errors=errors, skipped=skipped), ensure_ascii=False), encoding='utf-8')
    print(json.dumps(dict(scores=len(rows), errors=len(errors), skipped=len(skipped), composers=summary), ensure_ascii=True))


if __name__ == '__main__':
    main(*(pathlib.Path(s) for s in sys.argv[1:]))

