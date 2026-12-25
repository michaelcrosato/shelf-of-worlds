# Sound

Everything you hear is made in code. There are no recordings and no sound files.

## How it works

1. **The forge** (`engine/audio/forge.js`) works a sound out as plain numbers, once: noise, filters, struck bars, strings, rings that join up with themselves. It brings each one to the loudness it is meant to have, rounds off what sticks out, and gives deep sounds the overtones a phone needs.
2. **The machine** (`engine/audio/sound.js`) only plays those numbers back. A sound is one player and one fader, however rich it is. What cannot be heard is unplugged.
3. **Sounds** come from `hands.js` (steps, actions, signals, birds), `airs.js` (what goes on: wind, water, voices, engines), `band.js` (instruments) and one file for each kind of world: `motor.js`, `shore.js`, `suit.js`, `toys.js`, `wild.js`, `flow.js`.
4. **Tunes** are written in letters and chord names with `score.js`, in each world's `song.js`.

Nothing starts before the first press, because browsers do not allow it. Loops and tunes asked for earlier wait for it.

## In a world

```js
sounds(W) {
  const S = W.sound;
  S.scene({ room: 'street', key: 7, wet: 1, packs: ['kitchen'], air: -7, music: 1 });
  S.loop('rain', 'rain', { k: .9 });                          // everywhere
  S.loop('pan', 'grill', { x: -4, z: -3, k: 1, near: 1.8 });  // at a place. near: how close is "close to", in metres
  S.sing({ every: 2, kinds: ['robin', 'dove'] });             // birds, and some of them answer
  S.song(TUNE(mood(W, 5)));
}
```

- `S.play('take')`, `S.play('splash', { x, z, k: .5 })`: once. `k` is how much of it, 1 is usual. `f` is a note in hertz for the ones that have one.
- `S.rate('pan', v, tune)`: `v` from 0 to 1 is how much of a loop, `tune` is what its pitch and brightness follow.
- `S.step(kind, k)` is called for you when people walk: `stone, wet, grass, leaf, gravel, wood, snow, sand, metal, ice, water, wall, rug`.
- `S.under(true)` is under water. Music stays clear.

| In `scene` | What it does |
| --- | --- |
| `room` | What answers: `open, street, snow, valley, trees, temple, water, cave, roofs, cabin, room, wide`. Can change while you play |
| `key` | The key of the world's music, 0 for C to 11 for B. The small tunes for found and done are played in it |
| `air`, `fx`, `music` | Decibels up or down, to balance this world |
| `packs` | Whose sounds go first when two files have one of the same name |
| `wet` | Rain on the ground: steps splash |
| `voices: false`, `steps: 0` | No mumbling when somebody speaks, no steps |

## How loud

Every sound has a loudness it is brought to (`LOUD` in `hands.js`, `db` in `airs.js`). For a whole minute of play:

| | LUFS |
| --- | --- |
| Music | about -30 |
| Around you | about -34 |
| Steps | about -28 each |
| What you do | -26 to -20 |
| Found, done, a medal | -18 |
| Peaks, with everything at once | never over -3 dB |

The music steps back by 6 dB for signals and when somebody speaks. The menu silences the world, leaves the music low, and lets everything be heard for a moment when a slider moves.

## A new sound

```js
import { teach } from '../../engine/audio/motor.js';
teach('mill', {
  creak: (S, C) => { const c = C(.3, 6); S.tone(c, 180, 0, .5, .7, { to: 260, type: 'sawtooth', lp: 900 }); S.hiss(c, 0, .2, .4, { f: 2000 }); }
});
```

Give it a hit, a body and a tail. `C(volume, near)` is what to play into. It is worked out in three versions, measured and kept. Do not worry about its loudness: name it in `LOUD`, or it will be -23.

## A new tune

```js
export const TUNE = level => score({
  bpm: 94, beats: 4, form: 'I A A B', level, parts: {
    I: { chords: 'G | Cmaj7' },
    A: { chords: 'G | Em7 | Am7 D7 | G', tune: `b4q. d5e g5h | e5h -h | c5q e5q d5q c5q | b4w` },
    B: { ... }
  },
  band({ sec, i, pass, c, next, mel, h }) {      // the players for one bar. h: how lively it is, 0 to 1
    return [part('nylon', .16, broken(c, '0 2 1 2 3 2 1 2', .5)), part('bass', .2, line(c, next, [[0, 0, 1.8], [2, 5, 1.8]])), part('flute', .28, mel), h > .5 && hits('brush', .1, [1, 3])];
  }
});
```

A bar that does not add up is an error that says which one. `mood(W, brisk)` gives `h`: it follows how fast you go, is 1 in a timed run, and rises for a while after a story moment. Write your own tune: nothing that is, or sounds like, one people know.

Instruments: `felt, piano, keys, nylon, pluck, harp, twang, bass, mallet, marimba, musicbox, bell, glass, kalimba, flute, clarinet, clay, brass, horn, sax, tuba, reed, accordion, harmonica, strings, pad, choir, hum`, and drums `kick, snare, brush, sweep, hat, ride, shaker, seeds, rim, clap, tom, claydrum`.

## Checking

`node tests/sound.mjs` works out every sound, loop, instrument and tune, measures them, and plays all of it through a stand-in that is as strict as a browser.
