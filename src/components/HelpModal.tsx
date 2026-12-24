import React from 'react';
import { capLabel, RARITY_PALETTE } from '../lib/gameGlobals';
import { RamenIcon } from './RamenIcon';

interface HelpModalProps {
  tiers: string[];
  meters: number[];
}

export function HelpModal({ tiers, meters }: HelpModalProps) {
  return (
    <div className="help-wrap">
      <h3 className="help-lead">How niche is your anime knowledge?</h3>
      <p className="help-text">
        7 prompts. 25 seconds each. Rarer answers take you farther.
      </p>
      <p className="help-text">
        Answer seven anime prompts. You get 25 seconds each. Try another answer as often as you like
        until one is accepted or time runs out. Press Enter on a suggested spelling to fill it in,
        then press Enter again to submit.
      </p>

      <div className="help-tiers">
        {tiers.map((tier, i) => {
          const color = RARITY_PALETTE[i] || '#b9bacc';
          return (
            <div className="help-tier" key={tier}>
              <span className="tier-key">
                <RamenIcon tier={tier} size={34} />
                <span className="help-tier-name" style={{ color }}>
                  {capLabel(tier)}
                </span>
              </span>
              <b className="help-tier-pts" style={{ color }}>
                +{meters[i]} m
              </b>
            </div>
          );
        })}
      </div>

      <p className="help-text help-note">
        Rarity is hand-ranked. Each runner travels the same distance through a different story. The
        daily run resets at midnight UTC.
      </p>
    </div>
  );
}
