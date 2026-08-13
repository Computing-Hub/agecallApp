# Circuit Studio

A Fritzing/Tinkercad-style **virtual microcontroller lab** that runs entirely in the
browser: drag boards and sensors onto a canvas, wire pins together, and run
Arduino-style sketches against a live simulation.

Like its sibling app (AgeCall, at the repo root), it is a **backend-free static
site** — build it once and host it on GitHub Pages, Cloudflare Pages, or any dumb
static host. Projects autosave to `localStorage` and can be exported/imported as
JSON.

## Running it

```bash
cd circuit-builder
npm install
npm run dev      # Vite dev server on 0.0.0.0:3001
npm run lint     # tsc --noEmit (strict)
npm run build    # vite build -> dist/
```

Like the parent app, `VITE_BASE=/some/subpath/ npm run build` produces a build
that works from a GitHub Pages project subpath.

## What's in the box

| Category | Parts |
| --- | --- |
| Boards | Arduino Uno, ESP32 DevKit |
| Inputs & sensors | Push button, potentiometer, light sensor (LDR), temperature sensor, PIR motion sensor, ultrasonic HC-SR04 |
| Outputs | LED (4 colors), buzzer (visual + Web Audio beep) |

## How to use it

1. **Add parts** — click them in the left palette, then drag them into place.
2. **Wire** — click a pin, then click another pin. Escape cancels; clicking a
   wire selects it (recolor or delete it in the Inspector); Delete removes the
   selection.
3. **Code** — select a board and edit its sketch in the Code panel. Sketches are
   Arduino-style JavaScript: define `setup()` and `loop()`, and use `pinMode`,
   `digitalWrite`, `digitalRead`, `analogWrite`, `analogRead`, `pulseIn`,
   `delay(ms)` (remember to `await` it), `millis`, `print`, `map`, `constrain`,
   plus `HIGH/LOW/OUTPUT/INPUT/INPUT_PULLUP`. Pins are `'D13'`, `'A0'`, or bare
   numbers.
4. **Run** — press ▶ Run. Sensors are interactive while running: hold a button's
   red cap, click a PIR dome, or use the Inspector sliders. `print(...)` output
   and sketch errors land in the Console panel.

The first launch loads a demo: an Uno blinking an LED on `D13`.

## The simulation model (deliberately simple)

- Wires (plus *pressed* push buttons) merge pins into **nets**; a net's level is
  the strongest active source on it, in analog units 0–1023 (5V rail = 1023,
  3.3V = 675, `digitalWrite HIGH` = 1023, sensor outputs in between).
- A net is **grounded** only if it reaches a board GND pin.
- Sensors with VCC/GND pins only output a signal when actually powered — VCC net
  HIGH and GND net grounded — so miswired circuits fail the way they teach.
- An LED lights when its anode net is driven and its cathode net is grounded;
  brightness follows the level, so `analogWrite` PWM dims it. The buzzer beeps
  under the same condition on its + / − pins.
- The ultrasonic sensor is read with `pulseIn(echoPin)`, which returns the echo
  time in µs (≈ distance in cm × 58), like a real HC-SR04; triggering is
  handled automatically.
- There is no resistance or current modeling — no resistors needed, nothing can
  "burn out". It's a teaching model, not SPICE.

Sketches run sandboxed-ish via `new Function` in the page itself (fine for a
local teaching tool; don't paste sketches you don't trust). A yield between
`loop()` iterations keeps a `delay`-free loop from freezing the tab.
