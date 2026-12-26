// The music box's own Tết tunes, for when no shared track has been
// uploaded. They're short original melodies written for this app in the
// five-note scale of Vietnamese folk song — not transcriptions of the
// well-known Tết songs, which are still under copyright. Nothing is
// downloaded: the player (lib/carolPlayer.js) synthesises them.
//
// melody: space-separated "<note>:<beats>" tokens, a quarter note = 1 beat,
//         "R" for a rest. The first `pickup` beats come before bar 1.
// chords: one chord per bar (C, Dm, D7, …), played as an oom-pah
//         accompaniment underneath.
// drums:  a festival drum and cymbal under the tune.

export const TUNES = [
  {
    id: 'xuan-sang',
    title: 'Xuân sang',
    bpm: 126,
    beatsPerBar: 4,
    pickup: 0,
    transpose: 0,
    drums: true,
    melody: [
      'G4:1 C5:1 D5:1 E5:1', 'G5:1.5 E5:0.5 D5:2', 'E5:1 D5:0.5 C5:0.5 A4:1 C5:1', 'G4:4',
      'A4:1 C5:1 D5:1 E5:1', 'G5:1 A5:1 G5:2', 'E5:0.5 G5:0.5 E5:0.5 D5:0.5 C5:1 D5:1', 'C5:4',
      'A5:1.5 G5:0.5 E5:1 G5:1', 'A5:1 C6:1 A5:2', 'G5:1 E5:0.5 D5:0.5 E5:1 G5:1', 'D5:4',
      'E5:1 G5:0.5 E5:0.5 D5:1 C5:1', 'A4:1 C5:1 D5:2', 'E5:0.5 D5:0.5 C5:0.5 A4:0.5 G4:1 D5:1', 'C5:4',
    ].join(' '),
    chords: 'C G Am C Am C C C Am F C G C Dm G C',
  },
  {
    id: 'hoi-lang',
    title: 'Hội làng',
    bpm: 144,
    beatsPerBar: 2,
    pickup: 0,
    transpose: 0,
    drums: true,
    melody: [
      'D5:0.5 D5:0.5 G5:1', 'E5:0.5 D5:0.5 B4:1', 'A4:0.5 B4:0.5 D5:0.5 E5:0.5', 'D5:2',
      'G5:0.5 G5:0.5 A5:0.5 G5:0.5', 'E5:0.5 G5:0.5 D5:1', 'B4:0.5 D5:0.5 A4:0.5 B4:0.5', 'G4:2',
      'B5:1 A5:0.5 G5:0.5', 'A5:0.5 G5:0.5 E5:1', 'G5:0.5 E5:0.5 D5:0.5 B4:0.5', 'D5:2',
      'E5:0.5 G5:0.5 E5:0.5 D5:0.5', 'B4:0.5 D5:0.5 A4:1', 'B4:0.5 A4:0.5 D5:0.5 B4:0.5', 'G4:2',
    ].join(' '),
    chords: 'G G D G C G D G G C G D C D D G',
  },
  {
    id: 'dem-giao-thua',
    title: 'Đêm giao thừa',
    bpm: 84,
    beatsPerBar: 3,
    pickup: 0,
    transpose: 0,
    melody: [
      'A4:2 C5:1', 'D5:2 E5:1', 'G5:1 E5:1 D5:1', 'E5:3',
      'A5:2 G5:1', 'E5:2 D5:1', 'C5:1 D5:1 E5:1', 'D5:3',
      'E5:2 G5:1', 'A5:1.5 C6:0.5 A5:1', 'G5:1 E5:1 G5:1', 'E5:3',
      'D5:2 E5:1', 'C5:2 A4:1', 'G4:1 C5:1 D5:1', 'A4:3',
    ].join(' '),
    chords: 'Am Dm C Am F C Am G C F C Am Dm Am G Am',
  },
];
