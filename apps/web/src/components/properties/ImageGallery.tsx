'use client';

import { useState, useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils/cn';
import { CloseIcon, ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/Icons';

interface GalleryImage {
  url: string;
  alt?: string | null;
  isCover?: boolean;
}

interface ImageGalleryProps {
  images: GalleryImage[];
  title: string;
}

export function ImageGallery({ images, title }: ImageGalleryProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!fullscreen) return;
      if (e.key === 'Escape') setFullscreen(false);
      if (e.key === 'ArrowLeft') setCurrentIndex((i) => (i === 0 ? images.length - 1 : i - 1));
      if (e.key === 'ArrowRight') setCurrentIndex((i) => (i === images.length - 1 ? 0 : i + 1));
    },
    [fullscreen, images.length],
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (fullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [fullscreen]);

  if (images.length === 0) {
    return (
      <div className="aspect-[16/9] rounded-2xl bg-surface-200 flex items-center justify-center text-surface-400">
        Aucune image
      </div>
    );
  }

  const main = images[0];
  const thumbs = images.slice(1, 5);
  const remaining = images.length - 5;

  return (
    <>
      <div className="grid lg:grid-cols-4 gap-2 rounded-2xl overflow-hidden h-[40vh] lg:h-[55vh]">
        <div
          className="lg:col-span-2 lg:row-span-2 bg-surface-200 overflow-hidden cursor-pointer relative group"
          onClick={() => { setCurrentIndex(0); setFullscreen(true); }}
        >
          <img
            src={main.url}
            alt={main.alt || title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
        </div>
        {thumbs.map((img, i) => (
          <div
            key={img.url}
            className="hidden lg:block bg-surface-200 overflow-hidden cursor-pointer relative group"
            onClick={() => { setCurrentIndex(i + 1); setFullscreen(true); }}
          >
            <img
              src={img.url}
              alt={img.alt || `${title} ${i + 2}`}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          </div>
        ))}
        {remaining > 0 && (
          <div
            className="hidden lg:block bg-surface-200 overflow-hidden cursor-pointer relative"
            onClick={() => { setCurrentIndex(4); setFullscreen(true); }}
          >
            <img
              src={images[4].url}
              alt={images[4].alt || `${title} 5`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white text-xl font-bold">+{remaining}</span>
            </div>
          </div>
        )}
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 z-10">
            <button
              onClick={() => setFullscreen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <CloseIcon className="h-6 w-6" />
            </button>
            <span className="text-white text-sm">
              {currentIndex + 1} / {images.length}
            </span>
          </div>

          <div className="flex-1 relative flex items-center justify-center">
            <img
              src={images[currentIndex].url}
              alt={images[currentIndex].alt || title}
              className="max-h-full max-w-full object-contain"
            />

            {images.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentIndex((i) => (i === 0 ? images.length - 1 : i - 1))}
                  className="absolute left-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <ChevronLeftIcon className="h-6 w-6" />
                </button>
                <button
                  onClick={() => setCurrentIndex((i) => (i === images.length - 1 ? 0 : i + 1))}
                  className="absolute right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <ChevronRightIcon className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          <div className="flex justify-center gap-2 px-4 py-4 overflow-x-auto">
            {images.map((img, i) => (
              <button
                key={img.url}
                onClick={() => setCurrentIndex(i)}
                className={cn(
                  'w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all',
                  i === currentIndex ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100',
                )}
              >
                <img src={img.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
