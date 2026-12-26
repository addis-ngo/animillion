import React, { useCallback, useEffect, useRef, useState } from 'react';
import bank from './bank-loader';
import { useAccount } from './context/AccountContext';
import { auth } from './lib/firebase';
import { UNLIMITED_FEATURE, unlimitedGame } from './lib/premium';
import {
  capLabel,
  gameGlobals,
  RARITY_PALETTE,
  SHARE_EMOJIS,
  type GameCommand,
  type GameState,
  type TravelPlan,
} from './lib/gameGlobals';
import { WorldCanvas, type WorldCanvasHandle } from './components/WorldCanvas';
import { HeaderHud } from './components/HeaderHud';
import { SettingsModal, type SettingsSection } from './components/SettingsModal';
import { HelpModal } from './components/HelpModal';
import { AnswersModal } from './components/AnswersModal';
import { ShareFallbackModal } from './components/ShareFallbackModal';
import { PromptText } from './components/PromptText';
import { RamenIcon } from './components/RamenIcon';
import { RunLogChart } from './components/RunLogChart';
import {
  PixelArrowLeftIcon,
  PixelArrowRightIcon,
  PixelPlayIcon,
  PixelShareIcon,
} from './components/PixelIcons';

type ViewMode = 'home' | 'play' | 'run' | 'rest' | 'end';
type ModalKind =
  | null
  | { type: 'settings' }
  | { type: 'help' }
  | { type: 'answers' }
  | { type: 'share'; text: string };

