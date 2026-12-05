import { useCallback, useEffect, useRef } from 'react';

/**
 * Enables smooth mouse-wheel horizontal scrolling on horizontal carousels and slide bars.
 * Hands vertical wheel scrolling back to the page once the track reaches its left/right edge.
 */
export function useWheelScrollRef<T extends HTMLElement = HTMLDivElement>() {
  const nodeRef = useRef<T | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const setRef = useCallback((node: T | null) => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }

    nodeRef.current = node;
    if (!node) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;

      const maxScroll = node.scrollWidth - node.clientWidth;
      if (maxScroll <= 2) return;

      // Let native horizontal trackpad / Shift+wheel gestures work directly
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.deltaY === 0) return;

      const lineHeight = 32;
      const multiplier =
        e.deltaMode === 1 ? lineHeight : e.deltaMode === 2 ? node.clientWidth * 0.85 : 1;
      const delta = e.deltaY * multiplier;

      const atStart = node.scrollLeft <= 1;
      const atEnd = node.scrollLeft >= maxScroll - 1;

      if ((delta < 0 && atStart) || (delta > 0 && atEnd)) {
        return;
      }

      e.preventDefault();
      node.scrollLeft = Math.max(0, Math.min(maxScroll, node.scrollLeft + delta));
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    cleanupRef.current = () => {
      node.removeEventListener('wheel', handleWheel);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, []);

  return { ref: nodeRef, setRef };
}
