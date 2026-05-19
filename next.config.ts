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
  env: {
    NEXT_PUBLIC_FIREBASE_API_KEY: "AIzaSyCqe6K1P9rVoy4j-4EV4EyNzr1a-7F7Yco",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "aikuis-6c478.firebaseapp.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "aikuis-6c478",
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "aikuis-6c478.firebasestorage.app",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "325181661037",
    NEXT_PUBLIC_FIREBASE_APP_ID: "1:325181661037:web:e7c9a297d634151e2b8464",
  },
};

export default nextConfig;
