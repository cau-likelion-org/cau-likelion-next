/** @type {import('next').NextConfig} */
const path = require('path');
const { withSentryConfig } = require('@sentry/nextjs/config');

// webpack과 Turbopack 양쪽에서 같은 설정을 써야 해서 한 곳에 둔다.
// 한쪽만 고치면 실행 방법에 따라 SVG 렌더 결과가 달라진다.
const svgrOptions = {
  svgoConfig: {
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            removeViewBox: false,
          },
        },
      },
    ],
  },
};

const nextConfig = {
  output: 'standalone',
  // PR에서는 typecheck.yml이 따로 검사하지만, 실패해도 머지는 되므로 빌드에서도 검사해 배포를 막는다
  typescript: { ignoreBuildErrors: false },
  reactStrictMode: true,
  // styled-components 변환. 예전엔 .babelrc의 babel-plugin-styled-components로 처리했는데,
  // 커스텀 babel 설정이 있으면 Next가 SWC를 통째로 끄기 때문에 SWC 내장 옵션으로 옮김
  compiler: {
    styledComponents: {
      ssr: true,
      displayName: true,
    },
  },
  images: {
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    minimumCacheTTL: 7776000,
    remotePatterns: [
      { protocol: 'https', hostname: 'cau-like-lion.s3.ap-northeast-2.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: 'chunghahaha.s3.ap-northeast-2.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: 'chunghaha-s3.s3.ap-northeast-2.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: 'd1sgygn8l0lfd5.cloudfront.net', pathname: '/**' },
      { protocol: 'https', hostname: 'dcpshnp4boilw.cloudfront.net', pathname: '/**' },
      { protocol: 'https', hostname: 'd1e39uzon1ymuo.cloudfront.net', pathname: '/**' },
      { protocol: 'https', hostname: 'likelion13bucket.s3.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: 'chunghaha-14th.s3.amazonaws.com', pathname: '/**' },
      { protocol: 'https', hostname: 'chunghaha-14th.s3.ap-northeast-2.amazonaws.com', pathname: '/**' },
    ],
  },
  async rewrites() {
    // 개발 모드 전용 API 프록시
    // 백엔드에 localhost용 CORS 설정이 없어서, 브라우저가 같은 출처(localhost:3000)로 요청
    if (process.env.NODE_ENV !== 'development') {
      return [];
    }

    const target = process.env.API_PROXY_TARGET;
    if (!target) {
      return [];
    }

    return [{ source: '/api/:path*', destination: `${target}/api/:path*` }];
  },

  async headers() {
    // 개발 중 public/image 파일을 바꿔도 브라우저가 캐시된 예전 이미지를 쓰지 않도록 프로덕션에만 적용한다.
    // /_next/static의 immutable 캐시는 Next가 기본으로 붙이므로 따로 등록하지 않는다.
    if (process.env.NODE_ENV !== 'production') {
      return [];
    }

    return [
      {
        source: '/image/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
  // dev·build 스크립트는 --webpack으로 고정돼 있지만, 플래그 없이 next를 직접 실행하면
  // Next 16 기본값인 Turbopack으로 뜬다. 그때 SVG가 컴포넌트로 변환되지 않아
  // styled(Icon) 지점에서 앱 전체가 500으로 죽으므로 같은 규칙을 여기에도 등록해 둔다.
  // (프로덕션 빌드는 계속 webpack을 쓴다 — Turbopack은 번들이 라우트당 +52%라 채택하지 않음)
  turbopack: {
    rules: {
      '*.svg': {
        loaders: [{ loader: '@svgr/webpack', options: svgrOptions }],
        as: '*.js',
      },
    },
  },
  webpack(config, { webpack }) {
    // 성능 추적을 쓰지 않으므로 Sentry의 트레이싱 코드를 빌드에서 제거한다
    config.plugins.push(
      new webpack.DefinePlugin({
        __SENTRY_TRACING__: false,
        __SENTRY_DEBUG__: false,
      }),
    );

    config.resolve.alias = {
      ...config.resolve.alias,
      '@common': path.resolve(__dirname, 'src/components/common'),
      '@home': path.resolve(__dirname, 'src/components/home'),
      '@about': path.resolve(__dirname, 'src/components/about'),
      '@gallery': path.resolve(__dirname, 'src/components/gallery'),
      '@blog': path.resolve(__dirname, 'src/components/blog'),
      '@project': path.resolve(__dirname, 'src/components/project'),
      '@signup': path.resolve(__dirname, 'src/components/signup'),
      '@login': path.resolve(__dirname, 'src/components/login'),
      '@mypage': path.resolve(__dirname, 'src/components/mypage'),
      '@recruit': path.resolve(__dirname, 'src/components/recruit'),
      '@styles': path.resolve(__dirname, 'src/styles'),
      '@utils': path.resolve(__dirname, 'src/utils'),
      '@@types': path.resolve(__dirname, 'src/types'),
      '@image': path.resolve(__dirname, 'public/image'),
      '@assets': path.resolve(__dirname, 'src/assets'),
    };

    // 장식용 큰 그래픽은 JS에 넣지 않고 파일로 내려받도록 `.svg?url`로 불러오면 주소만 돌려준다
    config.module.rules.push({
      test: /\.svg$/i,
      resourceQuery: /url/,
      type: 'asset/resource',
    });
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      resourceQuery: { not: [/url/] },
      sideEffects: false,
      use: [
        {
          loader: '@svgr/webpack',
          options: svgrOptions,
        },
      ],
    });
    // 아이콘 묶음(index.ts)에서 하나만 import해도 모든 SVG가 번들에 들어가지 않도록, 쓰지 않는 re-export를 걷어내게 한다
    config.module.rules.push({ test: /src[\\/]assets[\\/]svg[\\/]index\.ts$/, sideEffects: false });
    return config;
  },
};

module.exports = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // 토큰이 없으면 소스맵 업로드를 건너뛴다 (로컬·PR CI 빌드)
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  // Sentry 내부 디버그 로깅 코드를 빌드에서 제거해 번들을 줄인다
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
  },
  // 소스맵은 업로드 후 삭제한다. 배포 산출물에 남으면 원본 코드가 공개된다.
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
});
