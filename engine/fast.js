// Two things browsers do slowly, made quick before anything else runs. Math.hypot asks for memory on every call and is several times slower than a root of
// squares: with noise, paths and people working it out half a million times as a world opens, and thousands of times a frame, that is seconds and stutters on a phone.
// Import this first: a module that takes hypot out of Math gets the quick one.
const root = Math.sqrt, slow = Math.hypot;
Math.hypot = function hypot(a = 0, b = 0, c = 0, d = 0) { return arguments.length > 4 ? slow.apply(Math, arguments) : root(a * a + b * b + c * c + d * d); };
// the same for two and for three, so short that the browser writes them straight into whatever calls them: then nothing is handed over, and no number is made anew. For whatever runs for many things in every frame
export const len2 = (a, b) => root(a * a + b * b), len3 = (a, b, c) => root(a * a + b * b + c * c);
