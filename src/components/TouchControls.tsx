import React, { useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface TouchControlsProps {
  onJoystickMove: (x: number, y: number) => void;
  onJumpPress: () => void;
  jumpDisabled?: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onJoystickMove,
  onJumpPress,
  jumpDisabled = false,
}) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isPressed, setIsPressed] = useState(false);

  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    resetStick();
  };

  const handleJumpDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsPressed(true);
    onJumpPress();
  };

  const handleJumpUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsPressed(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-5 pb-5 sm:px-8 sm:pb-7">
      {/* Left Virtual Analog Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="이동 조이스틱"
        className="pointer-events-auto relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-4 border-blue-400/70 bg-slate-900/70 shadow-lg sm:h-36 sm:w-36"
      >
        <div className="pointer-events-none h-20 w-20 rounded-full border-2 border-dashed border-white/25" />
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="pointer-events-none absolute flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-yellow-400 shadow-md"
        >
          <div className="h-4 w-4 rounded-full bg-blue-600" />
        </div>
      </div>

      {/* Right Jump Button */}
      <button
        type="button"
        onPointerDown={handleJumpDown}
        onPointerUp={handleJumpUp}
        onPointerCancel={handleJumpUp}
        onPointerLeave={handleJumpUp}
        aria-label={jumpDisabled ? '점프 꺼짐' : '점프 버튼'}
        className={`pointer-events-auto flex h-24 w-24 touch-none flex-col items-center justify-center rounded-full border-4 font-extrabold shadow-lg transition-transform duration-100 sm:h-28 sm:w-28 ${
          jumpDisabled
            ? 'scale-100 border-slate-400 bg-slate-700/85 text-slate-300'
            : isPressed
            ? 'scale-90 border-white bg-yellow-300 text-slate-900'
            : 'scale-100 border-white bg-yellow-400 text-slate-900 hover:bg-yellow-300'
        }`}
      >
        <ArrowUp className="h-8 w-8 stroke-[3]" />
        <span className="text-sm leading-tight sm:text-base">
          {jumpDisabled ? '점프 꺼짐' : '점프'}
        </span>
      </button>
    </div>
  );
};
