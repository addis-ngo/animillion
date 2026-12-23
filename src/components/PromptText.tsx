import React from 'react';

const LETTER_PROMPT_RE = /^(Name an anime )(series|character)( (?:that|whose name) starts with [A-Z]\.)$/;

export function PromptText({ text }: { text: string }) {
  const match = LETTER_PROMPT_RE.exec(text);
  if (!match) return <>{text}</>;
  return (
    <>
      {match[1]}
      <strong>{match[2]}</strong>
      {match[3]}
    </>
  );
}
