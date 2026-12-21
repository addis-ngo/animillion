import React, { useState } from 'react';
import { capLabel, type RunRow } from '../lib/gameGlobals';

interface AnswersModalProps {
  day: number;
  rows: RunRow[];
}

export function AnswersModal({ day, rows }: AnswersModalProps) {
  const [reporting, setReporting] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState(rows[0]?.prompt || '');
  const [missing, setMissing] = useState('');
  const [reportText, setReportText] = useState('');

  if (reporting) {
    const handleCopy = () => {
      const value = [new Date(day * 86400000).toISOString().slice(0, 10), selectedPrompt, missing].join(
        ' · ',
      );
      setReportText(value);
      void navigator.clipboard?.writeText(value);
    };

    return (
      <>
        <select id="q" value={selectedPrompt} onChange={(e) => setSelectedPrompt(e.target.value)}>
          {rows.map((x) => (
            <option key={x.prompt} value={x.prompt}>
              {x.prompt}
            </option>
          ))}
        </select>
        <input
          placeholder="Missing answer"
          maxLength={100}
          id="missing"
          value={missing}
          onChange={(e) => setMissing(e.target.value)}
        />
        <button id="copy" onClick={handleCopy}>
          Copy report
        </button>
        <textarea id="reporttext" readOnly value={reportText} />
      </>
    );
  }

  return (
    <>
      {rows.map((r, i) => (
        <div className="result" key={`${r.prompt}-${i}`}>
          <small>{r.prompt}</small>
          <b>+{r.points} m</b>
          {r.name} {capLabel(r.tier)}
        </div>
      ))}
      <button className="plain" id="report" onClick={() => setReporting(true)}>
        Report a missing answer
      </button>
    </>
  );
}
