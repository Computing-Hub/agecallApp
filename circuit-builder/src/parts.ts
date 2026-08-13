import type { PartDef, PartInstance, PinDef } from './types';

/** Build a horizontal row of pins spaced 16px apart. */
function pinRow(
  ids: Array<[id: string, role: PinDef['role'], level?: number]>,
  y: number,
  startX = 20,
): PinDef[] {
  return ids.map(([id, role, level], i) => ({
    id,
    // A second ground pin gets a unique id but reads "GND" on the silkscreen.
    label: id === 'GND2' ? 'GND' : id,
    x: startX + i * 16,
    y,
    role,
    ...(level !== undefined ? { level } : {}),
  }));
}

export const DEFAULT_SKETCH = `// Arduino-style JavaScript sketch.
// Available: pinMode, digitalWrite, digitalRead, analogWrite (0-255),
// analogRead (0-1023), pulseIn(echoPin), delay(ms) — remember to "await" it,
// millis(), print(...), map(x, a, b, c, d), constrain(x, a, b),
// HIGH, LOW, OUTPUT, INPUT, INPUT_PULLUP.
//
// Pins are named like 'D13' or 'A0' (a bare number 13 means 'D13').

function setup() {
  pinMode('D13', OUTPUT);
}

async function loop() {
  digitalWrite('D13', HIGH);
  await delay(500);
  digitalWrite('D13', LOW);
  await delay(500);
}
`;

