import { Checking } from '@/components/Checking';

export default function Loading() {
  return <Checking what="Reading this wallet…" reading={['CoinGecko: the tokens it holds and their value', 'The 250 largest coins, to spot copied names']} />;
}
