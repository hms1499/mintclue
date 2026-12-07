export type Config = {
  cgPlan: 'demo' | 'analyst';
  cgKey: string;
  cgBaseUrl: string;
  cgKeyHeader: string;
  rpcUrl: string;
};

export function getConfig(): Config {
  const cgKey = process.env.COINGECKO_API_KEY;
  if (!cgKey) throw new Error('COINGECKO_API_KEY is not set');
  const rpcUrl = process.env.SOLANA_RPC_URL;
  if (!rpcUrl) throw new Error('SOLANA_RPC_URL is not set');
  const cgPlan = process.env.COINGECKO_PLAN === 'analyst' ? 'analyst' : 'demo';
  return cgPlan === 'analyst'
    ? { cgPlan, cgKey, rpcUrl, cgBaseUrl: 'https://pro-api.coingecko.com/api/v3', cgKeyHeader: 'x-cg-pro-api-key' }
    : { cgPlan, cgKey, rpcUrl, cgBaseUrl: 'https://api.coingecko.com/api/v3', cgKeyHeader: 'x-cg-demo-api-key' };
}
