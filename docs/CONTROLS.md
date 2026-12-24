# Controls

The layout follows the owner's own standard: a big-screen, controller-first game that is just as native on a keyboard and mouse and on a phone. `engine/input/input.js` holds every action in one table, so a change there changes the game, the prompts and the Controls page together.

## Rules every world keeps

1. **A controller comes first.** DualSense or anything with the standard mapping. PlayStation pictures by default, Xbox ones in the menu. Nothing sits on the PS button. The touchpad click always has another button that does the same.
2. **Same button, same job.** Cross jumps, goes or confirms. Circle goes back. Triangle uses the thing in front of you. R2 and L2 are the throttle and the brake, with the full range of the trigger. Options opens the menu. L1 and R1 turn its pages.
3. **Prompts follow what was touched last,** and always come from `input.chip('use')`, never from words typed into a world.
4. **Keyboard and mouse are native.** The mouse looks, a click takes the pointer and Esc gives it back. If a page may not take the pointer, dragging looks instead. No Ctrl beside W A S D.
5. **Touch is not a pretend controller.** The stick appears under the left thumb, its rim sprints, the other half of the screen looks, two fingers change the camera's distance, and it works held upright or on its side. Buttons that only sometimes do something appear only then, with a word on them. Everything is at least 44 px, most is 60 or more.
6. **A finger that slides off cancels.** Jump acts as you press; use acts as you lift, and only if the finger stayed near.
7. **Touch help stays on touch.** With "Helping hand" on, a phone pedals, throttles and sprints for you and swings the camera round. A controller or keyboard never gets that help.
8. **The press that closes a menu does nothing else.**
9. **Losing the controller pauses.** So does leaving the page or giving the pointer back.
10. **Text is big enough for a sofa.** Type grows with the screen, and "Large" text is in the menu.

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

## Adding an action

Add it to the scheme with its keys, buttons and touch slot:

```js
wave: { keys: ['KeyG'], pad: [13], label: 'Wave', touch: { kind: 'press', icon: 'bell', slot: 3 } }
```

Then ask for it in the world with `W.input.pressed('wave')`. The hint list, the Controls page and the touch button appear by themselves.
