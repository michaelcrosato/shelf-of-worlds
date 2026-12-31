// The house as numbers. Every room lies by itself, far from the others; the doors between them make a house of it. o: where a room lies. box: x0, z0, x1, z1 from there. top: its ceiling
export const ROOMS = {
  hall:    { o: [0, 0],     box: [-4.6, -7, 4.6, 7],       top: 5.6, name: 'The hall' },
  meadow:  { o: [100, 0],   box: [-19, -20, 19, 16],       top: 30,  name: 'The meadow in the cupboard' },
  twins:   { o: [200, 0],   box: [-4.4, -4.6, 4.4, 4.6],   top: 3.9, name: 'The big and small room' },
  corridor:{ o: [300, 0],   box: [-1.15, -44, 1.15, 4],    top: 2.9, name: 'The corridor' },
  library: { o: [400, 0],   box: [-5.2, -9.5, 5.2, 7],     top: 8.2, name: 'The library' },
  gallery: { o: [0, 100],   box: [-3.4, -6.2, 3.4, 5],     top: 4.2, name: 'The gallery' },
  sea:     { o: [100, 100], box: [-15, -20, 15, 5],        top: 30,  name: 'The small sea' },
  snow:    { o: [200, 100], box: [-5.4, -20, 5.4, 4],      top: 30,  name: 'The snowy street' },
  upside:  { o: [300, 100], box: [-3.9, -4.6, 3.9, 4.6],   top: 3.4, name: 'The upside room' },
  stairs:  { o: [400, 100], box: [-2.1, -2.1, 2.1, 2.1],   top: 90,  name: 'The stairs' },
  landing: { o: [0, 200],   box: [-4, -3.6, 4, 3.6],       top: 3.5, name: 'The landing' },
  glass:   { o: [100, 200], box: [-5.4, -7.4, 5.4, 5.4],   top: 6.6, name: 'The conservatory' },
  garden:  { o: [200, 200], box: [-12, -4, 12, 26],        top: 40,  name: 'The morning after' }
};
export const at = (id, x, z) => [ROOMS[id].o[0] + x, ROOMS[id].o[1] + z];
// where doors stand: which wall of a room (n: z0, s: z1, w: x0, e: x1), how far along it, how high up
export const START = [...at('hall', .4, 4.6), Math.PI];
export const KEEPER = [1.75, 2.35, -.75];
// the seven doors of the hall. key: whose knob it wants back
export const SEVEN = [
  { id: 'meadow', name: 'The cupboard under the stairs', wall: 'n', x: 0 }, { id: 'twins', name: 'The red door' }, { id: 'library', name: 'The white door' }, { id: 'gallery', name: 'The blue door' },
  { id: 'upside', name: 'The door that hangs the wrong way up' }, { id: 'stairs', name: 'The arch at the top' }, { id: 'glass', name: 'The green door' }
];
