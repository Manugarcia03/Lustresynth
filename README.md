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

**Song mode:** pick a song and Lustre sets the key and the tempo. The words sit at the top, with the chord letters above them. One line runs under the words of the chord you're playing and empties as its beats pass: when it runs out, change chord. The next shape appears beside your left hand just before each change. Play the first chord (or press Space) to start.

- **Play along** moves at the song's tempo. **Practice** waits for you at every change.
- **Speed** slows a song down to learn it. Transpose with the − and + in the Key control.
- **Lyrics:** Amazing Grace, Silent Night and Jingle Bells come with their words. For any other song, choose Add lyrics and paste just the words from any lyrics site: Lustre already knows the chords and timing, so it lines the words up and puts the chord letters above them. If a line comes in early or late, Sync words lets you play the song once and tap Space as you start each line. A chord sheet works too. Lyrics stay in your browser only.

**Keyboard:** 1 to 6 play chords, 0 mutes, Space plays or pauses a song, C cycles the camera (off, dim, full), V switches the visuals, [ and ] transpose in song mode.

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
- `src/songs.js`: the song library, song timing, and reading pasted lyrics
- `src/main.js`: wiring, interface and shortcuts
