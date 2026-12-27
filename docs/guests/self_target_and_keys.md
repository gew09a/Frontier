# Targeting oneself, and keys (`self_target_and_keys`)

Two things in one, because both live in the bindings and the HUD's keys.

# Targeting oneself

Asked for by a player: "select yourself as the target for helpful spells like heals".

## What was there already
F1 targets yourself, Alt+1 to = casts the first bar on yourself, and a heal without a friend as target lands on you. The server accepts all of it and has not been changed. Only the key list in the settings said so.

## What is new
- A click on your own frame targets you. It lights up like a party member's, shows its key, and says in its tip where heals go.
- A click on your own character does the same if nobody else is under the cursor. **Not while a living enemy is your target**, in a fight or on the way to one: your back is in the middle of the picture, and a missed click must not cost you the fight. The frame and F1 work in a fight, too.
- Alt+Shift+1 to = casts the second bar on yourself. What a talent teaches goes to the first free place, which can be up there.
- The tip of a spell for friends says whom it goes to, and the key that sends it to you.

No number of a fight has changed, and nothing goes over the wire that did not before.

## Not sure
- On Windows with two keyboard layouts, Alt+Shift can switch between them when it is let go. Not tried.
- Only looked at in Chromium.

# Keys

Asked for by a player who has his second bar on Ctrl instead of Shift and jumps with the wheel.

## What was there already
`input/bindings.ts` could change and store keys, but nothing called it: the settings only listed them. The game and the HUD each had a copy, and the HUD's own keys (C, B, M ...) were written into `ui/keys.ts`.

## What is new
- **Settings, Keys**: click a key, press another. Two places for everything, three at most. Delete takes a key away, Esc leaves it. What lost its key by it is named. "Standard keys" puts all back.
- **A whole row at once**: the second bar, and the first bar on oneself, on Shift, Ctrl or Alt. If the other row had that, they change places.
- **The mouse**: `WheelUp`, `WheelDown`, `Mouse3` to `Mouse5` are chords like any other. Zoom is an action (`zoomIn`, `zoomOut`) with Page up and Page down as well, so whoever takes the wheel can still zoom.
- **The HUD's keys** are in the same map (`HUD_ACTIONS`), or one key could have meant two things. `UI_KEYS` is made from it. What prints a key (bar, menu, party, hints) follows at once (`ui.onKeys`).
- **Ctrl held down**: once anything is on Ctrl, moving and jumping go on with it held (Ctrl+A would have stopped the feet and marked the page). Nobody else notices a difference.
- **Ctrl+W** closes the tab, W is for running, and no page can prevent it. With Ctrl held and something bound to it, the browser asks first. Never otherwise.
- Esc closes the settings after a click on one of the round choices (graphics, look). It did not: such a button counted as a text field.

Stored under `frontier.bindings.2` as before, in the browser, and only what differs from the standard. Nothing goes to the server.

## What a page can have
Measured with real key presses (xdotool) in Chrome 159 on Linux, three tabs open, a page that claims everything:
- arrive, and the tab stays: Ctrl with 1 3 9 (all of 1 2 3 8 9 0 - = arrive), Ctrl with A S D E Q F R P, Alt with 1, F1 F3 F5 F6 F10 F12, wheel with or without Ctrl or Shift, middle and side buttons
- never arrive: Ctrl with W, T, N, Tab, Page up, Page down; Ctrl+Shift+N

Then the game itself in such a window: Ctrl+1 and Ctrl+3 cast from the second bar, the wheel jumped 2 m high and the camera stayed, Ctrl+W asked.
The Windows version opens the same page in the ordinary browser (`scripts/pack/launch.mjs`), so the same holds there.

## Not measured
- Windows, macOS, Chromebooks, Edge, Firefox, Safari. Chromium's source reserves the same commands on all systems, and none but full screen itself in full screen; Firefox marks new tab, new window and close as reserved, and not Ctrl+1 to 9.
- Full screen would not start on the test machine.
- A trackpad with something other than zoom on the wheel: it fires once per half a notch and keeps firing while it glides.
- Two people at one browser share their keys.
