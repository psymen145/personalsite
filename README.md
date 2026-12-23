Simon Personal Website

Live at https://psymen145.github.io/personalsite/

## Walking through the brownstone

Step inside and use **W/S** to walk forward or backward and **A/D** to sidestep.
The up and down arrows also move, and the left and right arrows turn.
Drag to look around. On a touchscreen, move the joystick with one thumb and
swipe the scene with the other.

Walk up the stairs to reach the roof or through the door under them for
the workshop. Walk back through the door on either floor to return.
Press **E** or tap the gold button to use the nearby door or read the room’s
résumé section. **Escape** closes the section in place. **H** or **Hall**
returns to the entrance. The room buttons still work as shortcuts.

For a local preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from
the repository root and open http://127.0.0.1:8000/.

Run the floor plan tests with `node --test tests/floorplan.test.mjs` (Node.js 22.7+).
