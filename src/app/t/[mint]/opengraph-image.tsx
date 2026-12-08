import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isAddress } from '@solana/kit';
import { ImageResponse } from 'next/og';
import { shortText } from '@/lib/format';
import { buildTokenReport } from '@/lib/report';
import { readAccount } from '@/lib/solana';
import { VERDICT_LABEL } from '@/lib/summary';
import { pct } from '@/lib/whatif';

export const alt = 'Second Look token check';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 60;

const LEVEL = {
  ok: { color: '#24734A', tint: '#E3F1E8' },
  caution: { color: '#8A5A00', tint: '#F8EDD5' },
  warning: { color: '#B4261E', tint: '#F9E3E0' },
  incomplete: { color: '#6A6876', tint: '#F7F6F2' },
} as const;

// Self-hosted (OFL) so the share image speaks in the site's own faces.
const font = (f: string) => readFile(join(process.cwd(), 'assets/fonts', f));
const fonts = Promise.all([font('geist-latin-400-normal.woff'), font('geist-latin-500-normal.woff'), font('geist-mono-latin-500-normal.woff')]);

async function data(mint: string) {
  if (!isAddress(mint)) return null;
  const account = readAccount(mint);
  try {
    const acc = (await account.catch(() => null))?.value;
    if (acc && (acc.kind !== 'mint' || acc.isNft)) return null;
    return await buildTokenReport(mint, account);
  } catch {
    return null;
  }
}

/** The verdict shapes from the site's icon set, drawn at share-image size. */
function Shape({ level, color }: { level: keyof typeof LEVEL; color: string }) {
  const stroke = { stroke: color, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg width="30" height="30" viewBox="0 0 20 20">
      {level === 'ok' && <><circle cx="10" cy="10" r="8.25" {...stroke} /><path d="M6.5 10.2l2.3 2.3 4.7-4.9" {...stroke} /></>}
      {level === 'caution' && <><path d="M10 1.8l8.2 8.2-8.2 8.2L1.8 10z" {...stroke} /><path d="M10 6v4.8" {...stroke} /><circle cx="10" cy="13.6" r="1.05" fill={color} /></>}
      {level === 'warning' && <><path d="M10 2.2l8.3 14.6H1.7z" {...stroke} /><path d="M10 7.4v4.4" {...stroke} /><circle cx="10" cy="14.3" r="1.05" fill={color} /></>}
      {level === 'incomplete' && <><circle cx="10" cy="10" r="8.25" {...stroke} /><path d="M10 9v5" {...stroke} /><circle cx="10" cy="6" r="1.05" fill={color} /></>}
    </svg>
  );
}

/** The brand mark: two overlapping squares. */
function Mark() {
  return (
    <div style={{ display: 'flex', position: 'relative', width: 34, height: 34 }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 22, height: 22, border: '3px solid #1F1D2B' }} />
      <div style={{ position: 'absolute', left: 11, top: 11, width: 22, height: 22, border: '3px solid #5A3FD0' }} />
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = await params;
  const [r, [regular, medium, mono]] = await Promise.all([data(mint), fonts]);
  const level = r?.verdict?.level ?? 'incomplete';
  const v = LEVEL[level];
  const week = r?.vsBtc?.[7];
  const short = `${mint.slice(0, 4)}…${mint.slice(-4)}`;
  const symbol = r?.facts.symbol || short;
  // Lead with the name; a copied ticker must not be the headline of its own share card.
  const name = r?.facts.name || symbol;
  const title = shortText(name, 20);
  const ticker = shortText(symbol, 16);
  const stackIdentity = title.length + ticker.length > 28;
  const sources = [
    (r?.facts.sources.info || r?.facts.sources.data) && 'CoinGecko',
    r?.facts.sources.rpc && 'Solana',
  ].filter(Boolean);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 56, background: '#F7F6F2', color: '#1F1D2B', fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, fontWeight: 500 }}><Mark />Second Look</div>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', border: '2px dashed #CFCCC2', padding: '40px 44px', gap: 22 }}>
          <div style={{ position: 'absolute', left: -7, top: -7, width: 12, height: 12, background: '#F7F6F2', border: '2px solid #A8A498' }} />
          <div style={{ position: 'absolute', right: -7, top: -7, width: 12, height: 12, background: '#F7F6F2', border: '2px solid #A8A498' }} />
          <div style={{ display: 'flex', flexDirection: stackIdentity ? 'column' : 'row', alignItems: stackIdentity ? 'flex-start' : 'baseline', gap: stackIdentity ? 6 : 20 }}>
            <span style={{ fontSize: stackIdentity || name !== title ? 48 : 72, fontWeight: 500, letterSpacing: -2.5, lineHeight: 1.05, maxWidth: '100%', wordBreak: 'break-all' }}>{title}</span>
            {name !== symbol && <span style={{ fontFamily: 'Geist Mono', fontSize: 28, color: '#6A6876' }}>{ticker}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <span style={{ display: 'flex', flexShrink: 0, alignItems: 'center', gap: 10, fontSize: 32, fontWeight: 500, color: v.color, background: v.tint, padding: '6px 20px 6px 14px' }}><Shape level={level} color={v.color} />{VERDICT_LABEL[level]}</span>
            <span style={{ fontSize: 30 }}>{r?.finding ?? 'Open the full report to check this address.'}</span>
          </div>
          {r?.coverageNote ? (
            <div style={{ display: 'flex', fontSize: 26, color: '#6A6876' }}>{r.coverageNote}</div>
          ) : week && <div style={{ display: 'flex', fontSize: 26, color: '#6A6876' }}>{week.actualDays} days · Token {pct(week.tokenPct)} · Bitcoin {pct(week.btcPct)}</div>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Geist Mono', fontSize: 20, color: '#6A6876' }}><span>{sources.length ? `Data provided by ${sources.join(' and ')}` : 'Solana token check'}</span><span>{short}</span></div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Geist', data: regular, style: 'normal', weight: 400 },
        { name: 'Geist', data: medium, style: 'normal', weight: 500 },
        { name: 'Geist Mono', data: mono, style: 'normal', weight: 500 },
      ],
    },
  );
}
