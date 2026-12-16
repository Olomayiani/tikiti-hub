import { useState, useCallback, useEffect, useRef } from 'react';

export function useCarousel(totalSlides) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lastInteraction, setLastInteraction] = useState(0);
  const touchStartRef = useRef(null);
  
  const safeTotalSlides = Math.max(totalSlides, 0);
  const normalizedIndex = safeTotalSlides > 0
    ? ((currentIndex % safeTotalSlides) + safeTotalSlides) % safeTotalSlides
    : 0;

  // Auto-advance timer — resets on manual interaction and pauses on hover
  useEffect(() => {
    if (safeTotalSlides < 2 || isPaused) return undefined;
    
    const timer = window.setInterval(() => {
      setCurrentIndex((index) => {
        if (safeTotalSlides <= 0) return 0;
        return (index + 1) % safeTotalSlides;
      });
    }, 6000);
    
    return () => window.clearInterval(timer);
  }, [safeTotalSlides, isPaused, lastInteraction]);

  const next = useCallback(() => {
    setLastInteraction(Date.now());
    setCurrentIndex((index) => {
      if (safeTotalSlides <= 0) return 0;
      return (index + 1) % safeTotalSlides;
    });
  }, [safeTotalSlides]);

  const prev = useCallback(() => {
    setLastInteraction(Date.now());
    setCurrentIndex((index) => {
      if (safeTotalSlides <= 0) return 0;
      return (index - 1 + safeTotalSlides) % safeTotalSlides;
    });
  }, [safeTotalSlides]);

  const goTo = useCallback((index) => {
    setLastInteraction(Date.now());
    if (safeTotalSlides <= 0) {
      setCurrentIndex(0);
      return;
    }
    setCurrentIndex(((index % safeTotalSlides) + safeTotalSlides) % safeTotalSlides);
  }, [safeTotalSlides]);

  // Touch/Swipe handlers for mobile
  const handleTouchStart = useCallback((e) => {
    touchStartRef.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback((e) => {
    if (touchStartRef.current === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStartRef.current - touchEnd;
    
    // 50px minimum swipe distance to trigger navigation
    if (Math.abs(diff) > 50) {
      if (diff > 0) next();
      else prev();
    }
    touchStartRef.current = null;
  }, [next, prev]);

  // Hover handlers for pause-on-hover
  const handleMouseEnter = useCallback(() => setIsPaused(true), []);
  const handleMouseLeave = useCallback(() => setIsPaused(false), []);

  return {
    currentIndex: normalizedIndex,
    isPaused,
    next,
    prev,
    goTo,
    handleTouchStart,
    handleTouchEnd,
    handleMouseEnter,
    handleMouseLeave,
  };
}