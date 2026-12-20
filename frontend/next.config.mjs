import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  images: {
    unoptimized: true
  },
  experimental: {
    inlineCss: true,
    optimizePackageImports: ["lucide-react", "framer-motion"]
  },
  turbopack: {
    root: __dirname
  }
};

export default nextConfig;
