import { useEffect } from 'react';
import { useRouter } from 'next/router';
import useIsLoggedIn from 'src/hooks/useIsLoggedIn';

const useLoggedOutOnly = () => {
  const router = useRouter();
  const isLoggedIn = useIsLoggedIn();

  useEffect(() => {
    if (isLoggedIn) {
      router.replace('/mypage');
    }
  }, [isLoggedIn, router]);
};

export default useLoggedOutOnly;
