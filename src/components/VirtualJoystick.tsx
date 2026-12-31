import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number) => void;
  size?: number;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, size = 112 }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = size * 0.34;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  return (
    <div
      ref={baseRef}
      style={{ width: size, height: size, touchAction: 'none' }}
      onPointerDown={(e) => {
        activeIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        activeIdRef.current = null;
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      }}
      onPointerCancel={() => {
        activeIdRef.current = null;
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      }}
      className="relative rounded-full bg-white/10 border-2 border-white/35 flex items-center justify-center pointer-events-auto cursor-grab active:cursor-grabbing"
    >
      <ChevronUp className="w-3.5 h-3.5 text-white/60 absolute top-1.5" />
      <ChevronDown className="w-3.5 h-3.5 text-white/60 absolute bottom-1.5" />
      <ChevronLeft className="w-3.5 h-3.5 text-white/60 absolute left-1.5" />
      <ChevronRight className="w-3.5 h-3.5 text-white/60 absolute right-1.5" />

      <div
        style={{
          width: size * 0.42,
          height: size * 0.42,
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className="rounded-full bg-gradient-to-b from-white/90 to-[#cbd5e1]/80 border border-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] pointer-events-none"
      />
    </div>
  );
};
