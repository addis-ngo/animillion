import React from 'react';
import { capLabel, RARITY_PALETTE, type RunRow } from '../lib/gameGlobals';
import { RamenIcon } from './RamenIcon';

interface RunLogChartProps {
  rows: RunRow[];
  tiers: string[];
}

const MAX_METERS = 1000;
const TICKS = [0, 250, 500, 750, 1000] as const;

export function RunLogChart({ rows, tiers }: RunLogChartProps) {
  return (
    <section className="runlog" aria-label="Daily run distance chart">
      <div className="runlog-head">
        <span className="runlog-title">RUN LOG</span>
        <span className="runlog-rule" aria-hidden="true" />
      </div>

      <div className="runlog-body">
        <div className="runlog-grid" aria-hidden="true">
          {TICKS.map((m) => (
            <span
              key={m}
              className={`runlog-vline${m === 0 ? ' origin' : ''}`}
              style={{ left: `${(m / MAX_METERS) * 100}%` }}
            />
          ))}
        </div>

        <div className="runlog-rows">
          {rows.map((row, idx) => {
            const hasScore = row.points > 0;
            const tierIdx = tiers.indexOf(row.tier);
            const col = hasScore ? RARITY_PALETTE[tierIdx] || '#eaf2ff' : '#738ab2';
            const pct = Math.max(0, Math.min(100, (row.points / MAX_METERS) * 100));
            const label = hasScore
              ? `Question ${idx + 1}: ${row.name}, ${row.points} meters (${capLabel(row.tier)})`
              : `Question ${idx + 1}: ${row.name}, 0 meters`;

            return (
              <div
                key={idx}
                className="runlog-row"
                style={
                  {
                    '--rl-col': col,
                    '--rl-pct': `${pct}%`,
                    '--rl-delay': `${idx * 65}ms`,
                  } as React.CSSProperties
                }
                tabIndex={0}
                role="img"
                aria-label={label}
              >
                <span className="runlog-num">{idx + 1}</span>
                <div className="runlog-track">
                  {hasScore ? (
                    <>
                      <svg
                        className="runlog-line"
                        viewBox="0 0 100 6"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <polygon points="0,3 100,1.75 100,4.25" fill={col} />
                      </svg>
                      <span className="runlog-marker" aria-hidden="true">
                        <RamenIcon tier={row.tier} size={22} className="runlog-icon" />
                      </span>
                    </>
                  ) : (
                    <span className="runlog-miss" aria-hidden="true">
                      ×
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="runlog-axis" aria-hidden="true">
          {TICKS.map((m) => (
            <span
              key={m}
              className="runlog-tick"
              style={{ left: `${(m / MAX_METERS) * 100}%` }}
            >
              {m === 0 ? '0m' : m}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
