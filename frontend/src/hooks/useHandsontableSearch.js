import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook để quản lý tìm kiếm Handsontable với phím tắt Ctrl+F
 * @param {Object} hotTableRef - Ref của HotTable component
 * @param {boolean} enabled - Có bật tìm kiếm hay không (default: true)
 * @returns {Object} - { showSearch, setShowSearch, handleKeyDown }
 */
export const useHandsontableSearch = (hotTableRef, enabled = true) => {
  const [showSearch, setShowSearch] = useState(false);

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((event) => {
    if (!enabled) return;

    // Ctrl+F hoặc Cmd+F để mở tìm kiếm
    if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
      event.preventDefault();
      event.stopPropagation();
      setShowSearch(true);
    }

    // Escape để đóng tìm kiếm
    if (event.key === 'Escape' && showSearch) {
      setShowSearch(false);
    }
  }, [enabled, showSearch]);

  // Add global keyboard listener
  useEffect(() => {
    if (enabled) {
      document.addEventListener('keydown', handleKeyDown, true);
      return () => {
        document.removeEventListener('keydown', handleKeyDown, true);
      };
    }
  }, [handleKeyDown, enabled]);

  // Close search function
  const closeSearch = useCallback(() => {
    setShowSearch(false);
  }, []);

  return {
    showSearch,
    setShowSearch,
    closeSearch,
    handleKeyDown
  };
};

export default useHandsontableSearch;