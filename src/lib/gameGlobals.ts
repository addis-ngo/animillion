declare const TEST_REPLAY: boolean;
declare const tiers: string[];
declare const meters: number[];
declare const routes: Array<Array<[number, string]>>;
declare const ink: string;
declare const white: string;
declare let ctx: CanvasRenderingContext2D;
declare function play(bank: unknown, state: GameState | null, cmd: GameCommand, now?: number): GameResponse;
declare function arc(id: number, d: number): number;
declare function scene(
  canvas: HTMLCanvasElement,
  id: number,
  d: number,
  t: number,
  run: boolean,
  colors: RunnerColors | null,
  scroll?: number,
  stage?: number,
  bgOnly?: boolean,
): string;
declare function drawPlayer(
  canvas: HTMLCanvasElement,
  id: number,
  t: number,
  run: boolean,
  colors: RunnerColors | null,
): void;
declare function travelPlan(id: number, start: number, end: number): TravelPlan;
declare function travelFrame(plan: TravelPlan, elapsed: number): TravelFrame;
declare function joinLayout(w: number, p: number): { left: number; right: number; span: number };
declare function box(x: number, y: number, w: number, h: number, fill: string): void;
declare function dot(x: number, y: number, r: number, fill: string, ry?: number): void;

export interface RunRow {
  prompt: string;
  name: string;
  tier: string;
  points: number;
}

export interface GameState {
  day: number;
  rows: RunRow[];
  total: number;
  deadline: number;
  firstRun?: RunRow[];
}

export interface GameCommand {
  action: 'sync' | 'start' | 'answer' | 'skip' | 'replay';
  input?: string;
  day?: number;
  index?: number;
}

export interface GameResponse {
  state: GameState;
  now: number;
  prompt: string;
  suggest: string;
  msg: string;
}

export interface TravelPlan {
  from: number;
  to: number;
  len: number;
  [key: string]: unknown;
}

export interface TravelFrame {
  d: number;
  index: number;
  pan: number;
}

export interface RunnerColors {
  [key: string]: unknown;
}

export const RUNNER_NAMES = ['', 'Ichigo', 'Deku'] as const;
export const RUNNER_SERIES = ['', 'Bleach', 'My Hero Academia'] as const;
export const RARITY_PALETTE = ['#b9bacc', '#69d8ff', '#ff5b6e', '#bf84ff', '#ffcb39'] as const;
export const SHARE_EMOJIS = ['⬛', '⬜', '🟦', '🟥', '🟪', '🟨'] as const;

export const capLabel = (x: string) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : '');

export function gameGlobals() {
  return {
    TEST_REPLAY: typeof TEST_REPLAY !== 'undefined' ? TEST_REPLAY : true,
    tiers: typeof tiers !== 'undefined' ? tiers : ['common', 'uncommon', 'rare', 'mythic', 'legendary'],
    meters: typeof meters !== 'undefined' ? meters : [100, 200, 350, 550, 800],
    play,
    routes,
    arc,
    scene,
    drawPlayer,
    travelPlan,
    travelFrame,
    joinLayout,
    box,
    dot,
    ink,
    white,
    setCtx: (c: CanvasRenderingContext2D) => {
      ctx = c;
    },
  };
}
