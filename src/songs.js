// Song library for song mode. Chords only (no lyrics), written as chord
// degrees 0-5 of the song's key, i.e. the six hand shapes:
// major key: I ii iii IV V vi; minor key: i III iv v VI VII.
// key is an index into KEYS in music.js (0-11 major, 12-23 minor).
// Progressions checked against published chord charts, Dec 2026.

export const SONGS = [
  { id: 'birds', title: 'BIRDS OF A FEATHER', artist: 'Billie Eilish', key: 2, // D major: D Bm Em A
    sections: [{ name: 'Verse', chords: [0, 5, 1, 4, 0, 5, 1, 4] }, { name: 'Chorus', chords: [0, 5, 1, 4, 0, 5, 1, 4] }] },
  { id: 'made-for', title: 'What Was I Made For?', artist: 'Billie Eilish', key: 0, // C major: C Em F, then Am Em F Em Dm G
    sections: [{ name: 'Verse', chords: [0, 2, 3, 0, 2, 3, 0, 2, 3] }, { name: 'Verse ending', chords: [5, 2, 3, 2, 1, 4] }] },
  { id: 'ocean-eyes', title: 'ocean eyes', artist: 'Billie Eilish', key: 7, // G major: C D Em, then G C
    sections: [{ name: 'Verse', chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3] }, { name: 'Chorus', chords: [3, 4, 5, 3, 4, 5, 3, 4, 5, 0, 3] }] },
  { id: 'lovely', title: 'lovely', artist: 'Billie Eilish & Khalid', key: 16, // E minor: C Em Bm (VI i v)
    sections: [{ name: 'Verse', chords: [4, 0, 3, 4, 0, 3] }, { name: 'Chorus', chords: [4, 0, 3, 4, 0, 3] }] },
  { id: 'let-it-be', title: 'Let It Be', artist: 'The Beatles', key: 0, // C major
    sections: [{ name: 'Verse', chords: [0, 4, 5, 3, 0, 4, 3, 0] }, { name: 'Chorus', chords: [5, 4, 3, 0, 0, 4, 3, 0] }] },
  { id: 'someone-like-you', title: 'Someone Like You', artist: 'Adele', key: 9, // A major: A E F#m D
    sections: [{ name: 'Verse', chords: [0, 4, 5, 3, 0, 4, 5, 3] }] },
  { id: 'stand-by-me', title: 'Stand by Me', artist: 'Ben E. King', key: 9, // A major: A F#m D E A
    sections: [{ name: 'Verse', chords: [0, 0, 5, 5, 3, 4, 0, 0] }] },
  { id: 'perfect', title: 'Perfect', artist: 'Ed Sheeran', key: 8, // A-flat major (G shapes, capo 1)
    sections: [{ name: 'Verse', chords: [0, 5, 3, 4, 0, 5, 3, 4] }, { name: 'Chorus', chords: [5, 3, 0, 4, 5, 3, 0, 4] }] }
];

// The chord changes to play, in order. A chord held across bars counts once,
// because you can only "play" a chord by changing to it.
export function songSteps(song) {
  const steps = [];
  song.sections.forEach((sec, s) => {
    for (const deg of sec.chords) {
      if (steps.length && steps[steps.length - 1].deg === deg) continue;
      steps.push({ deg, section: s });
    }
  });
  return steps;
}

// Where the song goes after you play `deg`, from position `pos` (the chord
// you were asked for). Returns the new position, or pos if it wasn't the one.
export function advance(steps, pos, deg) {
  if (!steps.length || steps[pos].deg !== deg) return pos;
  let next = (pos + 1) % steps.length;
  if (next === 0 && steps[0].deg === deg && steps.length > 1) next = 1; // looping onto the same chord
  return next;
}
