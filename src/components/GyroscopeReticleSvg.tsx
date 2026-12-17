import React from 'react';

interface GyroscopeReticleSvgProps {
  tiltDeg: number;
  pitchDeg: number;
  rollDeg: number;
  axialOffsetMm?: number;
  sizeClassName?: string;
  interactive?: boolean;
  onPointerTilt?: (pitchDeg: number, rollDeg: number) => void;
  ariaLabel?: string;
}

function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

export const GyroscopeReticleSvg: React.FC<GyroscopeReticleSvgProps> = ({
  tiltDeg,
  pitchDeg,
  rollDeg,
  axialOffsetMm = 0.25,
  sizeClassName = 'w-64 h-64',
  interactive = false,
  onPointerTilt,
  ariaLabel = 'Real-time gyroscope reticle showing pitch, roll, tilt, and offset',
}) => {
  // Shift from cerulean blue (#006194 -> 0,97,148) to vibrant alert red (#EF4444 -> 239,68,68)
  const t = Math.min(1, Math.max(0, (axialOffsetMm - 0.3) / 1.2));
  const strokeColor = `rgb(${lerp(0, 239, t)}, ${lerp(97, 68, t)}, ${lerp(148, 68, t)})`;
  const fillColor = `rgb(${lerp(231, 254, t)}, ${lerp(242, 226, t)}, ${lerp(255, 226, t)})`;

  // Shift horizon line & center offset indicator proportionally
  const clampedOffsetY = Math.max(-34, Math.min(34, pitchDeg * 4.5));
  const clampedOffsetX = Math.max(-34, Math.min(34, rollDeg * 4.5));
  const horizonRot = Math.max(-28, Math.min(28, rollDeg * 3.2));

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !onPointerTilt) return;
    if (e.buttons !== 1 && e.type === 'pointermove') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1 to 1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1; // -1 to 1
    const newRoll = Number((nx * 5.2).toFixed(1));
    const newPitch = Number((ny * 5.2).toFixed(1));
    onPointerTilt(newPitch, newRoll);
  };

  return (
    <svg
      viewBox="0 0 280 280"
      className={`${sizeClassName} ${interactive ? 'cursor-crosshair touch-none select-none' : ''}`}
      aria-label={ariaLabel}
      onPointerDown={handlePointer}
      onPointerMove={handlePointer}
    >
      {/* Outer Degree Ring & Concentric Radar/Target Grid */}
      <circle cx="140" cy="140" r="130" fill="#F7F9FF" stroke="#BFC7D2" strokeWidth="1.5" />
      <circle
        cx="140"
        cy="140"
        r="106"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="3.5"
        style={{ transition: 'stroke 150ms ease, fill 150ms ease' }}
      />
      <circle cx="140" cy="140" r="84" fill="none" stroke="#BFC7D2" strokeWidth="1" strokeDasharray="2 4" />
      <circle cx="140" cy="140" r="64" fill="#FFFFFF" fillOpacity="0.7" stroke="#93CCFF" strokeWidth="1.25" />
      <circle cx="140" cy="140" r="44" fill="none" stroke="#BFC7D2" strokeWidth="1" strokeDasharray="3 3" />

      {/* Cardinal Tick Marks */}
      <line x1="140" y1="10" x2="140" y2="22" stroke="#006194" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="140" y1="258" x2="140" y2="270" stroke="#006194" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="10" y1="140" x2="22" y2="140" stroke="#006194" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="258" y1="140" x2="270" y2="140" stroke="#006194" strokeWidth="2.5" strokeLinecap="round" />

      {/* Radar Crosshair & Diagonal Grid Reference */}
      <line x1="65" y1="65" x2="215" y2="215" stroke="#DBE3EE" strokeWidth="1" />
      <line x1="215" y1="65" x2="65" y2="215" stroke="#DBE3EE" strokeWidth="1" />
      <line x1="34" y1="140" x2="246" y2="140" stroke="#BFC7D2" strokeWidth="1" />
      <line x1="140" y1="34" x2="140" y2="246" stroke="#BFC7D2" strokeWidth="1" />

      {/* Dynamic Horizon Line & Offset Indicator */}
      <g
        style={{
          transformBox: 'fill-box',
          transformOrigin: 'center',
          transform: `translate(${clampedOffsetX.toFixed(1)}px, ${clampedOffsetY.toFixed(1)}px) rotate(${horizonRot.toFixed(1)}deg)`,
          transition: 'transform 150ms ease',
        }}
      >
        <line
          x1="56"
          y1="140"
          x2="224"
          y2="140"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          style={{ transition: 'stroke 150ms ease' }}
        />
        <circle
          cx="140"
          cy="140"
          r="8"
          fill={strokeColor}
          stroke="#FFFFFF"
          strokeWidth="2"
          style={{ transition: 'fill 150ms ease' }}
        />
      </g>

      {/* Center Green Target Dot & Safe Zone Ring */}
      <circle cx="140" cy="140" r="24" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="2 2" />
      <circle cx="140" cy="140" r="11" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />

      {/* Subtle angle indicator title */}
      <title>{`Tilt ${tiltDeg.toFixed(1)}° · Pitch ${pitchDeg.toFixed(1)}° · Roll ${rollDeg.toFixed(1)}°`}</title>
    </svg>
  );
};
