import React, { useEffect, useRef } from 'react';

export interface RamenBurstProps {
  tier: 'mythic' | 'legendary';
  x: number;
  y: number;
  onDone: () => void;
}

type IngredientKind =
  | 'egg'
  | 'seaweed'
  | 'chashu'
  | 'leek'
  | 'noodles'
  | 'shrimp'
  | 'narutomaki'
  | 'fishball'
  | 'sparkle';

const PALETTE: Record<string, string> = {
  k: '#10142c',
  w: '#fffaf0',
  c: '#d8cfbe',
  y: '#ff9b1a',
  Y: '#ffe16a',
  H: '#fff8cf',
  a: '#1c3d2e',
  e: '#33664b',
  p: '#8c4727',
  P: '#c97a4f',
  f: '#f0c4a2',
  v: '#2d8a39',
  V: '#68d66b',
  n: '#f7d87c',
  m: '#d99f3c',
  S: '#ff6638',
  q: '#ff9e6b',
  z: '#ffe6d6',
  x: '#ff6591',
  F: '#e8c67e',
  u: '#c99848',
};

// Crisp pixel-art ingredient sprites
const SPRITES: Record<IngredientKind, string[]> = {
  egg: [
    '...kkkk...',
    '..kwwwwk..',
    '.kwyyyywk.',
    '.kwyYyywk.',
    '.kwyyyywk.',
    '.kcwwwwck.',
    '..kcccck..',
    '...kkkk...',
  ],
  seaweed: [
    '.kkkkkk.',
    'keaaaaek',
    'kaeaaeak',
    'kaaaaaak',
    'kaeaaeak',
    'keaaaaek',
    '.kkkkkk.',
  ],
  chashu: [
    '..kkkkkk..',
    '.kpPPPPpk.',
    'kpPPfPPfPk',
    'kpPffPPPpk',
    'kpPPffPPpk',
    '.kpPPPPpk.',
    '..kkkkkk..',
  ],
  leek: [
    '..kkkk..',
    '.kvVVvk.',
    'kvVkkVvk',
    'kvVkkVvk',
    '.kvVVvk.',
    '..kkkk..',
  ],
  noodles: [
    '.kk..kk..',
    'knnkkmnk.',
    'knmnknmk.',
    '.kmnknnmk',
    '..kmmkknk',
    '...kk..k.',
  ],
  shrimp: [
    '...kkkk...',
    '..kSSSSk..',
    '.kqSzzSSk.',
    '.kSSqSSSk.',
    '..kSSk.kSk',
    '..kzk..kk.',
    '..kk......',
  ],
  narutomaki: [
    '..kkkkkk..',
    '.kwwwwwwk.',
    'kwxxxxxxwk',
    'kwxwwxxwwk',
    'kwxxwwwwxk',
    '.kwwwwwwk.',
    '..kkkkkk..',
  ],
  fishball: [
    '..kkkk..',
    '.kFFFFk.',
    'kFuuFFuk',
    'kFFFFFFk',
    '.kFuuFk.',
    '..kkkk..',
  ],
  sparkle: [
    '..Y..',
    '..H..',
    'YHHHY',
    '..H..',
    '..Y..',
  ],
};

function renderSprite(kind: IngredientKind) {
  const grid = SPRITES[kind];
  const h = grid.length;
  const w = grid[0].length;
  const rects: React.ReactElement[] = [];
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !PALETTE[ch]) {
        x++;
        continue;
      }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={span} height={1} fill={PALETTE[ch]} />);
      x += span;
    }
  }
  const scale = kind === 'sparkle' ? 3.2 : 2.8;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={Math.round(w * scale)}
      height={Math.round(h * scale)}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

interface LaunchSpec {
  kind: IngredientKind;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  delay: number;
  gravity: number;
}

const MYTHIC_LIST: IngredientKind[] = [
  'chashu',
  'egg',
  'seaweed',
  'leek',
  'noodles',
  'chashu',
  'seaweed',
  'leek',
  'noodles',
  'sparkle',
  'sparkle',
  'sparkle',
];

