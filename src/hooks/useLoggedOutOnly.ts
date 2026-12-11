import { useEffect } from 'react';
import { useRouter } from 'next/router';
import useTokenStore from 'src/store/useTokenStore';

const useLoggedOutOnly = () => {
  const router = useRouter();
  const tokenState = useTokenStore((state) => state.token);

  useEffect(() => {
    if (tokenState.access) {
      router.replace('/mypage');
    }
  }, [tokenState.access, router]);
};

export default useLoggedOutOnly;
