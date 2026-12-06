/// <reference types="next" />
/// <reference types="next/image-types/global" />

declare module '*.svg?url' {
  const src: string;
  export default src;
}
