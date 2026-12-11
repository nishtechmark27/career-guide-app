import React, { useRef } from 'react';

export const PhoneFrame = ({ children }) => {
  const touchStartRef = useRef(null);

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    // Track left-edge swipe gestures cleanly without interfering with center horizontal scrolling
    if (touch.clientX <= 36) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    } else {
      touchStartRef.current = null;
    }
  };

  const handleTouchEnd = (e) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !e.changedTouches?.length) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.time;
    if (elapsed < 500 && dx > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (typeof window !== 'undefined' && window.__cgHandleGestureBack) {
        window.__cgHandleGestureBack();
      }
    }
  };

  return (
    <div className="mobile-app-root">
      <div className="mobile-device-shell">
        <div
          className="mobile-screen-body"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
