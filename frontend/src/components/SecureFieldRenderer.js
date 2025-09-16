import React from 'react';

/**
 * Custom renderer for secure fields (CVV, Password) in Handsontable
 * Shows masked value with eye icon for 2FA verification
 */
export const createSecureFieldRenderer = (
  fieldType, // 'CVV' or 'Password'
  onEyeClick, // Callback when eye icon is clicked
  revealedFields = {}, // Object tracking which fields are revealed
  options = {},
  readOnly = false // New parameter to check if user is in read-only mode
) => {
  return function secureFieldRenderer(instance, td, row, col, prop, value, cellProperties) {
    const {
      maskChar = '•',
      minMaskLength = 3,
      maxMaskLength = 8,
      eyeIconColor = '#4f46e5',
      eyeIconHoverColor = '#3730a3'
    } = options;

    // Generate unique field ID for tracking revealed state
    const fieldId = `${row}-${col}-${prop}`;
    const isRevealed = revealedFields[fieldId] === true;
    
    console.log('🔍 SecureFieldRenderer called:', {
      fieldType,
      fieldId,
      isRevealed,
      revealedFields,
      value: value ? '[EXISTS]' : '[EMPTY]',
      row,
      col,
      prop
    });
    
    // Get row data 
    const rowData = instance.getSourceDataAtRow(row);
    
    // Check 2FA status of CURRENT USER (not the data row)
    // This will be passed from the parent component which gets current user info
    let userHas2FA = false;
    
    // Check if current user 2FA info is available via global window
    if (window.currentUser2FA) {
      userHas2FA = window.currentUser2FA.enabled === true;
      console.log('🔐 Current user 2FA status from window:', {
        enabled: window.currentUser2FA.enabled,
        userHas2FA
      });
    } else {
      // No 2FA info available - assume false to show proper error message
      userHas2FA = false;
      console.log('🔐 No 2FA info available in window.currentUser2FA, defaulting to false');
    }
    
    // Only log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 SecureFieldRenderer debug:', {
        fieldType,
        row,
        col,
        fieldId,
        userHas2FA
      });
    }
    
    // Clear cell content first
    td.innerHTML = '';
    
    // Set optimized styles in one go
    Object.assign(td.style, {
      position: 'relative',
      padding: '8px',
      textAlign: 'center',
      cursor: 'default' // Only lock icon should be clickable
    });
    
    if (value && value.toString().trim()) {
      const actualValue = value.toString();
      
      // Create container div - centered for icon only
      const container = document.createElement('div');
      container.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        position: relative;
      `;
      
      // Add click handler to entire cell for single-click modal
      const cellClickHandler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('🔍 Cell clicked!', {
          fieldId,
          fieldType,
          fieldValue: actualValue,
          rowData,
          row,
          col,
          prop,
          userHas2FA,
          readOnly,
          windowCurrentUser2FA: window.currentUser2FA
        });
        
        // Check if user is in read-only mode first
        if (readOnly) {
          // User is in read-only mode - show appropriate message
          if (window.toast) {
            window.toast({
              title: "Chế độ chỉ xem",
              description: "Bạn chỉ có quyền xem dữ liệu, không thể truy cập thông tin nhạy cảm.",
              variant: "destructive",
            });
          } else if (window.showToast) {
            window.showToast({
              title: "Chế độ chỉ xem",
              description: "Bạn chỉ có quyền xem dữ liệu, không thể truy cập thông tin nhạy cảm.",
              variant: "destructive",
            });
          } else {
            alert('Bạn chỉ có quyền xem dữ liệu, không thể truy cập thông tin nhạy cảm.');
          }
          return;
        }
        
        if (userHas2FA) {
          // User has 2FA - proceed with 2FA verification
          onEyeClick({
            fieldId,
            fieldType,
            fieldValue: actualValue,
            rowData,
            row,
            col,
            prop
          });
        } else {
          // User does not have 2FA - show toast notification
          if (window.toast) {
            window.toast({
              title: "Cần kích hoạt 2FA",
              description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
              variant: "destructive",
            });
          } else if (window.showToast) {
            window.showToast({
              title: "Cần kích hoạt 2FA",
              description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
              variant: "destructive",
            });
          } else {
            // Fallback to alert if toast is not available
            alert('Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.');
          }
        }
      };
      
      // Show ONLY lock icon - no eye icon, no text, no masks, nothing else
      const lockIcon = document.createElement('i');
      lockIcon.className = 'fas fa-lock secure-lock-icon';
      
      // Set different styles based on read-only mode
      if (readOnly) {
        // Read-only mode: disabled appearance
        lockIcon.style.cssText = `
          color: #d1d5db;
          cursor: not-allowed;
          font-size: 16px;
          padding: 6px;
          border-radius: 4px;
          transition: all 0.2s ease;
          z-index: 10;
          user-select: none;
          opacity: 0.5;
        `;
        lockIcon.title = 'Chế độ chỉ xem - Không thể truy cập dữ liệu nhạy cảm';
      } else {
        // Full access mode: clickable appearance
        lockIcon.style.cssText = `
          color: ${eyeIconColor};
          cursor: pointer;
          font-size: 16px;
          padding: 6px;
          border-radius: 4px;
          transition: all 0.2s ease;
          z-index: 10;
          user-select: none;
        `;
      }
      
      // Add hover effects - only if not read-only
      if (!readOnly) {
        lockIcon.addEventListener('mouseenter', () => {
          lockIcon.style.color = eyeIconHoverColor;
          lockIcon.style.backgroundColor = '#f3f4f6';
          if (userHas2FA) {
            lockIcon.title = `Click để xem và chỉnh sửa ${fieldType === 'CVV' ? 'mã CVV' : 'mật khẩu'} (cần 2FA)`;
          } else {
            lockIcon.title = 'Tài khoản của bạn chưa kích hoạt 2FA';
          }
        });
        
        lockIcon.addEventListener('mouseleave', () => {
          lockIcon.style.color = eyeIconColor; // Always same blue color
          lockIcon.style.backgroundColor = 'transparent';
        });
      }
      
      // Add debouncing to prevent multiple rapid clicks
      let isProcessing = false;
      
      // Handle click event with debouncing - only if not read-only
      if (!readOnly) {
        lockIcon.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          
          // Prevent multiple rapid clicks
          if (isProcessing) {
            console.log('⏳ Click ignored - already processing');
            return;
          }
          
          isProcessing = true;
          
          // Add visual feedback
          lockIcon.style.opacity = '0.6';
          
          // Only log in development
          if (process.env.NODE_ENV === 'development') {
            console.log('🔍 Lock icon clicked!', {
              fieldId,
              fieldType,
              row,
              col,
              userHas2FA,
              readOnly,
              windowCurrentUser2FA: window.currentUser2FA
            });
          }
          
          try {
            console.log('🔐 About to check 2FA status:', {
              userHas2FA,
              windowCurrentUser2FA: window.currentUser2FA,
              fieldType
            });
            
            if (userHas2FA) {
              console.log('🔓 User HAS 2FA - triggering modal');
              // Trigger 2FA verification
              onEyeClick({
                fieldId,
                fieldType,
                fieldValue: actualValue,
                rowData,
                row,
                col,
                prop
              });
            } else {
              console.log('❌ User does NOT have 2FA - showing error message only');
              // Show toast notification using the toast system
              if (window.toast) {
                window.toast({
                  title: "Cần kích hoạt 2FA",
                  description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
                  variant: "destructive",
                });
              } else if (window.showToast) {
                window.showToast({
                  title: "Cần kích hoạt 2FA",
                  description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
                  variant: "destructive",
                });
              } else {
                // Fallback to alert if toast is not available
                alert('Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.');
              }
              // IMPORTANT: Return early to prevent any modal from opening
              return;
            }
          } catch (error) {
            console.error('❌ Error handling lock icon click:', error);
          } finally {
            // Reset processing state and visual feedback after delay
            setTimeout(() => {
              isProcessing = false;
              lockIcon.style.opacity = '1';
            }, 300);
          }
        });
      } else {
        // In read-only mode, add click handler to show read-only message
        lockIcon.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          
          if (window.toast) {
            window.toast({
              title: "Chế độ chỉ xem",
              description: "Bạn chỉ có quyền xem dữ liệu, không thể truy cập thông tin nhạy cảm.",
              variant: "destructive",
            });
          } else if (window.showToast) {
            window.showToast({
              title: "Chế độ chỉ xem",
              description: "Bạn chỉ có quyền xem dữ liệu, không thể truy cập thông tin nhạy cảm.",
              variant: "destructive",
            });
          } else {
            alert('Bạn chỉ có quyền xem dữ liệu, không thể truy cập thông tin nhạy cảm.');
          }
        });
      }
      
      container.appendChild(lockIcon);
      td.appendChild(container);
    } else {
      // Empty cell - still show icon but disabled
      const container = document.createElement('div');
      container.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        position: relative;
      `;
      
      const emptyIcon = document.createElement('i');
      emptyIcon.className = 'fas fa-plus-circle';
      emptyIcon.style.cssText = `
        color: #d1d5db;
        cursor: pointer;
        font-size: 14px;
        padding: 6px;
        border-radius: 4px;
        transition: all 0.2s ease;
      `;
      
      emptyIcon.addEventListener('mouseenter', () => {
        emptyIcon.style.color = '#9ca3af';
        emptyIcon.title = `Click để thêm ${fieldType === 'CVV' ? 'mã CVV' : 'mật khẩu'}`;
      });
      
      emptyIcon.addEventListener('mouseleave', () => {
        emptyIcon.style.color = '#d1d5db';
      });
      
      container.appendChild(emptyIcon);
      td.appendChild(container);
    }
    
    return td;
  };
};

