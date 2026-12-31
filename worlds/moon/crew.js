// The three of the second chapter: Ines, who came round at last, Teo at the pumps, and Kit, up in the ring. What they wear, and what they say when you ask.
import { SUIT } from './kit.js';
export const FOLK = {
  ines: { ...SUIT, hair: 'curly', top: [.80, .80, .775], pants: [.76, .76, .735], trim: [.30, .16, .42], accent: [.36, .20, .50], hairc: [.30, .28, .27], skin: [.42, .25, .16], age: 'old' }, teo: { ...SUIT, hair: 'short', top: [.80, .80, .775], pants: [.76, .76, .735], trim: [.10, .34, .20], accent: [.12, .40, .22], hairc: [.05, .035, .03], skin: [.70, .47, .34] },
  kit: { body: 'hoodie', legs: 'pants', shoe: 'sneaker', hair: 'bun', bag: '', top: [.20, .34, .20], trim: [.80, .62, .26], pants: [.30, .24, .20], accent: [.76, .40, .14], hairc: [.34, .15, .06], skin: [.52, .32, .21], glasses: true }
};
export const LINES = {
  ines: ['Forty years I have talked to this place on the radio. It is much smaller than it sounded.', 'I checked every bolt on her twice. Then I checked the twice.', 'Come back and tell me what it is like. Slowly.'], teo: ['She drinks more than she eats, that one.', 'See how it falls straight down? No air to dance in.', 'If a hose bites, let it. It means it likes you.'],
  kit: ['I gave each week a paper bird. I ran out of string at nineteen.', 'You smell of outside. Well, of rubber. It is wonderful.', 'I can see your lights from here, every two hours. I always wave.']
};
