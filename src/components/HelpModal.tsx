import React from 'react';
import { capLabel, RARITY_PALETTE } from '../lib/gameGlobals';

interface HelpModalProps {
  tiers: string[];
  meters: number[];
}

export function HelpModal({ tiers, meters }: HelpModalProps) {
  return (
    <>
      <p>
        Answer seven anime prompts. You get 25 seconds each. Try another answer as often as you like
        until one is accepted or time runs out. Confirm suggested spellings before time expires.
      </p>
      {tiers.map((tier, i) => (
        <div className="result" key={tier}>
          <b className="tier-pts">+{meters[i]} m</b>
          <span className="tier-key">
            <i className="tier-dot" style={{ background: RARITY_PALETTE[i] }} />
            {capLabel(tier)}
          </span>
        </div>
      ))}
      <p>
        Rarity is hand-ranked. Each runner travels the same distance through a different story. Switch
        between rounds. The daily run resets at midnight UTC.
      </p>
      <p>
        <small>
          Character art adapted from player-supplied references, including the My Hero Academia
          Vigilantes Vol. 2 Villain Organization pixel-art sheet (DeviantArt, Plus Ultra).
        </small>
      </p>
    </>
  );
}
