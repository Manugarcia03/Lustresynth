# Lustre Synth

A webcam gesture instrument for desktop browsers. Your left hand picks the chord, your right hand shapes the sound, and you can sing along.

Designed and built by [Manuela Garcia](https://manu-designs.com).

## How to play

Hold both hands up in front of your camera.

**Left hand picks the chord** (shown for a major key; minor keys use natural minor):

| Shape | Chord |
| --- | --- |
| One finger | I |
| Two fingers | ii |
| Three fingers | iii |
| Four fingers, thumb tucked | IV |
| Open hand | V |
| Little finger only | vi |
| Fist | Mute |

**Right hand shapes the sound:** raise it for volume, move it left and right for brightness, pinch thumb and index for an arpeggio.

**Song mode:** pick a song from the library and Lustre shows the next hand shape beside your left hand. It waits until you play it, so you can learn at your own pace. Transpose with the − and + in the Key control.

**Keyboard:** 1 to 6 play chords, 0 mutes, C cycles the camera (off, dim, full), V switches the visuals, [ and ] transpose in song mode.

Works best in Chrome on a laptop or desktop. On a Mac, turn off camera Reactions in Video Effects, or a peace sign turns into balloons.

## Privacy

Hand tracking runs entirely in your browser with MediaPipe. No video or audio leaves your computer.

## Run it locally

```
npm run dev     # serves on http://localhost:5173 with caching off
npm test        # gesture, chord and song logic checks
```

No install step. It needs the internet to load the hand tracking model, Tone.js and the fonts.

## How it's built

Plain HTML, CSS and JavaScript modules, no build step.

- `src/hands.js`: MediaPipe Hand Landmarker (GPU with CPU fallback)
- `src/gesture.js`: finger counting, chord shapes, a 100 ms hold before a chord switches, One Euro smoothing
- `src/music.js`: all 24 keys, chord sets, voice leading
- `src/audio.js`: Tone.js sound engine, brightness filter, reverb, arpeggio
- `src/visuals.js`: Mercury Choir, the canvas visuals: each held note is an orbit of mercury dust around your palm, and on a chord change the dust flows to the nearest new note
- `src/songs.js`: the song library and song-mode stepping
- `src/main.js`: wiring, interface and shortcuts
