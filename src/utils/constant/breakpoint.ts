// xs는 sm 미만 구간을 가리키는 이름
export const Breakpoint = {
  sm: 768, // 태블릿 세로
  md: 992, // 태블릿 가로
  lg: 1200, // 데스크톱
  xl: 1600, // 와이드 데스크톱
} as const;

export const XS_MEDIA_QUERY = `(max-width: ${Breakpoint.sm - 1}px)`;

export const TOUCH_MEDIA_QUERY = '(pointer: coarse) and (hover: none)';

export const HOVER_MEDIA_QUERY = '(hover: hover) and (pointer: fine)';

// 데스크톱에서 창을 좁힌 경우를 모바일 기기로 오인하지 않도록 입력 장치까지 함께 본다
export const MOBILE_DEVICE_MEDIA_QUERY = `${TOUCH_MEDIA_QUERY} and ${XS_MEDIA_QUERY}`;

export const media = {
  xs: `@media ${XS_MEDIA_QUERY}`,
  mobileDevice: `@media ${MOBILE_DEVICE_MEDIA_QUERY}`,
  hover: `@media ${HOVER_MEDIA_QUERY}`,
  sm: `@media (min-width: ${Breakpoint.sm}px)`,
  md: `@media (min-width: ${Breakpoint.md}px)`,
  lg: `@media (min-width: ${Breakpoint.lg}px)`,
  xl: `@media (min-width: ${Breakpoint.xl}px)`,
} as const;

export const NavBarHeight = 69;

export const MobileNavBarHeight = 60;

// 콘텐츠 좌우 여백
export const ContainerPadding = 20;

export const ContainerPaddingXl = 102;

// 좌우 패딩을 포함한 값
export const ContainerMaxWidth = {
  lg: 1100,
} as const;

export const containerCss = `
  width: 100%;
  margin: 0 auto;
  padding-left: ${ContainerPadding}px;
  padding-right: ${ContainerPadding}px;

  ${media.lg} {
    max-width: ${ContainerMaxWidth.lg}px;
  }
  ${media.xl} {
    max-width: none;
    padding-left: ${ContainerPaddingXl}px;
    padding-right: ${ContainerPaddingXl}px;
  }
`;

// 글 위주 섹션용: xl에서도 넓히지 않고 lg 폭을 유지해 한 줄 길이를 제한한다
export const textContainerCss = `
  width: 100%;
  margin: 0 auto;
  padding-left: ${ContainerPadding}px;
  padding-right: ${ContainerPadding}px;

  ${media.lg} {
    max-width: ${ContainerMaxWidth.lg}px;
  }
`;
