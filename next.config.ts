import type { NextConfig } from "next";

const nextConfig: any = {
  // Configuração específica para o Next.js 15 aceitar o Hot Reload na rede
  allowedDevOrigins: ["172.16.155.182", "172.30.64.1", "localhost:3000"],
  experimental: {
    allowedDevOrigins: ["172.16.155.182", "172.30.64.1", "localhost:3000"],
  }
};

export default nextConfig;
