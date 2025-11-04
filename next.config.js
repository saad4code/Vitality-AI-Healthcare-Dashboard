/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  webpack: (config, { isServer }) => {
    // Suppress Supabase realtime warnings for both client and server
    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      {
        module: /node_modules\/@supabase\/realtime-js/,
        message: /Critical dependency: the request of a dependency is an expression/,
      },
    ];

    // Additional configuration to handle the dynamic require in Supabase
    config.module = config.module || {};
    config.module.exprContextCritical = false;

    return config;
  },
};

module.exports = nextConfig;
