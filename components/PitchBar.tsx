import React, { useRef, useState } from 'react';
import { freqFromPosition, getIntervalLabel } from '../constants';

interface PitchBarProps {
  markers: number[];
  baseFreq: number;
  value: number; // 0 to 1
  isSnapping: boolean;
  isActiveBar: boolean;
  onActivate: () => void;
  onChange: (newPos: number, freq: number) => void;
  onInteractionStart: (freq: number) => void;
  onInteractionEnd: () => void;
  color: string;
}

export const PitchBar: React.FC<PitchBarProps> = ({
  markers,
  baseFreq,
  value,
  isSnapping,
  isActiveBar,
  onActivate,
  onChange,
  onInteractionStart,
  onInteractionEnd,
  color,
}) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const calculatePosition = (clientX: number) => {
    if (!barRef.current) return 0;
    const rect = barRef.current.getBoundingClientRect();
    let x = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, x));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    onActivate(); // Set active bar
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    
    let pos = calculatePosition(e.clientX);
    
    if (isSnapping && markers.length > 0) {
      // Find nearest marker
      const nearest = markers.reduce((prev, curr) => 
        Math.abs(curr - pos) < Math.abs(prev - pos) ? curr : prev
      , markers[0]);
      pos = nearest;
    }

    const freq = freqFromPosition(baseFreq, pos);
    onInteractionStart(freq);
    onChange(pos, freq);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    
    let pos = calculatePosition(e.clientX);

    if (isSnapping && markers.length > 0) {
      const nearest = markers.reduce((prev, curr) => 
        Math.abs(curr - pos) < Math.abs(prev - pos) ? curr : prev
      , markers[0]);
      pos = nearest;
    }

    const freq = freqFromPosition(baseFreq, pos);
    onChange(pos, freq);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    onInteractionEnd();
  };

  return (
    <div className="flex flex-col gap-1 w-full select-none" onPointerDown={onActivate}>
      {/* Track Container */}
      <div 
        ref={barRef}
        className={`relative h-24 w-full rounded-lg cursor-ew-resize touch-none transition-all duration-200 
          ${isActiveBar 
            ? 'ring-2 ring-indigo-500 shadow-md border-transparent bg-slate-100' 
            : 'border border-slate-300 shadow-inner bg-slate-200 opacity-90'
          }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* Visual Markers & Labels */}
        {markers.map((m, idx) => {
            const isFirst = m < 0.01;
            const isLast = m > 0.99;
            
            return (
              <React.Fragment key={idx}>
                {/* Tick */}
                <div
                  className="absolute bottom-6 top-6 border-l border-slate-400/60 pointer-events-none"
                  style={{ 
                      left: `${m * 100}%`, 
                      borderWidth: '0 0 0 1px',
                      transform: isLast ? 'translateX(-1px)' : 'none' 
                  }}
                />
                {/* Label */}
                <div 
                  className="absolute bottom-1 text-[10px] text-slate-500 font-medium pointer-events-none whitespace-nowrap"
                  style={{ 
                    left: `${m * 100}%`,
                    transform: isFirst 
                        ? 'translateX(0%)' 
                        : isLast 
                            ? 'translateX(-100%)' 
                            : 'translateX(-50%)'
                  }}
                >
                  {getIntervalLabel(m)}
                </div>
              </React.Fragment>
            );
        })}

        {/* Active Position Indicator Line (Ghost) */}
        <div 
          className="absolute top-0 bottom-0 w-px bg-slate-400/50 pointer-events-none"
          style={{ left: `${value * 100}%` }}
        />

        {/* Draggable Ball */}
        <div
          className={`absolute top-1/2 -ml-3 -mt-3 w-6 h-6 rounded-full shadow-lg border-2 border-white transform transition-transform duration-75 ${
            isDragging ? 'scale-125' : 'scale-100'
          } pointer-events-none flex items-center justify-center z-10`}
          style={{ 
            left: `${value * 100}%`,
            backgroundColor: isActiveBar ? color : '#94a3b8' // Gray if inactive
          }}
        >
          <div className="w-1.5 h-1.5 bg-white rounded-full opacity-80" />
        </div>
        
        {/* Instructional Overlay when idle */}
        <div className="absolute top-2 right-2 text-xs text-slate-400 pointer-events-none">
          {isDragging ? 'Dragging...' : isActiveBar ? 'Arrow keys to play' : 'Click to activate'}
        </div>
      </div>
    </div>
  );
};