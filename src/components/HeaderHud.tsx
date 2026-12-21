import React from 'react';
import { RARITY_PALETTE, type RunRow } from '../lib/gameGlobals';

interface HeaderHudProps {
  distance: number;
  rows: RunRow[];
  tiers: string[];
  done: boolean;
  current: number;
}

export function HeaderHud({ distance, rows, tiers, done, current }: HeaderHudProps) {
  const rounded = Math.round(distance);
  return (
    <header>
      <div className="badge">
        <small>DISTANCE</small>
        <strong id="score">{rounded.toLocaleString('en-US')} m</strong>
      </div>
      <div className="progress">
        <div id="blocks">
          {Array.from({ length: 7 }, (_, i) => {
            const r = rows[i];
            if (r) {
              const color = RARITY_PALETTE[tiers.indexOf(r.tier)] || '#59617c';
              return <b key={i} style={{ background: color }} />;
            }
            return <b key={i} className={i === current - 1 ? 'current' : ''} />;
          })}
        </div>
        <span id="counter">{done ? '7 OF 7' : `PROMPT ${current} OF 7`}</span>
      </div>
      <div className="badge right">
        <small>SCORE</small>
        <strong id="points">{Math.round(distance / 10).toLocaleString('en-US')}</strong>
      </div>
    </header>
  );
}
