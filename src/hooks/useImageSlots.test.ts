// @vitest-environment jsdom
import { ChangeEvent, DragEvent } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useImageSlots from './useImageSlots';

const fileEvent = (...names: string[]) =>
  ({
    target: { files: names.map((name) => new File(['x'], name)), value: 'C:\\fakepath' },
  }) as unknown as ChangeEvent<HTMLInputElement>;

const dragEvent = () =>
  ({
    preventDefault: vi.fn(),
    dataTransfer: { setData: vi.fn(), effectAllowed: '', dropEffect: '' },
  }) as unknown as DragEvent<HTMLElement>;

const renderSlots = (initialImages: (string | null)[] = [null, null, null, null], initialFeaturedIndex = 0) =>
  renderHook(() => useImageSlots({ maxCount: 4, initialImages, initialFeaturedIndex }));

describe('useImageSlots', () => {
  beforeEach(() => {
    let count = 0;
    vi.stubGlobal('URL', { createObjectURL: () => `blob:${++count}`, revokeObjectURL: vi.fn() });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('고른 칸부터 빈 칸을 차례로 채우고, 첫 업로드면 처음 채운 칸을 대표 이미지로 정한다', () => {
    const { result } = renderSlots();

    act(() => result.current.addFiles(1, fileEvent('a.png', 'b.png')));

    expect(result.current.images).toEqual([null, 'blob:1', 'blob:2', null]);
    expect(result.current.imageFiles.map((file) => file?.name ?? null)).toEqual([null, 'a.png', 'b.png', null]);
    expect(result.current.featuredIndex).toBe(1);
  });

  it('빈 칸보다 많은 파일은 남는 만큼만 넣는다', () => {
    const { result } = renderSlots(['u0', 'u1', 'u2', null]);

    act(() => result.current.addFiles(0, fileEvent('a.png', 'b.png')));

    expect(result.current.images).toEqual(['u0', 'u1', 'u2', 'blob:1']);
    expect(result.current.featuredIndex).toBe(0);
  });

  it('채워진 칸을 순서대로, 새 파일은 올리고 기존 이미지는 주소를 그대로 돌려준다', async () => {
    const { result } = renderSlots(['u0', null, null, null], 0);
    act(() => result.current.addFiles(1, fileEvent('a.png')));
    act(() => result.current.thumbnailProps(1).onClick());
    const upload = vi.fn(async (file: File) => `https://cdn/${file.name}`);

    const uploaded = await result.current.uploadSlots(upload);

    expect(upload).toHaveBeenCalledTimes(1);
    expect(uploaded).toEqual([
      { url: 'u0', isFeatured: false },
      { url: 'https://cdn/a.png', isFeatured: true },
    ]);
  });

  it('삭제하면 뒤 이미지를 앞으로 당기고 대표 이미지 위치를 맞춘다', () => {
    const { result } = renderSlots(['u0', 'u1', 'u2', null], 2);

    act(() => result.current.removeImage(0));

    expect(result.current.images).toEqual(['u1', 'u2', null, null]);
    expect(result.current.featuredIndex).toBe(1);
  });

  it('대표 이미지를 삭제하면 남은 첫 이미지를 대표로 정한다', () => {
    const { result } = renderSlots(['u0', 'u1', null, null], 1);

    act(() => result.current.removeImage(1));

    expect(result.current.images).toEqual(['u0', null, null, null]);
    expect(result.current.featuredIndex).toBe(0);
  });

  it('드래그로 순서를 바꾸면 대표 이미지도 함께 옮겨진다', () => {
    const { result } = renderSlots(['u0', 'u1', 'u2', null], 0);

    act(() => result.current.thumbnailProps(0).onDragStart(dragEvent()));
    act(() => result.current.thumbnailProps(2).onDragOver(dragEvent()));
    expect(result.current.isDropTarget(2)).toBe(true);
    act(() => result.current.thumbnailProps(2).onDrop(dragEvent()));

    expect(result.current.images).toEqual(['u1', 'u2', 'u0', null]);
    expect(result.current.featuredIndex).toBe(2);
    expect(result.current.isDragging(0)).toBe(false);
  });
});
