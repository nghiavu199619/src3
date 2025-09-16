import React, { useState, useEffect, useRef } from 'react';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import { registerAllModules } from 'handsontable/registry';
import api from '../utils/api';
import TagEmployeeModal from './TagEmployeeModal';
import TwoFAVerificationModal from './TwoFAVerificationModal';
import DetailViewModal from './DetailViewModal';
import { createSecureFieldRenderer, useSecureFieldState } from './SecureFieldRenderer';
import { createMaskedFieldRenderer } from './MaskedFieldRenderer';
import { useToast } from '../hooks/use-toast';
import { autoGenerate, createAutoGenContextMenu } from '../utils/autoGenerate';
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';

// Register Handsontable's modules
registerAllModules();

const CardManagement = ({ readOnly = false }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  // Removed saving state - no longer needed
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRowIndex, setSelectedRowIndex] = useState(null);
  const [currentEmployee, setCurrentEmployee] = useState('');
  const hotTableRef = useRef(null);
  
  // 2FA Modal states
  const [twoFAModalOpen, setTwoFAModalOpen] = useState(false);
  const [twoFAModalData, setTwoFAModalData] = useState(null);
  const { revealedFields, revealField } = useSecureFieldState();
  
  // Detail View Modal states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailModalData, setDetailModalData] = useState(null);
  
  const { toast } = useToast();
  
  // Search functionality
  const { showSearch, closeSearch } = useHandsontableSearch(hotTableRef, true);
  
  // Expose toast globally for SecureFieldRenderer
  React.useEffect(() => {
    window.toast = toast;
    
    // Set current user 2FA info for SecureFieldRenderer
    const setCurrentUser2FA = async () => {
      try {
        const response = await api.get('/me');
        const currentUser = response.data;
        window.currentUser2FA = {
          enabled: currentUser.two_fa_enabled || false,
          secret: currentUser.two_fa_secret || null
        };
        console.log('🔐 Set current user 2FA info:', window.currentUser2FA);
      } catch (error) {
        console.error('Error fetching current user 2FA info:', error);
        window.currentUser2FA = { enabled: false, secret: null };
      }
    };
    
    setCurrentUser2FA();
    
    return () => {
      delete window.toast;
      delete window.currentUser2FA;
    };
  }, [toast]);

  // Handle secure field eye icon click - MUST BE DECLARED BEFORE COLUMNS
  const handleSecureFieldClick = (fieldData) => {
    console.log('🔐 handleSecureFieldClick called:', fieldData);
    
    // Double check 2FA status before opening modal
    if (window.currentUser2FA && window.currentUser2FA.enabled === true) {
      console.log('✅ User has 2FA confirmed - opening modal');
      setTwoFAModalData(fieldData);
      setTwoFAModalOpen(true);
      console.log('📱 Modal state set to open');
    } else {
      console.log('❌ User does not have 2FA in handleSecureFieldClick - blocking modal');
      toast({
        title: "Cần kích hoạt 2FA",
        description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
        variant: "destructive",
      });
    }
  };

  // Handle successful 2FA verification - MUST BE DECLARED BEFORE COLUMNS
  const handleTwoFASuccess = (fieldValue, fieldType) => {
    console.log('🎉 2FA Success callback:', { fieldValue, fieldType, twoFAModalData });
    
    // No need to reveal in Handsontable anymore since we show in modal
    // No success message - handled by modal itself
  };

  // Handle field update after 2FA verification
  const handleFieldUpdate = async (newValue, fieldType) => {
    console.log('💾 Field update requested:', { newValue, fieldType, twoFAModalData });
    
    if (!twoFAModalData || !twoFAModalData.rowData) {
      throw new Error('Không tìm thấy thông tin thẻ để cập nhật');
    }

    const rowData = twoFAModalData.rowData;
    const fieldProp = fieldType === 'CVV' ? 'cvv' : 'password';
    
    // Prepare updated card data
    const cardData = {
      id_bank: rowData.id_bank || '',
      bank: rowData.bank || '',
      name: rowData.name || '',
      so_the: rowData.so_the || '',
      date: rowData.date || '',
      cvv: fieldType === 'CVV' ? newValue : (rowData.cvv || ''),
      stk: rowData.stk || '',
      sl_da_add: parseInt(rowData.sl_da_add) || 0,
      phan_cho_nv: rowData.phan_cho_nv || '',
      note: rowData.note || ''
    };

    // Update via API
    await api.put(`/cards/${rowData.id}`, cardData);
    
    // Update Handsontable data
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      hotInstance.setDataAtRowProp(twoFAModalData.row, fieldProp, newValue);
    }
    
    // No success message - silent operation
  };
  
  // Auto reload states
  const autoReloadRef = useRef(null);
  const [isUserInteracting, setIsUserInteracting] = useState(false);
  const [interactionReason, setInteractionReason] = useState('');
  const lastInteractionRef = useRef(Date.now());
  const isEditingRef = useRef(false);
  const isContextMenuOpenRef = useRef(false);
  const isNewRowAddedRef = useRef(false);
  const newRowTimeoutRef = useRef(null);
  const isMountedRef = useRef(true);

  // Fixed column widths like AdvertisingAccountManagement to prevent row misalignment
  const getColumnWidth = (width) => width;

  const columns = [
    { 
      data: 'id_bank', 
      title: 'ID Bank', 
      width: 80,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<span style="font-size: 10px;">${text}</span>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'bank', 
      title: 'Bank', 
      width: 80,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<span style="font-size: 10px;">${text}</span>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'name', 
      title: 'Name', 
      width: 100,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<span style="font-size: 10px;">${text}</span>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'so_the', 
      title: 'Số thẻ', 
      width: 120,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<code style="font-size: 10px; background: #f0f0f0; padding: 1px 2px; border-radius: 2px;">${text}</code>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'date', 
      title: 'Date', 
      width: 70,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<span style="font-size: 10px;">${text}</span>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'cvv', 
      title: 'CVV', 
      width: 50,
      renderer: createMaskedFieldRenderer('CVV', handleSecureFieldClick, {
        maskChar: '•',
        minMaskLength: 3,
        maxMaskLength: 4
      }),
      editor: 'text',
      readOnly: readOnly
    },
    { 
      data: 'stk', 
      title: 'STK', 
      width: 100,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<code style="font-size: 10px; background: #f0f0f0; padding: 1px 2px; border-radius: 2px;">${text}</code>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'sl_da_add', 
      title: 'SL ADD', 
      width: 50, 
      type: 'numeric',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || 0;
        td.innerHTML = `<span style="font-size: 10px;">${displayValue}</span>`;
        td.style.textAlign = 'center';
        return td;
      }
    },
    { 
      data: 'phan_cho_nv', 
      title: 'Tag NV', 
      width: 150,
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        let displayText, textColor;
        
        if (value && value.trim()) {
          const names = value.split(',').map(name => name.trim()).filter(name => name);
          if (names.length > 1) {
            const fullNames = names.join(', ');
            displayText = `Gắn tag: ${fullNames}`;
          } else {
            displayText = `Gắn tag: ${names[0]}`;
          }
          textColor = '#1565c0';
        } else {
          displayText = 'Gắn tag';
          textColor = '#2c5aa0';
        }
        
        td.innerHTML = `
          <span class="tag-employee-btn" data-row="${row}" style="
            color: ${textColor};
            cursor: pointer;
            font-size: 10px;
            width: 100%;
            display: block;
            text-align: left;
            text-decoration: underline;
            padding: 0;
            margin: 0;
            font-weight: ${value && value.trim() ? '600' : '400'};
            white-space: nowrap;
            overflow: visible;
            text-overflow: clip;
          " title="${value ? `Đã gắn: ${value}` : 'Click gắn tag'}">
            ${displayText}
          </span>
        `;
        
        const span = td.querySelector('.tag-employee-btn');
        if (span && !readOnly) {
          span.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const rowIndex = parseInt(e.target.dataset.row);
            handleOpenTagModal(rowIndex);
          });
        }
        
        if (readOnly && span) {
          span.style.cursor = 'not-allowed';
          span.style.opacity = '0.5';
          span.style.textDecoration = 'none';
        }
        
        return td;
      }
    },
    { 
      data: 'note', 
      title: 'NOTE', 
      width: 180,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = `<span style="
            font-size: 10px;
            white-space: nowrap;
            overflow: visible;
            text-overflow: clip;
            display: block;
            width: 100%;
          ">${text}</span>`;
          td.title = text;
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'chi_tiet', 
      title: 'Chi tiết', 
      width: 80,
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        td.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: center; width: 100%; height: 100%;">
            <i class="fas fa-eye detail-view-icon" 
               style="font-size: 12px; color: #007bff; cursor: pointer; opacity: 0.8; transition: all 0.2s;" 
               title="Click để xem chi tiết thông tin (cần xác thực 2FA)"></i>
          </div>
        `;
        
        // Add click handler for eye icon
        const eyeIcon = td.querySelector('.detail-view-icon');
        if (eyeIcon) {
          eyeIcon.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // Get row data for detail modal
            const rowData = instance.getSourceDataAtRow(row);
            
            // Check if user has 2FA enabled before opening modal
            if (window.currentUser2FA && window.currentUser2FA.enabled === true) {
              console.log('✅ User has 2FA - opening detail modal');
              setDetailModalData(rowData);
              setDetailModalOpen(true);
            } else {
              console.log('❌ User does not have 2FA - blocking detail modal');
              toast({
                title: "Cần kích hoạt 2FA",
                description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
                variant: "destructive",
              });
            }
          });
          
          // Add hover effects
          eyeIcon.addEventListener('mouseenter', () => {
            eyeIcon.style.opacity = '1';
            eyeIcon.style.transform = 'scale(1.2)';
            eyeIcon.style.color = '#0056b3';
          });
          
          eyeIcon.addEventListener('mouseleave', () => {
            eyeIcon.style.opacity = '0.8';
            eyeIcon.style.transform = 'scale(1)';
            eyeIcon.style.color = '#007bff';
          });
        }
        
        return td;
      }
    }
  ];

  // Component unmount cleanup
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      
      // Clear all timeouts and intervals
      if (autoReloadRef.current) {
        clearInterval(autoReloadRef.current);
        autoReloadRef.current = null;
      }
      
      if (newRowTimeoutRef.current) {
        clearTimeout(newRowTimeoutRef.current);
        newRowTimeoutRef.current = null;
      }
    };
  }, []);

  // Initial data fetch on component mount
  useEffect(() => {
    fetchCards();
  }, []);

  // Enhanced user interaction detection
  const checkUserInteraction = () => {
    if (!isMountedRef.current) return { isInteracting: false, reason: '' };
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return { isInteracting: false, reason: '' };

    try {
      // Check for active editor (user is editing a cell)
      const editor = hotInstance.getActiveEditor();
      if (editor && editor.isOpened && editor.isOpened()) {
        isEditingRef.current = true;
        return { isInteracting: true, reason: 'Đang chỉnh sửa cell' };
      } else {
        isEditingRef.current = false;
      }

      // Check for context menu
      const contextMenu = hotInstance.getPlugin('contextMenu');
      if (contextMenu && contextMenu.isEnabled()) {
        const contextMenuVisible = contextMenu.isMenuVisible && contextMenu.isMenuVisible();
        isContextMenuOpenRef.current = contextMenuVisible;
        if (contextMenuVisible) {
          return { isInteracting: true, reason: 'Menu chuột phải đang mở' };
        }
      }

      // Check for dropdown menu
      const dropdownMenu = hotInstance.getPlugin('dropdownMenu');
      if (dropdownMenu && dropdownMenu.isEnabled() && dropdownMenu.isMenuVisible && dropdownMenu.isMenuVisible()) {
        return { isInteracting: true, reason: 'Dropdown menu đang mở' };
      }

      // Check for filters menu
      const filters = hotInstance.getPlugin('filters');
      if (filters && filters.isEnabled() && filters.filtersMenuElement && filters.filtersMenuElement.style.display !== 'none') {
        return { isInteracting: true, reason: 'Filter menu đang mở' };
      }

      // Check if modal is open
      if (isModalOpen) {
        return { isInteracting: true, reason: 'Modal đang mở' };
      }

      // Check if new row was recently added
      if (isNewRowAddedRef.current) {
        return { isInteracting: true, reason: 'Đang thêm hàng mới' };
      }

      // Check if user is selecting cells
      const selection = hotInstance.getSelected();
      if (selection && selection.length > 0) {
        const timeSinceLastInteraction = Date.now() - lastInteractionRef.current;
        if (timeSinceLastInteraction < 3000) { // 3 seconds grace period for selections
          return { isInteracting: true, reason: 'Đang chọn cells' };
        }
      }

      // Check recent interaction (extended grace period)
      const timeSinceLastInteraction = Date.now() - lastInteractionRef.current;
      if (timeSinceLastInteraction < 2000) { // 2 seconds grace period
        return { isInteracting: true, reason: 'Vừa có tương tác' };
      }

      return { isInteracting: false, reason: '' };
    } catch (error) {
      console.warn('Error checking user interaction:', error);
      return { isInteracting: false, reason: '' };
    }
  };

  // Auto reload function disabled per user request
  const autoReload = async () => {
    // Auto reload disabled - no longer needed
    return;
  };

  // Auto reload disabled per user request
  // useEffect(() => {
  //   // Start auto reload after initial load
  //   if (!loading && isMountedRef.current) {
  //     if (autoReloadRef.current) {
  //       clearInterval(autoReloadRef.current);
  //     }
  //     autoReloadRef.current = setInterval(autoReload, 100); // 100ms interval
  //   }

  //   return () => {
  //     if (autoReloadRef.current) {
  //       clearInterval(autoReloadRef.current);
  //       autoReloadRef.current = null;
  //     }
  //   };
  // }, [loading, data, isModalOpen]);

  // Enhanced interaction tracking
  useEffect(() => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed || !isMountedRef.current) return;

    const trackInteraction = (eventType = 'general') => {
      if (isMountedRef.current) {
        lastInteractionRef.current = Date.now();
        console.log(`User interaction tracked: ${eventType}`);
      }
    };

    // Add comprehensive event listeners
    const hotContainer = hotInstance.rootElement;
    if (hotContainer) {
      const mouseDownHandler = () => trackInteraction('mousedown');
      const mouseUpHandler = () => trackInteraction('mouseup');
      const clickHandler = () => trackInteraction('click');
      const dblclickHandler = () => trackInteraction('dblclick');
      const contextmenuHandler = () => {
        trackInteraction('contextmenu');
        isContextMenuOpenRef.current = true;
      };
      const keydownHandler = () => trackInteraction('keydown');
      const keyupHandler = () => trackInteraction('keyup');
      const keypressHandler = () => trackInteraction('keypress');
      const focusHandler = () => trackInteraction('focus');
      const blurHandler = () => trackInteraction('blur');
      const selectstartHandler = () => trackInteraction('selectstart');

      // Mouse events
      hotContainer.addEventListener('mousedown', mouseDownHandler);
      hotContainer.addEventListener('mouseup', mouseUpHandler);
      hotContainer.addEventListener('click', clickHandler);
      hotContainer.addEventListener('dblclick', dblclickHandler);
      hotContainer.addEventListener('contextmenu', contextmenuHandler);

      // Keyboard events
      hotContainer.addEventListener('keydown', keydownHandler);
      hotContainer.addEventListener('keyup', keyupHandler);
      hotContainer.addEventListener('keypress', keypressHandler);

      // Focus events
      hotContainer.addEventListener('focus', focusHandler, true);
      hotContainer.addEventListener('blur', blurHandler, true);

      // Selection events
      hotContainer.addEventListener('selectstart', selectstartHandler);

      return () => {
        if (hotContainer) {
          hotContainer.removeEventListener('mousedown', mouseDownHandler);
          hotContainer.removeEventListener('mouseup', mouseUpHandler);
          hotContainer.removeEventListener('click', clickHandler);
          hotContainer.removeEventListener('dblclick', dblclickHandler);
          hotContainer.removeEventListener('contextmenu', contextmenuHandler);
          hotContainer.removeEventListener('keydown', keydownHandler);
          hotContainer.removeEventListener('keyup', keyupHandler);
          hotContainer.removeEventListener('keypress', keypressHandler);
          hotContainer.removeEventListener('focus', focusHandler, true);
          hotContainer.removeEventListener('blur', blurHandler, true);
          hotContainer.removeEventListener('selectstart', selectstartHandler);
        }
      };
    }
  }, [hotTableRef.current]);

  // Track Handsontable specific events with safe cleanup
  useEffect(() => {
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed || !isMountedRef.current) return;

    const trackInteraction = (eventType) => {
      if (isMountedRef.current) {
        lastInteractionRef.current = Date.now();
        console.log(`Handsontable event: ${eventType}`);
      }
    };

    // Editor events
    const onAfterBeginEditing = () => {
      trackInteraction('begin_editing');
      isEditingRef.current = true;
    };

    const onAfterEndEditing = () => {
      trackInteraction('end_editing');
      isEditingRef.current = false;
    };

    // Selection events
    const onAfterSelection = () => {
      trackInteraction('selection_change');
    };

    // Context menu events
    const onBeforeContextMenuShow = () => {
      trackInteraction('context_menu_show');
      isContextMenuOpenRef.current = true;
    };

    const onAfterContextMenuHide = () => {
      trackInteraction('context_menu_hide');
      isContextMenuOpenRef.current = false;
    };

    try {
      // Add Handsontable hooks
      hotInstance.addHook('afterBeginEditing', onAfterBeginEditing);
      hotInstance.addHook('afterEndEditing', onAfterEndEditing);
      hotInstance.addHook('afterSelection', onAfterSelection);
      hotInstance.addHook('beforeContextMenuShow', onBeforeContextMenuShow);
      hotInstance.addHook('afterContextMenuHide', onAfterContextMenuHide);

      return () => {
        // Safe cleanup - check if instance still exists and is not destroyed
        if (hotInstance && !hotInstance.isDestroyed && hotInstance.removeHook) {
          try {
            hotInstance.removeHook('afterBeginEditing', onAfterBeginEditing);
            hotInstance.removeHook('afterEndEditing', onAfterEndEditing);
            hotInstance.removeHook('afterSelection', onAfterSelection);
            hotInstance.removeHook('beforeContextMenuShow', onBeforeContextMenuShow);
            hotInstance.removeHook('afterContextMenuHide', onAfterContextMenuHide);
          } catch (error) {
            console.warn('Error removing Handsontable hooks:', error);
          }
        }
      };
    } catch (error) {
      console.warn('Error adding Handsontable hooks:', error);
    }
  }, [hotTableRef.current]);

  // Add method to force refresh when 2FA status changes
  const forceRefreshData = async () => {
    console.log('🔄 Force refreshing card data...');
    await fetchCards(false); // Silent refresh for 2FA updates
    
    // Force re-render of Handsontable
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      hotInstance.render();
      console.log('🔄 Handsontable re-rendered');
    }
  };

  // Listen for storage events to detect 2FA changes from other tabs
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'user_2fa_updated') {
        console.log('🔄 Detected 2FA update from another component');
        forceRefreshData();
        // Clear the flag
        localStorage.removeItem('user_2fa_updated');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Also check for 2FA updates periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (localStorage.getItem('user_2fa_updated')) {
        console.log('🔄 Periodic check: 2FA update detected');
        forceRefreshData();
        localStorage.removeItem('user_2fa_updated');
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const showMessage = (message, isError = false) => {
    if (!isMountedRef.current) return;
    
    toast({
      title: isError ? "Lỗi" : "Thành công",
      description: message,
      variant: isError ? "destructive" : "default",
    });
    
    // Keep existing state updates for backward compatibility
    if (isError) {
      setError(message);
      setTimeout(() => {
        if (isMountedRef.current) setError('');
      }, 5000);
    } else {
      setSuccessMessage(message);
      setTimeout(() => {
        if (isMountedRef.current) setSuccessMessage('');
      }, 3000);
    }
  };

  const handleOpenTagModal = (rowIndex) => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      const rowData = hotInstance.getSourceDataAtRow(rowIndex);
      setSelectedRowIndex(rowIndex);
      setCurrentEmployee(rowData.phan_cho_nv || '');
      setIsModalOpen(true);
    }
  };

  const handleSelectEmployee = async (employeeName) => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed && selectedRowIndex !== null) {
      const rowData = hotInstance.getSourceDataAtRow(selectedRowIndex);
      
      // Update the cell value
      hotInstance.setDataAtRowProp(selectedRowIndex, 'phan_cho_nv', employeeName);
      
      // Update backend
      if (rowData.id) {
        try {
          const cardData = {
            id_bank: rowData.id_bank || '',
            bank: rowData.bank || '',
            name: rowData.name || '',
            so_the: rowData.so_the || '',
            date: rowData.date || '',
            cvv: rowData.cvv || '',
            stk: rowData.stk || '',
            sl_da_add: parseInt(rowData.sl_da_add) || 0,
            phan_cho_nv: employeeName,
            note: rowData.note || ''
          };
          
          await api.put(`/cards/${rowData.id}`, cardData);
          // No success message for tag employee operations - silent operation unless error
        } catch (error) {
          console.error('Error updating card:', error);
          showMessage('Có lỗi khi cập nhật tag nhân viên', true);
        }
      }
    }
    setIsModalOpen(false);
    setSelectedRowIndex(null);
  };

  const fetchCards = async (showLoading = true) => {
    if (!isMountedRef.current) return;
    
    try {
      if (showLoading) {
        setLoading(true);
      }
      // Add cache busting parameter
      const response = await api.get(`/cards?_=${Date.now()}`);
      if (isMountedRef.current) {
        setData(response.data);
        setError('');
        console.log('Fetched cards:', response.data.length, 'items');
      }
    } catch (error) {
      console.error('Error fetching cards:', error);
      if (isMountedRef.current) {
        showMessage('Lỗi khi tải dữ liệu thẻ', true);
      }
    } finally {
      if (isMountedRef.current && showLoading) {
        setLoading(false);
      }
    }
  };

  const handleAfterChange = async (changes, source) => {
    if (readOnly || source === 'loadData' || !changes || !isMountedRef.current) return;

    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Track interaction
    lastInteractionRef.current = Date.now();

    // Silent save without any UI feedback or delays
    try {
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData.id_bank || rowData.bank || rowData.name || rowData.so_the;
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API
          const cardData = {
            id_bank: rowData.id_bank || '',
            bank: rowData.bank || '',
            name: rowData.name || '',
            so_the: rowData.so_the || '',
            date: rowData.date || '',
            cvv: rowData.cvv || '',
            stk: rowData.stk || '',
            sl_da_add: parseInt(rowData.sl_da_add) || 0,
            phan_cho_nv: rowData.phan_cho_nv || '',
            note: rowData.note || ''
          };
          
          if (rowData.id) {
            // Update existing card - silent
            try {
              await api.put(`/cards/${rowData.id}`, cardData);
              // No success message - only errors
            } catch (error) {
              console.error('Error updating card:', error);
              // Only show error, no success message
              if (error.response?.status === 409) {
                showMessage('Thẻ với số thẻ này đã tồn tại', true);
              } else if (error.response?.status === 400) {
                showMessage('Vui lòng nhập đầy đủ thông tin bắt buộc', true);
              } else {
                showMessage('Lỗi khi cập nhật thẻ: ' + (error.response?.data?.detail || error.message), true);
              }
              // Revert the change
              if (!hotInstance.isDestroyed) {
                hotInstance.setDataAtRowProp(row, prop, oldVal);
              }
            }
          } else {
            // Create new card if we have any meaningful data - silent
            const hasRequiredData = cardData.id_bank || cardData.bank || cardData.name || cardData.so_the || cardData.stk;
            if (hasRequiredData) {
              try {
                console.log('Creating new card:', cardData);
                const response = await api.post('/cards', cardData);
                console.log('Card created successfully:', response.data);
                // Update the row with the new ID silently
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, 'id', response.data.id);
                  hotInstance.setDataAtRowProp(row, 'owner_id', response.data.owner_id);
                  hotInstance.setDataAtRowProp(row, 'created_by', response.data.created_by);
                  hotInstance.setDataAtRowProp(row, 'created_at', response.data.created_at);
                }
                // No success message - silent operation
              } catch (error) {
                console.error('Error creating card:', error);
                // Show error message
                if (error.response?.status === 409) {
                  showMessage('Thẻ với số thẻ này đã tồn tại', true);
                } else if (error.response?.status === 400) {
                  showMessage('Vui lòng nhập ít nhất một trường thông tin', true);
                } else if (error.response?.status === 403) {
                  showMessage('Bạn không có quyền tạo thẻ mới', true);
                } else {
                  showMessage('Lỗi khi tạo thẻ mới: ' + (error.response?.data?.detail || error.message), true);
                }
                // Revert the change
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, prop, oldVal);
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error in handleAfterChange:', error);
      // Only show critical errors
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
  };

  const addNewRow = () => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      // Use auto-generate utility
      const generateCVV = () => autoGenerate.cvv();
      
      const newRow = {
        id: null, // Important: null means new row
        id_bank: '',
        bank: '',
        name: '',
        so_the: '',
        date: '',
        cvv: generateCVV(), // Auto-generate CVV
        stk: '',
        sl_da_add: 0,
        phan_cho_nv: '',
        note: '',
        owner_id: null, // Will be set when saved
        created_by: null, // Will be set when saved
        created_at: null // Will be set when saved
      };
      
      const newData = [newRow, ...data]; // Thêm ở đầu mảng
      setData(newData);
      
      // Mark that a new row was added
      isNewRowAddedRef.current = true;
      lastInteractionRef.current = Date.now();
      
      // Clear the flag after 30 seconds (giving user time to fill the row)
      if (newRowTimeoutRef.current) {
        clearTimeout(newRowTimeoutRef.current);
      }
      newRowTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          isNewRowAddedRef.current = false;
          console.log('New row timeout cleared');
        }
      }, 30000); // 30 seconds
      
      // Force re-render Handsontable to show lock icons
      setTimeout(() => {
        if (!hotInstance.isDestroyed && isMountedRef.current) {
          console.log('🔄 Force rendering Handsontable after adding new row');
          hotInstance.render(); // Force complete re-render
          hotInstance.selectCell(0, 0); // Focus on first row, first editable column
        }
      }, 200); // Give time for data to be set
      
      // No success message for adding new row - silent operation
    }
  };

  const deleteSelectedRows = async (selectedRows = null) => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Use provided selectedRows or get current selection
    let selected = selectedRows || hotInstance.getSelected();
    
    // Debug logging to understand selection format
    console.log('deleteSelectedRows called with:', { selectedRows, currentSelection: hotInstance.getSelected() });
    
    // Handle different selection formats
    if (selectedRows && typeof selectedRows[0] === 'object' && selectedRows[0].start) {
      // Context menu selection format: [{start: {row: 1, col: 0}, end: {row: 1, col: 9}}]
      selected = selectedRows.map(sel => [sel.start.row, sel.start.col, sel.end.row, sel.end.col]);
      console.log('Converted context menu selection to:', selected);
    } else if (selectedRows && Array.isArray(selectedRows) && typeof selectedRows[0] === 'number') {
      // Simple row selection format: [rowIndex]
      selected = selectedRows.map(row => [row, 0, row, 0]);
      console.log('Converted simple row selection to:', selected);
    }
    
    if (!selected || selected.length === 0) {
      showMessage('Vui lòng chọn hàng cần xóa', true);
      return;
    }

    // Track interaction for Remove row context menu action
    lastInteractionRef.current = Date.now();

    // No loading state - silent operation
    try {
      const rowsToDelete = [];
      selected.forEach(([startRow, , endRow]) => {
        for (let row = startRow; row <= endRow; row++) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          if (rowData && rowData.id) {
            rowsToDelete.push({ row, id: rowData.id, name: rowData.name || rowData.so_the });
          }
        }
      });

      // Delete from backend
      let deletedCount = 0;
      for (const { id, name } of rowsToDelete) {
        try {
          await api.delete(`/cards/${id}`);
          deletedCount++;
          // No success message for individual deletions - silent operation
        } catch (error) {
          console.error('Error deleting card:', error);
          showMessage(`Lỗi khi xóa thẻ ${name}: ${error.response?.data?.detail || error.message}`, true);
        }
      }

      if (deletedCount > 0) {
        // Refresh data after successful deletion - no loading screen
        await fetchCards(false);
      } else if (rowsToDelete.length === 0) {
        // Remove empty rows from UI even if no backend deletion
        const sortedRows = selected.map(([startRow, , endRow]) => 
          Array.from({length: endRow - startRow + 1}, (_, i) => startRow + i)
        ).flat().sort((a, b) => b - a); // Sort in descending order

        sortedRows.forEach(row => {
          hotInstance.alter('remove_row', row);
        });
        
        // No success message for removing empty rows - silent operation
      }
    } catch (error) {
      console.error('Error in deleteSelectedRows:', error);
      showMessage('Có lỗi xảy ra khi xóa dữ liệu', true);
    }
  };

  const saveAllData = async () => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Remove loading states for better UX
    try {
      const sourceData = hotInstance.getSourceData();
      const validCards = sourceData.filter(row => row.id_bank || row.bank || row.name);
      
      if (validCards.length === 0) {
        showMessage('Không có dữ liệu để lưu', true);
        return;
      }

      // Bulk update existing cards and create new ones
      let savedCount = 0;
      for (const row of validCards) {
        const cardData = {
          id_bank: row.id_bank || '',
          bank: row.bank || '',
          name: row.name || '',
          so_the: row.so_the || '',
          date: row.date || '',
          cvv: row.cvv || '',
          stk: row.stk || '',
          sl_da_add: parseInt(row.sl_da_add) || 0,
          phan_cho_nv: row.phan_cho_nv || '',
          note: row.note || ''
        };

        try {
          if (row.id) {
            await api.put(`/cards/${row.id}`, cardData);
          } else {
            const response = await api.post('/cards', cardData);
            row.id = response.data.id;
          }
          savedCount++;
        } catch (error) {
          console.error('Error saving card:', error);
        }
      }

      // No success message for bulk save - silent operation  
      await fetchCards(false); // Silent refresh after bulk save
    } catch (error) {
      console.error('Error in saveAllData:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#4fc3f7' }}></i>
        <p style={{ marginTop: '1rem', color: '#666' }}>Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
      <>
      {/* Handsontable Search Bar */}
      <HandsontableSearchBar 
        hotTableRef={hotTableRef}
        show={showSearch}
        onClose={closeSearch}
      />

      {/* ReadOnly Notice */}
      {readOnly && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
          <p className="text-blue-800 text-sm flex items-center gap-2">
            <i className="fas fa-eye"></i>
            <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
          </p>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div style={{ 
          background: '#ffebee', 
          color: '#c62828', 
          padding: '0.75rem', 
          borderRadius: '4px', 
          marginBottom: '1rem',
          border: '1px solid #ffcdd2'
        }}>
          <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }}></i>
          {error}
        </div>
      )}
      
      {successMessage && (
        <div style={{ 
          background: '#e8f5e8', 
          color: '#2e7d32', 
          padding: '0.75rem', 
          borderRadius: '4px', 
          marginBottom: '1rem',
          border: '1px solid #c8e6c9'
        }}>
          <i className="fas fa-check-circle" style={{ marginRight: '8px' }}></i>
          {successMessage}
        </div>
      )}

      <div className="table-container">
        <HotTable
          ref={hotTableRef}
          data={data}
          columns={columns}
          colHeaders={columns.map(col => col.title)}
          rowHeaders={true}
          width="100%"
          height="1000"
          readOnly={readOnly}
          contextMenu={readOnly ? false : createAutoGenContextMenu({
            items: {
              'row_above': {
                name: 'Thêm hàng phía trên',
                callback: function(key, selection) {
                  const hotInstance = this;
                  // Always insert at the top (index 0)
                  hotInstance.alter('insert_row_above', 0);
                  
                  // Add proper row structure with auto-generated CVV
                  setTimeout(() => {
                    const newRow = 0; // Always first row
                    hotInstance.setDataAtRowProp(newRow, 'id', null);
                    hotInstance.setDataAtRowProp(newRow, 'id_bank', '');
                    hotInstance.setDataAtRowProp(newRow, 'bank', '');
                    hotInstance.setDataAtRowProp(newRow, 'name', '');
                    hotInstance.setDataAtRowProp(newRow, 'so_the', '');
                    hotInstance.setDataAtRowProp(newRow, 'date', '');
                    hotInstance.setDataAtRowProp(newRow, 'cvv', autoGenerate.cvv()); // Auto-generate CVV
                    hotInstance.setDataAtRowProp(newRow, 'stk', '');
                    hotInstance.setDataAtRowProp(newRow, 'sl_da_add', 0);
                    hotInstance.setDataAtRowProp(newRow, 'phan_cho_nv', '');
                    hotInstance.setDataAtRowProp(newRow, 'note', '');
                    hotInstance.setDataAtRowProp(newRow, 'owner_id', null);
                    hotInstance.setDataAtRowProp(newRow, 'created_by', null);
                    hotInstance.setDataAtRowProp(newRow, 'created_at', null);
                    
                    // Show toast notification
                    if (window.toast) {
                      // No success message for context menu row addition - silent operation
                    }
                  }, 100);
                }
              },
              'row_below': {
                name: 'Thêm hàng phía dưới'
              },
              'remove_row': {
                name: 'Xóa hàng đã chọn',
                callback: function(key, selection) {
                  // Remove loading effects for context menu actions
                  deleteSelectedRows(selection);
                }
              },
              'separator1': '---------',
              'copy': {
                name: 'Sao chép'
              },
              'cut': {
                name: 'Cắt'
              }
            }
          }, ['cvv', 'card_number'])}
          manualRowResize={true}
          manualColumnResize={true}
          manualRowMove={!readOnly}
          manualColumnMove={!readOnly}
          sortIndicator={true}
          columnSorting={true}
          filters={true}
          dropdownMenu={!readOnly}
          hiddenColumns={true}
          afterChange={handleAfterChange}
          stretchH="all"
          licenseKey="non-commercial-and-evaluation"
          className="custom-handsontable"
        />
      </div>

      {/* Tag Employee Modal */}
      <TagEmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectEmployee={handleSelectEmployee}
        currentEmployee={currentEmployee}
      />

      {/* 2FA Verification Modal */}
      <TwoFAVerificationModal
        isOpen={twoFAModalOpen}
        onClose={() => {
          setTwoFAModalOpen(false);
          setTwoFAModalData(null);
        }}
        onVerifySuccess={handleTwoFASuccess}
        onFieldUpdate={handleFieldUpdate}
        userData={twoFAModalData?.rowData}
        fieldType={twoFAModalData?.fieldType}
        fieldValue={twoFAModalData?.fieldValue}
      />

      {/* Detail View Modal */}
      <DetailViewModal
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setDetailModalData(null);
        }}
        userData={detailModalData}
        dataType="card"
        title="Chi tiết thông tin thẻ"
      />
    </>
  );
};

export default CardManagement;