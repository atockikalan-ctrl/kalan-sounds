# KALAN-SOUNDS

KALAN-SOUNDS is a browser-based music studio prototype. Each instrument has its own pattern editor, and patterns can be placed on a shared arrangement timeline so instruments can play together.

## Version 1

- Separate instrument tracks for piano, trumpet, electric guitar, acoustic guitar, bass, drums, violin, flute, and saxophone.
- Notes / piano-roll editor for pitched instruments.
- Blocks / step-sequencer editor for rhythm patterns.
- Shared 16-bar arrangement timeline with 4-bar pattern clips.
- Playback with tempo, master volume, mute controls, and looping.
- Save editable projects as JSON files.
- Responsive layout for desktop and mobile browsers.

## Run it

Open `index.html` in a modern browser. No build step, package installation, or server is required.

## Notes

This is the first playable foundation. The current instrument sounds are synthesized with the Web Audio API rather than recorded instrument samples. WAV rendering, importing saved projects, richer instrument sound libraries, effects, and expanded arrangement tools are planned for later versions.
