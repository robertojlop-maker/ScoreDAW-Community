# Piano Lab — credits and licences

The engine code (presets.js, sampler.js, engine.js, app.js) is part of ScoreDAW.

## Recordings (samples/ and packs/)
| File | Instrument | Author | Licence | Source |
|---|---|---|---|---|
| salamander | Yamaha C5 grand piano — Salamander Grand Piano V3 (subset: 4 of 16 velocity layers, shortened) | Alexander Holm | CC BY 3.0 | https://github.com/sfzinstruments/SalamanderGrandPiano |
| rhodes | 1977 Rhodes Mark I Stage 73 — jRhodes3d (mono, no crossfade) | Jeff Learman | **[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)** (non-commercial) | https://github.com/sfzinstruments/jlearman.jRhodes3d |
| wurlitzer | Wurlitzer EP200 | Greg Sullivan (sullivang.net), SFZ mapping by kinwie | CC BY 3.0 | https://github.com/sfzinstruments/GregSullivan.E-Pianos |

The recordings were converted to OGG Vorbis (shortened, faded) by `convert_piano.py`.

⚠ The Rhodes recordings are **non-commercial** (CC BY-NC-SA 4.0): fine for a free, open project on
GitHub with this credit, but not for selling ScoreDAW. If the project ever becomes commercial,
remove `samples/rhodes.*` and `packs/samples__rhodes.*` (the Rhodes then plays the tine model).

## Demo music
J. S. Bach — Prelude in C major, BWV 846 (1722): public domain. All other demo phrases are original.

## Concert grand recordings in samples/concert

Yamaha C5, [Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano/tree/3382bf9496bba2486f5ab0de55a264d1dfc38404)
by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
The upstream license text is in samples/concert/LICENSE.txt. The concert player uses the natural tuning,
16 dynamic layers, 88 key noises, two sets of string releases and four pedal recordings.
ScoreDAW trims silence and late sounds, applies gain and end fades, and stores overlapping
stereo Ogg Vorbis attacks and sustained sounds separately. The samples are not pitch-corrected.
Rebuild with Python, numpy and soundfile using
`python scripts/build_grand.py SalamanderGrandPiano.zip web/tools/piano-lab/samples/concert`.
