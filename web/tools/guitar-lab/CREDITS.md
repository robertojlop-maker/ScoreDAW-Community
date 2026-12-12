# Guitar Lab — credits and licences of the bundled material

Everything in this folder may be published with the project. Libraries with a personal
or non-commercial licence (Pianobook, IDMT, captures from TONE3000) are NOT here: you
download them yourself and the Guitar Rig keeps them in your browser only (IndexedDB).

## Real guitar recordings (samples/)
| File | Instrument | Author | Licence | Source |
|---|---|---|---|---|
| `fsbs-full.*` | Fender Stratocaster-style guitar, bridge pickup, direct input, notes up to 9 s — **default Strat** | FreePats project | CC0 1.0 | https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html |
| `fsbs-di.*` | The same guitar, notes cut at 5 s (light version) | FreePats project | CC0 1.0 | https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html |
| `strat-di.*` | Fender Stratocaster American Deluxe (Tex-Mex pickups), direct input — darker recording | Gestalt LUR | MIT | https://github.com/nyanshell/nyanshell.strat |
| `emily-di.*` | Epiphone (two humbuckers, flatwounds), direct input — **default Les Paul** | Karoryfer Samples (D. Smolken) | CC0 1.0 | https://github.com/sfzinstruments/karoryfer.emilyguitar |
| `bng-green.*` | Gretsch Anniversary hollow body: 4 dynamics, staccato, hammer-ons, releases — **default Hollow Body** | Karoryfer Samples, recorded by Brian Wood (Black And Green Guitars) | CC0 1.0 | https://github.com/studiorack/black-and-green-guitars |
| `bng-black.*` | Höfner Club semi-hollow: normal notes, staccato, releases | Karoryfer Samples, recorded by Brian Wood (Black And Green Guitars) | CC0 1.0 | https://github.com/studiorack/black-and-green-guitars |
| `shiny-full.*` | Archtop jazz guitar, magnetic pickup, 4 takes per note, releases, fret noises | Karoryfer Samples (D. Smolken) | CC0 1.0 | https://github.com/sfzinstruments/karoryfer.shinyguitar |
| `shiny-di.*` | The same archtop, fewer takes (light version) | Karoryfer Samples (D. Smolken) | CC0 1.0 | https://github.com/sfzinstruments/karoryfer.shinyguitar |
| `shiny-mic.*` | The same archtop played acoustically, microphone | Karoryfer Samples (D. Smolken) | CC0 1.0 | https://github.com/sfzinstruments/karoryfer.shinyguitar |
| `fss-steel.*` | Seagull steel-string acoustic, 2 dynamics, microphone — **default Steel Acoustic** | FreePats project, samples by Gary Campion (FlameStudios) | GPL-3.0-or-later with the FreePats sample exception | https://freepats.zenvoid.org/Guitar/steel-acoustic-guitar.html |
| `martin-mic.*` | Martin HD-28 dreadnought, microphone | Jeff Learman | CC0 1.0 | https://github.com/sfzinstruments/Discord-SFZ-GM-Bank |
| `nylon-mic.*` | Yamaha Eterna classical nylon guitar, microphone — **default Nylon** | quartertone (Freesound pack 11573), edited by N. Brosowsky | CC BY 3.0 (attribution required) | https://github.com/nbrosowsky/tonejs-instruments |
| `spanish-mic.*` | Spanish classical guitar, every note, microphone | FreePats project | CC0 1.0 | https://freepats.zenvoid.org/Guitar/acoustic-guitar.html |

The samples were converted to mono OGG Vorbis, trimmed (attack silence, silent tails), faded,
long notes capped, and their level measured (`gain_db`). The sustain pedal / CC conditions of the
SFZ programs were resolved at their default values; staccato, hammer-on and release groups are
kept as articulations (`art`, `trig` in the .json).

## Real amplifiers and cabinets (nam/)
Neural Amp Modeler WebAssembly engine, amp captures (Fender Deluxe Reverb, Roland JC-120, Vox AC10,
Marshall JCM800, Dumble ODS, EVH 5153) and impulse responses (Celestion, Eminence, Mesa cabinets; plate and spring reverbs):
TONE3000 — MIT licence — https://github.com/tone-3000/neural-amp-modeler-wasm (see `nam/LICENSE-NAM-WASM.txt`).
Neural Amp Modeler core by Steven Atkinson — https://github.com/sdatkinson/NeuralAmpModelerCore

## Effects (airwindows.js)
JavaScript ports of the Airwindows plugins Chorus, Ensemble, Vibrato, Tremolo, TapeDelay2, Galactic,
Drive and Density by Chris Johnson — MIT licence — https://github.com/airwindows/airwindows
(Copyright (c) 2018 Chris Johnson. Permission is hereby granted, free of charge, to any person obtaining a
copy of this software … THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND — full text in the repository.)

## Pedalboard ports of Web Audio Plugins (js/pedals.js)
QuadraFuzz, PingPongDelay, StereoFlanger and WahVox (used as an auto-wah) are ports of the plugins of
Michel Buffa's team (Université Côte d'Azur / WASABI project; WahVox by Jordan Sintes, after the Vox V847
analysis by ElectroSmash) — MIT licence, Copyright (c) 2018 micbuffa — https://github.com/micbuffa/WebAudioPlugins

## Libraries you download yourself (never bundled)
| In the menus | What | Licence | Where |
|---|---|---|---|
| Download · Quartertone Yamaha nylon (full) | The complete Yamaha Eterna nylon pack: every fret, 5 dynamics, loops | CC BY 4.0 (free Freesound account) | https://freesound.org/people/quartertone/packs/11573/ |
| Download · MDM Classical (Pianobook) | Classical guitar, SFZ | Pianobook terms (free account) | https://pianobook.co.uk/packs/mdm-classical-guitar-v1-01 |
| Download · MDM Acoustic (Pianobook) | Steel-string acoustic, SFZ | Pianobook terms (free account) | https://www.pianobook.co.uk/packs/mdm-acoustic-guitar-v10-f/ |
| Download · IDMT techniques (Fraunhofer) | IDMT-SMT-GUITAR: single notes with playing techniques | CC BY-NC-ND 4.0 — local use only | https://zenodo.org/records/7544110 |
| NAM · My amp / pedal capture, IR · My cabinet | Captures of real amps / pedals, cabinet IRs | as given by their authors (TONE3000 …) | https://www.tone3000.com |
