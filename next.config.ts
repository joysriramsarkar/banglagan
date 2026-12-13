
import type {NextConfig} from 'next';

// The parent folder also has a package.json/package-lock.json (a small sync
// helper). Pin the workspace root so Next/Turbopack does not infer it as the
// project root and watch/trace files outside this app.
const projectRoot = process.cwd();

const nextConfig: NextConfig = {
  turbopack: { root: projectRoot },
  outputFileTracingRoot: projectRoot,
  /* config options here */
  // typescript: {
  //   ignoreBuildErrors: true, // Temporarily removed
  // },
  // eslint: {
  //   ignoreDuringBuilds: true, // Temporarily removed
  // },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
