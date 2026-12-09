'use client';
import { useState } from 'react';
import { OkSolid } from './icons';

const REASONS = [
  ['confusing', 'Hard to understand'],
  ['wrong', 'Looks wrong'],
  ['missing', 'Something missing'],
] as const;
type Reason = (typeof REASONS)[number][0];

/** "Was this helpful?" A "No" asks one tap for why, so test-week answers say what to fix. */
export function HelpfulVote({ mint }: { mint: string }) {
  const [state, setState] = useState<'idle' | 'why' | 'sending' | 'done' | 'failed'>('idle');
  const [last, setLast] = useState<{ helpful: boolean; reason?: Reason }>({ helpful: true });

  const send = async (helpful: boolean, reason?: Reason) => {
    setLast({ helpful, reason });
    setState('sending');
    try {
      const res = await fetch('/api/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mint, helpful, reason }) });
      setState(res.ok ? 'done' : 'failed');
    } catch {
      setState('failed');
    }
  };

  if (state === 'done') return <p className="sl-vote-status sl-vote-done" role="status"><OkSolid />Thanks, noted.</p>;
  if (state === 'failed') {
    return (
      <div className="sl-vote" role="status">
        <p className="sl-vote-status">Your answer didn&apos;t send.</p>
        <button className="sl-btn sl-btn-quiet" type="button" onClick={() => send(last.helpful, last.reason)}>Try again</button>
      </div>
    );
  }
  if (state === 'why') {
    return (
      <div className="sl-vote" role="group" aria-label="What went wrong?">
        <p>What went wrong?</p>
        {REASONS.map(([id, label]) => <button key={id} className="sl-btn sl-btn-quiet" type="button" onClick={() => send(false, id)}>{label}</button>)}
        <button className="sl-linkbtn" type="button" onClick={() => send(false)}>Skip</button>
      </div>
    );
  }
  const busy = state === 'sending';
  return (
    <div className="sl-vote">
      <p>Was this helpful?</p>
      <button className="sl-btn sl-btn-quiet" type="button" disabled={busy} onClick={() => send(true)}>Yes</button>
      <button className="sl-btn sl-btn-quiet" type="button" disabled={busy} onClick={() => setState('why')}>No</button>
    </div>
  );
}
