import 'server-only';
import { address, createSolanaRpc, getAddressEncoder, getProgramDerivedAddress, getUtf8Encoder } from '@solana/kit';
import { getOrFetch, type Cached } from '@/lib/cache';
import { getConfig } from '@/lib/config';
import type { AccountKind, Token2022, Tri } from '@/lib/types';

const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const SYSTEM_PROGRAM = '11111111111111111111111111111111';
const METAPLEX = address('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');

type Ext = { extension: string; state?: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any

function token2022From(exts: Ext[] = []): Token2022 {
  const find = (name: string) => exts.find((e) => e.extension === name)?.state;
  const fee = find('transferFeeConfig')?.newerTransferFee?.transferFeeBasisPoints;
  const meta = find('tokenMetadata');
  return {
    permanentDelegate: !!find('permanentDelegate')?.delegate,
    transferFeeBps: fee === undefined || fee === null ? null : Number(fee),
    transferHook: !!find('transferHook')?.programId,
    defaultFrozen: find('defaultAccountState')?.accountState === 'frozen',
    nonTransferable: exts.some((e) => e.extension === 'nonTransferable'),
    metadataUpdatable: meta ? !!meta.updateAuthority : null,
  };
}

/** What a Solana address is, from one jsonParsed getAccountInfo (cached 24 h). */
export async function classifyAccount(a: string): Promise<AccountKind> {
  return (await readAccount(a)).value;
}

export function readAccount(a: string) {
  return getOrFetch(`rpc:${a}`, 86400, async (): Promise<AccountKind> => {
    const { value } = await createSolanaRpc(getConfig().rpcUrl).getAccountInfo(address(a), { encoding: 'jsonParsed' }).send();
    if (!value || value.owner === SYSTEM_PROGRAM) return { kind: 'wallet' };
    const owner = String(value.owner);
    const parsed = (value.data as { parsed?: { type: string; info: Record<string, any> } }).parsed; // eslint-disable-line @typescript-eslint/no-explicit-any
    if ((owner === TOKEN_PROGRAM || owner === TOKEN_2022) && parsed) {
      const info = parsed.info;
      if (parsed.type === 'account') return { kind: 'token_account', mint: String(info.mint) };
      if (parsed.type === 'mint') {
        const decimals = Number(info.decimals);
        const supply = String(info.supply);
        return {
          kind: 'mint',
          decimals,
          supply,
          mintAuthority: info.mintAuthority ?? null,
          freezeAuthority: info.freezeAuthority ?? null,
          isNft: decimals === 0 && supply === '1',
          token2022: owner === TOKEN_2022 ? token2022From(info.extensions) : null,
        };
      }
    }
    return { kind: 'other', owner };
  });
}

/** `is_mutable` from a Metaplex metadata account; 'unknown' when the bytes end early. */
export function metaplexIsMutable(data: Uint8Array): Tri {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let o = 65; // key, update authority, mint
  const fits = (n: number) => o + n <= data.length;
  for (let i = 0; i < 3; i++) { // name, symbol, uri
    if (!fits(4)) return 'unknown';
    o += 4 + view.getUint32(o, true);
  }
  o += 2; // seller fee
  if (!fits(1)) return 'unknown';
  if (data[o] === 1) {
    if (!fits(5)) return 'unknown';
    o += 5 + view.getUint32(o + 1, true) * 34;
  } else o += 1;
  o += 1; // primary sale happened
  if (!fits(1)) return 'unknown';
  return data[o] === 1 ? 'yes' : 'no';
}

/** Whether a classic token's name and logo can still change, from its Metaplex metadata account (cached 24 h). */
export function readMetadataMutable(mint: string): Promise<Cached<Tri>> {
  return getOrFetch(`rpc:meta:${mint}`, 86400, async (): Promise<Tri> => {
    const [pda] = await getProgramDerivedAddress({
      programAddress: METAPLEX,
      seeds: [getUtf8Encoder().encode('metadata'), getAddressEncoder().encode(METAPLEX), getAddressEncoder().encode(address(mint))],
    });
    const { value } = await createSolanaRpc(getConfig().rpcUrl).getAccountInfo(pda, { encoding: 'base64' }).send();
    return value ? metaplexIsMutable(Buffer.from(value.data[0], 'base64')) : 'unknown';
  });
}
