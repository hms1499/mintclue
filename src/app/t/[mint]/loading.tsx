import { Checking } from '@/components/Checking';

export default function Loading() {
  return <Checking what="Reading this token…" reading={['CoinGecko: listing, pools and holders', 'Solana network: what the creator can still do', 'Tokens on CoinGecko with the same ticker']} />;
}
