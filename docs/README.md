
Quattro Formaggi

Overview

Quattro Formaggi is a string quartet reimagined as a synthesizer: a web-based instrument that combines a browser interface with a SuperCollider synthesis engine.

Its four voices (Violin I, Violin II, Viola and Cello) follow the roles of a string quartet, but they are not recordings or samples of real players. Each one is built from a physical model of a bow on a string (DWGBowed), with added body resonance, bow noise, vibrato and reverb. The aim is not to imitate an acoustic quartet, but to turn the quartet's four voices into an expressive instrument with its own sound, somewhere between strings and synth.

It is played by mood rather than by technical settings: one gesture on the Mood Pad makes the sound brighter or darker, softer or more aggressive, so anyone can shape it without knowing synthesis or how to play a string instrument. Full control of every parameter is still available for those who want it.

The project allows users to perform and shape the sound of four string instruments (Violin I, Violin II, Viola and Cello) through an interactive Mood Pad, piano keyboard, computer keyboard and MIDI controller support.

The browser interface is built with HTML, CSS and JavaScript, while SuperCollider is used as the real-time sound synthesis engine. Communication between the browser and SuperCollider is handled through Node.js and OSC.

⸻

Features

* Four string instruments:
    * Violin I
    * Violin II
    * Viola
    * Cello (selected when the plugin opens)
* Interactive Mood Pad
    * Bright ↔ Dark
    * Soft ↔ Aggressive
    * Shapes each instrument relative to its own preset
* Real-time sound shaping
* Minimal, pad-centred interface, with every synth parameter Under the hood
* Every synth parameter editable per instrument, saved in the browser
* Piano Roll Interface (88 keys, A0–C8)
* Computer Keyboard Performance
* MIDI Keyboard Support (via Web MIDI in the browser, with key highlighting)
* Random Patch Generator
* Velocity control for computer-keyboard and mouse notes
* Looper: record a phrase and loop it seamlessly (Enter)
* Real-time Reverb Control
* Instrument Switching
* Octave Switching
* Engine Status Light
* Browser ↔ SuperCollider Communication using OSC

⸻

Interface

A minimal plugin-style window built around the Mood Pad. It fills the browser window whatever its shape: on a wide screen the pad, top bar and keyboard get wider, and on a tall screen the pad gets taller (the layout never goes below 1280 × 800 units, so knobs never squash together; smaller or narrower windows scale the whole plugin down instead).

In a tall or narrow window (about as tall as it is wide, or taller) the plugin switches to a narrow layout: its minimum width drops to 900 units so it isn't shrunk as much, Under the hood stacks its six panels in one column (Bow, String, Envelope + Vibrato, Tone + Body, Reverb, Output) with full-width rows, and the top bar gets more compact (the engine status shows as its light only). If the panels don't fit, Under the hood scrolls instead of squeezing them. Everything sits in one centred column: a slim top bar, the Mood Pad, and the keyboard. Everything else is tucked into buttons around the pad. Each instrument has its own colour theme.

The everyday controls (Controls) open in a panel to the left of the pad, and an editor with every synth parameter (Under the hood) is kept out of the way on the right until you open it.

* Top bar
    * Instrument selector: click Vln I, Vln II, Viola or Cello, or use the ‹ › arrows (or the Left / Right arrow keys)
    * Engine status light: green when SuperCollider is ready, pulsing amber while waiting for it, red when the Node.js server is offline
* Mood Pad
    * Drag to shape the sound; crosshair lines follow the dot
    * Right-click to latch: the dot then follows the pointer over the pad without holding a button. A glowing ring and a small "Latched" tag show it is on. Moving off the pad leaves the dot where it is. Right-click again, left-click or press Esc to release
    * Controls button: a vertical button just outside the pad's left edge, alongside the Soft label; opens the Controls panel
    * Under the hood button: a vertical button just outside the pad's right edge, alongside the Aggressive label; opens the editor with every parameter
    * Piano roll button, centred under the Dark label: shows or hides the keyboard; when hidden, the pad grows to fill the space. The choice is remembered in the browser
    * The halo around the dot grows with the Space (reverb) amount, and each note sends out a faint ripple
