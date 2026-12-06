/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Tree-shake the big icon/animation libraries per import instead of
    // shipping the whole package to every page.
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