export const PART_DEFS: PartDef[] = [
  {
    kind: 'uno',
    name: 'Arduino Uno',
    category: 'Boards',
    blurb: 'Classic 5V board — 12 digital pins, 6 analog inputs.',
    w: 240,
    h: 150,
    isBoard: true,
    pins: [
      ...pinRow(
        [
          ['GND2', 'gnd-src'],
          ['D13', 'io'],
          ['D12', 'io'],
          ['D11', 'io'],
          ['D10', 'io'],
          ['D9', 'io'],
          ['D8', 'io'],
          ['D7', 'io'],
          ['D6', 'io'],
          ['D5', 'io'],
          ['D4', 'io'],
          ['D3', 'io'],
          ['D2', 'io'],
        ],
        12,
      ),
      ...pinRow(
        [
          ['3V3', 'pwr', 675],
          ['5V', 'pwr', 1023],
          ['GND', 'gnd-src'],
          ['A0', 'ain'],
          ['A1', 'ain'],
          ['A2', 'ain'],
          ['A3', 'ain'],
          ['A4', 'ain'],
          ['A5', 'ain'],
        ],
        138,
      ),
    ],
    defaultProps: {},
  },
  {
    kind: 'esp32',
    name: 'ESP32 DevKit',
    category: 'Boards',
    blurb: '3.3V WiFi-class board (simulated pins only).',
    w: 200,
    h: 120,
    isBoard: true,
    pins: [
      ...pinRow(
        [
          ['3V3', 'pwr', 675],
          ['GND2', 'gnd-src'],
          ['D4', 'io'],
          ['D5', 'io'],
          ['D12', 'io'],
          ['D13', 'io'],
          ['D14', 'io'],
        ],
        12,
      ),
      ...pinRow(
        [
          ['A0', 'ain'],
          ['A3', 'ain'],
          ['A6', 'ain'],
          ['GND', 'gnd-src'],
        ],
        108,
      ),
    ],
    defaultProps: {},
  },
  {
    kind: 'button',
    name: 'Push button',
    category: 'Inputs & Sensors',
    blurb: 'Bridges its two pins while the red cap is held down.',
    w: 56,
    h: 56,
    pins: [
      { id: 'P1', label: '1', x: 12, y: 48, role: 'passive' },
      { id: 'P2', label: '2', x: 44, y: 48, role: 'passive' },
    ],
    defaultProps: { pressed: false },
  },
  {
    kind: 'potentiometer',
    name: 'Potentiometer',
    category: 'Inputs & Sensors',
    blurb: 'Twist knob: OUT sweeps 0-1023 (needs VCC + GND).',
    w: 72,
    h: 68,
    pins: [
      { id: 'VCC', label: 'VCC', x: 12, y: 60, role: 'vcc' },
      { id: 'OUT', label: 'OUT', x: 36, y: 60, role: 'out' },
      { id: 'GND', label: 'GND', x: 60, y: 60, role: 'gnd' },
    ],
    defaultProps: { value: 512 },
  },
  {
    kind: 'ldr',
    name: 'Light sensor (LDR)',
    category: 'Inputs & Sensors',
    blurb: 'OUT rises with the light level slider.',
    w: 72,
    h: 62,
    pins: [
      { id: 'VCC', label: 'VCC', x: 12, y: 54, role: 'vcc' },
      { id: 'OUT', label: 'OUT', x: 36, y: 54, role: 'out' },
      { id: 'GND', label: 'GND', x: 60, y: 54, role: 'gnd' },
    ],
    defaultProps: { light: 60 },
  },
  {
    kind: 'temp',
    name: 'Temperature sensor',
    category: 'Inputs & Sensors',
    blurb: 'OUT maps -10..50 °C onto 0-1023.',
    w: 72,
    h: 62,
    pins: [
      { id: 'VCC', label: 'VCC', x: 12, y: 54, role: 'vcc' },
      { id: 'OUT', label: 'OUT', x: 36, y: 54, role: 'out' },
      { id: 'GND', label: 'GND', x: 60, y: 54, role: 'gnd' },
    ],
    defaultProps: { temp: 21 },
  },
  {
    kind: 'pir',
    name: 'PIR motion sensor',
    category: 'Inputs & Sensors',
    blurb: 'Click the dome to toggle motion; OUT goes HIGH.',
    w: 80,
    h: 66,
    pins: [
      { id: 'VCC', label: 'VCC', x: 16, y: 58, role: 'vcc' },
      { id: 'OUT', label: 'OUT', x: 40, y: 58, role: 'out' },
      { id: 'GND', label: 'GND', x: 64, y: 58, role: 'gnd' },
    ],
    defaultProps: { motion: false },
  },
  {
    kind: 'ultrasonic',
    name: 'Ultrasonic HC-SR04',
    category: 'Inputs & Sensors',
    blurb: 'Distance slider; read ECHO with pulseIn(pin) / 58 → cm.',
    w: 112,
    h: 66,
    pins: [
      { id: 'VCC', label: 'VCC', x: 16, y: 58, role: 'vcc' },
      { id: 'TRIG', label: 'TRIG', x: 42, y: 58, role: 'trig' },
      { id: 'ECHO', label: 'ECHO', x: 68, y: 58, role: 'echo' },
      { id: 'GND', label: 'GND', x: 94, y: 58, role: 'gnd' },
    ],
    defaultProps: { distance: 50 },
  },
  {
    kind: 'led',
    name: 'LED',
    category: 'Outputs',
    blurb: 'Lights when A(node) is driven HIGH and C(athode) reaches GND.',
    w: 48,
    h: 72,
    pins: [
      { id: 'A', label: 'A', x: 14, y: 64, role: 'passive' },
      { id: 'C', label: 'C', x: 34, y: 64, role: 'passive' },
    ],
    defaultProps: { color: 'red' },
  },
  {
    kind: 'buzzer',
    name: 'Buzzer',
    category: 'Outputs',
    blurb: 'Beeps (visually + audibly) when + is HIGH and − reaches GND.',
    w: 56,
    h: 68,
    pins: [
      { id: 'POS', label: '+', x: 16, y: 60, role: 'passive' },
      { id: 'NEG', label: '−', x: 40, y: 60, role: 'passive' },
    ],
    defaultProps: {},
  },
];

const defs = new Map(PART_DEFS.map((d) => [d.kind, d]));

export function defByKind(kind: string): PartDef | undefined {
  return defs.get(kind);
}

let counter = 0;

export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter}`;
}

export function createPart(kind: string, x: number, y: number): PartInstance {
  const def = defs.get(kind);
  if (!def) throw new Error(`Unknown part kind: ${kind}`);
  return {
    id: newId(kind),
    kind,
    x,
    y,
    props: { ...def.defaultProps },
    ...(def.isBoard ? { code: DEFAULT_SKETCH } : {}),
  };
}
