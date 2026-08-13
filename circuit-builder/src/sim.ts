import { defByKind } from './parts';
import type { PartInstance, PinDef, Wire } from './types';

export const HIGH_THRESHOLD = 512;

export interface NetInfo {
  /** Resolved level in analog units, 0-1023. */
  value: number;
  /** True when the net reaches a ground pin. */
  grounded: boolean;
  /** True when at least one source is actively driving the net. */
  hasHot: boolean;
}

const FLOATING: NetInfo = { value: 0, grounded: false, hasHot: false };

/** Thrown into user sketches to unwind them when the simulation stops. */
class StopSignal extends Error {
  constructor() {
    super('simulation stopped');
  }
}

interface PinLocation {
  part: PartInstance;
  pin: PinDef;
}

function pinKey(partId: string, pinId: string): string {
  return `${partId}:${pinId}`;
}

/**
 * A deliberately simple circuit model: wires (plus pressed buttons) merge pins
 * into nets; a net's level is the strongest active source on it. No resistance,
 * no current — just enough physics for teaching sketches to behave sensibly.
 */
export class Simulator {
  private parts: PartInstance[] = [];
  private wires: Wire[] = [];
  /** pinKey -> driven level for board pins the running sketch has written. */
  private outputs = new Map<string, number>();
  private modes = new Map<string, string>();
  /** Bumped on every start/stop; stale board loops see it and unwind. */
  private runToken = 0;
  running = false;

  onPrint: (text: string, isError: boolean) => void = () => {};

  sync(parts: PartInstance[], wires: Wire[]): void {
    this.parts = parts;
    this.wires = wires;
  }

  // ----- net resolution -------------------------------------------------

  private pinLocations(): Map<string, PinLocation> {
    const map = new Map<string, PinLocation>();
    for (const part of this.parts) {
      const def = defByKind(part.kind);
      if (!def) continue;
      for (const pin of def.pins) {
        map.set(pinKey(part.id, pin.id), { part, pin });
      }
    }
    return map;
  }

  /** Union-find over pin keys: wires + pressed push buttons join nets. */
  private buildNets(locations: Map<string, PinLocation>): Map<string, string> {
    const parent = new Map<string, string>();
    for (const key of locations.keys()) parent.set(key, key);

    const find = (k: string): string => {
      let root = k;
      while (parent.get(root) !== root) root = parent.get(root) ?? root;
      let cur = k;
      while (parent.get(cur) !== root) {
        const next = parent.get(cur) ?? root;
        parent.set(cur, root);
        cur = next;
      }
      return root;
    };
    const union = (a: string, b: string) => {
      if (!parent.has(a) || !parent.has(b)) return;
      parent.set(find(a), find(b));
    };

    for (const wire of this.wires) {
      union(pinKey(wire.a.partId, wire.a.pinId), pinKey(wire.b.partId, wire.b.pinId));
    }
    for (const part of this.parts) {
      if (part.kind === 'button' && part.props.pressed === true) {
        union(pinKey(part.id, 'P1'), pinKey(part.id, 'P2'));
      }
    }

    const roots = new Map<string, string>();
    for (const key of locations.keys()) roots.set(key, find(key));
    return roots;
  }

  private sensorLevel(part: PartInstance): number {
    const num = (v: unknown, fallback: number) => (typeof v === 'number' ? v : fallback);
    switch (part.kind) {
      case 'potentiometer':
        return Math.round(num(part.props.value, 0));
      case 'ldr':
        return Math.round((num(part.props.light, 0) / 100) * 1023);
      case 'temp':
        return Math.round(((num(part.props.temp, 0) + 10) / 60) * 1023);
      case 'pir':
        return part.props.motion === true ? 1023 : 0;
      default:
        return 0;
    }
  }

  /**
   * True when a powered component's VCC net carries a HIGH level and its GND
   * net reaches ground. Components without a VCC pin are always "powered".
   */
  private isPowered(
    part: PartInstance,
    locations: Map<string, PinLocation>,
    roots: Map<string, string>,
    visiting: Set<string>,
  ): boolean {
    const def = defByKind(part.kind);
    if (!def) return false;
    const vcc = def.pins.find((p) => p.role === 'vcc');
    const gnd = def.pins.find((p) => p.role === 'gnd');
    if (!vcc || !gnd) return true;
    const vccInfo = this.evalNetOfPin(pinKey(part.id, vcc.id), locations, roots, visiting);
    const gndInfo = this.evalNetOfPin(pinKey(part.id, gnd.id), locations, roots, visiting);
    return vccInfo.value >= HIGH_THRESHOLD && gndInfo.grounded;
  }

