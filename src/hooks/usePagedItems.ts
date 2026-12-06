import { useState } from 'react';

const usePagedItems = <T>(items: T[], pageSize: number) => {
  const [page, setPage] = useState(1);
  const totalPage = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPage);
  const pageItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return { currentPage, totalPage, pageItems, setPage };
};

export default usePagedItems;