/**
 * Hook to manage revealed fields state
 */
export const useSecureFieldState = () => {
  const [revealedFields, setRevealedFields] = React.useState({});
  
  const revealField = (fieldId, duration = 10000) => {
    console.log('🔓 Revealing field:', fieldId, 'for', duration, 'ms');
    
    setRevealedFields(prev => {
      const newState = {
        ...prev,
        [fieldId]: true
      };
      console.log('🔓 Updated revealedFields state:', newState);
      return newState;
    });
    
    // Auto-hide after duration
    setTimeout(() => {
      console.log('⏰ Auto-hiding field after timeout:', fieldId);
      setRevealedFields(prev => {
        const newState = { ...prev };
        delete newState[fieldId];
        console.log('🔒 Updated revealedFields state (hidden):', newState);
        return newState;
      });
    }, duration);
  };
  
  const hideField = (fieldId) => {
    console.log('🔒 Manually hiding field:', fieldId);
    setRevealedFields(prev => {
      const newState = { ...prev };
      delete newState[fieldId];
      return newState;
    });
  };
  
  const clearAllRevealed = () => {
    console.log('🔒 Clearing all revealed fields');
    setRevealedFields({});
  };
  
  return {
    revealedFields,
    revealField,
    hideField,
    clearAllRevealed
  };
};

export default {
  createSecureFieldRenderer,
  useSecureFieldState
};