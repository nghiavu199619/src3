import React, { useState, useEffect, useRef } from 'react';
import { Search, ChevronUp, ChevronDown, MoreHorizontal, X, RotateCcw, Filter, Settings } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Checkbox } from './ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useToast } from '../hooks/use-toast';

const HandsontableSearchBar = ({ 
  hotTableRef, 
  show, 
  onClose,
  className = "" 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [matchEntireCell, setMatchEntireCell] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [searchInColumns, setSearchInColumns] = useState('all');
  const [searchDirection, setSearchDirection] = useState('down');
  const [replaceWith, setReplaceWith] = useState('');
  const [searchMode, setSearchMode] = useState('search'); // 'search' or 'replace'
  
  const [searchResults, setSearchResults] = useState([]);
  const [currentResultIndex, setCurrentResultIndex] = useState(-1);
  const [totalMatches, setTotalMatches] = useState(0);
  const [selectedCells, setSelectedCells] = useState([]);
  
  const searchInputRef = useRef(null);
  const searchBarRef = useRef(null);
  const { toast } = useToast();

  // Focus search input when component shows
  useEffect(() => {
    if (show && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current.focus();
      }, 100);
    }
  }, [show]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!show) return;
      
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        if (e.shiftKey) {
          navigateResults('up');
        } else {
          navigateResults('down');
        }
      } else if (e.key === 'F3') {
        e.preventDefault();
        if (e.shiftKey) {
          navigateResults('up');
        } else {
          navigateResults('down');
        }
      }
    };

    if (show) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, searchResults, currentResultIndex]);

  // Get column headers for advanced search
  const getColumnHeaders = () => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return [];
    
    const columns = hotInstance.getSettings().columns || [];
    return columns.map((col, index) => ({
      index,
      title: col.title || `Column ${index + 1}`,
      data: col.data
    }));
  };

  // Perform search
  const performSearch = (term = searchTerm, options = {}) => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed || !term.trim()) {
      setSearchResults([]);
      setCurrentResultIndex(-1);
      setTotalMatches(0);
      clearHighlights();
      return;
    }

    const {
      matchCase: optMatchCase = matchCase,
      matchEntireCell: optMatchEntireCell = matchEntireCell,
      useRegex: optUseRegex = useRegex,
      searchInColumns: optSearchInColumns = searchInColumns
    } = options;

    const data = hotInstance.getData();
    const colHeaders = hotInstance.getColHeader();
    const results = [];

    // Create search regex
    let searchRegex;
    try {
      if (optUseRegex) {
        searchRegex = new RegExp(term, optMatchCase ? 'g' : 'gi');
      } else {
        const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = optMatchEntireCell ? `^${escapedTerm}$` : escapedTerm;
        searchRegex = new RegExp(pattern, optMatchCase ? 'g' : 'gi');
      }
    } catch (e) {
      toast({
        title: "Lỗi regex",
        description: "Biểu thức chính quy không hợp lệ",
        variant: "destructive"
      });
      return;
    }

    // Search through data
    data.forEach((row, rowIndex) => {
      row.forEach((cellValue, colIndex) => {
        // Skip if searching in specific columns
        if (optSearchInColumns !== 'all' && colIndex !== parseInt(optSearchInColumns)) {
          return;
        }

        const cellStr = String(cellValue || '');
        if (searchRegex.test(cellStr)) {
          results.push({
            row: rowIndex,
            col: colIndex,
            value: cellValue,
            displayValue: cellStr.length > 50 ? cellStr.substring(0, 50) + '...' : cellStr,
            colHeader: colHeaders[colIndex] || `Column ${colIndex + 1}`
          });
        }
      });
    });

    setSearchResults(results);
    setTotalMatches(results.length);
    setCurrentResultIndex(results.length > 0 ? 0 : -1);

    // Highlight results
    highlightSearchResults(results);

    // Navigate to first result
    if (results.length > 0) {
      navigateToResult(0);
      toast({
        title: "Tìm kiếm hoàn tất",
        description: `Tìm thấy ${results.length} kết quả`,
        variant: "default"
      });
    } else {
      toast({
        title: "Không tìm thấy",
        description: `Không tìm thấy "${term}"`,
        variant: "destructive"
      });
    }
  };

  // Navigate through search results
  const navigateResults = (direction) => {
    if (searchResults.length === 0) return;

    let newIndex;
    if (direction === 'down') {
      newIndex = currentResultIndex < searchResults.length - 1 ? currentResultIndex + 1 : 0;
    } else {
      newIndex = currentResultIndex > 0 ? currentResultIndex - 1 : searchResults.length - 1;
    }

    setCurrentResultIndex(newIndex);
    navigateToResult(newIndex);
  };

  // Navigate to specific result
  const navigateToResult = (index) => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed || !searchResults[index]) return;

    const result = searchResults[index];
    
    // Select and scroll to cell
    hotInstance.selectCell(result.row, result.col);
    hotInstance.scrollViewportTo(result.row, result.col);
    
    // Update selection state
    setSelectedCells([{ row: result.row, col: result.col }]);
  };

  // Highlight search results
  const highlightSearchResults = (results) => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Clear previous highlights
    clearHighlights();

    // Add CSS class for highlighted cells
    results.forEach(result => {
      const td = hotInstance.getCell(result.row, result.col);
      if (td) {
        td.classList.add('search-highlight');
      }
    });
  };

  // Clear search highlights
  const clearHighlights = () => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Remove highlight classes
    const highlightedCells = hotInstance.rootElement.querySelectorAll('.search-highlight');
    highlightedCells.forEach(cell => {
      cell.classList.remove('search-highlight', 'search-current');
    });
  };

  // Replace functionality
  const replaceCurrentMatch = () => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed || currentResultIndex === -1) return;

    const result = searchResults[currentResultIndex];
    
    // Replace value
    hotInstance.setDataAtCell(result.row, result.col, replaceWith);
    
    // Remove from results
    const newResults = searchResults.filter((_, index) => index !== currentResultIndex);
    setSearchResults(newResults);
    setTotalMatches(newResults.length);
    
    // Adjust current index
    if (newResults.length === 0) {
      setCurrentResultIndex(-1);
    } else if (currentResultIndex >= newResults.length) {
      setCurrentResultIndex(newResults.length - 1);
    }
    
    // Update highlights
    highlightSearchResults(newResults);
    
    toast({
      title: "Đã thay thế",
      description: `Thay thế "${result.value}" bằng "${replaceWith}"`,
      variant: "default"
    });
  };

  // Replace all matches
  const replaceAllMatches = () => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed || searchResults.length === 0) return;

    const replacedCount = searchResults.length;
    
    // Replace all matches
    searchResults.forEach(result => {
      hotInstance.setDataAtCell(result.row, result.col, replaceWith);
    });
    
    // Clear results
    setSearchResults([]);
    setCurrentResultIndex(-1);
    setTotalMatches(0);
    clearHighlights();
    
    toast({
      title: "Thay thế tất cả",
      description: `Đã thay thế ${replacedCount} kết quả`,
      variant: "default"
    });
  };

  // Clear search
  const clearSearch = () => {
    setSearchTerm('');
    setSearchResults([]);
    setCurrentResultIndex(-1);
    setTotalMatches(0);
    clearHighlights();
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  if (!show) return null;

  return (
    <>
      {/* Search Bar */}
      <div 
        ref={searchBarRef}
        className={`handsontable-search-bar fixed top-4 right-4 bg-white border rounded-lg shadow-xl p-3 min-w-[350px] ${className}`}
        style={{ 
          zIndex: 9999, 
          transform: 'translateZ(0)',
          position: 'fixed',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)'
        }}
      >
        <div className="flex items-center space-x-2">
          {/* Search Icon */}
          <Search className="w-4 h-4 text-gray-500" />
          
          {/* Search Input */}
          <Input
            ref={searchInputRef}
            type="text"
            placeholder="Tìm trong bảng"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (e.target.value.trim()) {
                performSearch(e.target.value);
              } else {
                clearSearch();
              }
            }}
            className="flex-1 h-8 text-sm border-0 focus:ring-0 focus:outline-none bg-transparent"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) {
                  navigateResults('up');
                } else {
                  navigateResults('down');
                }
              }
            }}
          />

          {/* Results Counter */}
          {totalMatches > 0 && (
            <span className="text-xs text-gray-500 whitespace-nowrap">
              {currentResultIndex + 1} / {totalMatches}
            </span>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={() => navigateResults('up')}
              disabled={searchResults.length === 0}
            >
              <ChevronUp className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={() => navigateResults('down')}
              disabled={searchResults.length === 0}
            >
              <ChevronDown className="w-3 h-3" />
            </Button>
          </div>

          {/* Advanced Search Button */}
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={() => setIsAdvancedModalOpen(true)}
            title="Tìm kiếm nâng cao"
          >
            <MoreHorizontal className="w-3 h-3" />
          </Button>

          {/* Clear Button */}
          {searchTerm && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={clearSearch}
              title="Xóa tìm kiếm"
            >
              <X className="w-3 h-3" />
            </Button>
          )}

          {/* Close Button */}
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0"
            onClick={onClose}
            title="Đóng"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Advanced Search Modal */}
      <Dialog open={isAdvancedModalOpen} onOpenChange={setIsAdvancedModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Tìm kiếm và Thay thế nâng cao
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Search Mode Toggle */}
            <div className="flex items-center space-x-4">
              <Button
                variant={searchMode === 'search' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSearchMode('search')}
              >
                <Search className="w-4 h-4 mr-1" />
                Tìm kiếm
              </Button>
              <Button
                variant={searchMode === 'replace' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSearchMode('replace')}
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Thay thế
              </Button>
            </div>

            {/* Search Term */}
            <div>
              <label className="text-sm font-medium mb-1 block">Tìm kiếm:</label>
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nhập từ khóa tìm kiếm..."
              />
            </div>

            {/* Replace Term (only in replace mode) */}
            {searchMode === 'replace' && (
              <div>
                <label className="text-sm font-medium mb-1 block">Thay thế bằng:</label>
                <Input
                  type="text"
                  value={replaceWith}
                  onChange={(e) => setReplaceWith(e.target.value)}
                  placeholder="Nhập nội dung thay thế..."
                />
              </div>
            )}

            {/* Search Options */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="matchCase"
                  checked={matchCase}
                  onCheckedChange={setMatchCase}
                />
                <label htmlFor="matchCase" className="text-sm">Phân biệt chữ hoa/thường</label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="matchEntireCell"
                  checked={matchEntireCell}
                  onCheckedChange={setMatchEntireCell}
                />
                <label htmlFor="matchEntireCell" className="text-sm">Khớp toàn bộ ô</label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="useRegex"
                  checked={useRegex}
                  onCheckedChange={setUseRegex}
                />
                <label htmlFor="useRegex" className="text-sm">Sử dụng Regular Expression</label>
              </div>
            </div>

            {/* Search in Columns */}
            <div>
              <label className="text-sm font-medium mb-1 block">Tìm trong cột:</label>
              <Select value={searchInColumns} onValueChange={setSearchInColumns}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả cột</SelectItem>
                  {getColumnHeaders().map((col) => (
                    <SelectItem key={col.index} value={col.index.toString()}>
                      {col.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Current Results Info */}
            {totalMatches > 0 && (
              <div className="bg-blue-50 p-3 rounded-lg">
                <div className="text-sm text-blue-800">
                  <strong>Kết quả:</strong> {totalMatches} kết quả tìm thấy
                  {currentResultIndex >= 0 && ` (đang xem kết quả ${currentResultIndex + 1})`}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="flex justify-between">
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => performSearch(searchTerm, {
                  matchCase, matchEntireCell, useRegex, searchInColumns
                })}
                disabled={!searchTerm.trim()}
              >
                <Search className="w-4 h-4 mr-1" />
                Tìm kiếm
              </Button>
              
              {searchMode === 'replace' && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={replaceCurrentMatch}
                    disabled={currentResultIndex === -1}
                  >
                    Thay thế
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={replaceAllMatches}
                    disabled={searchResults.length === 0}
                  >
                    Thay thế tất cả
                  </Button>
                </>
              )}
            </div>
            
            <Button variant="ghost" onClick={() => setIsAdvancedModalOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CSS Styles for Search Highlights */}
      <style jsx global>{`
        .search-highlight {
          background-color: #fff3cd !important;
          border: 2px solid #ffc107 !important;
        }
        .search-current {
          background-color: #d4edda !important;
          border: 2px solid #28a745 !important;
        }
      `}</style>
    </>
  );
};

export default HandsontableSearchBar;