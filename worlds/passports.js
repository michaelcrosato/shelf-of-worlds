// Every world's page in the passport, gathered so that the book comes over as one small file (engine/ui/passport.js asks for it when it is opened).
// A world that is not in here still gets a page: a plain star, and what is known of every world.
import * as market from './market/passport.js';
import * as park from './park/passport.js';
import * as reef from './reef/passport.js';
import * as harbour from './harbour/passport.js';
import * as village from './village/passport.js';
import * as sky from './sky/passport.js';
import * as canyon from './canyon/passport.js';
import * as toys from './toys/passport.js';
import * as moon from './moon/passport.js';
import * as jungle from './jungle/passport.js';
import * as roofs from './roofs/passport.js';
import * as fair from './fair/passport.js';
import * as fox from './fox/passport.js';
import * as train from './train/passport.js';
import * as golf from './golf/passport.js';
import * as doors from './doors/passport.js';
import * as paint from './paint/passport.js';
import * as skate from './skate/passport.js';
import * as planets from './planets/passport.js';
import * as giants from './giants/passport.js';
export const PAGES = { market, park, reef, harbour, village, sky, canyon, toys, moon, jungle, roofs, fair, fox, train, golf, doors, paint, skate, planets, giants };
