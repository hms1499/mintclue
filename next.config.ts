import type { NextConfig } from "next";

// Classic ISR (route `revalidate`), not Cache Components: see docs/superpowers ledger, Task 10.
const nextConfig: NextConfig = {
  reactCompiler: true,
};

export default nextConfig;
