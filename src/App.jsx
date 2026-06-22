import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, StepForward, Activity } from 'lucide-react';
import Visualizer from './Visualizer';
import { parseAndExecute } from './interpreter';
import './index.css';

const DEFAULT_CODE = `// Welcome to the Visual Code Execution Tool!
// Try this simple loop or write your own.

let x = 10
let y = 0

while x > 0
  x = x - 1
  y = y + 5
end while

function add(a, b)
  let res = a + b
  return res
end function

let final = call add(10, 20)
`;

export default function App() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [isPlaying, setIsPlaying] = useState(false);
  const [steps, setSteps] = useState([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const playIntervalRef = useRef(null);

  // Compute steps whenever code changes (or when play is hit)
  const handleCompile = () => {
    try {
      const compiledSteps = parseAndExecute(code);
      setSteps(compiledSteps);
      setCurrentStepIndex(0);
      return compiledSteps;
    } catch (e) {
      console.error(e);
      alert('Error parsing code!');
      return [];
    }
  };

  useEffect(() => {
    handleCompile();
  }, [code]);

  // Playback control
  useEffect(() => {
    if (isPlaying) {
      playIntervalRef.current = setInterval(() => {
        setCurrentStepIndex(prev => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 800); // 800ms per step for smooth animation viewing
    } else {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    }
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, steps]);

  const handlePlayPause = () => {
    if (currentStepIndex >= steps.length - 1) {
      // restart
      handleCompile();
      setCurrentStepIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const activeLine = steps[currentStepIndex]?.lineNumber || 0;
  const currentStepData = steps[currentStepIndex] || null;

  return (
    <div className="app-container">
      {/* LEFT PANEL */}
      <div className="editor-panel">
        <div className="header">
          <Activity size={24} color="#38bdf8" />
          <h1>Visual Code Runner</h1>
        </div>

        <div className="controls">
          <button className={`btn ${isPlaying ? '' : 'btn-primary'}`} onClick={handlePlayPause}>
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button className="btn" onClick={handleReset}>
            <RotateCcw size={18} /> Reset
          </button>
          <button className="btn" onClick={handleStepForward} disabled={isPlaying}>
            <StepForward size={18} /> Step
          </button>

          <div className="status-text">
            Step {currentStepIndex + 1} / {steps.length || 1}
          </div>
        </div>

        <div className="editor-container">
          <div className="line-numbers">
            {code.split('\n').map((_, i) => (
              <div key={i} className={`line-number ${activeLine === i + 1 ? 'active' : ''}`}>
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            className="code-textarea"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setIsPlaying(false);
            }}
            spellCheck="false"
          />
        </div>

        <div className="instructions">
          <strong>Syntax Guide:</strong><br/>
          <code>let x = 10</code> (Declare)<br/>
          <code>x = x + 5</code> (Math: + - *)<br/>
          <code>while x &gt; 0</code> ... <code>end while</code> (Loop)<br/>
          <code>function add(a)</code> ... <code>end function</code><br/>
          <code>call add(5)</code>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <Visualizer currentStepData={currentStepData} />
    </div>
  );
}
