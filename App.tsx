import React, { useState, useMemo, useEffect } from 'react';
import { Music, ArrowUp, ArrowDown } from 'lucide-react';
import { PitchBar } from './components/PitchBar';
import { ScaleEditor } from './components/ScaleEditor';
import { continuousAudio, quantizedAudio, editorAudio } from './services/audioService';
import { REFERENCE_SCALES, TUNING_SYSTEMS, getMarkersFromScale, freqFromPosition } from './constants';
import { ScaleDefinition } from './types';

function App() {
  // --- Global State ---
  const [baseOctave, setBaseOctave] = useState(4); // Middle C octave
  const baseFreq = 261.63 * Math.pow(2, baseOctave - 4);
  const [audioStarted, setAudioStarted] = useState(false);
  const [activeBar, setActiveBar] = useState<1 | 2 | 3>(1);

  // --- Bar 1 State ---
  const [bar1Pos, setBar1Pos] = useState(0.5); // Start at tritone
  const [bar1ScaleId, setBar1ScaleId] = useState('chromatic');
  const bar1Scale = REFERENCE_SCALES.find(s => s.id === bar1ScaleId) || REFERENCE_SCALES[0];
  const bar1Markers = useMemo(() => getMarkersFromScale(bar1Scale), [bar1Scale]);

  // --- Bar 2 State ---
  const [bar2Pos, setBar2Pos] = useState(0); 
  const [bar2ScaleId, setBar2ScaleId] = useState('12tet');
  
  // --- Bar 3 (Editor) State ---
  const [customMarkers, setCustomMarkers] = useState<number[]>([]);
  const [bar3PhantomPos, setBar3PhantomPos] = useState(0); // For navigating Bar 3 via keyboard

  // Derived Bar 2 Scale
  const activeBar2ScaleDef: ScaleDefinition = useMemo(() => {
    if (bar2ScaleId === 'custom') {
      return { 
        id: 'custom', 
        name: 'Custom Scale', 
        type: 'custom', 
        ratios: customMarkers.map(m => Math.pow(2, m)) 
      };
    }
    return TUNING_SYSTEMS.find(s => s.id === bar2ScaleId) || TUNING_SYSTEMS[0];
  }, [bar2ScaleId, customMarkers]);

  const bar2Markers = useMemo(() => {
    if (bar2ScaleId === 'custom') return customMarkers;
    return getMarkersFromScale(activeBar2ScaleDef);
  }, [activeBar2ScaleDef, bar2ScaleId, customMarkers]);


  // --- Event Handlers & Logic ---

  const handleOctaveChange = (delta: number) => {
    const newOctave = Math.max(1, Math.min(8, baseOctave + delta));
    setBaseOctave(newOctave);
  };

  const startAudioContext = async () => {
    if (!audioStarted) {
      await continuousAudio.startEngine();
      await quantizedAudio.startEngine();
      await editorAudio.startEngine();
      setAudioStarted(true);
    }
  };

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if input is active
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const direction = e.key === 'ArrowRight' ? 1 : -1;
        
        let targetMarkers: number[] = [];
        let currentPos = 0;
        let updatePos = (p: number) => {};
        let engine = null;

        // Select context based on active bar
        if (activeBar === 1) {
            targetMarkers = bar1Markers;
            currentPos = bar1Pos;
            updatePos = setBar1Pos;
            engine = continuousAudio;
        } else if (activeBar === 2) {
            targetMarkers = bar2Markers;
            currentPos = bar2Pos;
            updatePos = setBar2Pos;
            engine = quantizedAudio;
        } else if (activeBar === 3) {
            // Sort custom markers
            targetMarkers = [...customMarkers].sort((a,b) => a-b);
            currentPos = bar3PhantomPos;
            updatePos = setBar3PhantomPos;
            engine = editorAudio;
        }

        if (targetMarkers.length === 0) return;

        // --- Robust Navigation Logic ---
        
        // Tolerance for floating point equality
        const epsilon = 0.001; 
        
        // 1. Check if we are currently "locked" onto a marker
        let currentIdx = targetMarkers.findIndex(m => Math.abs(m - currentPos) < epsilon);
        
        let nextIdx = -1;

        if (currentIdx !== -1) {
            // We are on a marker, simply move to prev/next index
            nextIdx = currentIdx + direction;
        } else {
            // We are floating between markers (e.g. continuous drag)
            if (direction > 0) {
                // Moving Right: Find first marker strictly greater than current
                nextIdx = targetMarkers.findIndex(m => m > currentPos + epsilon);
                // If not found (we are past last marker), clamp to last
                if (nextIdx === -1) nextIdx = targetMarkers.length - 1; 
            } else {
                // Moving Left: Find last marker strictly less than current
                // Search backwards
                for (let i = targetMarkers.length - 1; i >= 0; i--) {
                    if (targetMarkers[i] < currentPos - epsilon) {
                        nextIdx = i;
                        break;
                    }
                }
                // If not found (we are before first marker), clamp to first
                if (nextIdx === -1) nextIdx = 0;
            }
        }

        // 2. Clamp bounds
        if (nextIdx < 0) nextIdx = 0;
        if (nextIdx >= targetMarkers.length) nextIdx = targetMarkers.length - 1;
        
        // Update
        const nextPos = targetMarkers[nextIdx];
        const nextFreq = freqFromPosition(baseFreq, nextPos);

        updatePos(nextPos);
        
        if (engine) {
            // Use distinct waves for feedback
            const wave = activeBar === 1 ? 'triangle' : (activeBar === 3 ? 'square' : 'sine');
            engine.triggerTone(nextFreq, 0.6, wave);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [baseFreq, activeBar, bar1Pos, bar2Pos, bar3PhantomPos, bar1Markers, bar2Markers, customMarkers]);


  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans pb-20" onClick={startAudioContext}>
      
      {/* --- GLOBAL HEADER --- */}
      <header className="max-w-4xl mx-auto mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Music className="text-indigo-600" /> Tuning Explorer
          </h1>
          <p className="text-slate-500 mt-1">
            Compare continuous pitch, quantized tuning systems, and custom scales.
          </p>
        </div>
        
        {/* Base Pitch Control */}
        <div className="flex items-center gap-3 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-2">Base Octave</span>
          <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200">
            <button 
              className="p-2 hover:bg-slate-200 text-slate-700 rounded-l-lg transition active:bg-slate-300"
              onClick={(e) => { e.stopPropagation(); handleOctaveChange(-1); }}
              title="Octave Down"
            >
              <ArrowDown size={18} />
            </button>
            <div className="px-3 min-w-[3rem] text-center font-mono text-slate-800 font-bold">
              C{baseOctave}
            </div>
            <button 
              className="p-2 hover:bg-slate-200 text-slate-700 rounded-r-lg transition active:bg-slate-300"
              onClick={(e) => { e.stopPropagation(); handleOctaveChange(1); }}
              title="Octave Up"
            >
              <ArrowUp size={18} />
            </button>
          </div>
        </div>

        {!audioStarted && (
          <div className="bg-indigo-600 text-white px-4 py-2 rounded-lg shadow-lg animate-pulse cursor-pointer absolute top-20 right-4 md:static">
            Tap to start audio
          </div>
        )}
      </header>

      <main className="max-w-4xl mx-auto space-y-8">
        
        {/* --- BAR 1: Continuous --- */}
        <section 
          className={`bg-white p-6 rounded-xl shadow-sm border transition-colors duration-200 ${activeBar === 1 ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200'}`}
          onClick={() => setActiveBar(1)}
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
             <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  Continuous Pitch
                  {activeBar === 1 && <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">Active</span>}
                </h2>
                <span className="text-sm font-mono text-indigo-600 font-medium">{baseFreq.toFixed(1)} Hz - {(baseFreq * 2).toFixed(1)} Hz</span>
             </div>
             
             {/* Local Control */}
             <div className="flex items-center gap-2 w-full sm:w-auto">
               <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Reference Marks:</label>
               <select 
                  className="bg-slate-50 border border-slate-300 text-slate-800 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2"
                  value={bar1ScaleId}
                  onChange={(e) => setBar1ScaleId(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                >
                  {REFERENCE_SCALES.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
             </div>
          </div>

          <PitchBar 
            markers={bar1Markers} 
            baseFreq={baseFreq}
            value={bar1Pos}
            isSnapping={false}
            isActiveBar={activeBar === 1}
            onActivate={() => setActiveBar(1)}
            onChange={(pos, freq) => {
              setBar1Pos(pos);
              continuousAudio.setFrequency(freq);
            }}
            onInteractionStart={(freq) => continuousAudio.startTone(freq, 'triangle')}
            onInteractionEnd={() => continuousAudio.stopTone()}
            color="#4f46e5" // Indigo-600
          />
          <p className="mt-6 text-sm text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <strong>Function:</strong> Represents pitch as a continuous spectrum. Move freely to hear smooth microtonal changes.
          </p>
        </section>

        {/* --- BAR 2: Quantized --- */}
        <section 
          className={`bg-white p-6 rounded-xl shadow-sm border transition-colors duration-200 ${activeBar === 2 ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200'}`}
          onClick={() => setActiveBar(2)}
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              Quantized Pitch
              {activeBar === 2 && <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Active</span>}
            </h2>
            
            {/* Local Control - Dedicated Zone */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
               <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Tuning System:</label>
               <select 
                className="bg-slate-50 border border-slate-300 text-slate-800 text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block w-full p-2"
                value={bar2ScaleId}
                onChange={(e) => setBar2ScaleId(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              >
                <optgroup label="Standard & Historical">
                  {TUNING_SYSTEMS.filter(s => s.type !== 'custom').map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </optgroup>
                <optgroup label="User">
                  <option value="custom">Custom Scale (from Editor)</option>
                </optgroup>
              </select>
            </div>
          </div>

           <PitchBar 
            markers={bar2Markers} 
            baseFreq={baseFreq}
            value={bar2Pos}
            isSnapping={true}
            isActiveBar={activeBar === 2}
            onActivate={() => setActiveBar(2)}
            onChange={(pos, freq) => {
              setBar2Pos(pos);
              quantizedAudio.setFrequency(freq);
            }}
            onInteractionStart={(freq) => quantizedAudio.startTone(freq, 'sine')}
            onInteractionEnd={() => quantizedAudio.stopTone()}
            color="#10b981" // Emerald-500
          />
          <p className="mt-6 text-sm text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100">
             <strong>Function:</strong> Pitch snaps to specific steps defined by the selected tuning system.
          </p>
        </section>

        {/* --- BAR 3: Editor --- */}
        <section 
          className={`bg-white p-6 rounded-xl shadow-sm border-2 border-dashed transition-colors duration-200 ${activeBar === 3 ? 'border-indigo-500' : 'border-slate-300'}`}
          onClick={() => setActiveBar(3)}
        >
          <div className="mb-4">
             <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
               Custom Scale Editor
               {activeBar === 3 && <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">Active</span>}
             </h2>
          </div>

          <ScaleEditor 
            markers={customMarkers}
            setMarkers={setCustomMarkers}
            baseFreq={baseFreq}
            isActiveBar={activeBar === 3}
            activeMarkerPos={bar3PhantomPos}
            onActivate={() => setActiveBar(3)}
            onInteractionStart={(pos, freq) => {
               setBar3PhantomPos(pos);
               editorAudio.startTone(freq, 'square');
            }}
            onChange={(pos, freq) => {
               setBar3PhantomPos(pos);
               editorAudio.setFrequency(freq);
            }}
            onInteractionEnd={() => editorAudio.stopTone()}
          />
          <p className="mt-3 text-sm text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <strong>Function:</strong> Create your own scale. Tap to add notes, drag to tune them. Select "Custom Scale" in Bar 2 to play it.
          </p>
        </section>

      </main>
    </div>
  );
}

export default App;