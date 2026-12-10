
Quattro Formaggi

Overview

Quattro Formaggi is a string quartet reimagined as a synthesizer: a web-based instrument that combines a browser interface with a SuperCollider synthesis engine.

Its four voices (Violin I, Violin II, Viola and Cello) are not recordings or samples. Each one is built from a physical model of a bow on a string (DWGBowed), with added body resonance, bow noise, vibrato and reverb. The aim is not to imitate an acoustic quartet, but to turn its four voices into an expressive instrument with its own sound, somewhere between strings and synth.

It is played by feel rather than by technical settings. One gesture on the Mood Pad makes the sound brighter or darker, softer or more aggressive, so anyone can shape it without knowing synthesis. Full control of every parameter is still there for those who want it.

⸻

Video

Watch the tutorial on YouTube: https://youtu.be/HCvazd2YH_s

[![Quattro Formaggi tutorial](https://img.youtube.com/vi/HCvazd2YH_s/maxresdefault.jpg)](https://youtu.be/HCvazd2YH_s)

⸻

Features

* Four instruments: Violin I, Violin II, Viola and Cello, each with its own preset and colour theme
* Mood Pad: a three-dimensional control space (Bright ↔ Dark, Soft ↔ Aggressive, and Space) that drives 13 synthesis parameters at once
* Controls panel: Brightness, Intensity, Space and Velocity as knobs, plus octave and Randomize
* Under the hood: every synth parameter of each instrument, editable and saved in the browser
* Looper with quantize: record a phrase, loop it seamlessly and snap it to a clean rhythm
* Random patch generator: a new instrument, sound, octave and velocity in one press
* Play with the computer keyboard, the 88-key piano roll or a MIDI keyboard
* Engine status light: green when SuperCollider is ready

⸻

Running

See HOW_TO_RUN.txt for step-by-step instructions. In short:

* npm install (first time only)
* node server.js
* Open http://localhost:3000
* Run string_engine.scd in SuperCollider (Cmd + A, then Cmd + Enter)

The server, the browser page and SuperCollider can be started in any order. A MIDI keyboard needs a browser with Web MIDI (Chrome, Edge or Firefox).

⸻

Controls

| Action | Control |
| --- | --- |
| Play Notes | Computer Keyboard: A S D F G H J K L ; ' (white keys, C4 to F5) and W E T Y U O P (black keys) |
| Play Notes | Piano Roll or MIDI Keyboard |
| Shape Sound | Drag the Mood Pad, or turn Brightness and Intensity in the Controls panel |
| Latch the Pad | Right-click the Mood Pad (right-click again, left-click or Esc to release) |
| Change Reverb | Mouse Wheel over the Mood Pad, Up / Down Arrow, or the Space knob |
| Change Instrument | Left / Right Arrow, or the instrument selector in the top bar |
| Change Octave | Z / X |
| Note Strength | + / − keys, or the Velocity knob |
| Randomize Patch | Space, Double Click the Mood Pad, or the Randomize button |
| Loop a Phrase | Enter (ready) → play → Enter (loops) → Enter (stops) |
| Quantize the Loop | Q while looping (again to undo); choose 1/2 to 1/32 or triplets next to the Quantize button |
| Humanize the Loop | Shift + H while looping (again to undo) |
| Open / Close Under the hood | Tab |
| Edit a Parameter | Drag its knob up / down (Shift for fine control); double-click to reset |
| Reset an Instrument | Reset button below the Under the hood button |
| Show / Hide Keyboard | Piano roll button under the pad |

⸻

Looper

Press Enter, then play a phrase: recording starts on the first note. Press Enter again on the beat where the phrase would begin again, and it loops straight away without a gap. Press Enter a third time to stop.

While it loops, everything can be changed live: the Mood Pad, the knobs, Under the hood, even the instrument. You can keep playing on top of it. Press Q to quantize, and pick the grid next to the Quantize button: 1/2, 1/4, 1/8, 1/16 or 1/32, each also as a triplet (T). The tempo is detected from the loop's length, treating it as whole bars of 4/4 between 70 and 140 BPM. Press Shift + H, or the Humanize button, to loosen the loop slightly: each note moves by up to 12 ms and its velocity changes by up to 10%. Press either again to undo.

⸻

How It Works

Browser Interface (HTML/CSS/JavaScript) → Node.js Server (Socket.IO) → OSC → SuperCollider Synthesis Engine → Audio Output

All input (computer keyboard, piano roll and MIDI) is handled in the browser and sent through the Node.js server to SuperCollider as OSC messages: /playNote and /stopNote for notes, /control for the Mood Pad, reverb and master volume, and /preset for edits made Under the hood. The server checks every 2 seconds that SuperCollider is answering, which drives the status light, and the browser resends all its settings whenever the engine (re)connects.

⸻

Sound Design

Each voice is a DWGBowed physical string model with bow noise, body resonance, vibrato, filtering, saturation and stereo spread, followed by a shared reverb. Each instrument has its own preset to suit its role in the quartet: the violins brighter and lighter, the cello darker and heavier.

The Mood Pad scales each instrument's preset rather than replacing it. With the dot in the centre, every instrument plays exactly its own preset. Together with Space, it drives 13 synthesis parameters:

* Intensity (Soft ↔ Aggressive): bow pressure, bow speed, bow noise, saturation and vibrato depth
* Brightness (Bright ↔ Dark): low-pass cutoff, bow noise colour, stereo spread, amplitude and velocity
* Space: reverb mix, size and damping

Because the pad works relative to each preset, the cello stays darker and heavier than the violins at every position. Notes that are already playing follow the pad as it moves.

The default presets live in params.js, together with the range of every parameter, and are mirrored in string_engine.scd. If you change a default, change it in both files.

⸻

Future Improvements

* Motion control using a webcam or phone gyroscope
* Named Presets (saving, loading and sharing several versions of an instrument)
* Session Recording
* Additional String Models

⸻

MAHDI TAJOBY 
POLITECNICO DI MILANO - ACTAM 2025
