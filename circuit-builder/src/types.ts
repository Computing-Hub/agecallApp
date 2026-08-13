/** Electrical role a pin plays in the (simplified) simulation. */
export type PinRole =
  | 'io' // board digital pin (in/out depending on sketch)
  | 'ain' // board analog input
  | 'pwr' // board power rail source (level = analog units, 0-1023)
  | 'gnd-src' // board ground source
  | 'vcc' // component power input
  | 'gnd' // component ground input
  | 'out' // component signal output (value depends on part kind + props)
  | 'trig' // ultrasonic trigger input (measurement is automatic in this sim)
  | 'echo' // ultrasonic echo output, read with pulseIn()
  | 'passive'; // no source of its own (LED legs, button contacts, buzzer)

export interface PinDef {
  id: string;
  label: string;
  /** Offset from the part's top-left corner. */
  x: number;
  y: number;
  role: PinRole;
  /** For 'pwr' pins: the level (0-1023 analog units) this rail supplies. */
  level?: number;
}

export type PartCategory = 'Boards' | 'Inputs & Sensors' | 'Outputs';

export type PropValue = string | number | boolean;

export interface PartDef {
  kind: string;
  name: string;
  category: PartCategory;
  /** One-line description shown in the palette tooltip / inspector. */
  blurb: string;
  w: number;
  h: number;
  pins: PinDef[];
  defaultProps: Record<string, PropValue>;
  isBoard?: boolean;
}

export interface PartInstance {
  id: string;
  kind: string;
  x: number;
  y: number;
  props: Record<string, PropValue>;
  /** Sketch source — only present on microcontroller boards. */
  code?: string;
}

export interface PinRef {
  partId: string;
  pinId: string;
}

export interface Wire {
  id: string;
  a: PinRef;
  b: PinRef;
  color: string;
}

export interface Project {
  parts: PartInstance[];
  wires: Wire[];
}

export interface ConsoleLine {
  text: string;
  isError: boolean;
}
