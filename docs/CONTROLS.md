# Controls

The layout follows the owner's own standard: a big-screen, controller-first game that is just as native on a keyboard and mouse and on a phone. `engine/input/input.js` holds every action in one table, so a change there changes the game, the prompts and the Controls page together.

## Rules every world keeps

1. **A controller comes first.** DualSense or anything with the standard mapping. PlayStation pictures by default, Xbox ones in the menu. Nothing sits on the PS button. The touchpad click always has another button that does the same.
2. **Same button, same job.** Cross jumps, goes or confirms. Circle goes back. Triangle uses the thing in front of you. R2 and L2 are the throttle and the brake, with the full range of the trigger. Options opens the menu. L1 and R1 turn its pages.
3. **Prompts follow what was touched last,** and always come from `input.chip('use')`, never from words typed into a world.
4. **Keyboard and mouse are native.** The mouse looks, a click takes the pointer and Esc gives it back. If a page may not take the pointer, dragging looks instead. No Ctrl beside W A S D.
5. **Touch is not a pretend controller.** The stick appears under the left thumb, its rim sprints, the other half of the screen looks, two fingers change the camera's distance, and it works held upright or on its side. Buttons that only sometimes do something appear only then, with a word on them. Everything is at least 48 px, most is 60 or more, and no two are closer than 12, at every button size. A finger turns the view by the centimetre, not by the share of the screen, so it feels the same upright and on its side. The first time, a short hint shows where each thumb goes and leaves once both have been tried.
6. **A finger that slides off cancels.** Jump acts as you press; use acts as you lift, and only if the finger stayed near.
7. **Touch help stays on touch.** With "Helping hand" on, a phone pedals, throttles and sprints for you and swings the camera round. A controller or keyboard never gets that help.
8. **The press that closes a menu does nothing else.**
9. **A buzz is short and rare.** Where a controller rumbles, a phone that can buzz does so for 12 to 55 thousandths of a second, and "Buzz" on the Controls page turns it off.
10. **Losing the controller pauses.** So does leaving the page or giving the pointer back. With two players a line says whose it was, and the game waits for that one.
11. **Text is big enough for a sofa.** Type grows with the screen, and Settings makes it larger, up to a third again. On a phone nothing is under 13 px. Words over the picture stand on one dark label, so that they can be read over snow and sun.
12. **Comforts are found and understood by a ten year old.** Settings is one page, on the first screen and in every world: size of the words, colour of the mark, less movement, sounds in words, a slider each for music, effects and voices with a button to hear them, sticks swapped, press once instead of holding. Its rows are in `engine/ui/settings.js`.

## Schemes

| | On foot | Bike | Boat | Sled | Swimming |
| --- | --- | --- | --- | --- | --- |
| Left stick / W A S D | Walk, run | Steer | Steer | Lean | Swim where you look |
| R2 / W | Sprint | Pedal | Throttle | Tuck | Kick harder |
| L2 / S | | Brake | Astern | Dig in heels | Dive |
| Cross / Space | Jump | Sprint (Shift), bell (Space) | Full ahead (Shift), horn (Space) | Hop | Rise |
| Square | Use | Bell | Horn | | Ring of light |
| Triangle / E | Use | Get off | Use | Get off | Use |
| Create or touchpad / Tab | Show the way | Show the way | Show the way | Show the way | |
| R3 / V | Camera distance | Camera distance | Camera distance | Camera distance | Camera distance |

## Taking a picture

In every world: "Take a picture" in the menu, up on the direction pad, or T. Time stands still and the camera flies free, up to 12 m from you.

| | Controller | Keys and mouse | Touch |
| --- | --- | --- | --- |
| Fly, look | Left stick, right stick | W A S D, mouse | Left thumb, right thumb |
| Up, down | Direction pad up, down | E, Q | Two round buttons |
| Closer, wider | R2, L2 | R, F, wheel | Two fingers |
| Lean the camera | L1, R1 | Z, X | On the sheet |
| Sharp here | Square | C | Tap the picture |
| Another light | Direction pad left, right | G, H | On the sheet |
| The sheet of choices | Triangle | T | Round button |
| Take it | Cross | Space or click | Big round button |
| Put it away | Circle | Esc | Round button in the corner |

The passport opens from the first screen (Square, X, or its button) and from the menu of every world. Left and right turn its pages, down goes to the pictures.

## Two players

A second controller is noticed, and a line says so. Options or any face button on it joins as player two; so does "Two players" on the Game page, where one of the two may also hold the keyboard and mouse. The same page swaps who holds what, chooses how the screen is shared, and lets player two leave. By touch there is one player, and nothing is said about it.

Each player has an `Input` of their own, with its own scheme, prompts, rumble and pictures of buttons:

- `W.input` is always the input of whoever the code runs for. Do not reach past it: no `navigator.getGamepads()`, no key listeners of your own, no `app.input`.
- `input.own` says what it listens to: `null` for everything (one player), `{ pad: 1 }` for one controller, `{ keys: true }` for keyboard and mouse. A player on a controller of their own never hears the keyboard, and the other way round.
- `input.chip('use')` gives the right button for that player, so two people can see two different pictures for the same thing. Ask for it when the words are shown, not when the world opens.
- In a menu both can steer. What pressed a button to open or close the menu does nothing else, on either device.
- Actions are asked for as before: `pressed`, `held`, `value`, `move`, `look`. `eat('use')` takes a press from that player only.
- `test`: `P.pad()` twice in `tests/page.mjs` gives two controllers: `P.pad()` and `P.pad({ index: 1 })`.

## Adding an action

Add it to the scheme with its keys, buttons and touch slot:

```js
wave: { keys: ['KeyG'], pad: [13], label: 'Wave', touch: { kind: 'press', icon: 'bell', slot: 3 } }
```

Then ask for it in the world with `W.input.pressed('wave')`. The hint list, the Controls page and the touch button appear by themselves.
