export interface DashboardCount {
  label: string;
  count: number;
}

// 1.7 : 1 형태 (소수점 아래 0은 뺀다)
export const formatRatio = (ratio: number | null) => (ratio === null ? '-' : `${Number(ratio.toFixed(1))} : 1`);
