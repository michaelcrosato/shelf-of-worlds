// Runs as letters, one for each piece (engine/kit/track.js has the list): the great run of all the pieces, three that are ready made, and two lanes to race in. All were rolled down many times by tests/worlds/toys.mjs.
const { PI } = Math;
// all: the whole of it. open: what the toys carry together; the last few are left to the player
export const GREAT = { at: [-36.4, 35.4, 31.5, PI], all: 'AAAKFFCFGHTAAAIAAPCAVAALEASDDAAAOAAAFMCAACQAUANEAAARECAABCAZ', medals: [69, 78, 94] };
GREAT.open = GREAT.all.slice(0, -5);
export const READY = [
  { name: 'Left or right', code: 'BGIJBFXCFX', help: 'A small one from the edge of the bed: a funnel, and a fork that never sends two marbles the same way.', words: '<b>Left or right?</b> Let two go, one after the other.' },
  { name: 'The clockwork', code: 'DABUCAGHVEFTACFIL', help: 'The big wheel, the loop, the spoon and a seesaw, all in half a minute.', words: '<b>The clockwork.</b> It goes up before it goes down.' },
  { name: 'All the way down', code: 'AFFAFOAACAAKFFRCFAFGHASDABAAFMEACAAPGQ', help: 'From the top of the bookcase to the floor by the longest way that would fit.', words: '<b>All the way down.</b> Thirty seven pieces, and not one of them by accident.' }
];
export const RACE = [{ at: [-13, 16, 21.4, PI / 2], code: 'KAFVGHAZ', goal: { x: 24.2, y: 10.2, z: 20.0 } }, { at: [-13, 16, 26.6, PI / 2], code: 'ALFGFLQZ', goal: { x: 23.4, y: 5.1, z: 26.6 } }];
