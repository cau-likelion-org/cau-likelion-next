import { ChangeEvent, DragEvent, KeyboardEvent, useState } from 'react';

import { moveItem } from './useDragReorder';

interface UseImageSlotsOptions {
  maxCount: number;
  initialImages: (string | null)[];
  initialFeaturedIndex: number;
}

const removeAndCompact = <T>(list: (T | null)[], index: number) => {
  const next = [...list];
  next.splice(index, 1);
  next.push(null);
  return next;
};

const useImageSlots = ({ maxCount, initialImages, initialFeaturedIndex }: UseImageSlotsOptions) => {
  const [images, setImages] = useState<(string | null)[]>(initialImages);
  const [imageFiles, setImageFiles] = useState<(File | null)[]>(() => Array(maxCount).fill(null));
  const [featuredIndex, setFeaturedIndex] = useState(initialFeaturedIndex);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const commitSlots = (nextImages: (string | null)[], nextImageFiles: (File | null)[]) => {
    setImages(nextImages);
    setImageFiles(nextImageFiles);
  };

  const addFiles = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, maxCount);
    event.target.value = '';
    if (files.length === 0) return;

    const hadNoImages = images.every((image) => image === null);
    const nextImages = [...images];
    const nextImageFiles = [...imageFiles];
    let firstFilledIndex: number | null = null;
    let cursor = index;
    for (const file of files) {
      while (cursor < maxCount && nextImages[cursor] !== null) cursor++;
      if (cursor >= maxCount) break;
      nextImages[cursor] = URL.createObjectURL(file);
      nextImageFiles[cursor] = file;
      firstFilledIndex ??= cursor;
      cursor++;
    }
    if (firstFilledIndex === null) return;

    commitSlots(nextImages, nextImageFiles);
    if (hadNoImages) setFeaturedIndex(firstFilledIndex);
  };

  const removeImage = (index: number) => {
    const removed = images[index];
    if (removed) URL.revokeObjectURL(removed);

    const nextImages = removeAndCompact(images, index);
    commitSlots(nextImages, removeAndCompact(imageFiles, index));
    setFeaturedIndex((prev) => {
      if (prev < index) return prev;
      if (prev > index) return prev - 1;
      const fallback = nextImages.findIndex((image) => image !== null);
      return fallback === -1 ? 0 : fallback;
    });
  };

  const moveImage = (from: number, to: number) => {
    if (from === to) return;
    commitSlots(moveItem(images, from, to), moveItem(imageFiles, from, to));
    setFeaturedIndex((prev) => {
      if (prev === from) return to;
      if (from < prev && prev <= to) return prev - 1;
      if (to <= prev && prev < from) return prev + 1;
      return prev;
    });
  };

  const uploadSlots = (upload: (file: File) => Promise<string>) =>
    Promise.all(
      images.flatMap((image, index) => {
        if (image === null) return [];
        const file = imageFiles[index];
        return (file ? upload(file) : Promise.resolve(image)).then((url) => ({
          url,
          isFeatured: index === featuredIndex,
        }));
      }),
    );

  const endDrag = () => {
    setDraggingIndex(null);
    setDragOverIndex(null);
  };

  const thumbnailProps = (index: number) => ({
    onClick: () => setFeaturedIndex(index),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setFeaturedIndex(index);
      }
    },
    draggable: true,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      event.dataTransfer.effectAllowed = 'move';
      // Firefox는 데이터가 설정되어야 드래그를 시작함
      event.dataTransfer.setData('text/plain', String(index));
      setDraggingIndex(index);
    },
    onDragEnd: endDrag,
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (draggingIndex === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setDragOverIndex(index);
    },
    onDragLeave: () => setDragOverIndex((prev) => (prev === index ? null : prev)),
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (draggingIndex !== null) moveImage(draggingIndex, index);
      endDrag();
    },
  });

  return {
    images,
    imageFiles,
    featuredIndex,
    isDragging: (index: number) => draggingIndex === index,
    isDropTarget: (index: number) => dragOverIndex === index && draggingIndex !== index,
    addFiles,
    removeImage,
    uploadSlots,
    thumbnailProps,
  };
};

export default useImageSlots;