const LEGENDARY_LIST: IngredientKind[] = [
  'shrimp',
  'narutomaki',
  'fishball',
  'chashu',
  'egg',
  'seaweed',
  'leek',
  'noodles',
  'shrimp',
  'narutomaki',
  'fishball',
  'chashu',
  'egg',
  'seaweed',
  'leek',
  'noodles',
  'sparkle',
  'sparkle',
  'sparkle',
  'sparkle',
  'sparkle',
  'sparkle',
];

function buildLaunchSpecs(tier: 'mythic' | 'legendary', mobileScale: number): LaunchSpec[] {
  const list = tier === 'legendary' ? LEGENDARY_LIST : MYTHIC_LIST;
  const power = tier === 'legendary' ? 1.15 : 1.0;
  const count = list.length;
  const slots = Array.from({ length: count }, (_, idx) => idx);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }

  return list.map((kind, i) => {
    const isSparkle = kind === 'sparkle';
    // Fan launch angles upward-outward from the bubble with a slight rightward arc over the open sky.
    const t = count > 1 ? slots[i] / (count - 1) : 0.5;
    const baseAngle = -Math.PI * 0.72 + t * Math.PI * 0.58;
    const jitterAngle = (Math.random() - 0.5) * 0.24;
    const angle = baseAngle + jitterAngle;

    const minSpeed = (isSparkle ? 260 : 330) * power;
    const maxSpeed = (isSparkle ? 470 : 590) * power;
    const speed = (minSpeed + Math.random() * (maxSpeed - minSpeed)) * mobileScale;

    return {
      kind,
      vx: Math.cos(angle) * speed * 0.96,
      vy: Math.sin(angle) * speed - (isSparkle ? 45 : 75) * mobileScale,
      rot: (Math.random() - 0.5) * 40,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (isSparkle ? 140 + Math.random() * 160 : 180 + Math.random() * 260),
      delay: Math.random() * (tier === 'legendary' ? 110 : 80),
      gravity: isSparkle ? 720 : 980 + Math.random() * 220,
    };
  });
}

export function RamenBurst({ tier, x, y, onDone }: RamenBurstProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pieceRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 740;
  const mobileScale = isMobile ? 0.78 : 1;
  const specsRef = useRef<LaunchSpec[] | null>(null);
  if (!specsRef.current) {
    specsRef.current = buildLaunchSpecs(tier, mobileScale);
  }
  const specs = specsRef.current;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDoneRef.current();
      return;
    }

    const hostRect = host.getBoundingClientRect();
    const bottomLimit = window.innerHeight - hostRect.top + 96;
    const leftLimit = -hostRect.left - 96;
    const rightLimit = window.innerWidth - hostRect.left + 96;

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsedMs = now - start;
      let anyAlive = false;

      for (let i = 0; i < specs.length; i++) {
        const el = pieceRefs.current[i];
        if (!el) continue;
        const s = specs[i];
        const ageMs = elapsedMs - s.delay;
        if (ageMs < 0) {
          el.style.opacity = '0';
          anyAlive = true;
          continue;
        }
        const t = ageMs / 1000;
        const px = x + s.vx * t;
        const py = y + s.vy * t + 0.5 * s.gravity * t * t;
        const deg = s.rot + s.vrot * t;
        const scale = t < 0.09 ? 0.35 + (t / 0.09) * 0.72 : 1.07;

        const offScreen = py > bottomLimit || px < leftLimit || px > rightLimit;
        if (offScreen || t > 4.2) {
          el.style.opacity = '0';
          continue;
        }

        anyAlive = true;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)}) rotate(${deg.toFixed(1)}deg)`;
      }

      if (anyAlive) {
        raf = requestAnimationFrame(tick);
      } else {
        onDoneRef.current();
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [specs, x, y]);

  return (
    <div className="bubble-burst" ref={hostRef} aria-hidden="true">
      {specs.map((s, i) => (
        <span
          key={i}
          ref={(el) => {
            pieceRefs.current[i] = el;
          }}
          className={`burst-piece${s.kind === 'sparkle' ? ' burst-sparkle' : ''}`}
        >
          {renderSprite(s.kind)}
        </span>
      ))}
    </div>
  );
}
