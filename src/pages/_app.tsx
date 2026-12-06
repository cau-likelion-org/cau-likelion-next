import '@styles/global.css';
import 'pretendard/dist/web/static/pretendard-subset.css';
import Head from 'next/head';
import Script from 'next/script';
import dynamic from 'next/dynamic';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import type { AppProps } from 'next/app';
import React, { ReactElement, ReactNode } from 'react';
import { NextPage } from 'next';
import LayoutDefault from '@common/layout/LayoutDefault';
import Loading from '@common/loading/Loading';
import RecruitModalRoot from '@home/main/RecruitModalRoot';
import { useState, useEffect, useRef } from 'react';
import NextRouter, { Router } from 'next/router';
import ErrorBoundary from '@common/errorBoundary/ErrorBoundary';
import useTokenStore from 'src/store/useTokenStore';
import {
  refreshFcmTokenIfGranted,
  registerMessagingServiceWorker,
  subscribeForegroundNotification,
} from 'src/lib/pushNotification';
import { updateFcmToken } from 'src/apis/account';
import { track, identifyUser, resetUser } from 'src/lib/amplitude';
import { env } from 'src/lib/env';
import useUserProfile, { USER_PROFILE_QUERY_KEY } from 'src/apis/useUserProfile';

const GA_ID = process.env.NODE_ENV === 'production' ? env.gaId : undefined;

const WebVitalsReporter = dynamic(() => import('src/lib/webVitals'), { ssr: false });

type NextPageWithLayout = NextPage & {
  getLayout?: (page: ReactElement) => ReactNode;
};
type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};

// useQuery는 QueryClientProvider의 자손에서만 컨텍스트를 읽을 수 있어, Provider를 직접 렌더링하는
// AppContent 안이 아니라 그 자식으로 따로 둔다
function AmplitudeIdentitySync() {
  const hasHydrated = useTokenStore((state) => state.hasHydrated);
  const tokenAccess = useTokenStore((state) => state.token.access);

  const { data: userProfile } = useUserProfile();

  useEffect(() => {
    if (userProfile) identifyUser(userProfile);
  }, [userProfile]);

  useEffect(() => {
    if (hasHydrated && !tokenAccess) resetUser();
  }, [hasHydrated, tokenAccess]);

  return null;
}

// 알림을 켠 계정이면 이 기기의 FCM 토큰이 바뀌었을 수 있어, 로그인한 동안 한 번 서버에 다시 등록한다
function PushTokenRestore() {
  const tokenState = useTokenStore((state) => state.token);
  const hasRestoredToken = useRef(false);

  const { data: userProfile } = useUserProfile();

  useEffect(() => {
    if (!tokenState.access) hasRestoredToken.current = false;
  }, [tokenState.access]);

  useEffect(() => {
    if (!userProfile?.pushEnabled || hasRestoredToken.current) return;
    hasRestoredToken.current = true;
    refreshFcmTokenIfGranted().then((fcmToken) => {
      if (fcmToken) updateFcmToken(tokenState, fcmToken).catch(() => undefined);
    });
  }, [userProfile?.pushEnabled, tokenState]);

  return null;
}

