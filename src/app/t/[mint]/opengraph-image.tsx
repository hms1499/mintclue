import { isAddress } from '@solana/kit';
import { ImageResponse } from 'next/og';
import { buildTokenReport } from '@/lib/report';
import { classifyAccount } from '@/lib/solana';

export const alt = 'Second Look token check';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 300;

const LEVEL = {
  ok: { word: 'OK', color: '#1b7344', tint: '#e3f5ea', aura: '#bfe8cf' },
  caution: { word: 'Caution', color: '#8c5a00', tint: '#fff1d6', aura: '#fbdda4' },
  warning: { word: 'Warning', color: '#b3261e', tint: '#fde7e4', aura: '#f7c6bf' },
} as const;
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(Math.abs(n) >= 10 ? 0 : 1)}%`;

async function data(mint: string) {
  if (!isAddress(mint)) return null;
  try {
    const acc = await classifyAccount(mint);
    return acc.kind === 'mint' ? await buildTokenReport(mint) : null;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = await params;
  const r = await data(mint);
  const v = r?.verdict ? LEVEL[r.verdict.level] : null;
  const week = r?.vsBtc?.[7];
  const symbol = r?.facts.symbol || `${mint.slice(0, 4)}…${mint.slice(-4)}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: `linear-gradient(135deg, ${v?.aura ?? '#fbe0cf'} 0%, #f6f7f9 55%, #cfe3fa 100%)`, color: '#1c2026', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 700 }}>Second Look</div>
        <div style={{ display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: 32, padding: 48, gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
            <span style={{ fontSize: 72, fontWeight: 700 }}>{symbol}</span>
            {r?.facts.name && <span style={{ fontSize: 36, color: '#5b6370' }}>{r.facts.name.slice(0, 40)}</span>}
          </div>
          {v && r?.verdict && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <span style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: v.color, background: v.tint, padding: '6px 22px', borderRadius: 999 }}>{v.word}</span>
              <span style={{ fontSize: 32 }}>{r.verdict.reasons[0]?.text ?? 'None of our checks found a problem.'}</span>
            </div>
          )}
          {week && <div style={{ display: 'flex', fontSize: 30, color: '#5b6370' }}>7 days: token {pct(week.tokenPct)} · Bitcoin {pct(week.btcPct)}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: '#5b6370' }}>Data provided by CoinGecko</div>
      </div>
    ),
    size,
  );
}
