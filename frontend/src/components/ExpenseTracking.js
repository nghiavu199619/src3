import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import { registerAllModules } from 'handsontable/registry';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import { autoGenerate, createAutoGenContextMenu } from '../utils/autoGenerate';
import AdAccountSelectionModal from './AdAccountSelectionModal';
import CustomerSelectionModal from './CustomerSelectionModal';
import AccountAssignmentModal from './AccountAssignmentModal';
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';

// Register Handsontable's modules
registerAllModules();

const ExpenseTracking = ({ readOnly = false }) => {
  const [expenseData, setExpenseData] = useState([]);
  const [accountStatuses, setAccountStatuses] = useState([]);
  const [advertisingAccounts, setAdvertisingAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  // Bỏ state saving vì không cần loading trong CRUD
  const [isAdAccountModalOpen, setIsAdAccountModalOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isAccountAssignmentModalOpen, setIsAccountAssignmentModalOpen] = useState(false);
  const [selectedCustomerForAssignment, setSelectedCustomerForAssignment] = useState(null);
  const { toast } = useToast();
  
  // Date filters
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Handsontable ref
  const expenseTableRef = useRef(null);
  
  // Search functionality
  const { showSearch, closeSearch } = useHandsontableSearch(expenseTableRef, true);

  // Custom validator for numeric fields
  const numericValidator = (value, callback) => {
    // Allow empty values
    if (value === null || value === undefined || value === '') {
      callback(true);
      return;
    }
    
    // Convert to string for validation
    const strValue = String(value).trim();
    
    // Allow empty string
    if (strValue === '') {
      callback(true);
      return;
    }
    
    // Check if it's a valid number (including negative numbers and decimals)
    const numericRegex = /^-?\d*\.?\d+$/;
    const isValidNumber = numericRegex.test(strValue) && !isNaN(parseFloat(strValue)) && isFinite(strValue);
    
    if (!isValidNumber) {
      // Show error message via toast
      if (window.showToast) {
        window.showToast({
          title: "Lỗi định dạng",
          description: `Giá trị "${strValue}" không phải là số hợp lệ. Vui lòng chỉ nhập số (ví dụ: 100, 1500.5, -200)`,
          variant: "destructive",
        });
      }
      callback(false);
      return;
    }
    
    // Additional validation: check for reasonable range
    const numValue = parseFloat(strValue);
    if (numValue < -999999999 || numValue > 999999999) {
      if (window.showToast) {
        window.showToast({
          title: "Lỗi phạm vi",
          description: "Số quá lớn hoặc quá nhỏ. Vui lòng nhập số trong khoảng -999,999,999 đến 999,999,999",
          variant: "destructive",
        });
      }
      callback(false);
      return;
    }
    
    callback(true);
  };

  // Enhanced numeric renderer with error states
  const createNumericRenderer = (colorClass = 'text-gray-800') => {
    return (instance, td, row, col, prop, value, cellProperties) => {
      const displayValue = value || 0;
      const numValue = parseFloat(displayValue);
      
      // Check if cell has validation errors
      const hasError = cellProperties.valid === false;
      
      if (hasError) {
        // Render error state
        td.innerHTML = `<span class="text-red-600 font-mono bg-red-50 px-1 rounded border border-red-200">${displayValue}</span>`;
        td.style.backgroundColor = '#fef2f2';
        td.style.borderColor = '#f87171';
      } else {
        // Render normal state
        const formattedValue = isNaN(numValue) ? '0' : numValue.toLocaleString();
        td.innerHTML = `<span class="${colorClass} font-mono">${formattedValue}</span>`;
        td.style.backgroundColor = '';
        td.style.borderColor = '';
      }
      
      td.style.textAlign = 'right';
      td.style.padding = '4px 8px';
      return td;
    };
  };

  // Define columns for expense tracking
  const getExpenseColumns = (readOnly, accountStatuses = [], advertisingAccounts = []) => [
    { 
      data: 'trang_thai', 
      title: 'Trạng thái', 
      width: 130,
      type: 'dropdown',
      source: accountStatuses.length > 0 ? accountStatuses : ['Đang dùng'],
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        // Default status configurations
        const statusConfig = {
          'Đang dùng': { text: 'Đang dùng', color: 'bg-green-100 text-green-800 border-green-200', icon: 'fa-check-circle' },
          'Đã Chốt': { text: 'Đã Chốt', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: 'fa-bookmark' },
          'Đã khóa': { text: 'Đã khóa', color: 'bg-red-100 text-red-800 border-red-200', icon: 'fa-lock' },
          'Chờ kích hoạt': { text: 'Chờ kích hoạt', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: 'fa-clock' },
          'Vi phạm': { text: 'Vi phạm', color: 'bg-purple-100 text-purple-800 border-purple-200', icon: 'fa-exclamation-triangle' }
        };
        
        // Use predefined config if available, otherwise create a generic one
        const config = statusConfig[value] || { 
          text: value || 'Không xác định', 
          color: 'bg-gray-100 text-gray-800 border-gray-200', 
          icon: 'fa-circle' 
        };
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}">
              ${config.text}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}">
              ${config.text}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { 
      data: 'account_name', 
      title: 'Tài khoản', 
      width: 250,
      type: 'text',
      readOnly: true, // Always readonly as requested
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const accountName = value || '';
        
        // Find corresponding advertising account to get ID
        const adAccount = advertisingAccounts.find(acc => acc.ten_tk === accountName);
        const accountId = adAccount ? adAccount.id_tkqc : '';
        
        // Format: TÊN TÀI KHOẢN | ID Tài khoản
        let displayValue = '';
        if (accountName && accountId) {
          displayValue = `${accountName} | ${accountId}`;
        } else if (accountName) {
          displayValue = accountName;
        }
        
        if (displayValue) {
          td.innerHTML = `
            <span class="account-name-cell" data-account-id="${accountId}" style="
              cursor: pointer;
              color: #1565c0;
              font-weight: 500;
              font-size: 13px;
              display: block;
              padding: 2px 4px;
              border-radius: 4px;
              transition: all 0.2s ease;
            " title="Click để copy ID: ${accountId}">
              ${displayValue}
            </span>
          `;
          
          // Add click handler for copying ID
          const accountCell = td.querySelector('.account-name-cell');
          if (accountCell) {
            accountCell.addEventListener('click', async (e) => {
              e.preventDefault();
              e.stopPropagation();
              
              if (accountId) {
                try {
                  await navigator.clipboard.writeText(accountId);
                  
                  // Show success feedback
                  const originalText = accountCell.textContent;
                  accountCell.textContent = `✓ Đã copy ID: ${accountId}`;
                  accountCell.style.backgroundColor = '#e8f5e8';
                  accountCell.style.color = '#2e7d32';
                  
                  // Revert after 2 seconds
                  setTimeout(() => {
                    accountCell.textContent = originalText;
                    accountCell.style.backgroundColor = 'transparent';
                    accountCell.style.color = '#1565c0';
                  }, 2000);
                  
                  // Show toast if available
                  if (window.showToast) {
                    window.showToast({
                      title: "Đã copy ID",
                      description: `ID tài khoản "${accountId}" đã được copy vào clipboard`,
                      variant: "default",
                    });
                  }
                } catch (err) {
                  console.error('Failed to copy ID:', err);
                  if (window.showToast) {
                    window.showToast({
                      title: "Lỗi copy",
                      description: "Không thể copy ID. Vui lòng thử lại",
                      variant: "destructive",
                    });
                  }
                }
              }
            });
            
            // Add hover effects
            accountCell.addEventListener('mouseenter', () => {
              accountCell.style.backgroundColor = '#e3f2fd';
              accountCell.style.color = '#0d47a1';
            });
            
            accountCell.addEventListener('mouseleave', () => {
              accountCell.style.backgroundColor = 'transparent';
              accountCell.style.color = '#1565c0';
            });
          }
        } else {
          td.innerHTML = `<span class="text-gray-400 text-sm">Chưa có tài khoản</span>`;
        }
        
        return td;
      }
    },
    { 
      data: 'col_111', 
      title: '111', 
      width: 100,
      type: 'text',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<span class="text-gray-800 font-mono">${displayValue}</span>`;
        td.style.textAlign = 'right';
        td.style.padding = '4px 8px';
        return td;
      }
    },
    { 
      data: 'col_222', 
      title: '222', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer()
    },
    { 
      data: 'col_333', 
      title: '333', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer()
    },
    { 
      data: 'admin_client_1', 
      title: 'Admin Client 1', 
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-blue-600')
    },
    { 
      data: 'admin_client_2', 
      title: 'Admin Client 2', 
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-blue-600')
    },
    { 
      data: 'abc_fashion', 
      title: 'Công ty TNHH ABC Fashion', 
      width: 180,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-green-600')
    },
    { 
      data: 'def_technology', 
      title: 'DEF Technology Solutions', 
      width: 180,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-purple-600')
    },
    { 
      data: 'ghi_shoes', 
      title: 'GHI Shoes Accessories', 
      width: 160,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-orange-600')
    },
    { 
      data: 'jkl_food', 
      title: 'JKL Food Beverage', 
      width: 140,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-red-600')
    },
    { 
      data: 'mno_home_decor', 
      title: 'MNO Home Decor', 
      width: 140,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-indigo-600')
    },
    { 
      data: 'xyz_beauty', 
      title: 'XYZ Beauty Co., Ltd', 
      width: 150,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-pink-600')
    },
    { 
      data: 'nam', 
      title: 'nam', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-teal-600')
    },
    { 
      data: 'nam2', 
      title: 'nam', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-teal-600')
    },
    { 
      data: 'nam3', 
      title: 'nam2', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-cyan-600')
    },
    { 
      data: 'test2', 
      title: 'test2', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0.00',
        culture: 'vi-VN'
      },
      validator: numericValidator,
      allowInvalid: false,
      readOnly: readOnly,
      renderer: createNumericRenderer('text-emerald-600')
    }
  ];

  const handleAfterChangeExpense = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = expenseTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    try {
      // Không hiển thị loading trong quá trình CRUD
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Validate numeric fields before processing
          const numericFields = ['col_222', 'col_333', 'admin_client_1', 'admin_client_2', 
                                 'abc_fashion', 'def_technology', 'ghi_shoes', 'jkl_food', 'mno_home_decor', 
                                 'xyz_beauty', 'nam', 'nam2', 'nam3', 'test2'];
          
          if (numericFields.includes(prop) && newVal !== null && newVal !== undefined && newVal !== '') {
            const numValue = parseFloat(newVal);
            if (isNaN(numValue)) {
              showMessage(`Giá trị "${newVal}" không phải là số hợp lệ. Vui lòng chỉ nhập số.`, true);
              // Revert the invalid change
              hotInstance.setDataAtRowProp(row, prop, oldVal);
              return;
            }
          }
          
          // Only proceed if there's meaningful data
          const hasData = rowData.trang_thai || Object.keys(rowData).some(key => key !== 'id' && key !== 'trang_thai' && rowData[key]);
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API with proper numeric conversion
          const expenseTrackingData = {
            trang_thai: rowData.trang_thai || 'Đang dùng',
            account_name: rowData.account_name || '',
            col_111: rowData.col_111 || '', // Keep as text
            col_222: parseFloat(rowData.col_222) || 0,
            col_333: parseFloat(rowData.col_333) || 0,
            admin_client_1: parseFloat(rowData.admin_client_1) || 0,
            admin_client_2: parseFloat(rowData.admin_client_2) || 0,
            abc_fashion: parseFloat(rowData.abc_fashion) || 0,
            def_technology: parseFloat(rowData.def_technology) || 0,
            ghi_shoes: parseFloat(rowData.ghi_shoes) || 0,
            jkl_food: parseFloat(rowData.jkl_food) || 0,
            mno_home_decor: parseFloat(rowData.mno_home_decor) || 0,
            xyz_beauty: parseFloat(rowData.xyz_beauty) || 0,
            nam: parseFloat(rowData.nam) || 0,
            nam2: parseFloat(rowData.nam2) || 0,
            nam3: parseFloat(rowData.nam3) || 0,
            test2: parseFloat(rowData.test2) || 0,
            // Add month and year to track data by period
            month: selectedMonth,
            year: selectedYear
          };
          
          if (rowData.id) {
            // Update existing expense record
            try {
              await api.put(`/expense-tracking/${rowData.id}`, expenseTrackingData);
              // Không hiển thị thông báo thành công
            } catch (error) {
              console.error('Error updating expense tracking:', error);
              showMessage('Lỗi khi cập nhật theo dõi chi phí', true);
              // Revert the change
              if (!hotInstance.isDestroyed) {
                hotInstance.setDataAtRowProp(row, prop, oldVal);
              }
            }
          } else {
            // Create new expense record if we have meaningful data
            const hasRequiredData = Object.values(expenseTrackingData).some(value => value && value !== 'Đang dùng');
            if (hasRequiredData) {
              try {
                const response = await api.post('/expense-tracking', expenseTrackingData);
                // Update the row with the new ID
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, 'id', response.data.id);
                  hotInstance.setDataAtRowProp(row, 'created_at', response.data.created_at);
                }
                // Không hiển thị thông báo thành công
              } catch (error) {
                console.error('Error creating expense tracking:', error);
                showMessage('Lỗi khi tạo bản ghi theo dõi chi phí', true);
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
      console.error('Error in handleAfterChangeExpense:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
    // Không có setSaving(false) vì đã bỏ loading state
  };

  // Handler for validation errors
  const handleAfterValidate = (isValid, value, row, prop, source) => {
    if (!isValid && source !== 'loadData') {
      const hotInstance = expenseTableRef.current?.hotInstance;
      if (hotInstance && !hotInstance.isDestroyed) {
        // Highlight the invalid cell
        setTimeout(() => {
          const cell = hotInstance.getCell(row, hotInstance.propToCol(prop));
          if (cell) {
            cell.style.backgroundColor = '#fef2f2';
            cell.style.borderColor = '#f87171';
            cell.style.animation = 'shake 0.5s ease-in-out';
          }
        }, 100);
      }
    }
  };

  // Add CSS for shake animation
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const deleteExpenseRows = async (selectedRows = null) => {
    const hotInstance = expenseTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Use provided selectedRows or get current selection
    let selected = selectedRows || hotInstance.getSelected();
    
    if (selectedRows && typeof selectedRows[0] === 'object' && selectedRows[0].start) {
      selected = selectedRows.map(sel => [sel.start.row, sel.start.col, sel.end.row, sel.end.col]);
    } else if (selectedRows && Array.isArray(selectedRows) && typeof selectedRows[0] === 'number') {
      selected = selectedRows.map(row => [row, 0, row, 0]);
    }
    
    if (!selected || selected.length === 0) {
      showMessage('Vui lòng chọn hàng cần xóa', true);
      return;
    }

    try {
      const rowsToDelete = [];
      selected.forEach(([startRow, , endRow]) => {
        for (let row = startRow; row <= endRow; row++) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          if (rowData && rowData.id) {
            rowsToDelete.push({ row, id: rowData.id, name: `Hàng ${row + 1}` });
          }
        }
      });

      // Delete from backend
      let deletedCount = 0;
      let hasErrors = false;
      for (const { id, name } of rowsToDelete) {
        try {
          await api.delete(`/expense-tracking/${id}`);
          deletedCount++;
        } catch (error) {
          console.error('Error deleting expense tracking:', error);
          showMessage(`Lỗi khi xóa ${name}: ${error.response?.data?.detail || error.message}`, true);
          hasErrors = true;
        }
      }

      if (deletedCount > 0) {
        // Không hiển thị thông báo xóa thành công
        await fetchExpenseData(false);
      } else if (rowsToDelete.length === 0) {
        // Remove empty rows from UI
        const sortedRows = selected.map(([startRow, , endRow]) => 
          Array.from({length: endRow - startRow + 1}, (_, i) => startRow + i)
        ).flat().sort((a, b) => b - a);

        sortedRows.forEach(row => {
          hotInstance.alter('remove_row', row);
        });
        
        // Không hiển thị thông báo xóa hàng trống
      }
    } catch (error) {
      console.error('Error in deleteExpenseRows:', error);
      showMessage('Có lỗi xảy ra khi xóa dữ liệu', true);
    }
  };

  const showMessage = (message, isError = false) => {
    if (toast) {
      toast({
        title: isError ? "Lỗi" : "Thành công",
        description: message,
        variant: isError ? "destructive" : "default",
      });
    }
  };

  const fetchExpenseData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      const params = {
        month: selectedMonth,
        year: selectedYear
      };
      const response = await api.get('/expense-tracking', { params });
      setExpenseData(response.data);
    } catch (error) {
      console.error('Error fetching expense tracking data:', error);
      showMessage('Không thể tải dữ liệu theo dõi chi phí', true);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [selectedMonth, selectedYear]);

  const fetchAccountStatuses = useCallback(async () => {
    try {
      const response = await api.get('/account-status');
      const statuses = response.data.filter(status => status.is_active);
      setAccountStatuses(statuses.map(status => status.name));
    } catch (error) {
      console.error('Error fetching account statuses:', error);
      // Fallback to default values if API fails
      setAccountStatuses(['Đang dùng', 'Đã Chốt', 'Đã khóa', 'Chờ kích hoạt', 'Vi phạm']);
    }
  }, []);

  const fetchAdvertisingAccounts = useCallback(async () => {
    try {
      const response = await api.get('/advertising-accounts');
      setAdvertisingAccounts(response.data || []);
    } catch (error) {
      console.error('Error fetching advertising accounts:', error);
      setAdvertisingAccounts([]);
    }
  }, []);

  // Handle ad account selection from modal
  const handleAdAccountSelection = async (selectedAdAccounts) => {
    try {
      // Không hiển thị loading trong quá trình cập nhật account selection
      
      // Get current expense data account names for comparison
      const currentAccountNames = new Set(expenseData.map(item => item.account_name).filter(Boolean));
      const selectedAccountNames = new Set(selectedAdAccounts.map(acc => acc.ten_tk));
      
      // Find accounts to add (selected but not in current data)
      const accountsToAdd = selectedAdAccounts.filter(acc => !currentAccountNames.has(acc.ten_tk));
      
      // Find accounts to remove (in current data but not selected)
      const accountsToRemove = expenseData.filter(item => 
        item.account_name && !selectedAccountNames.has(item.account_name)
      );

      // Remove accounts that are no longer selected (if they have IDs in database)
      for (const accountToRemove of accountsToRemove) {
        if (accountToRemove.id) {
          try {
            await api.delete(`/expense-tracking/${accountToRemove.id}`);
          } catch (error) {
            console.error('Error removing account:', error);
            showMessage(`Lỗi khi xóa tài khoản ${accountToRemove.account_name}`, true);
          }
        }
      }

      // Add new accounts
      const newExpenseRecords = [];
      for (const accountToAdd of accountsToAdd) {
        const newRecord = {
          trang_thai: 'Đang dùng',
          account_name: accountToAdd.ten_tk,
          col_111: '', // Keep as text
          col_222: 0,
          col_333: 0,
          admin_client_1: 0,
          admin_client_2: 0,
          abc_fashion: 0,
          def_technology: 0,
          ghi_shoes: 0,
          jkl_food: 0,
          mno_home_decor: 0,
          xyz_beauty: 0,
          nam: 0,
          nam2: 0,
          nam3: 0,
          test2: 0,
          month: selectedMonth,
          year: selectedYear
        };
        
        try {
          const response = await api.post('/expense-tracking', newRecord);
          newExpenseRecords.push(response.data);
        } catch (error) {
          console.error('Error adding account:', error);
          showMessage(`Lỗi khi thêm tài khoản ${accountToAdd.ten_tk}`, true);
        }
      }

      // Refresh data to show changes
      await fetchExpenseData(false);
      
      // Không hiển thị thông báo thành công
      
    } catch (error) {
      console.error('Error handling ad account selection:', error);
      showMessage('Có lỗi xảy ra khi cập nhật danh sách tài khoản', true);
    }
    // Không có setSaving(false) vì đã bỏ loading state
  };

  // Handle customer selection from modal
  const handleCustomerSelection = async (selectedCustomers) => {
    try {
      if (selectedCustomers.length === 0) {
        showMessage('Vui lòng chọn ít nhất một khách hàng', true);
        return;
      }
      
      if (selectedCustomers.length > 1) {
        showMessage('Vui lòng chỉ chọn một khách hàng', true);
        return;
      }
      
      // Chọn khách hàng đầu tiên và mở modal gán tài khoản
      const selectedCustomer = selectedCustomers[0];
      setSelectedCustomerForAssignment(selectedCustomer);
      setIsCustomerModalOpen(false);
      setIsAccountAssignmentModalOpen(true);
      
    } catch (error) {
      console.error('Error handling customer selection:', error);
      showMessage('Có lỗi xảy ra khi cập nhật danh sách khách hàng', true);
    }
  };

  // Handle account assignment (customer -> account)
  const handleAccountAssignment = async (customer, account) => {
    try {
      const hotInstance = expenseTableRef.current?.hotInstance;
      if (!hotInstance || hotInstance.isDestroyed) {
        showMessage('Không thể truy cập bảng dữ liệu', true);
        return;
      }

      // Tìm hàng tương ứng với account trong expense data
      const rowIndex = expenseData.findIndex(item => item.id === account.id);
      
      if (rowIndex === -1) {
        showMessage('Không tìm thấy tài khoản trong bảng', true);
        return;
      }

      // Cập nhật cột 111 với mã khách hàng
      const customerCode = customer.ma_khach_hang || customer.ten_khach_hang || 'N/A';
      
      hotInstance.setDataAtRowProp(rowIndex, 'col_111', customerCode);
      
      showMessage(`Đã gán mã khách hàng "${customerCode}" cho tài khoản "${account.account_name}" ở cột 111`, false);
      
    } catch (error) {
      console.error('Error assigning customer to account:', error);
      showMessage('Có lỗi xảy ra khi gán khách hàng cho tài khoản', true);
    }
  };

  // Get currently selected customers for modal (placeholder)
  const getCurrentlySelectedCustomers = () => {
    // Placeholder - trả về mảng rỗng vì chưa có logic liên kết
    return [];
  };

  // Get currently selected account names for modal
  const getCurrentlySelectedAccounts = () => {
    return expenseData
      .filter(item => item.account_name)
      .map(item => item.account_name);
  };

  // Expose toast function globally for copy functionality
  useEffect(() => {
    window.showToast = toast;
    return () => {
      delete window.showToast;
    };
  }, [toast]);

  useEffect(() => {
    fetchExpenseData();
    fetchAccountStatuses();
    fetchAdvertisingAccounts();
  }, [fetchExpenseData, fetchAccountStatuses, fetchAdvertisingAccounts]);

  // Loading Screen Component
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#4fc3f7' }}></i>
        <p style={{ marginTop: '1rem', color: '#666' }}>Đang tải dữ liệu theo dõi chi phí...</p>
      </div>
    );
  }

  return (
    <>
      {/* Handsontable Search Bar */}
      <HandsontableSearchBar 
        hotTableRef={expenseTableRef}
        show={showSearch}
        onClose={closeSearch}
      />

      {/* Action Button and Date Filters */}
      <div className="flex justify-start items-center gap-4 mb-6">
        {!readOnly && (
          <>
            <button
              onClick={() => setIsAdAccountModalOpen(true)}
              className="px-2.5 py-1 border font-medium text-xs flex items-center gap-1 transition-colors rounded-md border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-400"
            >
              <i className="fas fa-cog text-xs"></i>
              <span className="text-xs whitespace-nowrap">Thêm/Xóa TKQC</span>
            </button>
            
            <button
              onClick={() => setIsCustomerModalOpen(true)}
              className="px-2.5 py-1 border font-medium text-xs flex items-center gap-1 transition-colors rounded-md border-green-300 bg-green-50 text-green-700 hover:bg-green-100 hover:border-green-400"
            >
              <i className="fas fa-users text-xs"></i>
              <span className="text-xs whitespace-nowrap">Thêm/Xóa KH</span>
            </button>
          </>
        )}
        
        {/* Month and Year Selectors */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Tháng:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  Tháng {i + 1}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Năm:</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {Array.from({ length: 10 }, (_, i) => {
                const year = new Date().getFullYear() - 5 + i;
                return (
                  <option key={year} value={year}>
                    {year}
                  </option>
                );
              })}
            </select>
          </div>
          
          <div className="text-sm text-gray-500 ml-2">
            <i className="fas fa-calendar-alt mr-1"></i>
            Hiển thị dữ liệu: {selectedMonth}/{selectedYear}
          </div>
        </div>
      </div>

      {/* ReadOnly Notice */}
      {readOnly && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <p className="text-blue-800 text-sm flex items-center gap-2">
            <i className="fas fa-eye"></i>
            <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
          </p>
        </div>
      )}

      {/* Table Container */}
      <div className="table-container">
        <HotTable
          ref={expenseTableRef}
          data={expenseData}
          columns={getExpenseColumns(readOnly, accountStatuses, advertisingAccounts)}
          colHeaders={true}
          rowHeaders={true}
          width="100%"
          height="1000"
          readOnly={readOnly}
          contextMenu={!readOnly ? {
            items: {
              'row_above': {
                name: 'Thêm hàng phía trên',
                callback: function(key, options) {
                  const hotInstance = this;
                  const newRow = {
                    id: '',
                    trang_thai: 'Đang dùng',
                    account_name: '',
                    col_111: '', // Keep as text
                    col_222: 0,
                    col_333: 0,
                    admin_client_1: 0,
                    admin_client_2: 0,
                    abc_fashion: 0,
                    def_technology: 0,
                    ghi_shoes: 0,
                    jkl_food: 0,
                    mno_home_decor: 0,
                    xyz_beauty: 0,
                    nam: 0,
                    nam2: 0,
                    nam3: 0,
                    test2: 0,
                    created_at: ''
                  };
                  
                  hotInstance.alter('insert_row_above', options[0].start.row, 1);
                  const newRowIndex = options[0].start.row;
                  
                  Object.keys(newRow).forEach((key, colIndex) => {
                    hotInstance.setDataAtRowProp(newRowIndex, key, newRow[key]);
                  });
                  
                  // Không hiển thị thông báo thêm hàng
                }
              },
              'row_below': {
                name: 'Thêm hàng phía dưới'
              },
              'remove_row': {
                name: 'Xóa hàng đã chọn',
                callback: function(key, options) {
                  const selectedRows = options.map(option => ({
                    start: { row: option.start.row },
                    end: { row: option.end.row }
                  }));
                  deleteExpenseRows(selectedRows);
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
          } : false}
          afterChange={handleAfterChangeExpense}
          afterValidate={handleAfterValidate}
          beforeChange={(changes, source) => {
            // Show helpful hints for numeric fields
            if (source === 'edit' && changes) {
              changes.forEach(([row, prop, oldVal, newVal]) => {
                const numericFields = ['col_222', 'col_333', 'admin_client_1', 'admin_client_2', 
                                       'abc_fashion', 'def_technology', 'ghi_shoes', 'jkl_food', 'mno_home_decor', 
                                       'xyz_beauty', 'nam', 'nam2', 'nam3', 'test2'];
                
                if (numericFields.includes(prop) && newVal && newVal.toString().trim() !== '') {
                  const strValue = newVal.toString().trim();
                  // Check for common mistakes
                  if (strValue.includes(',') && !strValue.match(/^\d{1,3}(,\d{3})*(\.\d+)?$/)) {
                    if (window.showToast) {
                      window.showToast({
                        title: "Gợi ý nhập liệu",
                        description: "Sử dụng dấu chấm (.) cho số thập phân, không cần dấu phẩy phân cách hàng nghìn",
                        variant: "default",
                      });
                    }
                  }
                }
              });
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
          stretchH="all"
          licenseKey="non-commercial-and-evaluation"
          className="custom-handsontable"
        />
      </div>

      {/* Status Bar removed - no longer using saving state */}

      {/* Ad Account Selection Modal */}
      <AdAccountSelectionModal
        isOpen={isAdAccountModalOpen}
        onClose={() => setIsAdAccountModalOpen(false)}
        onSave={handleAdAccountSelection}
        selectedAccounts={getCurrentlySelectedAccounts()}
      />

      {/* Customer Selection Modal */}
      <CustomerSelectionModal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        onSave={handleCustomerSelection}
        selectedCustomers={getCurrentlySelectedCustomers()}
      />

      {/* Account Assignment Modal */}
      <AccountAssignmentModal
        isOpen={isAccountAssignmentModalOpen}
        onClose={() => {
          setIsAccountAssignmentModalOpen(false);
          setSelectedCustomerForAssignment(null);
        }}
        onSave={handleAccountAssignment}
        selectedCustomer={selectedCustomerForAssignment}
        expenseData={expenseData}
      />
    </>
  );
};

export default ExpenseTracking;