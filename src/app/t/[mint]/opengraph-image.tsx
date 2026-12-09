import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isAddress } from '@solana/kit';
import { ImageResponse } from 'next/og';
import { BrandMark } from '@/components/icons';
import { shortText } from '@/lib/format';
import { buildTokenReport } from '@/lib/report';
import { readAccount } from '@/lib/solana';
import { VERDICT_LABEL } from '@/lib/summary';

export const alt = 'MintClue token check';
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

/** An address shortened to its ends, the part wallets show, underlined. */
function Ends({ a, color }: { a: string; color: string }) {
  const u = { color, textDecoration: 'underline', textDecorationColor: color } as const;
  return <span style={{ display: 'flex' }}><span style={u}>{a.slice(0, 4)}</span>…<span style={u}>{a.slice(-4)}</span></span>;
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

export default async function Image({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = await params;
  const [r, [regular, medium, mono]] = await Promise.all([data(mint), fonts]);
  const level = r?.verdict?.level ?? 'incomplete';
  const v = LEVEL[level];
  // Only a lookalike warning puts the comparison on the card.
  const first = r?.verdict?.reasons[0];
  const listedMint = first?.code === 'same_name' && first.severity === 'warning' ? r?.facts.sameNameAs?.mint ?? null : null;
  const short = `${mint.slice(0, 4)}…${mint.slice(-4)}`;
  const symbol = r?.facts.symbol || short;
  // Lead with the name; a copied ticker must not be the headline of its own share card.
  const name = r?.facts.name || symbol;
  const title = shortText(name, 40);
  const ticker = shortText(symbol, 20);
  const sources = [
    (r?.facts.sources.info || r?.facts.sources.data) && 'CoinGecko',
    r?.facts.sources.rpc && 'Solana',
  ].filter(Boolean);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 56, background: '#F7F6F2', color: '#1F1D2B', fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, fontWeight: 500 }}><BrandMark size={34} />MintClue</div>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', border: '2px dashed #CFCCC2', padding: '34px 44px', gap: 18 }}>
          <div style={{ position: 'absolute', left: -7, top: -7, width: 12, height: 12, background: '#F7F6F2', border: '2px solid #A8A498' }} />
          <div style={{ position: 'absolute', right: -7, top: -7, width: 12, height: 12, background: '#F7F6F2', border: '2px solid #A8A498' }} />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span style={{ fontSize: 32, fontWeight: 500, letterSpacing: -0.5 }}>{title}</span>
            {name !== symbol && <span style={{ fontFamily: 'Geist Mono', fontSize: 24, color: '#6A6876' }}>{ticker}</span>}
          </div>
          <div style={{ display: 'flex' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 30, fontWeight: 500, color: v.color, background: v.tint, padding: '6px 20px 6px 14px' }}><Shape level={level} color={v.color} />{VERDICT_LABEL[level]}</span>
          </div>
          <div style={{ display: 'flex', fontSize: 38, lineHeight: 1.22, fontWeight: 500, letterSpacing: -1 }}>{r?.finding ?? 'Open the full report to check this address.'}</div>
          {listedMint ? (
            // The signature check, in the share itself: two addresses, the differing ends marked.
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'Geist Mono', fontSize: 26 }}>
              <div style={{ display: 'flex', gap: 16 }}><span style={{ color: '#6A6876', width: 220 }}>Listed {shortText(r?.facts.sameNameAs?.name ?? '', 10)}</span><Ends a={listedMint} color="#1F1D2B" /></div>
              <div style={{ display: 'flex', gap: 16, background: '#F9E3E0', padding: '4px 0' }}><span style={{ color: '#6A6876', width: 220 }}>This token</span><Ends a={mint} color="#B4261E" /></div>
            </div>
          ) : r?.coverageNote ? <div style={{ display: 'flex', fontSize: 24, color: '#6A6876' }}>{r.coverageNote}</div> : null}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Geist Mono', fontSize: 20, color: '#6A6876' }}><span>{sources.length ? `Data provided by ${sources.join(' and ')}` : 'Solana token check'} · Not financial advice</span><span>{short}</span></div>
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
