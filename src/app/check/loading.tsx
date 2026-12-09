import { Checking } from '@/components/Checking';

export default function Loading() {
  return <Checking what="Finding the token…" reading={['Matching what you entered', 'Searching CoinGecko for listed and unlisted tokens']} />;
}
