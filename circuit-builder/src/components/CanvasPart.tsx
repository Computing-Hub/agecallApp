import { useRef } from 'react';
import type { JSX, PointerEvent as ReactPointerEvent } from 'react';
import type { Simulator } from '../sim';
import type { PartDef, PartInstance, PinRef, PropValue } from '../types';

export const CANVAS_W = 1600;
export const CANVAS_H = 1000;

const LED_COLORS: Record<string, string> = {
  red: '#ef4444',
  green: '#22c55e',
  yellow: '#eab308',
  blue: '#3b82f6',
};

interface Props {
  part: PartInstance;
  def: PartDef;
  selected: boolean;
  sim: Simulator;
  pendingPin: PinRef | null;
  onSelect: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onPinClick: (ref: PinRef) => void;
  onProps: (id: string, patch: Record<string, PropValue>) => void;
}

export function CanvasPart({
  part,
  def,
  selected,
  sim,
  pendingPin,
  onSelect,
  onMove,
  onPinClick,
  onProps,
}: Props) {
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  const handleBodyDown = (e: ReactPointerEvent<SVGGElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect(part.id);
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    dragRef.current = {
      dx: e.clientX - rect.left - part.x,
      dy: e.clientY - rect.top - part.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleBodyMove = (e: ReactPointerEvent<SVGGElement>) => {
    const drag = dragRef.current;
    if (!drag || (e.buttons & 1) === 0) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left - drag.dx);
    const y = Math.round(e.clientY - rect.top - drag.dy);
    onMove(
      part.id,
      Math.max(0, Math.min(CANVAS_W - def.w, x)),
      Math.max(0, Math.min(CANVAS_H - def.h, y)),
    );
  };

  const handleBodyUp = () => {
    dragRef.current = null;
  };

  const num = (v: PropValue | undefined, fallback: number) =>
    typeof v === 'number' ? v : fallback;

  const renderBody = (): JSX.Element => {
    switch (part.kind) {
      case 'uno':
      case 'esp32': {
        const isUno = part.kind === 'uno';
        const board = isUno ? '#0e7490' : '#334155';
        return (
          <>
            <rect width={def.w} height={def.h} rx={10} fill={board} stroke="#0f172a" />
            <rect x={8} y={4} width={def.w - 16} height={16} rx={4} fill="#0f172a" opacity={0.55} />
            <rect
              x={8}
              y={def.h - 20}
              width={def.w - 16}
              height={16}
              rx={4}
              fill="#0f172a"
              opacity={0.55}
            />
            <rect
              x={def.w / 2 - 24}
              y={def.h / 2 - 16}
              width={48}
              height={32}
              rx={3}
              fill="#0f172a"
            />
            <text
              x={def.w / 2}
              y={def.h / 2 + 4}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="#f8fafc"
            >
              {isUno ? 'UNO' : 'ESP32'}
            </text>
            <text x={16} y={def.h / 2 + 4} fontSize={8} fill="#a5f3fc" fontWeight={600}>
              {isUno ? 'ARDUINO' : 'DEVKIT'}
            </text>
          </>
        );
      }
      case 'led': {
        const color = LED_COLORS[String(part.props.color)] ?? LED_COLORS.red;
        const brightness = sim.ledBrightness(part);
        return (
          <>
            <line x1={14} y1={62} x2={20} y2={36} stroke="#94a3b8" strokeWidth={2} />
            <line x1={34} y1={62} x2={28} y2={36} stroke="#94a3b8" strokeWidth={2} />
            {brightness > 0 && (
              <circle
                cx={24}
                cy={22}
                r={14 + 12 * brightness}
                fill={color}
                opacity={0.35 * brightness}
              />
            )}
            <path
              d="M 11 30 A 13 13 0 1 1 37 30 L 37 36 L 11 36 Z"
              fill={color}
              fillOpacity={0.35 + 0.65 * brightness}
              stroke="#64748b"
            />
          </>
        );
      }
      case 'button': {
        const pressed = part.props.pressed === true;
        return (
          <>
            <line x1={12} y1={46} x2={12} y2={38} stroke="#94a3b8" strokeWidth={2} />
            <line x1={44} y1={46} x2={44} y2={38} stroke="#94a3b8" strokeWidth={2} />
            <rect x={4} y={6} width={48} height={34} rx={6} fill="#cbd5e1" stroke="#64748b" />
            <circle
              cx={28}
              cy={23}
              r={pressed ? 10 : 12}
              fill={pressed ? '#991b1b' : '#dc2626'}
              stroke="#7f1d1d"
              className="button-cap"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                onProps(part.id, { pressed: true });
              }}
              onPointerUp={() => onProps(part.id, { pressed: false })}
              onPointerCancel={() => onProps(part.id, { pressed: false })}
            >
              <title>Hold to press</title>
            </circle>
          </>
        );
      }
      case 'potentiometer': {
        const value = num(part.props.value, 0);
        const angle = -135 + (value / 1023) * 270;
        return (
          <>
            <rect x={4} y={4} width={64} height={44} rx={6} fill="#2563eb" stroke="#1e3a8a" />
            <circle cx={36} cy={26} r={15} fill="#e2e8f0" stroke="#64748b" />
            <line
              x1={36}
              y1={26}
              x2={36}
              y2={13}
              stroke="#334155"
              strokeWidth={3}
              strokeLinecap="round"
              transform={`rotate(${angle} 36 26)`}
            />
          </>
        );
      }
      case 'ldr': {
        const light = num(part.props.light, 0);
        return (
          <>
            <rect x={4} y={4} width={64} height={40} rx={6} fill="#fefce8" stroke="#a16207" />
            <circle cx={22} cy={24} r={11} fill="none" stroke="#b45309" strokeWidth={2} />
            <path
              d="M 13 20 L 31 20 M 13 25 L 31 25 M 13 30 L 31 30"
              stroke="#b45309"
              strokeWidth={1.5}
            />
            <text x={52} y={20} textAnchor="middle" fontSize={10}>
              ☀️
            </text>
            <text x={52} y={34} textAnchor="middle" fontSize={9} fontWeight={700} fill="#713f12">
              {light}%
            </text>
          </>
        );
      }
      case 'temp': {
        const temp = num(part.props.temp, 0);
        return (
          <>
            <rect x={4} y={4} width={64} height={40} rx={6} fill="#fff1f2" stroke="#be123c" />
            <line x1={20} y1={12} x2={20} y2={30} stroke="#e11d48" strokeWidth={4} strokeLinecap="round" />
            <circle cx={20} cy={34} r={6} fill="#e11d48" />
            <text x={46} y={28} textAnchor="middle" fontSize={11} fontWeight={700} fill="#881337">
              {temp}°C
            </text>
          </>
        );
      }
      case 'pir': {
        const motion = part.props.motion === true;
        return (
          <>
            <rect x={4} y={26} width={72} height={26} rx={4} fill="#f1f5f9" stroke="#64748b" />
            <circle
              cx={40}
              cy={26}
              r={18}
              fill={motion ? '#fbbf24' : '#e2e8f0'}
              stroke="#64748b"
              className="pir-dome"
              onPointerDown={(e) => {
                e.stopPropagation();
                onProps(part.id, { motion: !motion });
              }}
            >
              <title>Click to toggle motion</title>
            </circle>
            {motion && (
              <text x={40} y={30} textAnchor="middle" fontSize={11}>
                🚶
              </text>
            )}
          </>
        );
      }
      case 'ultrasonic': {
        const distance = num(part.props.distance, 0);
        return (
          <>
            <rect x={4} y={4} width={104} height={44} rx={5} fill="#1d4ed8" stroke="#1e3a8a" />
            <circle cx={30} cy={26} r={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={2} />
            <circle cx={30} cy={26} r={7} fill="#475569" />
            <circle cx={82} cy={26} r={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={2} />
            <circle cx={82} cy={26} r={7} fill="#475569" />
            <text x={56} y={30} textAnchor="middle" fontSize={9} fontWeight={700} fill="#e0f2fe">
              {distance}cm
            </text>
          </>
        );
      }
      case 'buzzer': {
        const active = sim.buzzerActive(part);
        return (
          <>
            <line x1={16} y1={58} x2={20} y2={48} stroke="#94a3b8" strokeWidth={2} />
            <line x1={40} y1={58} x2={36} y2={48} stroke="#94a3b8" strokeWidth={2} />
            <circle cx={28} cy={28} r={20} fill="#111827" stroke="#374151" />
            <circle cx={28} cy={28} r={4} fill="#4b5563" />
            {active && (
              <>
                <circle cx={28} cy={28} r={24} fill="none" stroke="#f59e0b" strokeWidth={2} className="buzz-ring" />
                <circle
                  cx={28}
                  cy={28}
                  r={24}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  className="buzz-ring buzz-ring-late"
                />
              </>
            )}
          </>
        );
      }
      default:
        return <rect width={def.w} height={def.h} fill="#e2e8f0" stroke="#64748b" />;
    }
  };

  const darkBody = part.kind === 'uno' || part.kind === 'esp32' || part.kind === 'ultrasonic';
  const labelFill = darkBody ? '#cffafe' : '#475569';

  return (
    <g
      transform={`translate(${part.x} ${part.y})`}
      className="part"
      onPointerDown={handleBodyDown}
      onPointerMove={handleBodyMove}
      onPointerUp={handleBodyUp}
    >
      {selected && (
        <rect
          x={-5}
          y={-5}
          width={def.w + 10}
          height={def.h + 10}
          rx={8}
          className="selection-box"
        />
      )}
      {renderBody()}
      {def.pins.map((pin) => {
        const isPending = pendingPin?.partId === part.id && pendingPin.pinId === pin.id;
        const labelAbove = pin.y > def.h / 2;
        return (
          <g key={pin.id}>
            <text
              x={pin.x}
              y={labelAbove ? pin.y - 9 : pin.y + 15}
              textAnchor="middle"
              fontSize={6.5}
              fill={labelFill}
              pointerEvents="none"
            >
              {pin.label}
            </text>
            {isPending && <circle cx={pin.x} cy={pin.y} r={9} className="pin-pending" />}
            <circle
              cx={pin.x}
              cy={pin.y}
              r={4.5}
              className="pin"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button !== 0) return;
                onPinClick({ partId: part.id, pinId: pin.id });
              }}
            >
              <title>{`${def.name} — ${pin.label}`}</title>
            </circle>
          </g>
        );
      })}
    </g>
  );
}
