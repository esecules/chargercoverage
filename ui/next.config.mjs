/** @type {import('next').NextConfig} */
const config = {
    output: 'export',
    assetPrefix: '/static',
    reactStrictMode: false,
    env: {
        NEXT_PUBLIC_ENABLE_DEBUG:
            process.env.CHARGERCOVERAGE_ENABLE_DEBUG ??
            process.env.NEXT_PUBLIC_ENABLE_DEBUG ??
            '',
    },
    ...(process.env.NODE_ENV === 'development'
        ? {
              async rewrites() {
                  return [
                      {
                          source: '/:page(reachability|closest|spt|query).html',
                          destination: '/:page',
                      },
                      {
                          source: '/data/:path*',
                          destination: 'http://localhost:3001/data/:path*',
                      },
                  ];
              },
          }
        : {}),
};

export default config;