* Controls (its button beside the pad's Soft edge)
    * Opens to the left of the pad and takes its own space: the pad gets narrower instead of being covered
    * Four knobs: Brightness (the pad's Bright ↔ Dark axis), Intensity (Soft ↔ Aggressive), Space (reverb) and Velocity
    * Turning Brightness or Intensity moves the pad's dot, and moving the dot turns them
    * Velocity (1–127, like MIDI; default 100) sets how hard computer-keyboard and mouse notes play. The + and − keys change it smoothly in steps of 8, and Randomize also picks a random velocity between 40 and 127. Brightness still shapes the tone on top of it, and a MIDI keyboard keeps its own velocity. It is remembered in the browser
    * Drag a knob up / down to turn it (hold Shift for fine control), scroll over it, or double-click to reset it (Brightness and Intensity to the centre, Space to 35, Velocity to 100)
    * Octave: the octave played by the computer keyboard, with − / + buttons
    * Randomize button (the dice spins each time you randomize)
    * Close it with the ✕ button, Esc, or the Controls button. Open or closed is remembered in the browser
* Under the hood (its button beside the pad's Aggressive edge, or Tab)
    * Slides up over the Mood Pad; the top bar and the keyboard stay usable, so you can switch instrument and play while editing
    * Every synth parameter of the selected instrument, plus the shared master Volume and Reverb. These set the instrument's starting sound; the Mood Pad then bends it from there
    * Each group is a single line of knobs, and groups sit side by side in three rows: Bow | String, then Envelope + Vibrato | Tone + Body, then Reverb | Output. All knobs share the same column width, and every card is the same width, so cards, group lines and knobs line up across all three rows (groups with fewer knobs simply leave empty slots)
    * Each group has its own colour for its knob arcs and title: Bow gold, String coral, Envelope teal, Vibrato lavender, Tone sky blue, Body rose, Reverb green and Output silver. The colours are the same for every instrument
    * Output starts with Volume, the master volume for all instruments, in dB (−48 to +6, default 0 dB). It is remembered in the browser
    * In the String group, Mute is how quickly the string's vibration dies away overall (higher = more muted), and Mellow is how much the bright upper harmonics are soaked up (higher = darker, rounder). They are the DWGBowed string model's c1 and c3 settings
    * Knob names are kept short so each fits on one line (for example "Speed" in the Bow group is the bow speed); hover a knob to see its full name
    * Each parameter is a small knob. Drag a knob up / down to turn it (hold Shift for fine control), scroll over it, or double-click to reset it
    * A small dot on each knob's ring marks the default; edited values are shown in the instrument colour
    * Values are shown the way musicians read them: times in ms or s, frequencies in Hz or kHz, Detune and vibrato Depth in cents (ct), Pan as L / C / R, Tilt from −100 to +100, and everything else from 0 to 100 (how far up its range it is). The engine still receives its own internal values
    * The Mood Pad and Space together control 13 parameters (listed under Sound Design). Eight of them also have a knob here: Speed, Pressure, Noise and Colour (Bow), Low-pass and Saturation (Tone), Depth (Vibrato) and Stereo (Output), plus the three Reverb knobs, which follow Space
    * While the editor is open, a small Reset button appears just below the Under the hood button. It puts every parameter of the selected instrument back to its default
    * There is no separate title row: the selected instrument is already shown in the top bar, which keeps more room for the knobs
    * Edits are heard straight away, including on notes already playing, and are saved in the browser, so they are still there after a reload
    * Close it with Esc, Tab, or the Under the hood button
* Keyboard
    * A full 88-key piano, A0 to C8, with octave labels on every C. The keys keep a 3 : 1 shape at any window size
    * The octave played by the computer keyboard is tinted
    * A bar above the keys shows the selected instrument's natural range (for example Cello C2 – A5)

⸻

Looper

Press Enter to get the looper ready, then play a phrase: recording starts on the first note. Press Enter again to close the loop. Its length runs from the first note to that press, and it starts looping straight away without a gap, so pressing Enter on the beat where the phrase would begin again gives a seamless loop. Press Enter a third time to stop.

* Records the computer keyboard, piano-roll clicks and a MIDI keyboard, with their timing and velocity
* While it loops, everything can be changed live: the Mood Pad, the knobs and Under the hood. It plays on whichever instrument is selected, so switching instrument switches the loop too
* You can keep playing on top of the loop
* Quantize: while it loops, press Q (or click Quantize next to the LOOP indicator) to snap the notes to a clean rhythm. The grid is found from the loop itself, with no tempo to set: the simplest division your playing fits, from quarters of the loop up to 64ths (including triplet-style divisions). Note lengths are kept and the loop stays the same length. Press Q again for your own timing
* A small indicator next to the Piano roll button shows REC while recording and LOOP (with a progress bar) while looping

⸻

Technologies Used

* HTML
* CSS
* JavaScript
* Node.js
* Socket.IO
* OSC
* SuperCollider

⸻

Architecture

Browser Interface (HTML/CSS/JavaScript)

↓

Node.js Server

↓

OSC Communication

↓

SuperCollider Synthesis Engine

↓

Audio Output

All input (computer keyboard, piano roll and MIDI keyboard) is handled in the browser and sent to SuperCollider as /playNote, /stopNote and /control OSC messages. MIDI is read with the Web MIDI API, so a browser that supports it is needed (Chrome, Edge or Firefox; Safari does not). SuperCollider does not read MIDI devices itself, so each MIDI note plays once, on the currently selected instrument.

Mood Pad values are sent at most every 30 ms, and only when they change.

Logging is kept quiet: the Node.js server and SuperCollider do not print a line for every note, only connection and engine status messages.

Parameter edits from the editor are sent as /preset messages (instrument, parameter, value). SuperCollider updates that instrument's preset and any of its notes that are playing.

The master Volume is sent as a /control message named masterVol (a linear gain, converted from dB). SuperCollider applies it to every playing note and to the reverb tail.

When the SuperCollider engine finishes loading, it sends /engineReady back to the Node.js server, which tells the browser to resend all of its settings: every instrument's preset, plus the current Mood Pad and reverb values. The browser also resends them whenever it connects to the server.

The Node.js server also sends /ping to SuperCollider every 2 seconds, and the engine answers with /engineReady. If no answer arrives for 5 seconds, the engine is treated as stopped and the status light turns amber. When it answers again, the light turns green and the browser resends its settings.

⸻

Running

See HOW_TO_RUN.txt for step-by-step instructions. In short:

* npm install (first time only)
* node server.js
* Open http://localhost:3000
* Run string_engine.scd in SuperCollider (Cmd + A, then Cmd + Enter)

The server, the browser page and SuperCollider can be started in any order. Reloading the page is not needed after starting SuperCollider.

⸻

Sound Design

The synthesis engine is implemented in SuperCollider and is based on physically inspired bowed string modelling using DWGBowed.

Additional processing includes:

* Resonance modelling
* Bow noise modelling
* Vibrato
* Stereo spreading
* Saturation
* Reverb
* Dynamic filtering

Each instrument has its own preset configuration to emulate different string quartet roles.

Bow noise (the Noise, Scrape, Colour and Body mix knobs in the Bow group) is added after the string's low-pass filter, with its own Colour filter, so it stays audible: a faint hiss at the default settings and a clear scratch at high Noise. Because the Mood Pad's Intensity axis also scales bow noise, playing more aggressively now adds audible bow noise too.

Saturation (Tone group) is a level-matched tanh drive that grows exponentially along the knob. The bottom quarter (the presets sit around 0.01) is only a light warmth, the middle adds a slight edge, and the top (0.1) is a clear but not harsh drive, with roughly 6 dB more energy at 4 to 8 kHz and 15 dB more above 8 kHz than at 0. Loudness stays within about 2 dB across the range, so the knob changes the character of the sound rather than its volume. Harder playing (higher velocity) drives it further.

The default presets are defined in params.js, together with the range of every parameter in the editor. They are copies of the presets in string_engine.scd. Because the browser sends its presets to SuperCollider whenever the engine connects, params.js (plus any edits saved in the browser) is what decides the sound. If you change a default, change it in both files.

The Reverb settings are shared by all instruments. The Space control sets all three (Mix, Size, Damping); the Reverb knobs in the editor can then fine-tune them. Whichever you touch last wins.

The Mood Pad scales each instrument's preset rather than replacing it. With the dot in the centre of the pad, every instrument plays exactly its own preset. Together with Space, the Mood Pad forms a three-dimensional control space that drives 13 synthesis parameters:

* Intensity (Soft ↔ Aggressive): bow pressure, bow speed, bow noise, saturation and vibrato depth
* Brightness (Bright ↔ Dark): low-pass cutoff, bow noise colour, stereo spread, amplitude and velocity
* Space: reverb mix, size and damping

Moving the dot pushes the first ten up or down from those preset values. This keeps the cello darker and heavier than the violins at every position on the pad. Notes that are already playing follow the pad as it moves.



Controls

Action	Control
Play Notes	Computer Keyboard: A S D F G H J K L ; ' (white keys, C4 to F5) and W E T Y U O P (black keys)
Play Notes	Piano Roll
Play Notes	MIDI Keyboard (Chrome, Edge or Firefox)
Change Instrument	Left / Right Arrow
Change Instrument	Instrument selector or ‹ › buttons in the top bar
Change Reverb	Up / Down Arrow
Change Reverb	Turn the Space knob in the Controls panel (drag up / down, Shift for fine control)
Reset Reverb	Double Click the Space knob
Change Octave	Z / X
Change Octave	− / + in the Controls panel
Randomize Patch	Space
Loop a Phrase	Enter (ready) → play → Enter (loops) → Enter (stops)
Quantize the Loop	Q, or the Quantize button, while looping (again to undo)
Randomize Patch	Double Click Mood Pad
Randomize Patch	Randomize button in the Controls panel
Shape Sound	Mood Pad
Latch the Pad	Right-click the Mood Pad (right-click again, left-click or Esc to release)
Control Reverb	Mouse Wheel over the Mood Pad or over the Space knob
Shape Sound	Turn the Brightness and Intensity knobs in the Controls panel
Note Strength	Velocity knob in the Controls panel, or + / − keys (steps of 8)
Open / Close Under the hood	Tab, or the Under the hood button beside the pad's Aggressive edge
Close Under the hood	Esc
Edit a Parameter	Drag its knob up / down (hold Shift for fine control), or scroll over it
Reset a Parameter	Double Click its knob
Reset an Instrument	Reset button below the Under the hood button (while the editor is open)
Master Volume	Volume knob in the Output group of Under the hood
Show / Hide Keyboard	Piano roll button under the pad
Open / Close Controls	Controls button beside the pad's Soft edge (Esc also closes)

⸻

Future Improvements

* Motion control using a webcam or phone gyroscope
* Named Presets (saving, loading and sharing several versions of an instrument)
* Session Recording
* Additional String Models

⸻

MAHDI TAJOBY 
POLITECNICO DI MILANO - ACTAM 2025