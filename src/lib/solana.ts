import 'server-only';
import { address, createSolanaRpc } from '@solana/kit';
import { getOrFetch } from '@/lib/cache';
import { getConfig } from '@/lib/config';
import type { AccountKind, Token2022 } from '@/lib/types';

const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const SYSTEM_PROGRAM = '11111111111111111111111111111111';

type Ext = { extension: string; state?: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any

function token2022From(exts: Ext[] = []): Token2022 {
  const find = (name: string) => exts.find((e) => e.extension === name)?.state;
  const fee = find('transferFeeConfig')?.newerTransferFee?.transferFeeBasisPoints;
  return {
    permanentDelegate: !!find('permanentDelegate')?.delegate,
    transferFeeBps: fee === undefined || fee === null ? null : Number(fee),
    transferHook: !!find('transferHook')?.programId,
    defaultFrozen: find('defaultAccountState')?.accountState === 'frozen',
    nonTransferable: exts.some((e) => e.extension === 'nonTransferable'),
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
