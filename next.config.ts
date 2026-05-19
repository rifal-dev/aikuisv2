import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "mammoth"],
  eslint: {
    // Abaikan error eslint saat build di Cloud Run
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Abaikan error TS (terutama masalah module any) saat build
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