export function App() {
  const g = gameGlobals();
  const account = useAccount();
  const isPremium = account.entitlements.features.includes(UNLIMITED_FEATURE);

  const [runnerId, setRunnerId] = useState<number>(() => (localStorage.runner === '2' ? 2 : 1));
  const [sound, setSound] = useState<boolean>(() => localStorage.mute !== '1');
  const [gameMode, setGameMode] = useState<'daily' | 'unlimited'>('daily');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [mode, setMode] = useState<ViewMode>('home');
  const activeUnlimited = isPremium && gameMode === 'unlimited';
  const [displayDist, setDisplayDist] = useState(0);
  const [promptText, setPromptText] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [noteMsg, setNoteMsg] = useState('');
  const [suggest, setSuggest] = useState('');
  const [syncError, setSyncError] = useState('');
  const [clockSec, setClockSec] = useState(25);
  const [clockFrac, setClockFrac] = useState(1);
  const [resetText, setResetText] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>(() =>
    new URLSearchParams(window.location.search).has('upgrade') ? 'upgrades' : 'menu'
  );
  const [modal, setModal] = useState<ModalKind>(() =>
    new URLSearchParams(window.location.search).has('upgrade') ? { type: 'settings' } : null
  );
  const [ready, setReady] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [rewinding, setRewinding] = useState(false);
  const [logoFadeIn, setLogoFadeIn] = useState(false);
  const [justTimedOut, setJustTimedOut] = useState(false);

  const worldRef = useRef<WorldCanvasHandle | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const answerRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const motionRef = useRef<(TravelPlan & { started: number }) | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const pendingReplayRef = useRef<{ prompt: string; suggest: string; msg: string } | null>(null);
  const busyRef = useRef(false);
  const accessVersionRef = useRef(0);
  const offsetTimeRef = useRef(0);
  const lastDayRef = useRef<number | undefined>(undefined);
  const soundRef = useRef(sound);
  const runnerRef = useRef(runnerId);
  const answerInputRef = useRef(answerInput);
  const expiredDeadlineRef = useRef(0);
  const wasSignedInRef = useRef(false);
  const modeCacheRef = useRef<{ daily: GameState | null; unlimited: GameState | null }>({
    daily: null,
    unlimited: null,
  });
  const modePromptRef = useRef<{ daily: string; unlimited: string }>({ daily: '', unlimited: '' });
  const prevActiveUnlimitedRef = useRef(activeUnlimited);
  const prevUidRef = useRef<string | undefined>(account.user?.uid);
  const finishRef = useRef<() => void>(() => {});

  stateRef.current = gameState;
  soundRef.current = sound;
  runnerRef.current = runnerId;
  answerInputRef.current = answerInput;

  const beep = useCallback((f: number) => {
    if (!soundRef.current || !window.AudioContext) return;
    audioRef.current ??= new AudioContext();
    const ctx = audioRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = f;
    gain.gain.value = 0.045;
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.17);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  }, []);

  const openModal = useCallback((next: ModalKind) => {
    if (next?.type === 'settings') setSettingsSection('menu');
    setModal(next);
  }, []);

  const closeModal = useCallback(() => {
    const dlg = dialogRef.current;
    if (!dlg) {
      setModal(null);
      return;
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) {
      dlg.close();
      setModal(null);
      return;
    }
    const anim = dlg.animate(
      [
        { opacity: 1, translate: '0 0' },
        { opacity: 0, translate: '0 10px' },
      ],
      { duration: 145 },
    );
    anim.onfinish = () => {
      dlg.close();
      setModal(null);
    };
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (modal && !dlg.open) dlg.showModal();
    if (!modal && dlg.open) dlg.close();
  }, [modal]);

  const showResults = useCallback(
    (s: GameState) => {
      worldRef.current?.hideBubble();
      motionRef.current = null;
      setMode('end');
      setReady(true);
      if (account.user && account.profile && s.rows.length === 7 && !s.deadline) {
        void account.recordCompletedRun(s, runnerRef.current, activeUnlimited);
      }
    },
    [account, activeUnlimited],
  );

  const finishMotion = useCallback(() => {
    const s = stateRef.current;
    const m = motionRef.current;
    motionRef.current = null;
    if (m?.reverse) {
      const pending = pendingReplayRef.current;
      pendingReplayRef.current = null;
      setDisplayDist(0);
      setRewinding(false);
      setLogoFadeIn(true);
      if (s?.deadline && pending) {
        setPromptText(pending.prompt);
        setAnswerInput('');
        setSuggest(pending.suggest || '');
        setNoteMsg(pending.suggest ? '' : pending.msg || '');
        setMode('play');
        setReady(true);
        return;
      }
      setMode('home');
      setReady(true);
      return;
    }
    if (!s) return;
    if (s.rows.length === 7) {
      showResults(s);
      return;
    }
    worldRef.current?.fadeBubble();
    setMode('rest');
    setReady(true);
  }, [showResults]);
  finishRef.current = finishMotion;

  const act = useCallback(
    async (action: GameCommand['action'], input?: string) => {
      if (!account.ready || !account.entitlementsReady || busyRef.current || motionRef.current) return;
      busyRef.current = true;
      const version = accessVersionRef.current;
      const cur = stateRef.current;
      const cmd: GameCommand = { action, input, day: cur?.day, index: cur?.rows.length, roundId: cur?.roundId };
      try {
        const update = () => {
          const a = g.play(bank, JSON.parse(localStorage.akrun || 'null'), cmd);
          localStorage.akrun = JSON.stringify(a.state);
          return a;
        };
        if (activeUnlimited && !auth.currentUser) {
          setSyncError('Sign in again to continue your unlimited run.');
          setGameState(null);
          return;
        }
        const r = activeUnlimited
          ? await unlimitedGame(auth.currentUser!, cmd)
          : navigator.locks ? await navigator.locks.request('akr', update) : update();
        if (version !== accessVersionRef.current) return;
        const delta = action !== 'sync' && Boolean(cur && r.state.rows.length > cur.rows.length);
        const s = r.state;
        const modeKey = activeUnlimited ? 'unlimited' : 'daily';
        modeCacheRef.current[modeKey] = s;
        if (s.deadline && r.prompt) modePromptRef.current[modeKey] = r.prompt;
        else if (!s.deadline) modePromptRef.current[modeKey] = '';
        stateRef.current = s;
        offsetTimeRef.current = r.now - Date.now();
        lastDayRef.current = Math.floor((r.now - 18000000) / 86400000);
        setSyncError('');
        setGameState(s);
        setDisplayDist(s.total || 0);

        if ((action === 'sync' || !ready) && s.rows.length && s.rows.length < 7) {
          setResumed(true);
        } else {
          setResumed(false);
        }

        if (delta && !s.deadline) {
          const last = s.rows[s.rows.length - 1];
          const shouldRun = Boolean(last?.points && !matchMedia('(prefers-reduced-motion: reduce)').matches);
          const plan = shouldRun ? g.travelPlan(runnerRef.current, s.total - last.points, s.total) : null;
          if (last?.name && last.points) {
            setJustTimedOut(false);
            const col = RARITY_PALETTE[g.tiers.indexOf(last.tier)] || '#fffef4';
            const bubbleMs = plan ? Math.max(1200, (plan.duration ?? plan.len) - 60) : 1500;
            worldRef.current?.say(`${last.name}!`, col, bubbleMs);
            worldRef.current?.spawnGain(last.points, last.tier);
            if (last.tier === 'mythic' || last.tier === 'legendary') {
              worldRef.current?.spawnBurst(last.tier);
            }
          } else if (last?.name === "Time's Up") {
            setJustTimedOut(true);
            worldRef.current?.hideBubble();
          } else {
            setJustTimedOut(false);
            worldRef.current?.hideBubble();
          }
          if (plan) {
            setMode('run');
            setReady(true);
            motionRef.current = {
              ...plan,
              started: performance.now(),
            };
            beep(700);
            window.setTimeout(() => beep(900), 125);
            return;
          }
        }

        if (!s.deadline) {
          if (s.rows.length) {
            if (s.rows.length === 7) showResults(s);
            else {
              setMode('rest');
              setReady(true);
            }
          } else {
            worldRef.current?.hideBubble();
            setMode('home');
            setReady(true);
          }
          return;
        }

        if (action === 'replay' && (cur?.total || 0) > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const prevDist = cur!.total;
          const base = g.travelPlan(runnerRef.current, 0, prevDist);
          const stageCount = Array.isArray(base.cuts) ? base.cuts.length : 0;
          const duration = Math.min(3200, Math.max(1600, 1100 + stageCount * 380 + Math.round(prevDist * 0.25)));
          worldRef.current?.hideBubble();
          pendingReplayRef.current = { prompt: r.prompt, suggest: r.suggest || '', msg: r.msg || '' };
          setDisplayDist(prevDist);
          setRewinding(true);
          setLogoFadeIn(false);
          setMode('run');
          setReady(true);
          motionRef.current = {
            ...base,
            duration,
            reverse: true,
            started: performance.now(),
          };
          beep(560);
          return;
        }

        if (action === 'start' || action === 'replay') {
          setLogoFadeIn(false);
          setJustTimedOut(false);
        }
        setRewinding(false);
        setMode('play');
        setReady(true);
        if (r.prompt !== promptText || action === 'start' || action === 'replay') {
          setPromptText(r.prompt);
          setAnswerInput('');
          window.setTimeout(() => answerRef.current?.focus({ preventScroll: true }), 0);
        }
        setSuggest(r.suggest || '');
        setNoteMsg(r.suggest ? '' : r.msg || '');
      } catch (err) {
        if (version !== accessVersionRef.current) return;
        console.error(err);
        setSyncError(err instanceof Error && err.message ? err.message : 'Couldn’t sync the run.');
        setGameState(null);
      } finally {
        if (version === accessVersionRef.current) busyRef.current = false;
      }
    },
    [account.ready, account.entitlementsReady, activeUnlimited, beep, g, promptText, ready, showResults],
  );

  // Fall back to Daily Run if the account no longer has Unlimited access.
  useEffect(() => {
    if (!isPremium && gameMode === 'unlimited') {
      setGameMode('daily');
    }
  }, [isPremium, gameMode]);

  // Switch between the daily game and the account's unlimited game without flashing back to 0m/home.
  useEffect(() => {
    if (!account.ready || !account.entitlementsReady) return;
    accessVersionRef.current += 1;
    busyRef.current = false;
    motionRef.current = null;
    expiredDeadlineRef.current = 0;

    const uid = account.user?.uid;
    if (prevUidRef.current !== uid) {
      modeCacheRef.current.unlimited = null;
      modePromptRef.current.unlimited = '';
      prevUidRef.current = uid;
    }

    const prevKey = prevActiveUnlimitedRef.current ? 'unlimited' : 'daily';
    const nextKey = activeUnlimited ? 'unlimited' : 'daily';
    if (stateRef.current && prevKey !== nextKey) {
      modeCacheRef.current[prevKey] = stateRef.current;
    }
    prevActiveUnlimitedRef.current = activeUnlimited;

    const now = Date.now() + offsetTimeRef.current;
    let cached: GameState | null = modeCacheRef.current[nextKey];
    if (nextKey === 'daily' && !cached) {
      try {
        const stored = JSON.parse(localStorage.akrun || 'null') as GameState | null;
        if (stored && Array.isArray(stored.rows) && stored.day === Math.floor((now - 18000000) / 86400000)) {
          cached = stored;
          modeCacheRef.current.daily = stored;
        }
      } catch {
        cached = null;
      }
    }

    setJustTimedOut(false);
    setSyncError('');

    if (cached && (!cached.deadline || cached.deadline > now)) {
      stateRef.current = cached;
      setGameState(cached);
      setDisplayDist(cached.total || 0);
      setResumed(Boolean(cached.rows.length && cached.rows.length < 7));
      if (cached.deadline) {
        if (modePromptRef.current[nextKey]) setPromptText(modePromptRef.current[nextKey]);
        setMode('play');
      } else if (cached.rows.length === 7) {
        setMode('end');
      } else if (cached.rows.length > 0) {
        setMode('rest');
      } else {
        worldRef.current?.hideBubble();
        setMode('home');
      }
      setReady(true);
    }

    void act('sync');
    // The game is resynced when account access or selected mode changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.ready, account.entitlementsReady, account.user?.uid, activeUnlimited]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!activeUnlimited && e.key === 'akrun') void act('sync');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [act, activeUnlimited]);

  // Auto-save completed run once when account transitions from signed-out to signed-in & hydrated.
  useEffect(() => {
    const signedIn = Boolean(account.user);
    const justSignedIn = signedIn && !wasSignedInRef.current;
    if (account.ready && !account.busy) {
      wasSignedInRef.current = signedIn;
      const s = stateRef.current;
      if (justSignedIn && account.profile && s?.rows.length === 7 && !s.deadline) {
        void account.recordCompletedRun(s, runnerRef.current, activeUnlimited);
      }
    } else if (!signedIn) {
      wasSignedInRef.current = false;
    }
  }, [account, activeUnlimited]);

  // Smooth countdown timer loop
  useEffect(() => {
    const timer = window.setInterval(() => {
      const s = stateRef.current;
      if (!s) return;
      const now = Date.now() + offsetTimeRef.current;
      const rem = s.deadline - now;
      if (s.deadline) {
        const frac = Math.max(0, Math.min(1, rem / 25000));
        setClockFrac(frac);
        setClockSec(Math.max(0, Math.ceil(rem / 1000)));
      }
      const estNow = now - 18000000;
      const estDayMs = ((estNow % 86400000) + 86400000) % 86400000;
      setResetText(`Next run in ${new Date(86400000 - estDayMs).toISOString().slice(11, 19)}`);
      if (s.deadline && rem <= 0) {
        if (expiredDeadlineRef.current !== s.deadline && !busyRef.current && !motionRef.current) {
          expiredDeadlineRef.current = s.deadline;
          const draft = answerInputRef.current.trim();
          void act(draft ? 'answer' : 'sync', draft || undefined);
        }
      } else if (
        !activeUnlimited && (Math.floor(estNow / 86400000) !== lastDayRef.current ||
        (s.day !== lastDayRef.current && estDayMs >= 900000))
      ) {
        void act('sync');
      }
    }, 60);
    return () => clearInterval(timer);
  }, [act, activeUnlimited]);

  // Automatically focus the answer box whenever a prompt is active and no modal is open
  useEffect(() => {
    if (mode === 'play' && !modal && !syncError) {
      const id = window.requestAnimationFrame(() => {
        answerRef.current?.focus({ preventScroll: true });
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [mode, promptText, modal, syncError]);

  // Pressing Enter in rest mode clicks Next prompt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === 'Enter' &&
        !e.repeat &&
        !modal &&
        mode === 'rest' &&
        !busyRef.current &&
        !motionRef.current
      ) {
        e.preventDefault();
        worldRef.current?.hideBubble();
        void act('start');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, modal, mode]);

  const handleFrame = useCallback((d: number, ms: number) => {
    setDisplayDist(d);
    const m = motionRef.current;
    if (m && ms - m.started >= (m.duration ?? m.len)) {
      finishRef.current();
    }
  }, []);

  const changeRunner = useCallback(
    (n: number) => {
      const next = n === 0 ? 2 : n === 3 ? 1 : n;
      localStorage.runner = String(next);
      setRunnerId(next);
      beep(490);
    },
    [beep],
  );

  const toggleSound = useCallback(() => {
    setSound((prev) => {
      const next = !prev;
      localStorage.mute = next ? '0' : '1';
      soundRef.current = next;
      if (next) beep(600);
      return next;
    });
  }, [beep]);

  const handleShare = async () => {
    if (!gameState || gameState.rows.length < 7) return;
    const text = `One Animillion #${gameState.day - 20807 + 1} · ${gameState.total} m\n${gameState.rows
      .map((x) => SHARE_EMOJIS[g.tiers.indexOf(x.tier) + 1])
      .join('')}`;
    try {
      await navigator.clipboard.writeText(text);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1600);
    } catch {
      openModal({ type: 'share', text });
    }
  };

  const rows = gameState?.rows || [];
  const lastRow = rows.length ? rows[rows.length - 1] : null;
  const done = mode === 'end';
  const current = Math.min(7, rows.length + (gameState?.deadline || mode === 'home' ? 1 : 0));
  const locked = Boolean(gameState?.deadline) || mode === 'run';
  const logoClassName = rewinding
    ? 'rewind-hide'
    : done
      ? 'return'
      : mode === 'play' && !rows.length && logoFadeIn
        ? 'return'
        : mode === 'home' || (mode === 'play' && !rows.length)
          ? ''
          : resumed
            ? 'away resume'
            : 'away';

  const modalTitle =
    modal?.type === 'settings'
      ? settingsSection === 'characters'
        ? 'Characters'
        : settingsSection === 'account'
          ? 'Account'
          : settingsSection === 'upgrades'
            ? 'Upgrades'
            : settingsSection === 'privacy'
              ? 'Privacy Policy'
              : 'Settings'
      : modal?.type === 'help'
        ? 'How to play'
        : modal?.type === 'answers'
          ? 'Answers'
          : modal?.type === 'share'
            ? 'Copy result'
            : '';

  return (
    <>
      <main
        id="view"
        data-mode={mode}
        data-ready={ready ? '1' : undefined}
        className={rows.length > 0 && !done ? 'midrun' : undefined}
      >
        <WorldCanvas
          ref={worldRef}
          runnerId={runnerId}
          distance={gameState?.total || 0}
          motionRef={motionRef}
          onFrame={handleFrame}
          logoClassName={logoClassName}
          showReset={done && !activeUnlimited}
          resetText={resetText}
          isUnlimited={activeUnlimited}
        />

        <HeaderHud
          distance={displayDist}
          rows={rows}
          tiers={g.tiers}
          done={done}
          current={current}
        />

        <div id="track" />

        <div id="deck">
          <div id="panel" aria-live="polite">
            {syncError ? (
              <>
                <p>{syncError}</p>
                <button className="primary wide" onClick={() => void act('sync')}>
                  Reconnect
                </button>
              </>
            ) : mode === 'home' ? (
              <button className="primary wide btn-with-icon" disabled={!ready || !account.entitlementsReady} onClick={() => void act('start')}>
                <span>{activeUnlimited ? 'Start unlimited run' : 'Start daily run'}</span>
                <PixelPlayIcon size={12} />
              </button>
            ) : mode === 'play' ? (
              <>
                <h2 id="prompt">
                  <PromptText text={promptText} />
                </h2>
                <form
                  className="row"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (suggest) {
                      const replacement = suggest;
                      setAnswerInput(replacement);
                      setSuggest('');
                      setNoteMsg('');
                      window.requestAnimationFrame(() => {
                        const el = answerRef.current;
                        if (el) {
                          el.focus({ preventScroll: true });
                          el.setSelectionRange(replacement.length, replacement.length);
                        }
                      });
                      return;
                    }
                    if (!answerInput.trim()) {
                      setNoteMsg('Please fill out this field.');
                      answerRef.current?.focus({ preventScroll: true });
                      return;
                    }
                    void act('answer', answerInput);
                  }}
                >
                  <span
                    id="clock"
                    style={
                      {
                        '--clock-deg': `${(clockFrac * 360).toFixed(1)}deg`,
                        '--clock-fill': clockSec <= 7 ? '#ff6591' : '#6af0ff',
                      } as React.CSSProperties
                    }
                  >
                    {clockSec}
                  </span>
                  <input
                    ref={answerRef}
                    id="answer"
                    aria-label="Your answer"
                    autoComplete="off"
                    autoFocus
                    placeholder="Type an answer…"
                    maxLength={100}
                    value={answerInput}
                    onChange={(e) => {
                      setAnswerInput(e.target.value);
                      setNoteMsg('');
                      setSuggest('');
                    }}
                  />
                  <button className="primary btn-with-icon" aria-label="Submit">
                    <span>RUN</span>
                    <PixelArrowRightIcon size={14} />
                  </button>
                </form>
                <div id="timebar" style={{ transform: `scaleX(${clockFrac})` }} />
                <div id="note">
                  {suggest ? (
                    <>
                      Did you mean{' '}
                      <button
                        id="yes"
                        type="button"
                        onClick={() => void act('answer', suggest)}
                      >
                        {suggest}
                      </button>{' '}
                      <button
                        className="plain"
                        id="no"
                        type="button"
                        onClick={() => {
                          setSuggest('');
                          setNoteMsg('');
                          answerRef.current?.focus({ preventScroll: true });
                        }}
                      >
                        Keep editing
                      </button>
                    </>
                  ) : (
                    noteMsg
                  )}
                </div>
              </>
            ) : mode === 'rest' ? (
              <>
                {lastRow && (() => {
                  const hasScore = lastRow.points > 0;
                  const tierIdx = g.tiers.indexOf(lastRow.tier);
                  const tierColor = RARITY_PALETTE[tierIdx] || '#eaf2ff';
                  const tierLabel = lastRow.tier ? capLabel(lastRow.tier) : '';
                  const tapeStyle = { '--tape-col': tierColor } as React.CSSProperties;
                  return (
                    <div id="result-card" data-taped={hasScore ? 'true' : undefined}>
                      <div className="res-box">
                        <div className="res-answer">
                          {hasScore ? <>&ldquo;{lastRow.name}&rdquo;</> : lastRow.name}
                        </div>
                      </div>
                      {hasScore && lastRow.tier ? (
                        <RamenIcon tier={lastRow.tier} size={38} className="res-ramen" />
                      ) : lastRow.name === "Time's Up" ? (
                        <RamenIcon tier="miss" size={34} className="res-ramen" />
                      ) : null}
                      {hasScore && tierLabel && (
                        <span className="res-tape res-tape-top" style={tapeStyle}>
                          {tierLabel}
                        </span>
                      )}
                      {hasScore && (
                        <span className="res-tape res-tape-bot" style={tapeStyle}>
                          +{lastRow.points}
                        </span>
                      )}
                    </div>
                  );
                })()}
                <button
                  className="primary wide btn-with-icon"
                  onClick={() => {
                    worldRef.current?.hideBubble();
                    void act('start');
                  }}
                >
                  <span>Next prompt</span>
                  <PixelArrowRightIcon size={14} />
                </button>
              </>
            ) : mode === 'end' ? (
              <>
                {justTimedOut && <p className="timeout-msg">Time&apos;s Up</p>}
                {rows.length > 0 && (
                  <RunLogChart
                    rows={rows}
                    tiers={g.tiers}
                    day={activeUnlimited ? undefined : gameState?.day}
                  />
                )}
              </>
            ) : null}
          </div>

          <div id="bar">
            <button
              id="shareBtn"
              className={shareCopied ? 'copied' : undefined}
              hidden={!done}
              disabled={locked}
              aria-label={shareCopied ? 'Result copied' : 'Share result'}
              title={shareCopied ? 'Copied!' : 'Share result'}
              onClick={() => void handleShare()}
            >
              <PixelShareIcon size={20} />
            </button>
            {mode === 'end' && activeUnlimited && (
              <button
                id="replayBtn"
                disabled={locked}
                onClick={() => void act('replay')}
              >
                Play unlimited
              </button>
            )}
            <button
              id="answersBtn"
              hidden={!done}
              disabled={locked}
              aria-label="Show answers"
              onClick={() => {
                if (rows.length) openModal({ type: 'answers' });
              }}
            >
              Answers
            </button>
            <button id="help" disabled={locked} aria-label="How to play" onClick={() => openModal({ type: 'help' })}>
              ?
            </button>
            <button
              id="settings"
              disabled={locked}
              aria-label="Settings"
              className={account.user ? 'signed-in' : undefined}
              onClick={() => openModal({ type: 'settings' })}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="2" y="3" width="16" height="3" fill="currentColor" />
                <rect x="2" y="8.5" width="16" height="3" fill="currentColor" />
                <rect x="2" y="14" width="16" height="3" fill="currentColor" />
              </svg>
              <span className="acct-dot" hidden={!account.user} />
            </button>
          </div>
        </div>
      </main>

      <dialog
        ref={dialogRef}
        id="pop"
        className={
          modal?.type === 'answers'
            ? 'answers-pop'
            : modal?.type === 'settings' && settingsSection === 'menu'
              ? 'settings-menu-pop'
              : undefined
        }
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
        onClick={(e) => {
          const dlg = dialogRef.current;
          if (!dlg || e.target !== dlg) return;
          const r = dlg.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            closeModal();
          }
        }}
      >
        {modal && (
          <>
            <div className="spread">
              <div className="dlg-title-group">
                {modal.type === 'settings' && settingsSection !== 'menu' && (
                  <button
                    type="button"
                    className="dlg-back-icon"
                    aria-label="Back to Settings"
                    onClick={() => setSettingsSection('menu')}
                  >
                    <PixelArrowLeftIcon size={12} />
                  </button>
                )}
                <h2>{modalTitle}</h2>
              </div>
              <button id="close" aria-label="Close" onClick={closeModal}>
                ×
              </button>
            </div>
            {modal.type === 'settings' && (
              <SettingsModal
                sound={sound}
                onToggleSound={toggleSound}
                gameMode={activeUnlimited ? 'unlimited' : 'daily'}
                onChangeGameMode={(next) => {
                  setGameMode(next);
                  closeModal();
                }}
                runnerId={runnerId}
                onSelectRunner={changeRunner}
                section={settingsSection}
                onSectionChange={setSettingsSection}
              />
            )}
            {modal.type === 'help' && <HelpModal tiers={g.tiers} meters={g.meters} />}
            {modal.type === 'answers' && gameState && (
              <AnswersModal day={gameState.day} rows={gameState.rows} />
            )}
            {modal.type === 'share' && <ShareFallbackModal text={modal.text} />}
          </>
        )}
      </dialog>
    </>
  );
}