  private evalNetOfPin(
    key: string,
    locations: Map<string, PinLocation>,
    roots: Map<string, string>,
    visiting: Set<string>,
  ): NetInfo {
    const root = roots.get(key);
    if (!root || visiting.has(root)) return FLOATING;
    visiting.add(root);
    try {
      let value = 0;
      let grounded = false;
      let hasHot = false;
      const hot = (level: number) => {
        hasHot = true;
        if (level > value) value = level;
      };

      for (const [memberKey, memberRoot] of roots) {
        if (memberRoot !== root) continue;
        const loc = locations.get(memberKey);
        if (!loc) continue;
        const { part, pin } = loc;
        switch (pin.role) {
          case 'pwr':
            hot(pin.level ?? 1023);
            break;
          case 'gnd-src':
            // Only a board GND pin grounds a net; a component's own GND pin is
            // a consumer and still needs a wire back to the board.
            grounded = true;
            break;
          case 'io':
          case 'ain': {
            const driven = this.outputs.get(memberKey);
            if (driven !== undefined) hot(driven);
            break;
          }
          case 'out':
            if (this.isPowered(part, locations, roots, visiting)) {
              hot(this.sensorLevel(part));
            }
            break;
          default:
            break;
        }
      }
      return { value, grounded, hasHot };
    } finally {
      visiting.delete(root);
    }
  }

  netInfoForPin(partId: string, pinId: string): NetInfo {
    const locations = this.pinLocations();
    const roots = this.buildNets(locations);
    return this.evalNetOfPin(pinKey(partId, pinId), locations, roots, new Set());
  }

  /** LED brightness 0-1: anode driven HIGH-ish and cathode reaching ground. */
  ledBrightness(part: PartInstance): number {
    const anode = this.netInfoForPin(part.id, 'A');
    const cathode = this.netInfoForPin(part.id, 'C');
    if (!cathode.grounded || !anode.hasHot) return 0;
    return Math.min(1, anode.value / 1023);
  }

  buzzerActive(part: PartInstance): boolean {
    const pos = this.netInfoForPin(part.id, 'POS');
    const neg = this.netInfoForPin(part.id, 'NEG');
    return neg.grounded && pos.value >= HIGH_THRESHOLD;
  }

  /** Echo pulse length in µs for the net a pin belongs to (0 if no sensor). */
  private pulseInForPin(partId: string, pinId: string): number {
    const locations = this.pinLocations();
    const roots = this.buildNets(locations);
    const root = roots.get(pinKey(partId, pinId));
    if (!root) return 0;
    for (const [memberKey, memberRoot] of roots) {
      if (memberRoot !== root) continue;
      const loc = locations.get(memberKey);
      if (!loc || loc.pin.role !== 'echo') continue;
      if (!this.isPowered(loc.part, locations, roots, new Set())) continue;
      const distance = typeof loc.part.props.distance === 'number' ? loc.part.props.distance : 0;
      return Math.round(distance * 58); // ~58 µs per cm, like a real HC-SR04
    }
    return 0;
  }

  // ----- sketch runtime -------------------------------------------------

  start(): void {
    if (this.running) return;
    this.running = true;
    this.runToken += 1;
    const token = this.runToken;
    this.outputs.clear();
    this.modes.clear();
    for (const part of this.parts) {
      if (defByKind(part.kind)?.isBoard) void this.runBoard(part, token);
    }
  }

  stop(): void {
    this.running = false;
    this.runToken += 1;
    this.outputs.clear();
    this.modes.clear();
  }

