import React, { useEffect, useRef, useState } from 'react';
import { gameGlobals, RUNNER_NAMES, RUNNER_SERIES, type TravelPlan } from '../lib/gameGlobals';
import { panorama } from '../lib/panorama';

interface ScenarioModalProps {
  initialRunner: number;
  currentDistance: number;
  onSelect: (runnerId: number) => void;
}

export function ScenarioModal({ initialRunner, currentDistance, onSelect }: ScenarioModalProps) {
  const g = gameGlobals();
  const [runner, setRunner] = useState(initialRunner);
  const [landmarkDist, setLandmarkDist] = useState(() => {
    const a = g.arc(initialRunner, currentDistance);
    return Number(g.routes[initialRunner][a][0]);
  });
  const [running, setRunning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<{
    n: number;
    d: number;
    run: boolean;
    scroll: number;
    last: number;
    move: (TravelPlan & { started: number }) | null;
  }>({ n: initialRunner, d: landmarkDist, run: false, scroll: 0, last: 0, move: null });

  stateRef.current.n = runner;
  stateRef.current.d = landmarkDist;
  stateRef.current.run = running;

  useEffect(() => {
    let raf = 0;
    let prev = -50;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      if (ms - prev < 33) return;
      prev = ms;
      const cv = canvasRef.current;
      if (!cv) return;
      const t = ms / 1000;
      const p = stateRef.current;
      if (p.run) {
        p.scroll += Math.min(0.1, t - (p.last || t)) * 75;
      }
      p.last = t;
      if (p.move && !reduce.matches) {
        const tile = g.travelFrame(p.move, ms - p.move.started);
        panorama(cv, p.n, tile.d, t, tile.index, tile.pan, 0, p.scroll);
        g.drawPlayer(cv, p.n, t, true, null);
        if (ms - p.move.started >= p.move.len) p.move = null;
      } else {
        g.scene(cv, p.n, p.d, t, p.run, null, p.scroll);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const switchTab = (nextRunner: number) => {
    const a = g.arc(nextRunner, currentDistance);
    const nextDist = Number(g.routes[nextRunner][a][0]);
    stateRef.current.move = null;
    stateRef.current.scroll = 0;
    setRunner(nextRunner);
    setLandmarkDist(nextDist);
    setRunning(false);
  };

  const handleLandmarkChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextDist = Number(e.target.value);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    if (
      !reduce.matches &&
      nextDist > landmarkDist &&
      g.arc(runner, nextDist) === g.arc(runner, landmarkDist) + 1
    ) {
      stateRef.current.move = {
        ...g.travelPlan(runner, landmarkDist, nextDist),
        started: performance.now(),
      };
    } else {
      stateRef.current.move = null;
    }
    setLandmarkDist(nextDist);
  };

  return (
    <>
      <div className="dlg-tabs">
        {[1, 2].map((j) => (
          <button
            key={j}
            className={j === runner ? 'selected' : ''}
            onClick={() => switchTab(j)}
          >
            {RUNNER_NAMES[j]}
          </button>
        ))}
      </div>
      <div className="dlg-frame">
        <canvas ref={canvasRef} id="preview" width={360} height={174} />
        <span className="dlg-tag">{RUNNER_SERIES[runner]}</span>
      </div>
      <div className="dlg-meta">
        <div className="dlg-field">
          <small>LANDMARK</small>
          <select aria-label="Explore route" id="arc" value={landmarkDist} onChange={handleLandmarkChange}>
            {g.routes[runner].map(([d, title]) => (
              <option key={String(d)} value={d}>
                {d} m · {title}
              </option>
            ))}
          </select>
        </div>
        <button id="test" className="dlg-toggle" onClick={() => setRunning((r) => !r)}>
          {running ? 'Show idle' : 'Preview run'}
        </button>
      </div>
      <p className="dlg-hint">Preview any landmark here. Your run keeps its actual distance.</p>
      <button className="primary wide" id="use" onClick={() => onSelect(runner)}>
        Use runner
      </button>
    </>
  );
}
