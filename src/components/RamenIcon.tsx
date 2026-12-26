import React from 'react';

interface RamenIconProps {
  tier: string;
  size?: number;
  className?: string;
}

const PALETTE: Record<string, string> = {
  k: '#10142c',
  w: '#f7f8fc',
  s: '#cfd7e6',
  r: '#d62230',
  d: '#9f1422',
  g: '#d4a328',
  n: '#f7d87c',
  m: '#d99f3c',
  y: '#ff9b1a',
  Y: '#ffe16a',
  B: '#c92a3a',
  D: '#8f1826',
  R: '#ff5a69',
  C: '#f5ebd6',
  G: '#ffcb39',
  H: '#fff8cf',
  T: '#b06a24',
  t: '#d98d34',
  a: '#1c3d2e',
  e: '#33664b',
  c: '#d8cfbe',
  p: '#8c4727',
  P: '#c97a4f',
  f: '#f0c4a2',
  v: '#2d8a39',
  V: '#68d66b',
  x: '#ff6591',
  S: '#ff6638',
  q: '#ff9e6b',
  z: '#ffe6d6',
  F: '#e8c67e',
  u: '#c99848',
  h: '#d9a062',
  j: '#9c6230',
};

// Every sprite is an exact 24x24 pixel matrix.

// Common: Simplified iconic Cup Noodles (clean white cup, gold dashed band, red mid band,
// crisp white center accent, simple lid rim with peeking noodles).
const COMMON_CUP: string[] = [
  '........................',
  '........................',
  '.....kkkkkkkkkkkkkk.....',
  '....kwwwwwwwwwwwwwwk....',
  '...kwwrrrrrrrrrrrrwwk...',
  '...krrnnnnmmmmnnnnrrk...',
  '....kkkkkkkkkkkkkkkk....',
  '....kwgwgwgwwgwgwgsk....',
  '....kwwwwwwrrwwwwssk....',
  '....kwwwwwwwwwwwwssk....',
  '....krrrrrrrrrrrrrdk....',
  '....krrwwrwwrwwrwrdk....',
  '....krrwwrwrrwrwwrdk....',
  '....krrrrrrrrrrrrrdk....',
  '.....kwwwwwwwwwwssk.....',
  '.....kwwgwgwgwgwssk.....',
  '.....krrrrrrrrrrddk.....',
  '.....krrnnmmnnrrddk.....',
  '......krrrrrrrrddk......',
  '......kwgwgwgwgskk......',
  '.......kkkkkkkkkk.......',
  '........................',
  '........................',
  '........................',
];

// Uncommon: Bowl of ramen (just noodles) + diagonal chopsticks.
const UNCOMMON_BOWL: string[] = [
  '.....................kk.',
  '....................khjk',
  '...................khjkk',
  '..................khjkjk',
  '.................khjkhjk',
  '................khjkhjkk',
  '...............khjkhjk..',
  '..............khjkhjk...',
  '........kkkkkkhjkhjk....',
  '.....kkkttnnnnnnnnkk....',
  '...kkCCtnnnmmmnnnntCCk..',
  '..kCtttmnnnmmnnnnmtttC..',
  '.kCttnnnnmmmmmmnnnnnttC.',
  '.kCTtnnnmmnnnnmmnnnntTC.',
  '.kCCttttnnnnnnnnnttttCk.',
  '..kRBBBBBBBBBBBBBBBBDk..',
  '..kRBBGGGBBBBBBGGGBBDk..',
  '...kRBBBBBBBBBBBBBBdk...',
  '....kRBBBBBBBBBBBBdk....',
  '.....kRBBBBBBBBBBdk.....',
  '......kkDDDDDDDDkk......',
  '.......kDDDDDDDDk.......',
  '........kkkkkkkk........',
  '........................',
];

// Rare: Bowl of ramen + seaweed + egg + diagonal chopsticks.
const RARE_BOWL: string[] = [
  '.....................kk.',
  '....................khjk',
  '...................khjkk',
  '..................khjkjk',
  '....kkkk.........khjkhjk',
  '...keaaekkkkk...khjkhjkk',
  '...keaaekeaaek.khjkhjk..',
  '...keaaekeaaekkhjkhjk...',
  '...keaaekeaaekhjkhjk....',
  '...keeeeeaaaekwwwwwk....',
  '..kkCCtnnnmmmkwwyyywwk..',
  '.kCtttmnnnmmnkwwyYywwk..',
  '.kCttnnnnmmmmmkccyyycck.',
  '.kCTtnnnmmnnnnmkcccccsk.',
  '.kCCttttnnnnnnnnttttCCk.',
  '..kRBBBBBBBBBBBBBBBBDk..',
  '..kRBBGGGBBBBBBGGGBBDk..',
  '...kRBBBBBBBBBBBBBBdk...',
  '....kRBBBBBBBBBBBBdk....',
  '.....kRBBBBBBBBBBdk.....',
  '......kkDDDDDDDDkk......',
  '.......kDDDDDDDDk.......',
  '........kkkkkkkk........',
  '........................',
];

// Ball Knowledge (mythic): Bowl of ramen + chashu + leek + seaweed + egg + diagonal chopsticks.
const MYTHIC_BOWL: string[] = [
  '.....................kk.',
  '....................khjk',
  '...................khjkk',
  '..................khjkjk',
  '....kkkk.........khjkhjk',
  '...keaaekkkkk...khjkhjkk',
  '...keaaekeaaek.khjkhjk..',
  '...keaaekeaaekkhjkhjk...',
  '...keaaekeaaekhjkhjk....',
  '...keeeeeaaaekwwwwwk....',
  '..kppPPPPpkVvkwwyyywwk..',
  '.kpPPfPPfPkvVvkwwyYywwk.',
  '.kCptPPffPPkvvVkccyyyck.',
  '.kCTtppPPppnnnnmkccccsk.',
  '.kCCttttnVvnVnnnttttCCk.',
  '..kRBBBBBBBBBBBBBBBBDk..',
  '..kRBBGGGBBBBBBGGGBBDk..',
  '...kRBBBBBBBBBBBBBBdk...',
  '....kRBBBBBBBBBBBBdk....',
  '.....kRBBBBBBBBBBdk.....',
  '......kkDDDDDDDDkk......',
  '.......kDDDDDDDDk.......',
  '........kkkkkkkk........',
  '........................',
];

