'use client';
import { useState } from 'react';

export function HelpfulVote({ mint }: { mint: string }) {
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status" style={{ margin: 0, fontWeight: 600 }}>Thanks — noted.</p>;
  const vote = (helpful: boolean) => {
    setSent(true);
    fetch('/api/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mint, helpful }) }).catch(() => {});
  };
  return (
    <div className="tc-vote">
      <p>Was this helpful?</p>
      <button className="tc-btn tc-btn-quiet" type="button" onClick={() => vote(true)}>Yes</button>
      <button className="tc-btn tc-btn-quiet" type="button" onClick={() => vote(false)}>No</button>
    </div>
  );
}
