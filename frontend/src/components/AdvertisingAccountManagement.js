import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import { registerAllModules } from 'handsontable/registry';
import api from '../utils/api';
import TwoFAVerificationModal from './TwoFAVerificationModal';
import DetailViewModal from './DetailViewModal';
import { createSecureFieldRenderer, useSecureFieldState } from './SecureFieldRenderer';
import TagCustomerModal from './TagCustomerModal';
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';
import { useToast } from '../hooks/use-toast';
import { autoGenerate, createAutoGenContextMenu } from '../utils/autoGenerate';

// Register Handsontable's modules
registerAllModules();

const AdvertisingAccountManagement = ({ readOnly = false }) => {
  const [advertisingAccounts, setAdvertisingAccounts] = useState([]);
  const [accountStatuses, setAccountStatuses] = useState([]);
  const [partners, setPartners] = useState([]);
  const [cardNotes, setCardNotes] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [ttexStatuses, setTtexStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  // Bỏ state saving vì không cần loading trong CRUD
  const { toast } = useToast();
  
  // Expose toast function globally for SecureFieldRenderer
  useEffect(() => {
    window.showToast = toast;
    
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
      delete window.showToast;
      delete window.currentUser2FA;
    };
  }, [toast]);
  
  // 2FA Modal states
  const [twoFAModalOpen, setTwoFAModalOpen] = useState(false);
  const [twoFAModalData, setTwoFAModalData] = useState(null);
  const { revealedFields, revealField } = useSecureFieldState();
  
  // Detail View Modal states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailModalData, setDetailModalData] = useState(null);
  const [detailModalType, setDetailModalType] = useState('advertising_account');
  
  // Tag Customer Modal states
  const [tagCustomerModalOpen, setTagCustomerModalOpen] = useState(false);
  const [tagCustomerRowIndex, setTagCustomerRowIndex] = useState(null);
  const [currentCustomerTags, setCurrentCustomerTags] = useState('');
  
  // Handsontable ref
  const advertisingAccountsTableRef = useRef(null);

  // Search functionality
  const { showSearch, closeSearch } = useHandsontableSearch(advertisingAccountsTableRef);

  // Handsontable columns for advertising accounts management
  const getAdvertisingAccountColumns = (readOnly, accountStatuses = [], partners = [], cardNotes = [], currencies = [], ttexStatuses = []) => [
    { 
      data: 'id_tkqc', 
      title: 'ID TKQC', 
      width: 120,
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<code class="text-sm bg-gray-100 px-2 py-1 rounded">${displayValue}</code>`;
        return td;
      }
    },
    { 
      data: 'ten_tk', 
      title: 'Tên TK', 
      width: 200,
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<span class="text-gray-800 font-medium">${displayValue}</span>`;
        return td;
      }
    },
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
      data: 'nguon', 
      title: 'Nguồn', 
      width: 120,
      type: 'dropdown',
      source: partners.length > 0 ? partners : ['Tự tạo', 'Đối tác', 'Mua ngoài', 'Khác'],
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const sourceConfig = {
          'Tự tạo': { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: 'fa-user-plus' },
          'Đối tác': { color: 'bg-green-100 text-green-800 border-green-200', icon: 'fa-handshake' },
          'Mua ngoài': { color: 'bg-orange-100 text-orange-800 border-orange-200', icon: 'fa-shopping-cart' },
          'Khác': { color: 'bg-gray-100 text-gray-800 border-gray-200', icon: 'fa-question-circle' }
        };
        
        // Use predefined config if available, otherwise create a generic one
        const config = sourceConfig[value] || { 
          color: 'bg-gray-100 text-gray-800 border-gray-200', 
          icon: 'fa-circle' 
        };
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Khác'}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Khác'}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { 
      data: 'fee_tk', 
      title: 'Fee TK (%)', 
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0.00%'
      },
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value !== null && value !== undefined && value !== '') {
          const numValue = parseFloat(value);
          if (!isNaN(numValue)) {
            td.innerHTML = `<span class="text-blue-600 font-mono">${numValue.toFixed(2)}%</span>`;
          } else {
            td.innerHTML = '<span class="text-gray-400">0.00%</span>';
          }
        } else {
          td.innerHTML = '<span class="text-gray-400">0.00%</span>';
        }
        td.style.textAlign = 'right';
        return td;
      }
    },
    { 
      data: 'the', 
      title: 'Thẻ', 
      width: 150,
      type: 'dropdown',
      source: cardNotes.length > 0 ? cardNotes : ['Có', 'Không'],
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const hasCard = value === 'Có';
        const colorClass = hasCard ? 'bg-green-100 text-green-800 border-green-200' : 'bg-gray-100 text-gray-800 border-gray-200';
        const icon = hasCard ? 'fa-credit-card' : 'fa-times';
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${colorClass}">
              <i class="fas ${icon} mr-1"></i>
              ${value || 'Không'}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${colorClass}">
              <i class="fas ${icon} mr-1"></i>
              ${value || 'Không'}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { 
      data: 'note_the', 
      title: 'Note thẻ', 
      width: 150,
      type: 'text',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        if (readOnly) {
          td.innerHTML = `<span class="text-gray-600 text-sm" title="${displayValue}">${displayValue}</span>`;
          td.style.backgroundColor = '#f8f9fa';
          td.style.cursor = 'default';
        } else {
          td.innerHTML = `<span class="text-gray-600 text-sm" title="${displayValue}">${displayValue}</span>`;
        }
        return td;
      }
    },
    { 
      data: 'vat_percent', 
      title: 'VAT %', 
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0.00%'
      },
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value !== null && value !== undefined && value !== '') {
          const numValue = parseFloat(value);
          if (!isNaN(numValue)) {
            td.innerHTML = `<span class="text-orange-600 font-mono">${numValue.toFixed(2)}%</span>`;
          } else {
            td.innerHTML = '<span class="text-gray-400">0.00%</span>';
          }
        } else {
          td.innerHTML = '<span class="text-gray-400">0.00%</span>';
        }
        td.style.textAlign = 'right';
        return td;
      }
    },
    { 
      data: 'tag_kh', 
      title: 'TAG KH', 
      width: 180,
      readOnly: true, // Always read-only since we handle click manually
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        
        if (readOnly) {
          // Read-only mode: just show tags
          if (displayValue) {
            const tags = displayValue.split(',').map(tag => tag.trim()).filter(tag => tag);
            const tagElements = tags.map(tag => 
              `<span class="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full mr-1 mb-1">${tag}</span>`
            ).join('');
            td.innerHTML = `<div class="flex flex-wrap">${tagElements}</div>`;
          } else {
            td.innerHTML = '<span class="text-gray-400">Chưa có tag</span>';
          }
        } else {
          // Editable mode: simple "Gắn tag" text similar to CardManagement
          let displayText, textColor;
          
          if (displayValue && displayValue.trim()) {
            const customers = displayValue.split(',').map(customer => customer.trim()).filter(customer => customer);
            if (customers.length > 1) {
              // Show multiple customers
              const fullNames = customers.join(', ');
              if (fullNames.length > 30) {
                displayText = `Gắn tag: ${customers[0]}, ${customers[1]}${customers.length > 2 ? `, +${customers.length - 2}` : ''}`;
              } else {
                displayText = `Gắn tag: ${fullNames}`;
              }
            } else {
              // Show single customer
              const fullName = customers[0];
              const nameToShow = fullName.length > 25 ? fullName.substring(0, 22) + '...' : fullName;
              displayText = `Gắn tag: ${nameToShow}`;
            }
            textColor = '#1565c0';
          } else {
            displayText = 'Gắn tag';
            textColor = '#2c5aa0';
          }
          
          td.innerHTML = `
            <span class="tag-customer-btn" data-row="${row}" style="
              color: ${textColor};
              cursor: pointer;
              font-size: 10px;
              width: 100%;
              display: block;
              text-align: left;
              text-decoration: underline;
              padding: 0;
              margin: 0;
              font-weight: ${displayValue && displayValue.trim() ? '600' : '400'};
              white-space: nowrap;
              overflow: visible;
              text-overflow: clip;
            " title="${displayValue ? `Đã gắn: ${displayValue}` : 'Click gắn tag khách hàng'}">
              ${displayText}
            </span>
          `;
          
          // Add click handler for the span
          const tagButton = td.querySelector('.tag-customer-btn');
          if (tagButton) {
            tagButton.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              
              // Open tag customer modal
              setTagCustomerRowIndex(row);
              setCurrentCustomerTags(displayValue || '');
              setTagCustomerModalOpen(true);
            });
            
            // Add hover effects
            tagButton.addEventListener('mouseenter', () => {
              tagButton.style.color = '#0d47a1';
              tagButton.style.fontWeight = '700';
            });
            
            tagButton.addEventListener('mouseleave', () => {
              tagButton.style.color = textColor;
              tagButton.style.fontWeight = displayValue && displayValue.trim() ? '600' : '400';
            });
          }
        }
        
        return td;
      }
    },
    { 
      data: 'tien_te', 
      title: 'Tiền tệ', 
      width: 100,
      type: 'dropdown',
      source: currencies.length > 0 ? currencies : ['VND', 'USD', 'EUR', 'THB', 'SGD'],
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const currencyConfig = {
          'VND': { color: 'bg-green-100 text-green-800 border-green-200' },
          'USD': { color: 'bg-blue-100 text-blue-800 border-blue-200' },
          'EUR': { color: 'bg-purple-100 text-purple-800 border-purple-200' },
          'THB': { color: 'bg-orange-100 text-orange-800 border-orange-200' },
          'SGD': { color: 'bg-red-100 text-red-800 border-red-200' }
        };
        
        // Use predefined config if available, otherwise create a generic one
        const config = currencyConfig[value] || { 
          color: 'bg-gray-100 text-gray-800 border-gray-200' 
        };
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'VND'}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'VND'}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { 
      data: 'tt_ex', 
      title: 'TT EX', 
      width: 120,
      type: 'dropdown',
      source: ttexStatuses.length > 0 ? ttexStatuses : ['Đang dùng', 'Đã Chốt', 'Tạm dừng', 'Lỗi'],
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const ttExConfig = {
          'Đang dùng': { color: 'bg-green-100 text-green-800 border-green-200', icon: 'fa-play' },
          'Đã Chốt': { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: 'fa-stop' },
          'Tạm dừng': { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: 'fa-pause' },
          'Lỗi': { color: 'bg-red-100 text-red-800 border-red-200', icon: 'fa-exclamation-triangle' }
        };
        
        // Use predefined config if available, otherwise create a generic one
        const config = ttExConfig[value] || { 
          color: 'bg-gray-100 text-gray-800 border-gray-200', 
          icon: 'fa-circle' 
        };
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Đang dùng'}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Đang dùng'}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { 
      data: 'mo_ta', 
      title: 'Mô tả', 
      width: 250,
      type: 'text',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        if (readOnly) {
          td.innerHTML = `<span class="text-gray-600 text-sm" title="${displayValue}">${displayValue}</span>`;
          td.style.backgroundColor = '#f8f9fa';
          td.style.cursor = 'default';
        } else {
          td.innerHTML = `<span class="text-gray-600 text-sm" title="${displayValue}">${displayValue}</span>`;
        }
        return td;
      }
    }
  ];

  const handleAfterChangeAdvertisingAccounts = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = advertisingAccountsTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    try {
      // Không hiển thị loading trong quá trình CRUD
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData.id_tkqc || rowData.ten_tk || rowData.trang_thai;
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API
          const advertisingAccountData = {
            id_tkqc: rowData.id_tkqc || '',
            ten_tk: rowData.ten_tk || '',
            trang_thai: rowData.trang_thai || 'Đang dùng',
            nguon: rowData.nguon || 'Khác',
            fee_tk: parseFloat(rowData.fee_tk) || 0,
            the: rowData.the || '',
            note_the: rowData.note_the || '',
            vat_percent: parseFloat(rowData.vat_percent) || 0,
            tag_kh: rowData.tag_kh || '',
            tien_te: rowData.tien_te || 'VND',
            tt_ex: rowData.tt_ex || 'Đang dùng',
            mo_ta: rowData.mo_ta || ''
          };
          
          console.log('🔍 Advertising Account Data being sent:', {
            originalRowData: rowData,
            processedData: advertisingAccountData,
            isUpdate: !!rowData.id
          });
          
          if (rowData.id) {
            // Update existing account
            try {
              await api.put(`/advertising-accounts/${rowData.id}`, advertisingAccountData);
              // Không hiển thị thông báo thành công
            } catch (error) {
              console.error('Error updating advertising account:', error);
              showMessage('Lỗi khi cập nhật tài khoản quảng cáo', true);
              // Revert the change
              if (!hotInstance.isDestroyed) {
                hotInstance.setDataAtRowProp(row, prop, oldVal);
              }
            }
          } else {
            // Create new account if we have required data
            const hasRequiredData = advertisingAccountData.id_tkqc && advertisingAccountData.ten_tk;
            if (hasRequiredData) {
              try {
                const response = await api.post('/advertising-accounts', advertisingAccountData);
                // Update the row with the new ID
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, 'id', response.data.id);
                  hotInstance.setDataAtRowProp(row, 'created_at', response.data.created_at);
                }
                // Không hiển thị thông báo thành công
              } catch (error) {
                console.error('Error creating advertising account:', error);
                showMessage('Lỗi khi tạo tài khoản quảng cáo', true);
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
      console.error('Error in handleAfterChangeAdvertisingAccounts:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
    // Không có setSaving(false) vì đã bỏ loading state
  };

  const addNewAdvertisingAccountRow = () => {
    const hotInstance = advertisingAccountsTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      // Generate demo data
      const generateAccountId = () => {
        const randomId = Math.floor(Math.random() * 100000) + 10000;
        return `ADS${randomId}`;
      };
      
      const newRow = {
        id: '',
        id_tkqc: generateAccountId(),
        ten_tk: '',
        trang_thai: 'Đang dùng',
        nguon: 'Tự tạo',
        fee_tk: 10.0,
        the: '',
        note_the: '',
        vat_percent: 10.0,
        tag_kh: '',
        tien_te: 'VND',
        tt_ex: 'Đang dùng',
        mo_ta: '',
        created_at: ''
      };
      
      const newData = [newRow, ...advertisingAccounts]; // Thêm ở đầu mảng
      setAdvertisingAccounts(newData);
      
      // Focus on the new row (now at index 0)
      setTimeout(() => {
        if (!hotInstance.isDestroyed) {
          hotInstance.selectCell(0, 1); // Focus cột tên tài khoản
        }
      }, 100);
      
      // Không hiển thị thông báo thêm hàng
    }
  };

  const deleteAdvertisingAccountRows = async (selectedRows = null) => {
    const hotInstance = advertisingAccountsTableRef.current?.hotInstance;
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
            rowsToDelete.push({ row, id: rowData.id, name: rowData.ten_tk || rowData.id_tkqc });
          }
        }
      });

      // Delete from backend
      let deletedCount = 0;
      let hasErrors = false;
      for (const { id, name } of rowsToDelete) {
        try {
          await api.delete(`/advertising-accounts/${id}`);
          deletedCount++;
        } catch (error) {
          console.error('Error deleting advertising account:', error);
          showMessage(`Lỗi khi xóa tài khoản ${name}: ${error.response?.data?.detail || error.message}`, true);
          hasErrors = true;
        }
      }

      if (deletedCount > 0) {
        // Không hiển thị thông báo xóa thành công và không hiển thị loading
        await fetchAdvertisingAccounts(false);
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
      console.error('Error in deleteAdvertisingAccountRows:', error);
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

  // Handle secure field eye icon click
  const handleSecureFieldClick = (fieldData) => {
    console.log('🔐 handleSecureFieldClick called in AdvertisingAccountManagement:', fieldData);
    
    // Double check 2FA status before opening modal
    if (window.currentUser2FA && window.currentUser2FA.enabled === true) {
      console.log('✅ User has 2FA confirmed - opening modal');
      setTwoFAModalData(fieldData);
      setTwoFAModalOpen(true);
      console.log('📱 Modal state set to open');
    } else {
      console.log('❌ User does not have 2FA in handleSecureFieldClick - blocking modal');
      if (toast) {
        toast({
          title: "Cần kích hoạt 2FA",
          description: "Tài khoản của bạn chưa kích hoạt 2FA. Vui lòng vào Cài đặt hệ thống → Người dùng để kích hoạt 2FA.",
          variant: "destructive",
        });
      }
    }
  };

  // Handle successful 2FA verification
  const handleTwoFASuccess = (fieldValue, fieldType) => {
    if (twoFAModalData) {
      // Reveal the field temporarily
      revealField(twoFAModalData.fieldId, 10000); // 10 seconds
      
      // Re-render the table to show the revealed value
      const hotInstance = advertisingAccountsTableRef.current?.hotInstance;
      if (hotInstance && !hotInstance.isDestroyed) {
        hotInstance.render();
      }
      
      toast({
        title: "Xác thực thành công",
        description: `${fieldType === 'CVV' ? 'Mã CVV' : 'Mật khẩu'} sẽ hiển thị trong 10 giây`,
        variant: "default",
      });
    }
  };

  // Handle customer tag selection
  const handleCustomerTagSelect = (customerTags) => {
    const hotInstance = advertisingAccountsTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed && tagCustomerRowIndex !== null) {
      // Update the cell value
      hotInstance.setDataAtRowProp(tagCustomerRowIndex, 'tag_kh', customerTags);
      
      // Không hiển thị thông báo thành công cho tag update
    }
    
    // Reset modal states
    setTagCustomerRowIndex(null);
    setCurrentCustomerTags('');
  };

  const fetchAdvertisingAccounts = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      const response = await api.get('/advertising-accounts');
      setAdvertisingAccounts(response.data);
    } catch (error) {
      console.error('Error fetching advertising accounts:', error);
      showMessage('Không thể tải danh sách tài khoản quảng cáo', true);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []);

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

  const fetchPartners = useCallback(async () => {
    try {
      const response = await api.get('/partners');
      const activePartners = response.data.filter(partner => partner.is_active);
      setPartners(activePartners.map(partner => partner.name));
    } catch (error) {
      console.error('Error fetching partners:', error);
      setPartners(['Tự tạo', 'Đối tác', 'Mua ngoài', 'Khác']);
    }
  }, []);

  const fetchCardNotes = useCallback(async () => {
    try {
      const response = await api.get('/card-notes');
      const activeNotes = response.data.filter(note => note.is_active);
      setCardNotes(activeNotes.map(note => note.name));
    } catch (error) {
      console.error('Error fetching card notes:', error);
      setCardNotes(['Có', 'Không']);
    }
  }, []);

  const fetchCurrencies = useCallback(async () => {
    try {
      const response = await api.get('/currencies');
      const activeCurrencies = response.data.filter(currency => currency.is_active);
      setCurrencies(activeCurrencies.map(currency => currency.code));
    } catch (error) {
      console.error('Error fetching currencies:', error);
      setCurrencies(['VND', 'USD', 'EUR', 'THB', 'SGD']);
    }
  }, []);

  const fetchTtexStatuses = useCallback(async () => {
    try {
      const response = await api.get('/tt-ex-status');
      const activeStatuses = response.data.filter(status => status.is_active);
      setTtexStatuses(activeStatuses.map(status => status.name));
    } catch (error) {
      console.error('Error fetching TTEX statuses:', error);
      setTtexStatuses(['Đang dùng', 'Đã Chốt', 'Tạm dừng', 'Lỗi']);
    }
  }, []);

  useEffect(() => {
    fetchAdvertisingAccounts();
    fetchAccountStatuses();
    fetchPartners();
    fetchCardNotes();
    fetchCurrencies();
    fetchTtexStatuses();
  }, [fetchAdvertisingAccounts, fetchAccountStatuses, fetchPartners, fetchCardNotes, fetchCurrencies, fetchTtexStatuses]);

  // Loading Screen Component
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#4fc3f7' }}></i>
        <p style={{ marginTop: '1rem', color: '#666' }}>Đang tải dữ liệu tài khoản quảng cáo...</p>
      </div>
    );
  }

  return (
    <>
      {/* ReadOnly Notice */}
      {readOnly && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
          <p className="text-blue-800 text-sm flex items-center gap-2">
            <i className="fas fa-eye"></i>
            <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
          </p>
        </div>
      )}

      <div className="table-container">
        <HotTable
          ref={advertisingAccountsTableRef}
          data={advertisingAccounts}
          columns={getAdvertisingAccountColumns(readOnly, accountStatuses, partners, cardNotes, currencies, ttexStatuses)}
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
                    id_tkqc: `ADS${Math.floor(Math.random() * 100000) + 10000}`,
                    ten_tk: '',
                    trang_thai: 'Đang dùng',
                    nguon: 'Tự tạo',
                    fee_tk: 10.0,
                    the: '',
                    note_the: '',
                    vat_percent: 10.0,
                    tag_kh: '',
                    tien_te: 'VND',
                    tt_ex: 'Đang dùng',
                    mo_ta: '',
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
                  deleteAdvertisingAccountRows(selectedRows);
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
          afterChange={handleAfterChangeAdvertisingAccounts}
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

      {/* 2FA Verification Modal */}
      <TwoFAVerificationModal
        isOpen={twoFAModalOpen}
        onClose={() => setTwoFAModalOpen(false)}
        onSuccess={handleTwoFASuccess}
        fieldData={twoFAModalData}
      />

      {/* 2FA Verification Modal */}
      <TwoFAVerificationModal
        isOpen={twoFAModalOpen}
        onClose={() => setTwoFAModalOpen(false)}
        onSuccess={handleTwoFASuccess}
        fieldData={twoFAModalData}
      />

      {/* Detail View Modal */}
      <DetailViewModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        data={detailModalData}
        type={detailModalType}
      />

      {/* Tag Customer Modal */}
      <TagCustomerModal
        isOpen={tagCustomerModalOpen}
        onClose={() => {
          setTagCustomerModalOpen(false);
          setTagCustomerRowIndex(null);
          setCurrentCustomerTags('');
        }}
        onSelectCustomer={handleCustomerTagSelect}
        currentCustomer={currentCustomerTags}
      />

      {/* Search Bar */}
      <HandsontableSearchBar 
        hotTableRef={advertisingAccountsTableRef}
        show={showSearch}
        onClose={closeSearch}
      />
    </>
  );
};

export default AdvertisingAccountManagement;