// One Animillion (legendary): Gold-trimmed deluxe bowl + chopsticks + shrimp + narutomaki + fishballs + chashu + leek + seaweed + egg.
const LEGENDARY_BOWL: string[] = [
  '.....................kk.',
  '....................khjk',
  '...................khjkk',
  '..................khjkjk',
  '...kkkk...kkkk...khjkhjk',
  '..keaaekk.kSSSk.khjkhjkk',
  '..keaaekakqSzzSkhjkhjk..',
  '..keaaekakSSqSShjkhjk...',
  '..keeeeeakSSk.khjkhjk...',
  '..kppPPPkFukk.kwwwwwk...',
  '.kpPPfPPkFFukkwyyYywk...',
  '.kpPffPPkFukkVwwyyywwk..',
  '.kCptpPPkFFkkwwwccycck..',
  '.kCTtppPknnnwxxxwccssk..',
  '.kCCtVvvVnnVwxxwwttCCk..',
  '.kGCHHGGGHHHGGGGGHHGGk..',
  '..kRBGGBBGBBBGBBGGBBDk..',
  '...kRBBBBBBBBBBBBBBdk...',
  '....kRBBBBBBBBBBBBdk....',
  '.....kRGGGGGGGGGGdk.....',
  '......kkDDDDDDDDkk......',
  '.......kDDDDDDDDk.......',
  '........kkkkkkkk........',
  '........................',
];

// Miss / Time's Up: Crossed wooden chopsticks (same palette as the ramen bowls).
const CHOPSTICKS_ONLY: string[] = [
  '........................',
  '........................',
  '..k..................k..',
  '.kkk................kkk.',
  '.khjkk............kkjhk.',
  '.kkhhjkk........kkjhhkk.',
  '..kkhhjkk......kkjhhkk..',
  '...kkhhjkk....kkjhhkk...',
  '....kkhhjkk..kkjhhkk....',
  '.....kkhhjkkkkjhhkk.....',
  '......kkhhjkkjhhkk......',
  '.......kkhhkjhhkk.......',
  '........kkjhhjkk........',
  '.......kjhhkkhhjk.......',
  '......kjhhk..khhjk......',
  '.....kjhhk....khhjk.....',
  '....kjhhk......khhjk....',
  '...kkhhk........khhkk...',
  '..kkhkk..........kkhkk..',
  '..khkk............kkhk..',
  '...kk..............kk...',
  '........................',
  '........................',
  '........................',
];

const SPRITES: Record<string, string[]> = {
  common: COMMON_CUP,
  uncommon: UNCOMMON_BOWL,
  rare: RARE_BOWL,
  mythic: MYTHIC_BOWL,
  legendary: LEGENDARY_BOWL,
  miss: CHOPSTICKS_ONLY,
};

function renderGrid(grid: string[]) {
  const rects: React.ReactElement[] = [];
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !PALETTE[ch]) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={PALETTE[ch]} />);
      x += w;
    }
  }
  return rects;
}

export function RamenIcon({ tier, size = 34, className }: RamenIconProps) {
  const grid = SPRITES[tier] || COMMON_CUP;
  const isMythic = tier === 'mythic';
  const isLegendary = tier === 'legendary';
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className ? `ramen-icon ${className}` : 'ramen-icon'}
      aria-hidden="true"
    >
      {renderGrid(grid)}
      {isMythic && (
        <>
          <g className="ramen-sparkle">
            <rect x="2" y="1" width="1" height="3" fill="#ffe16a" />
            <rect x="1" y="2" width="3" height="1" fill="#ffe16a" />
            <rect x="2" y="2" width="1" height="1" fill="#fff8cf" />
          </g>
          <g className="ramen-sparkle alt">
            <rect x="21" y="18" width="1" height="1" fill="#fff8cf" />
            <rect x="20" y="19" width="1" height="1" fill="#ffe16a" />
          </g>
        </>
      )}
      {isLegendary && (
        <>
          <g className="ramen-sparkle">
            {/* Top-left gold 4-point sparkle */}
            <rect x="2" y="1" width="1" height="3" fill="#ffe16a" />
            <rect x="1" y="2" width="3" height="1" fill="#ffe16a" />
            <rect x="2" y="2" width="1" height="1" fill="#fff8cf" />
            {/* Bottom-right white/gold sparkle */}
            <rect x="21" y="17" width="1" height="3" fill="#ffe16a" />
            <rect x="20" y="18" width="3" height="1" fill="#ffe16a" />
            <rect x="21" y="18" width="1" height="1" fill="#fff8cf" />
          </g>
          <g className="ramen-sparkle alt">
            {/* Top-center mini sparkle */}
            <rect x="11" y="0" width="1" height="3" fill="#fff8cf" />
            <rect x="10" y="1" width="3" height="1" fill="#ffe16a" />
            {/* Lower-left glint */}
            <rect x="1" y="18" width="1" height="1" fill="#fff8cf" />
            <rect x="2" y="19" width="1" height="1" fill="#ffe16a" />
          </g>
        </>
      )}
    </svg>
  );
}
