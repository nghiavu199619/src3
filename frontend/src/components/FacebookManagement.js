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
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';
import { useToast } from '../hooks/use-toast';
import { autoGenerate } from '../utils/autoGenerate';

// Register Handsontable's modules
registerAllModules();

const FacebookManagement = ({ readOnly = false }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);  // Keep initial loading only
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRowIndex, setSelectedRowIndex] = useState(null);
  const [currentEmployee, setCurrentEmployee] = useState('');
  const hotTableRef = useRef(null);
  
  // Search functionality
  const { showSearch, closeSearch } = useHandsontableSearch(hotTableRef);
  
  // 2FA Modal states
  const [twoFAModalOpen, setTwoFAModalOpen] = useState(false);
  const [twoFAModalData, setTwoFAModalData] = useState(null);
  const { revealedFields, revealField } = useSecureFieldState();
  
  // Detail View Modal states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailModalData, setDetailModalData] = useState(null);
  
  const { toast } = useToast();
  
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
    console.log('🔐 handleSecureFieldClick called in FacebookManagement:', fieldData);
    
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
    
    // No success toast for 2FA verification - only show value in modal
    // User gets the value they need without extra notifications
  };

  // Handle field update after 2FA verification  
  const handleFieldUpdate = async (newValue, fieldType) => {
    console.log('💾 Field update requested:', { newValue, fieldType, twoFAModalData });
    
    if (!twoFAModalData || !twoFAModalData.rowData) {
      throw new Error('Không tìm thấy thông tin tài khoản để cập nhật');
    }

    const rowData = twoFAModalData.rowData;
    let fieldProp = '';
    
    // Determine field property based on fieldType and which password field was clicked
    if (fieldType === 'Password' && twoFAModalData.prop) {
      fieldProp = twoFAModalData.prop; // Use exact prop name (password, pass_mail, pass_mail_khoi_phuc)
    } else {
      fieldProp = 'password'; // Default to main password
    }
    
    // Prepare updated account data
    const accountData = {
      ten_noi_bo: rowData.ten_noi_bo || '',
      id_via: rowData.id_via || '',
      password: fieldProp === 'password' ? newValue : (rowData.password || ''),
      two_fa: rowData.two_fa || '',
      mail: rowData.mail || '',
      pass_mail: fieldProp === 'pass_mail' ? newValue : (rowData.pass_mail || ''),
      mail_khoi_phuc: rowData.mail_khoi_phuc || '',
      pass_mail_khoi_phuc: fieldProp === 'pass_mail_khoi_phuc' ? newValue : (rowData.pass_mail_khoi_phuc || ''),
      phan_cho_nhan_vien: rowData.phan_cho_nhan_vien || '',
      ghi_chu_noi_bo: rowData.ghi_chu_noi_bo || ''
    };

    // Update via API
    await api.put(`/facebook-accounts/${rowData.id}`, accountData);
    
    // Update Handsontable data
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      hotInstance.setDataAtRowProp(twoFAModalData.row, fieldProp, newValue);
    }
    
    // Show success message - removed per user request
    const fieldDisplayName = fieldProp === 'password' ? 'mật khẩu chính' : 
                           fieldProp === 'pass_mail' ? 'mật khẩu email' : 'mật khẩu email khôi phục';
    // Removed success toast - user doesn't want success notifications for field updates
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

  const columns = [
    { data: 'ten_noi_bo', title: 'Tên nội bộ', width: 150 },
    { data: 'id_via', title: 'ID VIA', width: 120 },
    { 
      data: 'password', 
      title: 'Pass', 
      width: 120,
      renderer: createMaskedFieldRenderer('Password', handleSecureFieldClick, {
        maskChar: '*',
        minMaskLength: 6,
        maxMaskLength: 12
      }),
      editor: 'text',
      readOnly: readOnly
    },
    { 
      data: 'two_fa', 
      title: '2FA', 
      width: 100,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = text;
          td.title = text; // Tooltip để xem full text
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'mail', 
      title: 'Mail', 
      width: 180,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = text;
          td.title = text; // Tooltip để xem full text
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'pass_mail', 
      title: 'Pass Mail', 
      width: 120,
      renderer: createMaskedFieldRenderer('Mail Password', handleSecureFieldClick, {
        maskChar: '*',
        minMaskLength: 6,
        maxMaskLength: 10
      }),
      editor: 'text',
      readOnly: readOnly
    },
    { 
      data: 'mail_khoi_phuc', 
      title: 'Mail khôi phục', 
      width: 180,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = text;
          td.title = text; // Tooltip để xem full text
        } else {
          td.innerHTML = '';
          td.title = '';
        }
        return td;
      }
    },
    { 
      data: 'pass_mail_khoi_phuc', 
      title: 'Pass Mail khôi phục', 
      width: 150,
      renderer: createMaskedFieldRenderer('Backup Mail Password', handleSecureFieldClick, {
        maskChar: '*',
        minMaskLength: 6,
        maxMaskLength: 10
      }),
      editor: 'text',
      readOnly: readOnly
    },
    { 
      data: 'phan_cho_nhan_vien', 
      title: 'Phân cho NV', 
      width: 180, // Tăng width để hiển thị nhiều tên
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        let displayText, textColor;
        
        if (value && value.trim()) {
          // Check if multiple names (contains comma)
          const names = value.split(',').map(name => name.trim()).filter(name => name);
          if (names.length > 1) {
            displayText = `Gắn tag: ${names.join(', ')}`;
          } else {
            displayText = `Gắn tag: ${value}`;
          }
          textColor = '#1565c0'; // Xanh dương đậm hơn
        } else {
          displayText = 'Gắn tag';
          textColor = '#2c5aa0'; // Xanh dương bình thường
        }
        
        td.innerHTML = `
          <span class="tag-employee-btn" data-row="${row}" style="
            color: ${textColor};
            cursor: pointer;
            font-size: 13px;
            width: 100%;
            display: block;
            text-align: left;
            text-decoration: underline;
            padding: 0;
            margin: 0;
            font-weight: ${value && value.trim() ? '600' : '400'};
          " title="${value ? `Đã gắn tag: ${value}` : 'Click để gắn tag nhân viên'}">
            ${displayText}
          </span>
        `;
        
        // Add click event listener
        const span = td.querySelector('.tag-employee-btn');
        if (span && !readOnly) {
          span.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const rowIndex = parseInt(e.target.dataset.row);
            handleOpenTagModal(rowIndex);
          });
        }
        
        // Disable in readOnly mode
        if (readOnly && span) {
          span.style.cursor = 'not-allowed';
          span.style.opacity = '0.5';
          span.style.textDecoration = 'none';
        }
        
        return td;
      }
    },
    { 
      data: 'ghi_chu_noi_bo', 
      title: 'Ghi chú nội bộ', 
      width: 200,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          const text = value.toString();
          td.innerHTML = text;
          td.title = text; // Tooltip để xem full text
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

      // Check recent interaction (extended grace period for data operations)
      const timeSinceLastInteraction = Date.now() - lastInteractionRef.current;
      if (timeSinceLastInteraction < 5000) { // 5 seconds grace period to prevent interference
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
    console.log('🔄 Force refreshing Facebook data...');
    await refreshFacebookAccountsSilently();
    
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

  useEffect(() => {
    fetchFacebookAccounts();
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
      setCurrentEmployee(rowData.phan_cho_nhan_vien || '');
      setIsModalOpen(true);
    }
  };

  const handleSelectEmployee = async (employeeName) => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed && selectedRowIndex !== null) {
      const rowData = hotInstance.getSourceDataAtRow(selectedRowIndex);
      
      // Update the cell value
      hotInstance.setDataAtRowProp(selectedRowIndex, 'phan_cho_nhan_vien', employeeName);
      
      // Update backend
      if (rowData.id) {
        try {
          const accountData = {
            ten_noi_bo: rowData.ten_noi_bo || '',
            id_via: rowData.id_via || '',
            password: rowData.password || '',
            two_fa: rowData.two_fa || '',
            mail: rowData.mail || '',
            pass_mail: rowData.pass_mail || '',
            mail_khoi_phuc: rowData.mail_khoi_phuc || '',
            pass_mail_khoi_phuc: rowData.pass_mail_khoi_phuc || '',
            phan_cho_nhan_vien: employeeName,
            ghi_chu_noi_bo: rowData.ghi_chu_noi_bo || ''
          };
          
          await api.put(`/facebook-accounts/${rowData.id}`, accountData);
          // Removed success toast - user doesn't want success notifications for tag updates
        } catch (error) {
          console.error('Error updating facebook account:', error);
          toast({
            title: "Lỗi", 
            description: 'Có lỗi khi cập nhật tag nhân viên',
            variant: "destructive"
          });
        }
      }
    }
    setIsModalOpen(false);
    setSelectedRowIndex(null);
  };

  const fetchFacebookAccounts = async () => {
    if (!isMountedRef.current) return;
    
    try {
      setLoading(true);  // Only show loading on initial load
      // Add cache busting parameter
      const response = await api.get(`/facebook-accounts?_=${Date.now()}`);
      if (isMountedRef.current) {
        setData(response.data);
        setError('');
        console.log('Fetched Facebook accounts:', response.data.length, 'items');
      }
    } catch (error) {
      console.error('Error fetching facebook accounts:', error);
      if (isMountedRef.current) {
        showMessage('Lỗi khi tải dữ liệu Facebook', true);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  // Silent refresh without loading screen for CRUD operations
  const refreshFacebookAccountsSilently = async () => {
    if (!isMountedRef.current) return;
    
    try {
      // No loading state - silent refresh
      const response = await api.get(`/facebook-accounts?_=${Date.now()}`);
      if (isMountedRef.current) {
        setData(response.data);
        setError('');
        console.log('Silently refreshed Facebook accounts:', response.data.length, 'items');
      }
    } catch (error) {
      console.error('Error silently refreshing facebook accounts:', error);
      if (isMountedRef.current) {
        showMessage('Lỗi khi tải dữ liệu Facebook', true);
      }
    }
  };

  const [processedChanges, setProcessedChanges] = useState(new Set());
  const saveTimeoutRef = useRef(null);

  const handleAfterChange = async (changes, source) => {
    if (readOnly || source === 'loadData' || !changes || !isMountedRef.current) return;

    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Track interaction
    lastInteractionRef.current = Date.now();

    // Create unique key for this batch of changes
    const changeKey = changes.map(([row, prop, oldVal, newVal]) => `${row}-${prop}-${newVal}`).join('|');
    
    // Skip if we've already processed this exact change
    if (processedChanges.has(changeKey)) {
      console.log('Skipping duplicate change:', changeKey);
      return;
    }
    
    // Mark as processed
    setProcessedChanges(prev => new Set([...prev, changeKey]));
    
    // Clear processed changes after 5 seconds
    setTimeout(() => {
      setProcessedChanges(prev => {
        const newSet = new Set(prev);
        newSet.delete(changeKey);
        return newSet;
      });
    }, 5000);

    // Debounce saves - wait for multiple changes to complete
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        // Group changes by row
        const changesByRow = {};
        for (let i = 0; i < changes.length; i++) {
          const [row, prop, oldVal, newVal] = changes[i];
          if (oldVal !== newVal) {
            if (!changesByRow[row]) changesByRow[row] = [];
            changesByRow[row].push([row, prop, oldVal, newVal]);
          }
        }

        // Process each row only once
        for (const [row, rowChanges] of Object.entries(changesByRow)) {
          const rowData = hotInstance.getSourceDataAtRow(parseInt(row));
          
          // Only proceed if there's meaningful data
          const hasData = rowData.ten_noi_bo || rowData.id_via || rowData.mail || rowData.password;
          if (!hasData) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API
          const accountData = {
            ten_noi_bo: rowData.ten_noi_bo || '',
            id_via: rowData.id_via || '',
            password: rowData.password || '',
            two_fa: rowData.two_fa || '',
            mail: rowData.mail || '',
            pass_mail: rowData.pass_mail || '',
            mail_khoi_phuc: rowData.mail_khoi_phuc || '',
            pass_mail_khoi_phuc: rowData.pass_mail_khoi_phuc || '',
            phan_cho_nhan_vien: rowData.phan_cho_nhan_vien || '',
            ghi_chu_noi_bo: rowData.ghi_chu_noi_bo || ''
          };
          
          if (rowData.id && rowData.id !== null && rowData.id !== '') {
            // Update existing account - silent (no success notification)
            try {
              await api.put(`/facebook-accounts/${rowData.id}`, accountData);
              // Removed success toast - user doesn't want success notifications for updates
            } catch (error) {
              console.error('Error updating facebook account:', error);
              // Only show error, no success message
              if (error.response?.status === 409) {
                showMessage('Tài khoản với ID VIA này đã tồn tại', true);
              } else if (error.response?.status === 400) {
                showMessage('Vui lòng nhập đầy đủ thông tin bắt buộc', true);
              }
            }
          } else {
            // Create new account if we have any meaningful data - silent
            const hasRequiredData = accountData.ten_noi_bo || accountData.id_via || accountData.mail || accountData.password;
            if (hasRequiredData) {
              try {
                const response = await api.post(`/facebook-accounts`, accountData);
                // Update the row with the new ID silently
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(parseInt(row), 'id', response.data.id);
                }
                // Removed success toast - user doesn't want success notifications for new accounts
              } catch (error) {
                console.error('Error creating facebook account:', error);
                // Only show error, no success message
                if (error.response?.status === 409) {
                  showMessage('Tài khoản với ID VIA này đã tồn tại', true);
                } else if (error.response?.status === 400) {
                  showMessage('Vui lòng nhập ít nhất một trường thông tin', true);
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
    }, 500); // 500ms debounce
  };

  const addNewRow = () => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      const newRow = {
        id: null, // Important: null means new row
        ten_noi_bo: '', // User tự nhập
        id_via: '', // User tự nhập  
        password: autoGenerate.password(), // AUTO-GENERATE
        two_fa: '', // User tự nhập
        mail: '', // User tự nhập
        pass_mail: autoGenerate.password(), // AUTO-GENERATE
        mail_khoi_phuc: '', // User tự nhập
        pass_mail_khoi_phuc: autoGenerate.password(), // AUTO-GENERATE
        phan_cho_nhan_vien: '', // User tự nhập
        ghi_chu_noi_bo: '' // User tự nhập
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
      
      // Focus on the new row (now at index 0)
      setTimeout(() => {
        if (!hotInstance.isDestroyed && isMountedRef.current) {
          hotInstance.selectCell(0, 0); // Focus hàng đầu tiên
        }
      }, 100);
      
      // Removed showMessage - user doesn't want any success notifications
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

    // Remove loading state for delete operations - user doesn't want loading screens for CRUD
    try {
      const rowsToDelete = [];
      selected.forEach(([startRow, , endRow]) => {
        for (let row = startRow; row <= endRow; row++) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          if (rowData && rowData.id) {
            rowsToDelete.push({ row, id: rowData.id, name: rowData.ten_noi_bo || rowData.id_via });
          }
        }
      });

      // Delete from backend
      let deletedCount = 0;
      for (const { id, name } of rowsToDelete) {
        try {
          await api.delete(`/facebook-accounts/${id}`);
          deletedCount++;
          // Removed success toast - user doesn't want success notifications for deletes
        } catch (error) {
          console.error('Error deleting facebook account:', error);
          toast({
            title: "Lỗi",
            description: `Lỗi khi xóa tài khoản ${name}: ${error.response?.data?.detail || error.message}`,
            variant: "destructive"
          });
        }
      }

      if (deletedCount > 0) {
        // Refresh data after successful deletion - silently without loading screen
        await refreshFacebookAccountsSilently();
      } else if (rowsToDelete.length === 0) {
        // Remove empty rows from UI even if no backend deletion
        const sortedRows = selected.map(([startRow, , endRow]) => 
          Array.from({length: endRow - startRow + 1}, (_, i) => startRow + i)
        ).flat().sort((a, b) => b - a); // Sort in descending order

        sortedRows.forEach(row => {
          hotInstance.alter('remove_row', row);
        });
        
        // Removed success message - user doesn't want success notifications for empty row deletion
      }
    } catch (error) {
      console.error('Error in deleteSelectedRows:', error);
      showMessage('Có lỗi xảy ra khi xóa dữ liệu', true);
    }
    // Removed setSaving(false) - no loading states for CRUD operations
  };

  const saveAllData = async () => {
    if (!isMountedRef.current) return;
    
    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Remove loading state for save operations - user doesn't want loading screens for CRUD
    try {
      const sourceData = hotInstance.getSourceData();
      const validAccounts = sourceData.filter(row => row.ten_noi_bo || row.id_via || row.mail);
      
      if (validAccounts.length === 0) {
        showMessage('Không có dữ liệu để lưu', true);
        return;
      }

      // Bulk update existing accounts and create new ones
      let savedCount = 0;
      for (const row of validAccounts) {
        const accountData = {
          ten_noi_bo: row.ten_noi_bo || '',
          id_via: row.id_via || '',
          password: row.password || '',
          two_fa: row.two_fa || '',
          mail: row.mail || '',
          pass_mail: row.pass_mail || '',
          mail_khoi_phuc: row.mail_khoi_phuc || '',
          pass_mail_khoi_phuc: row.pass_mail_khoi_phuc || '',
          phan_cho_nhan_vien: row.phan_cho_nhan_vien || '',
          ghi_chu_noi_bo: row.ghi_chu_noi_bo || ''
        };

        try {
          if (row.id) {
            await api.put(`/facebook-accounts/${row.id}`, accountData);
          } else {
            const response = await api.post(`/facebook-accounts`, accountData);
            row.id = response.data.id;
          }
          savedCount++;
        } catch (error) {
          console.error('Error saving facebook account:', error);
        }
      }

      // Removed success message for bulk save - user doesn't want success notifications
      await refreshFacebookAccountsSilently();
    } catch (error) {
      console.error('Error in saveAllData:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
    // Removed setSaving(false) - no loading states for CRUD operations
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
      {/* ReadOnly Notice */}
      {readOnly && (
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3"><p class="text-blue-800 text-sm flex items-center gap-2"><i class="fas fa-eye"></i><strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.</p></div>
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
          contextMenu={readOnly ? false : {
            items: {
              'row_above': {
                name: 'Thêm hàng phía trên',
                callback: function(key, selection) {
                  const hotInstance = this;
                  
                  // Prevent multiple executions
                  if (isNewRowAddedRef.current) {
                    console.log('Blocking duplicate row addition');
                    return;
                  }
                  
                  // Track interaction immediately
                  lastInteractionRef.current = Date.now();
                  isNewRowAddedRef.current = true;
                  
                  // Insert row at the top (index 0)
                  hotInstance.alter('insert_row_above', 0);
                  
                  setTimeout(() => {
                    const newRow = 0; // Always first row
                    hotInstance.setDataAtRowProp(newRow, 'id', null);
                    hotInstance.setDataAtRowProp(newRow, 'ten_noi_bo', ''); // User tự nhập
                    hotInstance.setDataAtRowProp(newRow, 'id_via', ''); // User tự nhập
                    hotInstance.setDataAtRowProp(newRow, 'password', autoGenerate.password()); // AUTO-GENERATE
                    hotInstance.setDataAtRowProp(newRow, 'two_fa', ''); // User tự nhập
                    hotInstance.setDataAtRowProp(newRow, 'mail', ''); // User tự nhập
                    hotInstance.setDataAtRowProp(newRow, 'pass_mail', autoGenerate.password()); // AUTO-GENERATE
                    hotInstance.setDataAtRowProp(newRow, 'mail_khoi_phuc', ''); // User tự nhập
                    hotInstance.setDataAtRowProp(newRow, 'pass_mail_khoi_phuc', autoGenerate.password()); // AUTO-GENERATE
                    hotInstance.setDataAtRowProp(newRow, 'phan_cho_nhan_vien', ''); // User tự nhập
                    hotInstance.setDataAtRowProp(newRow, 'ghi_chu_noi_bo', ''); // User tự nhập
                    
                    // Clear flag after successful addition
                    setTimeout(() => {
                      isNewRowAddedRef.current = false;
                    }, 5000); // 5 seconds cooldown
                    
                    // Removed toast notification - user doesn't want success notifications
                  }, 100);
                }
              },
              'row_below': {
                name: 'Thêm hàng phía dưới'
              },
              'remove_row': {
                name: 'Xóa hàng đã chọn',
                callback: function(key, selection) {
                  // Auto-save delete without confirmation for context menu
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
          }}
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
        dataType="facebook"
        title="Chi tiết thông tin Facebook"
      />

      {/* Search Bar */}
      <HandsontableSearchBar 
        hotTableRef={hotTableRef}
        show={showSearch}
        onClose={closeSearch}
      />
    </>
  );
};

export default FacebookManagement;