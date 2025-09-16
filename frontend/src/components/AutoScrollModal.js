import React, { useEffect, useRef } from 'react';

const AutoScrollModal = ({ children, className, onClick, ...props }) => {
  const modalRef = useRef();

  useEffect(() => {
    const handleAutoPosition = () => {
      if (modalRef.current) {
        const modal = modalRef.current.querySelector('.modal');
        if (modal) {
          // Force show modal first
          modal.style.display = 'block';
          modal.style.visibility = 'visible';
          
          // Get current dimensions after showing
          const rect = modal.getBoundingClientRect();
          const viewportHeight = window.innerHeight;
          const viewportWidth = window.innerWidth;
          
          console.log("Modal positioning - Viewport:", viewportWidth, "x", viewportHeight);
          console.log("Modal current position:", rect);
          
          // Calculate optimal position - different for large vs regular modals
          const modalHeight = rect.height;
          const modalWidth = rect.width;
          const isLargeModal = modal.classList.contains('large-modal');
          const isMediumModal = modal.classList.contains('medium-modal');
          
          console.log("Modal positioning - Viewport:", viewportWidth, "x", viewportHeight);
          console.log("Modal current position and size:", rect);
          console.log("Is large modal:", isLargeModal, "Is medium modal:", isMediumModal);
          
          // Position based on modal size
          let topOffset;
          if (isLargeModal) {
            // Large modals (like customer forms) - position near top
            topOffset = Math.min(30, Math.max(10, (viewportHeight - modalHeight) / 8));
          } else if (isMediumModal) {
            // Medium modals - center with slight top bias
            topOffset = Math.max(20, (viewportHeight - modalHeight) / 3);
          } else {
            // Small modals - center vertically
            topOffset = Math.max(20, (viewportHeight - modalHeight) / 2.5);
          }
          
          const leftOffset = Math.max(20, (viewportWidth - modalWidth) / 2);
          
          // Apply strong positioning with !important CSS
          modal.style.setProperty('position', 'fixed', 'important');
          modal.style.setProperty('top', `${topOffset}px`, 'important');
          modal.style.setProperty('left', `${leftOffset}px`, 'important');
          modal.style.setProperty('right', 'auto', 'important');
          modal.style.setProperty('bottom', 'auto', 'important');
          modal.style.setProperty('margin', '0', 'important');
          modal.style.setProperty('transform', 'none', 'important');
          modal.style.setProperty('z-index', '10000', 'important');
          
          // Ensure modal fits in viewport
          if (leftOffset + modalWidth > viewportWidth) {
            const newLeft = Math.max(20, viewportWidth - modalWidth - 20);
            modal.style.setProperty('left', `${newLeft}px`, 'important');
          }
          
          if (topOffset + modalHeight > viewportHeight) {
            const newTop = Math.max(20, viewportHeight - modalHeight - 20);
            modal.style.setProperty('top', `${newTop}px`, 'important');
          }
          
          // Mobile adjustments
          if (viewportWidth < 768) {
            modal.style.setProperty('width', 'calc(100vw - 40px)', 'important');
            modal.style.setProperty('left', '20px', 'important');
            modal.style.setProperty('max-height', `${viewportHeight - 40}px`, 'important');
            modal.style.setProperty('overflow-y', 'auto', 'important');
          }
          
          console.log("Modal repositioned to:", modal.getBoundingClientRect());
        }
      }
    };

    // Position modal with multiple attempts to ensure it works
    const timer1 = setTimeout(handleAutoPosition, 10);   // Immediate
    const timer2 = setTimeout(handleAutoPosition, 100);  // After render
    const timer3 = setTimeout(handleAutoPosition, 300);  // After animations
    
    // Reposition on window events
    window.addEventListener('resize', handleAutoPosition);
    window.addEventListener('scroll', handleAutoPosition);
    
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      window.removeEventListener('resize', handleAutoPosition);
      window.removeEventListener('scroll', handleAutoPosition);
    };
  }, []);

  const handleOverlayClick = (e) => {
    // Only close if clicking directly on overlay, not on modal content
    if (e.target === e.currentTarget && onClick) {
      onClick(e);
    }
  };

  return (
    <div 
      ref={modalRef}
      className={className || "modal-overlay"} 
      onClick={handleOverlayClick}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        background: 'transparent',
        pointerEvents: 'none'
      }}
      {...props}
    >
      <div style={{ pointerEvents: 'auto', width: '100%', display: 'flex', justifyContent: 'center' }}>
        {children}
      </div>
    </div>
  );
};

export default AutoScrollModal;