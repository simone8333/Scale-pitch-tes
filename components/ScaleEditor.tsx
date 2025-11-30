import React, { useRef, useState } from 'react';
import { RotateCcw, Plus } from 'lucide-react';
import { freqFromPosition, EDITOR_TEMPLATES } from '../constants';

interface ScaleEditorProps {
  markers: number[];
  setMarkers: (m: number[]) => void;
  baseFreq: number;
  isActiveBar: boolean;
  activeMarkerPos?: number; // Visual highlight for keyboard nav
  onActivate: () => void;
  onInteractionStart: (pos: number, freq: number) => void;
  onChange: (pos: number, freq: number) => void;
  onInteractionEnd: () => void;
}

export const ScaleEditor: React.FC<ScaleEditorProps> = ({ 
  markers, 
  setMarkers,
  baseFreq,
  isActiveBar,
  activeMarkerPos,
  onActivate,
  onInteractionStart,
  onChange,
  onInteractionEnd
}) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Sorting helper
  const updateMarkers = (newMarkers: number[]) => {
    const unique = Array.from(new Set(newMarkers));
    unique.sort((a, b) => a - b);
    setMarkers(unique);
  };

  const calculatePosition = (clientX: number) => {
    if (!barRef.current) return 0;
    const rect = barRef.current.getBoundingClientRect();
    let x = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, x));
  };

  const handleBarClick = (e: React.PointerEvent) => {
    onActivate();
    if (dragIndex !== null) return;
    
    const pos = calculatePosition(e.clientX);
    const isClose = markers.some(m => Math.abs(m - pos) < 0.02);
    if (!isClose) {
      updateMarkers([...markers, pos]);
      const freq = freqFromPosition(baseFreq, pos);
      onInteractionStart(pos, freq);
      setTimeout(() => onInteractionEnd(), 200); 
    }
  };

  const handleMarkerPointerDown = (e: React.PointerEvent, index: number) => {
    onActivate();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragIndex(index);
    
    const pos = markers[index];
    const freq = freqFromPosition(baseFreq, pos);
    onInteractionStart(pos, freq);
  };

  const handleMarkerPointerMove = (e: React.PointerEvent, index: number) => {
    if (dragIndex !== index) return;
    let pos = calculatePosition(e.clientX);
    
    const freq = freqFromPosition(baseFreq, pos);
    onChange(pos, freq);

    const next = [...markers];
    next[index] = pos;
    setMarkers(next); 
  };

  const handleMarkerPointerUp = (e: React.PointerEvent) => {
    if (dragIndex !== null) {
      updateMarkers(markers);
      setDragIndex(null);
      onInteractionEnd();
    }
  };

  const deleteMarker = (index: number) => {
    const next = markers.filter((_, i) => i !== index);
    updateMarkers(next);
  };

  const loadPreset = (templateMarkers: number[]) => {
    onActivate();
    setMarkers(templateMarkers);
  };

  return (
    <div className="flex flex-col gap-2 w-full" onPointerDown={onActivate}>
      {/* Tool Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 p-2 rounded-lg border border-slate-200">
        <div className="flex items-center gap-2 text-sm text-slate-700">
           <span className="flex items-center gap-1 font-medium bg-white px-2 py-1 rounded border border-slate-200 shadow-sm">
             <Plus size={14} className="text-indigo-600"/> Click track to add
           </span>
        </div>
        
        <div className="flex gap-2">
            <div className="relative">
                <select 
                    className="text-xs flex items-center gap-1 bg-white hover:bg-slate-50 border border-slate-300 px-2 py-1.5 rounded transition shadow-sm font-medium text-slate-700 cursor-pointer outline-none focus:ring-1 focus:ring-indigo-500"
                    onChange={(e) => {
                        const val = e.target.value;
                        if (!val) return;
                        
                        // Parse "groupIndex-optionIndex"
                        const [gIdx, oIdx] = val.split('-').map(Number);
                        const template = EDITOR_TEMPLATES[gIdx].options[oIdx];
                        loadPreset(template.markers);
                        e.target.value = ""; // Reset
                    }}
                    value=""
                >
                    <option value="" disabled>Load Template...</option>
                    {EDITOR_TEMPLATES.map((group, gIdx) => (
                        <optgroup key={group.label} label={group.label}>
                            {group.options.map((opt, oIdx) => (
                                <option key={opt.name} value={`${gIdx}-${oIdx}`}>
                                    {opt.name}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </select>
          </div>

          <button 
            onClick={() => { onActivate(); setMarkers([]); }}
            className="text-xs flex items-center gap-1 bg-white hover:bg-red-50 border border-slate-300 hover:border-red-200 text-slate-700 hover:text-red-600 px-3 py-1.5 rounded transition shadow-sm font-medium"
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* Editor Area */}
      <div 
        ref={barRef}
        className={`relative h-24 w-full bg-white border-2 border-dashed rounded-lg cursor-crosshair touch-none mt-1 transition-all duration-200
            ${isActiveBar ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-300'}`}
        onPointerDown={handleBarClick}
      >
        <div className="absolute top-2 left-2 text-xs text-slate-400 pointer-events-none select-none">
          {markers.length === 0 ? "Empty. Click to add notes or Load Template." : ""}
        </div>
        
        <div className="absolute top-2 right-2 text-xs text-slate-400 pointer-events-none select-none">
          {isActiveBar ? "Active" : ""}
        </div>

        {markers.map((m, idx) => {
          // Check if this marker is "active" (played by keyboard)
          const isActive = activeMarkerPos !== undefined && Math.abs(m - activeMarkerPos) < 0.001;
          
          return (
            <div
              key={`${idx}-${m}`} 
              className="absolute top-0 bottom-0 w-8 -ml-4 flex flex-col items-center justify-center cursor-ew-resize group touch-none"
              style={{ left: `${m * 100}%`, zIndex: isActive ? 20 : 10 }}
              onPointerDown={(e) => handleMarkerPointerDown(e, idx)}
              onPointerMove={(e) => handleMarkerPointerMove(e, idx)}
              onPointerUp={handleMarkerPointerUp}
              onPointerLeave={handleMarkerPointerUp}
              onDoubleClick={(e) => {
                e.stopPropagation();
                deleteMarker(idx);
              }}
            >
              {/* Highlight Ring for keyboard nav */}
              {isActive && (
                <div className="absolute w-2 h-full bg-indigo-200/50 animate-pulse rounded-full" />
              )}
              
              <div className={`w-0.5 h-full transition-colors ${dragIndex === idx || isActive ? 'bg-indigo-600' : 'bg-slate-400 group-hover:bg-indigo-500'}`} />
              
              <div className={`absolute top-1/2 w-4 h-4 rounded-full border border-slate-300 shadow-sm transition-all 
                  ${dragIndex === idx || isActive ? 'bg-indigo-600 scale-125 border-indigo-600' : 'bg-white group-hover:border-indigo-500'}`} 
              />
              
              <div className={`absolute -top-7 transition-opacity bg-slate-800 text-white text-[10px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-10
                ${isActive || dragIndex === idx ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                {(m * 1200).toFixed(0)}¢
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};