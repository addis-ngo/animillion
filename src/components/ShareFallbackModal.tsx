import React from 'react';

export function ShareFallbackModal({ text }: { text: string }) {
  return <textarea readOnly value={text} />;
}