  private sleep(ms: number, token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (this.runToken === token) resolve();
        else reject(new StopSignal());
      }, Math.max(0, ms));
    });
  }

  private async runBoard(board: PartInstance, token: number): Promise<void> {
    const def = defByKind(board.kind);
    const name = def?.name ?? board.kind;
    try {
      const api = this.makeApi(board, token, name);
      // Sloppy-mode `with` gives sketches bare Arduino names (pinMode, HIGH…).
      const factory = new Function(
        'api',
        `with (api) {\n${board.code ?? ''}\nreturn {\n  setup: typeof setup === 'function' ? setup : null,\n  loop: typeof loop === 'function' ? loop : null,\n};\n}`,
      ) as (api: object) => { setup: (() => unknown) | null; loop: (() => unknown) | null };
      const fns = factory(api);
      if (fns.setup) await fns.setup();
      while (this.runToken === token && fns.loop) {
        await fns.loop();
        // Yield between iterations so a delay-free loop can't freeze the tab.
        await this.sleep(15, token);
      }
    } catch (err) {
      if (err instanceof StopSignal) return;
      const msg = err instanceof Error ? err.message : String(err);
      this.onPrint(`[${name}] ${msg}`, true);
    }
  }

  private makeApi(board: PartInstance, token: number, name: string): object {
    const def = defByKind(board.kind);
    const startedAt = Date.now();

    const resolvePin = (p: unknown): string => {
      const id = typeof p === 'number' ? `D${p}` : String(p).toUpperCase();
      if (!def?.pins.some((pin) => pin.id === id)) {
        throw new Error(`unknown pin '${String(p)}' on ${name}`);
      }
      return id;
    };
    const key = (p: unknown) => pinKey(board.id, resolvePin(p));

    return {
      HIGH: 1,
      LOW: 0,
      OUTPUT: 'output',
      INPUT: 'input',
      INPUT_PULLUP: 'input_pullup',
      pinMode: (p: unknown, mode: unknown) => {
        const k = key(p);
        this.modes.set(k, String(mode));
        if (mode !== 'output') this.outputs.delete(k);
      },
      digitalWrite: (p: unknown, v: unknown) => {
        this.outputs.set(key(p), v ? 1023 : 0);
      },
      analogWrite: (p: unknown, v: unknown) => {
        const duty = Math.max(0, Math.min(255, Number(v) || 0));
        this.outputs.set(key(p), Math.round((duty / 255) * 1023));
      },
      digitalRead: (p: unknown) => {
        const k = key(p);
        const info = this.netInfoForPin(board.id, resolvePin(p));
        if (!info.hasHot && !info.grounded && this.modes.get(k) === 'input_pullup') {
          return 1; // floating pin with the internal pull-up enabled
        }
        return info.value >= HIGH_THRESHOLD ? 1 : 0;
      },
      analogRead: (p: unknown) => this.netInfoForPin(board.id, resolvePin(p)).value,
      pulseIn: (p: unknown) => this.pulseInForPin(board.id, resolvePin(p)),
      delay: (ms: unknown) => this.sleep(Number(ms) || 0, token),
      millis: () => Date.now() - startedAt,
      print: (...args: unknown[]) => {
        const text = args
          .map((a) => (typeof a === 'object' && a !== null ? JSON.stringify(a) : String(a)))
          .join(' ');
        this.onPrint(`[${name}] ${text}`, false);
      },
      map: (x: number, inMin: number, inMax: number, outMin: number, outMax: number) =>
        inMax === inMin ? outMin : ((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin,
      constrain: (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x)),
    };
  }
}

/** Web Audio beeper for buzzers; resilient to autoplay/gesture restrictions. */
export class BuzzerAudio {
  private ctx: AudioContext | null = null;
  private active = new Map<string, { osc: OscillatorNode; gain: GainNode }>();

  update(activeIds: string[]): void {
    try {
      const wanted = new Set(activeIds);
      for (const [id, nodes] of this.active) {
        if (!wanted.has(id)) {
          nodes.osc.stop();
          nodes.osc.disconnect();
          nodes.gain.disconnect();
          this.active.delete(id);
        }
      }
      if (wanted.size === 0) return;
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      for (const id of wanted) {
        if (this.active.has(id)) continue;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = 880;
        gain.gain.value = 0.03;
        osc.connect(gain).connect(this.ctx.destination);
        osc.start();
        this.active.set(id, { osc, gain });
      }
    } catch {
      // Audio is a nicety — never let it break the simulation.
    }
  }

  stopAll(): void {
    this.update([]);
  }
}