function AppContent({ Component, pageProps }: AppPropsWithLayout) {
  // 프로필 조회가 인증 문제로 실패하면 화면들이 아무것도 렌더링하지 않으므로(빈 화면),
  // 세션을 정리하고 로그인으로 보낸다
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
          },
        },
        queryCache: new QueryCache({
          onError: (error, query) => {
            if (query.queryKey[0] !== USER_PROFILE_QUERY_KEY[0]) return;
            const status = axios.isAxiosError(error) ? error.response?.status : undefined;
            if (status !== 401 && status !== 403) return;
            useTokenStore.getState().setToken({ access: null, refresh: null });
            if (NextRouter.pathname !== '/login') NextRouter.replace('/login');
          },
        }),
      }),
  );
  const hydrate = useTokenStore((state) => state.hydrate);
  const getLayout = Component.getLayout || ((page: ReactElement) => <LayoutDefault>{page}</LayoutDefault>);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Amplitude Page Viewed: 첫 로드 + 이후 모든 라우트 이동.
  // 첫 로드는 사이트 내부 이전 경로가 없으니, 외부에서 왔다면 그 도메인(document.referrer)을 대신 담는다.
  useEffect(() => {
    let previousPath = document.referrer;
    const trackPageViewed = (path: string) => {
      track('Page Viewed', {
        page_path: path,
        referrer_path: previousPath,
        is_logged_in: !!useTokenStore.getState().token.access,
      });
      previousPath = path;
    };

    trackPageViewed(NextRouter.asPath);
    const handleRouteChangeComplete = (url: string) => trackPageViewed(url);

    Router.events.on('routeChangeComplete', handleRouteChangeComplete);
    return () => Router.events.off('routeChangeComplete', handleRouteChangeComplete);
  }, []);

  // 서비스 워커만 미리 등록해 둔다 (알림 권한 요청은 사용자가 직접 켤 때)
  useEffect(() => {
    registerMessagingServiceWorker();
  }, []);

  // 앱이 열려 있을 땐 브라우저가 알림을 자동 표시하지 않아 직접 띄워야 한다
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    subscribeForegroundNotification().then((fn) => {
      unsubscribe = fn;
    });
    return () => unsubscribe?.();
  }, []);

  const [isRouting, setIsRouting] = useState(false);
  useEffect(() => {
    const start = (url: string) => {
      const isInsideMyPage = NextRouter.asPath.startsWith('/mypage') && url.startsWith('/mypage');
      const isProjectListRoute = (path: string) => /^\/project(\/\d+)?(\?|#|$)/.test(path);
      const isInsideProjectList = isProjectListRoute(NextRouter.asPath) && isProjectListRoute(url);
      setIsRouting(!isInsideMyPage && !isInsideProjectList);
    };
    const stop = () => setIsRouting(false);

    Router.events.on('routeChangeStart', start);
    Router.events.on('routeChangeComplete', stop);
    Router.events.on('routeChangeError', stop);

    return () => {
      Router.events.off('routeChangeStart', start);
      Router.events.off('routeChangeComplete', stop);
      Router.events.off('routeChangeError', stop);
    };
  }, []);

  // iOS Safari는 scroll-snap-type이 켜진 채로 SPA 네비게이션하면 스크롤 리셋을 스냅 위치로 되받아친다
  useEffect(() => {
    const html = document.documentElement;
    const disableSnap = (_url: string, { shallow }: { shallow: boolean }) => {
      if (shallow) return;
      html.style.scrollSnapType = 'none';
    };
    const restoreSnap = (_url: string, { shallow }: { shallow: boolean }) => {
      if (shallow) return;
      window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        html.style.scrollSnapType = '';
      });
    };

    Router.events.on('routeChangeStart', disableSnap);
    Router.events.on('routeChangeComplete', restoreSnap);
    Router.events.on('routeChangeError', restoreSnap);

    return () => {
      Router.events.off('routeChangeStart', disableSnap);
      Router.events.off('routeChangeComplete', restoreSnap);
      Router.events.off('routeChangeError', restoreSnap);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AmplitudeIdentitySync />
      <PushTokenRestore />
      <WebVitalsReporter />
      <Head>
        <title>LikeLionCAU</title>
        <meta key="viewport" name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      {GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
          </Script>
        </>
      )}
      <div>
        {/* 레이아웃 안쪽을 감싸서, 페이지가 죽어도 네비게이션으로 빠져나갈 수 있게 한다 */}
        {isRouting ? (
          <Loading />
        ) : (
          getLayout(
            <ErrorBoundary>
              <Component {...pageProps} />
            </ErrorBoundary>,
          )
        )}
        <RecruitModalRoot />
      </div>
    </QueryClientProvider>
  );
}

function CauLikeLionNext(props: AppPropsWithLayout) {
  return <AppContent {...props} />;
}

export default CauLikeLionNext;
