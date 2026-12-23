import React, { useMemo, useRef, useState } from 'react';
import bank from '../bank-loader';
import { capLabel, gameGlobals, RARITY_PALETTE, type RunRow } from '../lib/gameGlobals';
import { PromptText } from './PromptText';

interface BankAnswer {
  name: string;
  aliases: string[];
  rarity: string;
}

interface BankPrompt {
  id: string;
  category: string;
  prompt: string;
  answers: BankAnswer[];
}

interface AnswersModalProps {
  day: number;
  rows: RunRow[];
}

const INITIAL_VISIBLE = 100;
const LOAD_STEP = 100;
const normKey = (s: string) => s.trim().toLowerCase();

interface ExpandedRoundPanelProps {
  row: RunRow;
  answers: BankAnswer[];
  tiers: string[];
  meters: number[];
}

function ExpandedRoundPanel({ row, answers, tiers, meters }: ExpandedRoundPanelProps) {
  const [activeTier, setActiveTier] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [limit, setLimit] = useState<number>(INITIAL_VISIBLE);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Order rarest -> most common to match the catch/results view.
  const rarestFirst = useMemo(() => [...tiers].reverse(), [tiers]);

  const grouped = useMemo(() => {
    const byTier: Record<string, BankAnswer[]> = {};
    for (const t of tiers) byTier[t] = [];
    for (const ans of answers) {
      if (!byTier[ans.rarity]) byTier[ans.rarity] = [];
      byTier[ans.rarity].push(ans);
    }
    for (const t of Object.keys(byTier)) {
      byTier[t].sort((a, b) => a.name.localeCompare(b.name));
    }
    return byTier;
  }, [answers, tiers]);

  const orderedAll = useMemo(() => {
    const list: BankAnswer[] = [];
    for (const t of rarestFirst) {
      if (grouped[t]) list.push(...grouped[t]);
    }
    return list;
  }, [grouped, rarestFirst]);

  const q = normKey(query);
  const tierList = activeTier === 'all' ? orderedAll : grouped[activeTier] || [];
  const filtered = useMemo(() => {
    if (!q) return tierList;
    return tierList.filter((ans) => {
      if (normKey(ans.name).includes(q)) return true;
      return ans.aliases?.some((a) => normKey(a).includes(q));
    });
  }, [tierList, q]);

  const visible = filtered.slice(0, limit);
  const remaining = Math.max(0, filtered.length - visible.length);
  const playerAnsKey = row.points > 0 ? normKey(row.name) : '';

  const resetScroll = () => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const selectTier = (tier: string) => {
    setActiveTier(tier);
    setLimit(INITIAL_VISIBLE);
    resetScroll();
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setLimit(INITIAL_VISIBLE);
    resetScroll();
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (remaining <= 0) return;
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 48) {
      setLimit((prev) => prev + LOAD_STEP);
    }
  };

  return (
    <div className="ans-expand">
      <div className="ans-tabs" role="tablist" aria-label="Filter answers by rarity">
        <button
          type="button"
          role="tab"
          aria-selected={activeTier === 'all'}
          className={`ans-tab all ${activeTier === 'all' ? 'active' : ''}`}
          onClick={() => selectTier('all')}
        >
          <span>All</span>
          <b>{orderedAll.length.toLocaleString()}</b>
        </button>
        {rarestFirst.map((t) => {
          const ti = tiers.indexOf(t);
          const count = grouped[t]?.length || 0;
          const color = RARITY_PALETTE[ti] || '#b9bacc';
          const isActive = activeTier === t;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`ans-tab ${isActive ? 'active' : ''} ${count === 0 ? 'zero' : ''}`}
              style={{ '--tab-col': color } as React.CSSProperties}
              onClick={() => selectTier(t)}
            >
              <span style={{ color }}>{capLabel(t)}</span>
              <b>{count.toLocaleString()}</b>
            </button>
          );
        })}
      </div>

      <input
        type="search"
        className="ans-search"
        placeholder="Search all answers..."
        aria-label="Search all answers"
        value={query}
        onChange={handleSearch}
      />

      <div className="ans-scroll" ref={scrollRef} onScroll={handleScroll}>
        {visible.length ? (
          <ul className="ans-list">
            {visible.map((ans) => {
              const ti = tiers.indexOf(ans.rarity);
              const color = RARITY_PALETTE[ti] || '#eaf2ff';
              const pts = ti >= 0 ? meters[ti] || 0 : 0;
              const isMine = Boolean(playerAnsKey) && normKey(ans.name) === playerAnsKey;
              return (
                <li key={`${ans.rarity}-${ans.name}`} className={`ans-item ${isMine ? 'mine' : ''}`}>
                  <span className="ans-item-left">
                    <span className="ans-item-name">{ans.name}</span>
                    {isMine && <span className="ans-you-badge">YOU</span>}
                  </span>
                  <span className="ans-item-pts" style={{ color }}>
                    +{pts}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="ans-empty">
            {q ? 'No matching answers found' : 'No answers in this rarity'}
          </div>
        )}
      </div>

      <div className="ans-foot">
        <span>
          {visible.length.toLocaleString()} of {filtered.length.toLocaleString()} answers
        </span>
        {remaining > 0 ? (
          <button
            type="button"
            className="ans-more-link"
            onClick={() => setLimit((prev) => prev + LOAD_STEP)}
          >
            Scroll for more
          </button>
        ) : (
          <span className="ans-foot-done">{filtered.length > 0 ? 'All shown' : ''}</span>
        )}
      </div>
    </div>
  );
}

export function AnswersModal({ day, rows }: AnswersModalProps) {
  const { tiers, meters } = gameGlobals();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [reporting, setReporting] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState(rows[0]?.prompt || '');
  const [missing, setMissing] = useState('');
  const [reportText, setReportText] = useState('');

  const answersByPrompt = useMemo(() => {
    const map = new Map<string, BankAnswer[]>();
    const prompts = (bank as unknown as { prompts: BankPrompt[] }).prompts || [];
    for (const p of prompts) {
      map.set(p.prompt, p.answers || []);
    }
    return map;
  }, []);

  if (reporting) {
    const handleCopy = () => {
      const value = [new Date(day * 86400000).toISOString().slice(0, 10), selectedPrompt, missing].join(
        ' · ',
      );
      setReportText(value);
      void navigator.clipboard?.writeText(value);
    };

    return (
      <div className="ans-report-wrap">
        <button type="button" className="ans-back" onClick={() => setReporting(false)}>
          ← BACK TO ANSWERS
        </button>
        <select
          id="q"
          className="ans-field"
          value={selectedPrompt}
          onChange={(e) => setSelectedPrompt(e.target.value)}
        >
          {rows.map((x) => (
            <option key={x.prompt} value={x.prompt}>
              {x.prompt}
            </option>
          ))}
        </select>
        <input
          className="ans-field"
          placeholder="MISSING ANSWER"
          maxLength={100}
          id="missing"
          value={missing}
          onChange={(e) => setMissing(e.target.value)}
        />
        <button type="button" id="copy" className="ans-action" onClick={handleCopy}>
          COPY REPORT
        </button>
        <textarea id="reporttext" className="ans-field" readOnly value={reportText} />
      </div>
    );
  }

  return (
    <div className="ans-wrap">
      <div className="ans-rounds">
        {rows.map((r, i) => {
          const isOpen = expandedIdx === i;
          const tierIdx = tiers.indexOf(r.tier);
          const color = tierIdx >= 0 ? RARITY_PALETTE[tierIdx] : '#8fa5cb';
          const tierLabel = r.tier ? capLabel(r.tier) : r.points > 0 ? 'Scored' : 'No points';

          return (
            <div key={`${r.prompt}-${i}`} className={`ans-round ${isOpen ? 'open' : ''}`}>
              <button
                type="button"
                className="ans-row-btn"
                aria-expanded={isOpen}
                onClick={() => setExpandedIdx((prev) => (prev === i ? null : i))}
              >
                <span className="ans-num">{i + 1}</span>
                <span className="ans-main">
                  <span className="ans-prompt">
                    <PromptText text={r.prompt} />
                  </span>
                  <span className="ans-chosen">{r.name}</span>
                  <span className="ans-meta" style={{ color: r.tier ? color : '#7b91b8' }}>
                    {tierLabel}
                  </span>
                </span>
                <span className="ans-right">
                  <b className="ans-score" style={{ color }}>
                    {r.points}
                  </b>
                </span>
              </button>

              {isOpen && (
                <ExpandedRoundPanel
                  row={r}
                  answers={answersByPrompt.get(r.prompt) || []}
                  tiers={tiers}
                  meters={meters}
                />
              )}
            </div>
          );
        })}
      </div>

      <button type="button" className="ans-report-btn" id="report" onClick={() => setReporting(true)}>
        REPORT A MISSING ANSWER
      </button>
    </div>
  );
}
