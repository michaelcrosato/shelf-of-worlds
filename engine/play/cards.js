// The cards of the day, half a dozen for each world, each something of two to four minutes that the game can see for itself (engine/play/day.js looks after them).
//   kind 'run':   a timed run, `trial` by its id, in `under` seconds: a kind time, between bronze and silver. `clean`: with no gate missed, however long it takes
//   kind 'tell':  the world says so (W.tell): `what`, and `least` or `most` for a number. `id` picks one of several
//   kind 'place': be there. `at`: [x, z, how near, y if the height matters], `sky`: only in that weather or at that hour
//   kind 'photo': a picture with something in it. `of`: [x, y, z] or 'cat', `from`: how far off it may be
//   kind 'cat':   stroke the cat
// `row`: the line of the To do page that takes you there, or starts it. Each world: ids never change, new ones go at the end
const all = {
  market: [
    { id: 'shift', kind: 'tell', what: 'shift', least: 70, row: /shift/i, title: 'A shift at the bar', words: 'Serve at the noodle bar until the tips come to 70.' },
    { id: 'bowls', kind: 'tell', what: 'bowls', least: 8, row: /Bowl Tower/, title: 'Eight bowls high', words: 'Stack eight bowls on the arcade machine by the canal.' },
    { id: 'shrine', kind: 'place', at: [-26.6, -10, 3.2], title: 'The lamp over the water', words: 'Cross the little bridge and stand before the stone otter.' },
    { id: 'dry', kind: 'place', at: [-14.5, 2, 5], sky: 'clear', title: 'After the rain', words: 'Let the rain stop, then stand by the canal and look.' },
    { id: 'heron', kind: 'photo', of: [-27.1, 3.7, 1.85], from: 26, title: 'Who painted that?', words: 'Bring back a picture of the heron on the wall by the canal.' },
    { id: 'cat', kind: 'cat', title: 'A friend among the bins', words: 'Find the market cat, and stroke it.' },
    { id: 'lastbox', kind: 'run', trial: 'box', under: 62, title: 'The last hot box', words: 'Bring it once round the canals in 1:02.' },
    { id: 'otter', kind: 'tell', what: 'otter', row: /Seven boxes/, title: 'Fish cake', words: 'Take the boat out, find the otter in the quiet cut, and throw it something to eat.' },
    { id: 'candles', kind: 'tell', what: 'candle', least: 3, row: /Seven boxes/, title: 'Three small lights', words: 'Take the boat out, and set three candles afloat in the wide basin.' },
    { id: 'petals', kind: 'tell', what: 'petals', row: /Seven boxes/, title: 'Where the petals come down', words: 'Take the boat to the tree that hangs over the water.' }
  ],
  park: [
    { id: 'lap', kind: 'run', trial: 'lap', under: 78, title: 'Once round, briskly', words: 'Ride once round the park in 1:18.' },
    { id: 'fetch', kind: 'tell', what: 'fetch', least: 3, row: /Fetch/, title: 'Three out of the air', words: 'Throw for the loose dog until it catches three in a row.' },
    { id: 'ducks', kind: 'tell', what: 'ducks', least: 6, row: /ducks/i, title: 'Company for lunch', words: 'Feed the ducks until six of them are round you.' },
    { id: 'rock', kind: 'place', at: [88, 20, 7], title: 'Top of the rock', words: 'Climb the big grey rock across the lawn.' },
    { id: 'band', kind: 'place', at: [62, 58, 9], sky: 'evening', title: 'Evening by the bandstand', words: 'Wait for evening, and be at the bandstand.' },
    { id: 'fountain', kind: 'photo', of: [62, 2.2, -18], from: 34, title: 'Water in the air', words: 'Bring back a picture of the fountain.' },
    { id: 'cat', kind: 'cat', title: 'The warm stone', words: 'Find the park cat, and stroke it.' }
  ],
  reef: [
    { id: 'current', kind: 'run', trial: 'current', under: 41, title: 'With the current', words: 'Ride the current in 41 seconds.' },
    { id: 'shot', kind: 'tell', what: 'shot', least: 3, of: 'stars', title: 'Three stars', words: 'Take a picture of something living that is worth three stars.' },
    { id: 'ship', kind: 'place', at: [6, -104, 20, -33], title: 'The second ledge', words: 'Dive to the great ship below the ruins.' },
    { id: 'plaza', kind: 'place', at: [0, -43, 11, -23], title: 'The drowned square', words: 'Swim down to the mosaic, and stay a moment.' },
    { id: 'wreck', kind: 'photo', of: [-33, -22, -46], from: 30, title: 'Old ribs', words: 'Bring back a picture of the small wreck below the wall.' },
    { id: 'cat', kind: 'cat', title: 'Whiskers under water', words: 'Find the one in the cave with the whiskers, and tickle it.' },
    { id: 'wall', kind: 'run', trial: 'wall', under: 54, title: 'Over the edge', words: 'Take Pudding down the wall and back in 54 seconds.' },
    { id: 'answers', kind: 'tell', what: 'answers', least: 5, row: /Pudding/, title: 'A long conversation', words: 'Down in Pudding, get five jellies to answer your lamp.' },
    { id: 'foot', kind: 'place', at: [2, -149, 11, -71], row: /Pudding/, title: 'The foot of the wall', words: 'Take Pudding over the edge, down to the foot of the wall, and wait a moment.' },
    { id: 'deepshot', kind: 'tell', what: 'deepshot', least: 4, of: 'stars', row: /Pudding/, title: 'A portrait from below', words: 'From Pudding, bring back a picture worth four stars of somebody below the edge.' }
  ],
  harbour: [
    { id: 'channel', kind: 'run', trial: 'channel', under: 40, title: 'Out by the channel', words: 'Take the launch down the channel in 40 seconds.' },
    { id: 'fish', kind: 'tell', what: 'fish', least: 25, title: 'One for the pan', words: 'Catch a fish of 25 centimetres or more.' },
    { id: 'gallery', kind: 'place', at: [-52, -21, 5, 15.9], title: 'The keeper\'s view', words: 'Climb the lighthouse, right up to the rail.' },
    { id: 'mole', kind: 'place', at: [-38, 27.2, 4], sky: 'mist', title: 'The end of the mole', words: 'Call in the mist, and walk out to the very end of the mole.' },
    { id: 'light', kind: 'photo', of: [-52, 13, -21], from: 80, title: 'A light for a frame', words: 'Bring back a picture of the lighthouse.' },
    { id: 'cat', kind: 'cat', title: 'Counting boats', words: 'Find the harbour cat with the grey stripes, and stroke it.' },
    { id: 'outhome', kind: 'run', trial: 'outhome', under: 45, title: 'Out in all weathers', words: 'In the storm, round the four buoys and home in 45 seconds.' },
    { id: 'puffin', kind: 'tell', what: 'home', row: /The storm/, title: 'Somebody is late', words: 'In the storm, bring the small boat in through the harbour mouth.' },
    { id: 'thunder', kind: 'tell', what: 'thunder', least: 2, row: /Storm watching/, title: 'Count to the thunder', words: 'Watch the storm from the lighthouse, and call two in a row.' },
    { id: 'washed', kind: 'place', at: [-34, 27.2, 7], sky: 'clear', title: 'The morning after', words: 'On the cold clear morning, walk out to the end of the mole.' }
  ],
  village: [
    { id: 'hill', kind: 'run', trial: 'hill', under: 29, title: 'Down the long hill', words: 'Sled down the long hill in 29 seconds.' },
    { id: 'fight', kind: 'tell', what: 'fight', least: 6, row: /Snowball/, title: 'Six good throws', words: 'Hit the children six times in one snowball fight.' },
    { id: 'snowman', kind: 'tell', what: 'snowman', row: /snowman/i, title: 'Somebody new on the green', words: 'Build a snowman, hat and all.' },
    { id: 'bell', kind: 'tell', what: 'bell', row: /bell/i, title: 'Ring it from below', words: 'Hit the tower bell with a snowball.' },
    { id: 'top', kind: 'place', at: [14, -143, 12], sky: 'dawn', title: 'First light on top', words: 'Let the dawn come, and be at the top of the hill.' },
    { id: 'tree', kind: 'photo', of: [0, 7, 3], from: 50, title: 'The great fir', words: 'Bring back a picture of the big tree on the square.' },
    { id: 'cat', kind: 'cat', title: 'Small prints in the snow', words: 'Find the village cat, and stroke it.' },
    { id: 'tracks', kind: 'tell', what: 'skirun', row: /^First tracks$/, title: 'First tracks', words: 'Get the old lift going, and ski the mountain down to the great fir.' },
    { id: 'hillfolk', kind: 'tell', what: 'skifind', least: 3, row: /^First tracks$/, title: 'Who lives up there', words: 'Ski past three of the seven things on the mountain.' },
    { id: 'skiair', kind: 'tell', what: 'skiair', least: 1.1, row: /^First tracks$/, title: 'Nothing underneath', words: 'On skis, be in the air for more than a second.' },
    { id: 'torches', kind: 'tell', what: 'torches', row: /^First tracks$/, title: 'Lights coming down', words: 'Ask Old Bram by the lift about the torches, and lead them down.' }
  ],
  sky: [
    { id: 'rings', kind: 'run', trial: 'rings', under: 108, title: 'Rings before breakfast', words: 'Fly the morning rings in 1:48.' },
    { id: 'mat', kind: 'tell', what: 'mat', most: 1.5, title: 'Right on the mat', words: 'Land in the very middle of a landing mat.' },
    { id: 'gust', kind: 'tell', what: 'gust', row: /gust/i, title: 'Fall up', words: 'Drop into the cloud, and let it throw you back.' },
    { id: 'tree', kind: 'place', at: [64, 150, 13, 16], title: 'Under the old tree', words: 'Land on the small island with the tree and the swing.' },
    { id: 'peak', kind: 'place', at: [-134, -152, 40, 48], sky: 'moon', title: 'Snow by moonlight', words: 'Fly to the cold peak under the moon, and set foot on it.' },
    { id: 'arch', kind: 'photo', of: [-12, 4, -14], from: 150, title: 'A door with no wall', words: 'Bring back a picture of the island with the arch.' },
    { id: 'cat', kind: 'cat', title: 'Where only flyers land', words: 'Find the sky cat on its own small island, and stroke it.' },
    { id: 'cup', kind: 'tell', what: 'cup', of: 'place', most: 3, row: /Root and branch/, title: 'Among the first three', words: 'Come third or better in any course of the Cloud Cup.' },
    { id: 'middle', kind: 'tell', what: 'cup', of: 'mid', least: 8, row: /Root and branch/, title: 'Right through the middle', words: 'In one race of the Cloud Cup, fly through the very middle of eight gates.' },
    { id: 'goose', kind: 'tell', what: 'goose', row: /goose/, title: 'For no reason', words: 'Race the goose, all the way to its last gate.' },
    { id: 'birds', kind: 'tell', what: 'birds', title: 'Company', words: 'Fly gently and straight for a while, until the birds come along.' }
  ],
  canyon: [
    { id: 'loop', kind: 'run', trial: 'loop', under: 130, title: 'Round the loop', words: 'Drive the canyon loop in 2:10.' },
    { id: 'race', kind: 'tell', what: 'race', most: 3, row: /rivals/i, title: 'Not last', words: 'Race the three rivals, and leave at least one behind you.' },
    { id: 'slide', kind: 'tell', what: 'slide', least: 250, row: /Slide/, title: 'Sideways, please', words: 'Make one slide on the dry lake worth 250 points.' },
    { id: 'arch', kind: 'place', at: [-20, -214, 12], title: 'Under the arch', words: 'Get yourself under the red arch, on wheels or on foot.' },
    { id: 'dusk', kind: 'place', at: [146, 92, 45], sky: 'dusk', title: 'The lake at dusk', words: 'Let the sun go down, and be out on the dry lake.' },
    { id: 'photo', kind: 'photo', of: [-20, 14, -214], from: 90, title: 'Red stone, blue sky', words: 'Bring back a picture of the arch.' },
    { id: 'cat', kind: 'cat', title: 'In the shade', words: 'Find the cat at the rest stop, and stroke it.' }
  ],
  toys: [
    { id: 'rug', kind: 'run', trial: 'rug', under: 56, title: 'Round the rug', words: 'Take the little car round the rug in 56 seconds.' },
    { id: 'tower', kind: 'tell', what: 'tower', least: 5, row: /tower/i, title: 'Higher than you', words: 'Build a tower of blocks that measures 5 on the ruler.' },
    { id: 'chain', kind: 'tell', what: 'chain', least: 1, row: /Set off/, title: 'Just one push', words: 'Tip the first domino, and watch how far it gets.' },
    { id: 'halts', kind: 'tell', what: 'halts', least: 1, row: /halts/, title: 'All aboard', words: 'Drive the train, and stop it at a platform.' },
    { id: 'house', kind: 'photo', of: [34, 9, -5.6], from: 60, title: 'A house for dolls', words: 'Bring back a picture of the dolls\' house.' },
    { id: 'cat', kind: 'cat', title: 'Made of wool', words: 'Find the knitted cat, and stroke it.' },
    { id: 'drum', kind: 'tell', what: 'n_bed', row: /After bedtime/, title: 'Tok', words: 'After bedtime, send a marble from the bed down to the drum.' },
    { id: 'bells', kind: 'tell', what: 'n_house', row: /After bedtime/, title: 'Four bells', words: 'After bedtime, build a run past every bell in the dolls\' house.' },
    { id: 'marble', kind: 'run', trial: 'marble', under: 86, title: 'Inside the marble', words: 'Ride the great marble run yourself in 1:26.' },
    { id: 'lanes', kind: 'tell', what: 'marblerace', row: /Race two marbles/, title: 'By a whisker', words: 'Race two marbles in the toy room, and be down first.' }
  ],
  moon: [
    { id: 'round', kind: 'run', trial: 'round', under: 95, title: 'Round the crater', words: 'Drive the rover round the crater in 1:35.' },
    { id: 'leap', kind: 'tell', what: 'leap', least: 9, row: /leap/i, title: 'Nine metres', words: 'Leap nine metres in one bound.' },
    { id: 'lander', kind: 'place', at: [71, 7, 9], title: 'Where it came down', words: 'Walk out to the old lander.' },
    { id: 'green', kind: 'photo', of: [19.5, 2.4, -7], from: 45, title: 'Something green', words: 'Bring back a picture of the greenhouse.' },
    { id: 'dish', kind: 'photo', of: [24, 7, -31], from: 70, title: 'The big ear', words: 'Bring back a picture of the big dish.' },
    { id: 'cat', kind: 'cat', title: 'Among the spare parts', words: 'Find the one in the small round helmet, and stroke it.' },
    { id: 'leaves', kind: 'tell', what: 'calm', least: 10, row: /^Lift off/, title: 'Like a feather', words: 'Drive the seedlings to the rocket with ten of the twelve still standing.' },
    { id: 'snow', kind: 'run', trial: 'soft', under: 42, title: 'Hardly a mark', words: 'Come down on three small pads, and spend no more than 42 kilos.' },
    { id: 'watch', kind: 'place', at: [-2.0, -93.7, 4], title: 'The big window', words: 'Walk out to the hut on the plain, and wave at whoever is on watch.' },
    { id: 'heron', kind: 'photo', of: [-26, 18, -112], from: 130, title: 'A needle on the plain', words: 'Bring back a picture of the rocket on its pad.' }
  ],
  jungle: [
    { id: 'treetop', kind: 'run', trial: 'treetop', under: 60, title: 'Over the canopy', words: 'Run the treetop way in one minute.' },
    { id: 'song', kind: 'tell', what: 'song', row: /songs/i, title: 'Stand and listen', words: 'Stand still near a small bird until it sings.' },
    { id: 'nest', kind: 'place', at: [58.5, 84, 9, 19.6], title: 'A nest for one', words: 'Climb the fallen giant to the platform in the first tree.' },
    { id: 'bridge', kind: 'place', at: [4, 37, 5], sky: 'rain', title: 'Rain on the bridge', words: 'Let it rain, and stand in the middle of the rope bridge.' },
    { id: 'temple', kind: 'photo', of: [0, 24, -34], from: 95, title: 'Asleep under roots', words: 'Bring back a picture of the temple.' },
    { id: 'cat', kind: 'cat', title: 'By the great stair', words: 'Find the temple cat, and stroke it.' },
    { id: 'white', kind: 'run', trial: 'white', under: 32, title: 'White water', words: 'Take the raft down the three steps in 32 seconds.' },
    { id: 'faces', kind: 'tell', what: 'riverecho', row: /Down the river/, title: 'Ask the stone faces', words: 'Float into the canyon of faces and blow the shell. Somebody answers.' },
    { id: 'paint', kind: 'tell', what: 'riverpic', row: /Down the river/, title: 'One for Orla', words: 'Go down the river, stop where you like it best, and let Orla paint it.' },
    { id: 'mouth', kind: 'tell', what: 'mouth', row: /Down the river/, title: 'All the way to the sea', words: 'Bring the raft to the village at the mouth of the river.' }
  ],
  roofs: [
    { id: 'skyline', kind: 'run', trial: 'skyline', under: 80, title: 'The skyline, neatly', words: 'Run the skyline in 1:20.' },
    { id: 'parcel', kind: 'tell', what: 'parcel', least: 2, row: /^A /, title: 'One more parcel', words: 'Bring somebody a parcel and earn a tip of two.' },
    { id: 'moves', kind: 'tell', what: 'moves', least: 6, title: 'Six in one go', words: 'Chain six moves without stopping.' },
    { id: 'garden', kind: 'place', at: [-70, 64, 7], sky: 'dawn', title: 'Dew on the beans', words: 'Let the morning come, and be in the roof garden.' },
    { id: 'clock', kind: 'photo', of: [-112, 33, -108], from: 260, title: 'What time is it?', words: 'Bring back a picture of the clock tower.' },
    { id: 'cat', kind: 'cat', title: 'Two yellow eyes', words: 'Find the black cat behind the chimney, and stroke it.' }
  ],
  fair: [
    { id: 'late', kind: 'run', trial: 'late', under: 72, title: 'Nearly closing time', words: 'Get to the last ride in 1:12.' },
    { id: 'rings', kind: 'tell', what: 'rings', least: 4, row: /Hoopla/, title: 'Hoops', words: 'Score 4 at the hoopla.' },
    { id: 'tins', kind: 'tell', what: 'tins', least: 5, row: /Tin tumble/, title: 'Five tins', words: 'Knock down five tins with three balls.' },
    { id: 'corks', kind: 'tell', what: 'corks', least: 3, row: /Cork alley/, title: 'Three ducks', words: 'Hit three ducks at the cork alley.' },
    { id: 'ride', kind: 'tell', what: 'ride', row: /Every ride/, title: 'Go on, then', words: 'Get on any ride at the fair.' },
    { id: 'wheel', kind: 'photo', of: [-3, 17.6, -56], from: 110, title: 'The big wheel', words: 'Bring back a picture of the big wheel.' },
    { id: 'cat', kind: 'cat', title: 'Lucky colours', words: 'Find the fair\'s own cat, and stroke it.' },
    { id: 'polite', kind: 'tell', what: 'haunt', least: 4, row: /Polite ghosts/, title: 'Good manners', words: 'Light up four polite ghosts in one ride through the dark.' },
    { id: 'boo', kind: 'tell', what: 'boo', least: 9, row: /under a sheet/, title: 'Short of one ghost', words: 'Score 9 in a shift under a sheet.' }
  ],
  fox: [
    { id: 'year', kind: 'run', trial: 'year', under: 88, title: 'A year in a minute or so', words: 'Run through the year in 1:28.' },
    { id: 'pounce', kind: 'tell', what: 'pounce', least: 1, title: 'Nose first', words: 'Pounce, and land on the rustle.' },
    { id: 'fall', kind: 'place', at: [-86, 13, 8], title: 'The little fall', words: 'Follow the brook to where it drops.' },
    { id: 'hill', kind: 'place', at: [0, 0, 11], sky: 'night', title: 'The stones at night', words: 'Let the night come, and sit among the standing stones.' },
    { id: 'barn', kind: 'photo', of: [101, 6, -13], from: 55, title: 'Where people live', words: 'Bring back a picture of the barn.' },
    { id: 'cat', kind: 'cat', title: 'Nose to nose', words: 'Find the old farm cat, and touch noses.' },
    { id: 'giant', kind: 'place', at: [7.9, -32.5, 3.6], title: 'Under the great beech', words: 'Go and stand among the roots of the great beech, a little way down from the stones.' },
    { id: 'fallen', kind: 'place', at: [-14.5, -40.1, 3.2], title: 'The one that fell', words: 'Where autumn and summer meet, find the trunk that fell, and stand by its roots.' },
    { id: 'snag', kind: 'photo', of: [52, 5, -45], from: 36, title: 'The dead tree', words: 'Bring back a picture of the broken tree in the snow.' },
    { id: 'burrow', kind: 'place', at: [13.5, -47.5, 5], title: 'Two front doors', words: 'Find the bank with the burrows, among the beeches.' }
  ],
  train: [
    { id: 'late', kind: 'run', trial: 'late', under: 54, title: 'Late for the driver', words: 'Run right through the train and back in 54 seconds.' },
    { id: 'tea', kind: 'tell', what: 'tea', least: 60, row: /tea round/, title: 'Not a drop', words: 'Bring three rounds of tea with 60 in a hundred still in the cups.' },
    { id: 'mail', kind: 'tell', what: 'mail', least: 14, row: /night mail/, title: 'The bag on the hook', words: 'Score 14 for the night mail at the big door.' },
    { id: 'comet', kind: 'tell', what: 'comet', row: /comet/, title: 'A star with a tail', words: 'Find the comet through the telescope on the end platform.' },
    { id: 'piano', kind: 'tell', what: 'piano', least: 12, title: 'Twelve notes', words: 'Play twelve notes on the piano in the lounge.' },
    { id: 'snow', kind: 'place', at: [0, 1.3, 1.6], sky: 'snow', title: 'Out in the thick of it', words: 'Let thick snow come, and stand on the end platform.' },
    { id: 'dog', kind: 'photo', of: [1.22, .5, 87.9], from: 12, title: 'The guard\'s good dog', words: 'Bring back a picture of the dog in the luggage van.' },
    { id: 'cat', kind: 'cat', title: 'No ticket', words: 'Find the train\'s own cat, and stroke it.' }
  ],
  golf: [
    { id: 'nine', kind: 'run', trial: 'nine', under: 275, title: 'Nine before supper', words: 'All nine holes against the clock in 4:35.' },
    { id: 'par', kind: 'tell', what: 'hole', of: 'over', most: 0, title: 'As it should be', words: 'Finish any hole in par.' },
    { id: 'under', kind: 'tell', what: 'under', least: 1, row: /Under par/, title: 'The brave way', words: 'Finish a hole under par.' },
    { id: 'pond', kind: 'place', at: [.2, 0, 3], sky: 'moon', title: 'Moonlight on the ice', words: 'Let the lamps go out, and stand on the frozen pond of the snow village.' },
    { id: 'wheel', kind: 'photo', of: [23.0, 2.6, -22.8], from: 34, title: 'A very small big wheel', words: 'Bring back a picture of the big wheel on the last hole.' },
    { id: 'cat', kind: 'cat', title: 'Not a hill', words: 'Find who is asleep on the table, and stroke it.' }
  ],
  doors: [
    { id: 'breath', kind: 'run', trial: 'breath', under: 70, title: 'In and out', words: 'In at every door and out again in 1:10.' },
    { id: 'plane', kind: 'tell', what: 'plane', least: 1, row: /Paper planes/, title: 'By air, next door', words: 'Fold a paper plane in the hall, and fly it through an open door.' },
    { id: 'small', kind: 'tell', what: 'small', title: 'The size of a teapot', words: 'Behind the red door, walk through the tall doorway and look up.' },
    { id: 'morning', kind: 'place', at: [-2.75, 5.9, 2.2], sky: 'morning', title: 'First light', words: 'Let the morning come, and stand at a window in the hall.' },
    { id: 'moon', kind: 'photo', of: [100, 2.6, 198.6], from: 14, title: 'A moon under glass', words: 'Bring back a picture of the moon in the conservatory.' },
    { id: 'cat', kind: 'cat', title: 'It likes the tick', words: 'Find the cat of the house, and stroke it.' }
  ],
  paint: [
    { id: 'wet', kind: 'run', trial: 'wet', under: 84, title: 'Still wet', words: 'Draw one wet line from the pass to the lake in 1:24.' },
    { id: 'bloom', kind: 'tell', what: 'bloom', least: 12, title: 'A dozen awake', words: 'Paint until twelve trees or houses have come alive.' },
    { id: 'wood', kind: 'tell', what: 'wood', least: 5, row: /Little woods/, title: 'Five that were not drawn', words: 'Lay blue on yellow until five little trees stand there.' },
    { id: 'dusk', kind: 'tell', what: 'dusk', row: /Red in the sky/, title: 'Make it evening', words: 'Paint the sky red, and wait for the light to follow.' },
    { id: 'hill', kind: 'place', at: [10, -37, 7], sky: 'night', title: 'White stars', words: 'Let it be ink night, and stand under the great tree.' },
    { id: 'mill', kind: 'photo', of: [47, 23, 55], from: 60, title: 'Sails for a frame', words: 'Bring back a picture of the windmill.' },
    { id: 'cat', kind: 'cat', title: 'Finish the cat', words: 'Find the cat that was left half coloured, and stroke it.' }
  ],
  skate: [
    { id: 'home', kind: 'run', trial: 'home', under: 38, title: 'The long way down', words: 'Before the light goes: from the big steps to the front door in 38 seconds.' },
    { id: 'line', kind: 'tell', what: 'line', least: 1500, title: 'All in one breath', words: 'String tricks together until one line is worth 1,500.' },
    { id: 'two', kind: 'tell', what: 'two', least: 4000, row: /Two minutes/, title: 'Go everywhere', words: 'Score 4,000 in two minutes. The same trick twice counts less.' },
    { id: 'swim', kind: 'tell', what: 'swim', title: 'First one in', words: 'Let the morning after come, and jump into the deep end.' },
    { id: 'tower', kind: 'place', at: [-29.4, -5, 1.6, 3], sky: 'night', title: 'The bath by lamplight', words: 'Let the lamps come on, and stand on top of the diving tower.' },
    { id: 'fish', kind: 'photo', of: [-19.4, .1, -5], from: 22, title: 'Good nose, that fish', words: 'Bring back a picture of the great tiled fish.' },
    { id: 'cat', kind: 'cat', title: 'Who taught it?', words: 'Find the cat among the changing cabins, and stroke it.' }
  ],
  planets: [
    { id: 'houses', kind: 'run', trial: 'houses', under: 35, title: 'Round the houses', words: 'Six worlds and home again, through every ring, in 35 seconds.' },
    { id: 'round', kind: 'tell', what: 'round', row: /Once round/, title: 'Back where you began', words: 'Walk straight on, right round a world, until you are where you were.' },
    { id: 'comet', kind: 'tell', what: 'comet', row: /comet/, title: 'The last one tonight', words: 'Wait for the comet to come past, and jump on.' },
    { id: 'ball', kind: 'tell', what: 'ball', least: 3, row: /ball that comes back/, title: 'From behind', words: 'Throw the ball away from you, and catch it as it comes back. Three times.' },
    { id: 'keeper', kind: 'place', at: [-12.9, -18.4, 3.4, 5.3], sky: 'night', title: 'The light at night', words: 'Let the deep night come, and stand by the lighthouse.' },
    { id: 'tree', kind: 'photo', of: [10.1, 11, -18.5], from: 34, title: 'One tree, one world', words: 'Bring back a picture of the tree that is a whole wood.' },
    { id: 'cat', kind: 'cat', title: 'Twice before lunch', words: 'Find the cat beside the crooked house, and stroke it.' }
  ],
  giants: [
    { id: 'line', kind: 'run', trial: 'line', under: 30, title: 'A road of seven backs', words: 'From the last of the herd to the first in 30 seconds, and never touch the grass.' },
    { id: 'under', kind: 'tell', what: 'under', title: 'Something large overhead', words: 'Stand still on the ground while one of them walks right over you.' },
    { id: 'swing', kind: 'tell', what: 'swing', title: 'Higher than the pears', words: 'Find the swing in the tree on a back, and swing up as far as it goes.' },
    { id: 'found', kind: 'tell', what: 'found', least: 3, row: /Hide and seek/, title: 'It cannot stop giggling', words: 'Find Pebble three times running.' },
    { id: 'stars', kind: 'tell', what: 'stars', title: 'A warm bed that breathes', words: 'Climb onto a back, stand still, and lie down under the sky.' },
    { id: 'fall', kind: 'photo', of: [16, 14, -65], from: 46, title: 'Where the river begins', words: 'Bring back a picture of the waterfall in the narrow place.' },
    { id: 'cat', kind: 'cat', title: 'Burrs and all', words: 'Find the cat behind the old oak by the river, and stroke it.' }
  ]
};
export const ORDER = Object.keys(all);
export const CARDS = ORDER.flatMap(world => all[world].map(c => ({ ...c, world, id: world + ':' + c.id })));
