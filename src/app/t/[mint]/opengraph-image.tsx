import { isAddress } from '@solana/kit';
import { ImageResponse } from 'next/og';
import { buildTokenReport } from '@/lib/report';
import { classifyAccount } from '@/lib/solana';
import { pct } from '@/lib/whatif';

export const alt = 'Second Look token check';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 300;

const LEVEL = {
  ok: { word: 'OK', color: '#4BD49C', tint: '#0F2E27' },
  caution: { word: 'Caution', color: '#F0B64A', tint: '#30260F' },
  warning: { word: 'Warning', color: '#FF7D6E', tint: '#3A1B1C' },
} as const;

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
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: '#0C1420', color: '#E6EDF7', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 700 }}><div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, border: '3px solid #A890FF', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 10, height: 10, borderRadius: 5, background: '#A890FF' }} /></div>Second Look</div>
        <div style={{ display: 'flex', flexDirection: 'column', background: '#121C2A', border: '1px solid #243245', borderTop: `6px solid ${v?.color ?? '#A890FF'}`, borderRadius: 16, padding: 48, gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
            <span style={{ fontSize: 72, fontWeight: 700 }}>{symbol}</span>
            {r?.facts.name && <span style={{ fontSize: 36, color: '#97A5BA' }}>{r.facts.name.slice(0, 40)}</span>}
          </div>
          {v && r?.verdict && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <span style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: v.color, background: v.tint, padding: '6px 22px', borderRadius: 999 }}>{v.word}</span>
              <span style={{ fontSize: 32 }}>{r.verdict.reasons[0]?.text ?? 'None of our checks found a problem.'}</span>
            </div>
          )}
          {week && <div style={{ display: 'flex', fontSize: 30, color: '#97A5BA' }}>7 days: token {pct(week.tokenPct)} · Bitcoin {pct(week.btcPct)}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: '#97A5BA' }}>Data provided by CoinGecko</div>
      </div>
    ),
    size,
  );
}
