# ESP32 Bike Computer — wiring & firmware

Companion hardware guide for the *Hardware and Software Requirements Analysis*.
It connects the four peripherals from that document to one ESP32 dev board:

| Peripheral | Role | Bus |
|---|---|---|
| Hall effect sensor + neodymium magnet | Wheel speed & distance | 1 GPIO (interrupt) |
| MPU6050 | Incline (pitch angle) | I2C @ `0x68` |
| MAX30102 | Heart rate | I2C @ `0x57` |
| 1.8" ST7735 TFT (128×160) | Live readout | SPI |

The MPU6050 and MAX30102 have different I2C addresses, so they **share one
I2C bus** — no extra pins needed. The display gets the SPI bus to itself.

> **Golden rule: ESP32 GPIOs are NOT 5V tolerant.** Every signal wire that
> touches an ESP32 pin must sit at 3.3V. 5V is only ever allowed into the
> board's `VIN`/`5V` pin (or the regulator input), never into `3V3` or a GPIO.

## Full pin map (30-pin ESP32 DevKit V1)

### 1.8" ST7735 TFT — SPI

| TFT pin (typical label) | ESP32 pin | Note |
|---|---|---|
| VCC | 3V3 | Most 1.8" modules accept 3.3V directly |
| GND | GND | |
| SCK / CLK | GPIO 18 | Hardware VSPI clock |
| SDA / MOSI / DIN | GPIO 23 | Hardware VSPI MOSI |
| CS | GPIO 5 | Chip select |
| DC / A0 / RS | GPIO 2 | Data/command select |
| RST / RESET | GPIO 4 | |
| LED / BL / BLK | 3V3 | Backlight; add ~100Ω in series if your module has no onboard resistor |

### MPU6050 (GY-521 module) — I2C

| MPU6050 pin | ESP32 pin |
|---|---|
| VCC | 3V3 |
| GND | GND |
| SDA | GPIO 21 |
| SCL | GPIO 22 |
| AD0 | GND (or leave floating) → address `0x68` |
| INT | not used |

### MAX30102 — I2C (same two wires as the MPU6050)

| MAX30102 pin | ESP32 pin |
|---|---|
| VIN | 3V3 |
| GND | GND |
| SDA | GPIO 21 (shared with MPU6050) |
| SCL | GPIO 22 (shared with MPU6050) |
| INT | not used |

On a breadboard, run one SDA rail and one SCL rail and drop both sensors onto
them. Most GY-521 and MAX30102 breakout boards already carry 4.7k–10k pull-up
resistors on SDA/SCL, so you normally need **no external I2C pull-ups**. If
you ever use bare chips instead of breakout modules, add 4.7kΩ from SDA→3V3
and SCL→3V3 (one pair for the whole bus, not per device).

### Hall effect sensor

Two common cases — check which one you have:

**A3144 / OH3144 bare 3-pin sensor** (needs ≥4.5V supply, open-collector
output — the safe way to mix a 5V part with a 3.3V ESP32):

| A3144 pin | Connect to |
|---|---|
| VCC (pin 1) | 5V |
| GND (pin 2) | GND |
| OUT (pin 3) | GPIO 27 **plus** a 10kΩ pull-up resistor from GPIO 27 → **3V3** |

The open-collector output only ever pulls the line to GND; the 10k pull-up to
3.3V (never to 5V!) sets the idle level, so the ESP32 sees clean 0V/3.3V.

**KY-003 / 3144-based module with onboard resistor:** power it from **3V3**
(most work fine at 3.3V), signal `S` → GPIO 27, no external resistor needed.
If it's unreliable at 3.3V, fall back to the bare-sensor wiring above.

Mount the neodymium magnet on a spoke so it passes 5–10mm from the sensor
face once per wheel revolution. The A3144 is unipolar — one magnet pole
triggers it, so if you get no pulses, flip the magnet over.

### Power

Simplest and recommended for the breadboard phase: feed the 5V battery into
the dev board's **VIN** pin (+ battery − to GND). The board's onboard
regulator makes the 3.3V, and you take 3V3/GND rails for all the sensors from
the board.

If you use the MCP1700-3302E from the requirements doc instead:

| MCP1700 pin (flat face toward you, legs down) | Connect to |
|---|---|
| 1 — GND | Battery − and common GND |
| 2 — VIN | Battery + (5V) |
| 3 — VOUT | ESP32 `3V3` pin and the 3.3V sensor rail |

Put a 1µF ceramic capacitor from VIN→GND and another from VOUT→GND, close to
the regulator. **Caveat:** the MCP1700 is rated 250mA. That is enough for
this system *only with Wi-Fi and Bluetooth off* (the sketch never enables
them); an ESP32 doing Wi-Fi can spike past 400mA and will brown-out. Also
note that when you power the `3V3` pin directly you bypass the dev board's
USB power path — never have USB plugged in and battery power connected at the
same time unless your board has a protection diode (many clones don't).

## Breadboard checklist

1. ESP32 across the breadboard's centre channel (on a 30-pin board both pin
   rows stay usable; on wide 38-pin boards you may need two breadboards).
2. Red rail = 3V3, blue rail = GND, from the ESP32. Add a *separate* 5V rail
   only if you use the bare A3144.
3. Wire the display's 8 lines, then the shared I2C pair, then the hall sensor.
4. Double-check: nothing 5V touches a GPIO; every module GND goes to common GND.
5. Power over USB first for testing — battery/regulator comes last.

## Firmware

`BikeComputer/BikeComputer.ino` is a complete Arduino sketch. Board setup:

1. Arduino IDE → Boards Manager → install **esp32 by Espressif Systems**;
   select **ESP32 Dev Module**.
2. Library Manager, install:
   - **Adafruit ST7735 and ST7789 Library** (pulls in Adafruit GFX + BusIO)
   - **Adafruit MPU6050** (pulls in Adafruit Unified Sensor)
   - **SparkFun MAX3010x Pulse and Proximity Sensor Library**
3. Set `WHEEL_CIRCUMFERENCE_M` at the top of the sketch to your wheel's
   rolling circumference (measure: one full tyre revolution along the ground,
   in metres — e.g. ~2.10 for a 700×25c road wheel).
4. Upload at 115200 baud; the serial monitor prints the same values the TFT
   shows, which is handy before the display is wired.

What the sketch does:

- **Speed/distance** — hardware interrupt on GPIO 27 counts magnet passes,
  with a 40ms lockout so one pass can't double-count; speed decays to zero
  if no pulse arrives for 3 seconds (i.e. you stopped).
- **Incline** — pitch angle from the MPU6050 accelerometer, low-pass
  filtered so road buzz doesn't make the number dance. Hold the bike level
  and it should read ≈0°; a `PITCH_OFFSET_DEG` constant lets you trim
  mounting tilt.
- **Heart rate** — SparkFun beat-detection over the MAX30102's IR channel,
  averaged over the last 4 beats; shows `--` until a finger is on the sensor.
- **Display** — updates 4×/second, redrawing only the value areas (no
  full-screen clear, so no flicker).

Each sensor is initialised independently: if one is missing or miswired the
sketch reports it on screen/serial and keeps running with the others, which
makes bring-up on the breadboard much less frustrating.
