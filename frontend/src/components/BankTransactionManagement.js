import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import { registerAllModules } from 'handsontable/registry';
import api from '../utils/api';
import TwoFAVerificationModal from './TwoFAVerificationModal';
import DetailViewModal from './DetailViewModal';
import { createSecureFieldRenderer, useSecureFieldState } from './SecureFieldRenderer';
import { createMaskedFieldRenderer } from './MaskedFieldRenderer';
import { useToast } from '../hooks/use-toast';
import { autoGenerate, createAutoGenContextMenu } from '../utils/autoGenerate';
import ACBIntegration from './banks/ACBIntegration';
import VietcombankIntegration from './banks/VietcombankIntegration';
import TechcombankIntegration from './banks/TechcombankIntegration';
import HDBankIntegration from './banks/HDBankIntegration';
import BIDVIntegration from './banks/BIDVIntegration';
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';

// Register Handsontable's modules
registerAllModules();

const BankTransactionManagement = ({ readOnly = false }) => {
  const [activeTab, setActiveTab] = useState('bank-accounts'); // New state for tabs
  const [bankAccounts, setBankAccounts] = useState([]);
  const [paymentCards, setPaymentCards] = useState([]); // New state for payment cards
  const [selectedBank, setSelectedBank] = useState('');
  const [showBankForm, setShowBankForm] = useState(false);
  const [viewingTransactions, setViewingTransactions] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    account_number: ''
  });
  const [loading, setLoading] = useState(false); // Changed to false initially
  const [saving, setSaving] = useState(false);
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
  const [detailModalType, setDetailModalType] = useState('bank_account');
  
  // Auto-refresh state
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [autoRefreshInterval, setAutoRefreshInterval] = useState(null);
  const [lastRefreshTime, setLastRefreshTime] = useState(null);
  
  // Handsontable refs
  const transactionTableRef = useRef(null);
  const bankAccountsTableRef = useRef(null);
  const paymentCardsTableRef = useRef(null); // New ref for payment cards table

  // Search functionality
  const { showSearch: showTransactionSearch, closeSearch: closeTransactionSearch } = useHandsontableSearch(transactionTableRef, activeTab === 'transactions');
  const { showSearch: showBankAccountsSearch, closeSearch: closeBankAccountsSearch } = useHandsontableSearch(bankAccountsTableRef, activeTab === 'bank-accounts');
  const { showSearch: showPaymentCardsSearch, closeSearch: closePaymentCardsSearch } = useHandsontableSearch(paymentCardsTableRef, activeTab === 'payment-cards');

  // Tab configuration
  const tabs = [
    {
      id: 'bank-accounts',
      label: 'Quản lý TK ngân hàng',
      icon: 'fas fa-university'
    },
    {
      id: 'transaction-history',
      label: 'Lịch sử giao dịch',
      icon: 'fas fa-receipt'
    },
    {
      id: 'payment-cards',
      label: 'Thông tin thẻ thanh toán',
      icon: 'fas fa-credit-card'
    }
  ];

  // Handsontable columns for bank accounts management
  const getBankAccountColumns = (readOnly) => [
    { 
      data: 'bank_name', 
      title: 'Ngân hàng', 
      width: 150,
      type: 'dropdown',
      source: ['ACB', 'VIETCOMBANK', 'HDBANK', 'TECHCOMBANK', 'BIDV'],
      dropdownMenu: {
        items: {
          'filter_by_condition': {
            hidden: function() { return true; }
          },
          'filter_by_value': {
            hidden: function() { return true; }
          }
        }
      },
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const bankColor = getBankColor(value);
        const bankLabel = getBankLabel(value) || value || '';
        
        if (readOnly) {
          td.innerHTML = `<div class="flex items-center gap-2">
            <div class="w-4 h-4 ${bankColor} rounded-full"></div>
            <span class="font-medium">${bankLabel}</span>
          </div>`;
        } else {
          td.innerHTML = `<div class="flex items-center gap-2">
            <div class="w-4 h-4 ${bankColor} rounded-full"></div>
            <span class="font-medium">${bankLabel}</span>
            <span class="dropdown-arrow" style="margin-left: auto; color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        td.style.position = 'relative';
        return td;
      }
    },
    { 
      data: 'username', 
      title: 'Tên đăng nhập', 
      width: 150,
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<span class="text-gray-800">${displayValue}</span>`;
        return td;
      }
    },
    { 
      data: 'password', 
      title: 'Mật khẩu', 
      width: 120,
      renderer: createMaskedFieldRenderer('Password', handleSecureFieldClick, {
        maskChar: '•',
        minMaskLength: 6,
        maxMaskLength: 8
      }),
      editor: 'text',
      readOnly: readOnly
    },
    { 
      data: 'account_number', 
      title: 'Số tài khoản', 
      width: 150,
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<code class="text-sm bg-gray-100 px-2 py-1 rounded">${displayValue}</code>`;
        return td;
      }
    },
    { 
      data: 'status', 
      title: 'Trạng thái', 
      width: 120,
      type: 'dropdown',
      source: ['active', 'inactive'],
      editor: 'dropdown',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const isActive = value === 'active';
        const statusText = isActive ? 'Hoạt động' : 'Không hoạt động';
        const statusColor = isActive ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200';
        const icon = isActive ? 'fa-check-circle' : 'fa-times-circle';
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColor}">
              <i class="fas ${icon} mr-1"></i>
              ${statusText}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColor}">
              <i class="fas ${icon} mr-1"></i>
              ${statusText}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { 
      data: 'note', 
      title: 'Ghi chú', 
      width: 200,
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
      data: 'actions', 
      title: 'Thao tác', 
      width: 100,
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const rowData = instance.getSourceDataAtRow(row);
        const canConnect = rowData.bank_name && ['ACB', 'VIETCOMBANK'].includes(rowData.bank_name);
        
        if (readOnly) {
          // In read-only mode, show disabled button
          td.innerHTML = `<div class="flex items-center justify-center">
            <button class="view-transactions-btn-disabled" 
                    style="background: #9CA3AF; color: white; border: none; 
                           padding: 6px 10px; border-radius: 6px; cursor: not-allowed; 
                           opacity: 0.5;" 
                    disabled
                    title="Chỉ có thể xem - không thể thao tác">
              <i class="fas fa-eye"></i>
            </button>
          </div>`;
        } else {
          // Normal mode with interactive button
          td.innerHTML = `<div class="flex items-center justify-center">
            <button class="view-transactions-btn" data-row="${row}" 
                    style="background: ${canConnect ? '#3B82F6' : '#6B7280'}; color: white; border: none; 
                           padding: 6px 10px; border-radius: 6px; cursor: pointer; 
                           transition: all 0.2s ease;" 
                    title="${canConnect ? 'Xem lịch sử giao dịch (API thật)' : 'Xem lịch sử giao dịch'}">
              <i class="fas fa-eye"></i>
            </button>
          </div>`;
          
          // Add click event listener only in edit mode
          const button = td.querySelector('.view-transactions-btn');
          if (button) {
            button.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              const rowIndex = parseInt(e.target.closest('button').dataset.row);
              handleViewTransactionsFromTable(rowIndex);
            });
            
            // Add hover effects
            button.addEventListener('mouseenter', function() {
              this.style.transform = 'scale(1.05)';
              this.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
            });
            
            button.addEventListener('mouseleave', function() {
              this.style.transform = 'scale(1)';
              this.style.boxShadow = 'none';
            });
          }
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
              console.log('✅ User has 2FA - opening detail modal for bank account');
              setDetailModalData(rowData);
              setDetailModalType('bank_account');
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

  const handleViewTransactionsFromTable = async (rowIndex, isAutoClick = false) => {
    const hotInstance = bankAccountsTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;
    
    const rowData = hotInstance.getSourceDataAtRow(rowIndex);
    if (!rowData || !rowData.id) {
      if (!isAutoClick) {
        showMessage('Tài khoản không hợp lệ', true);
      }
      return;
    }
    
    // Switch to transaction history tab
    setActiveTab('transaction-history');
    
    // Enable auto-refresh when viewing transactions (only for manual clicks)
    if (!isAutoClick) {
      setAutoRefreshEnabled(true);
    }
    
    // Auto scroll to transaction history section after setting loading state
    if (rowData.bank_name === 'ACB' || rowData.bank_name === 'VIETCOMBANK') {
      // Set loading first to show the transaction section
      if (!isAutoClick) {
        setLoading(true);
      }
      setViewingTransactions(rowData.id);
      
      // Then scroll after a delay to ensure DOM is updated (only for manual clicks)
      if (!isAutoClick) {
        setTimeout(() => {
          const transactionSection = document.getElementById('transaction-history-section');
          if (transactionSection) {
            transactionSection.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'start'
            });
          }
        }, 500);
      }
    }
    
    // Handle real bank integration - use same logic as bank integration components
    if (rowData.bank_name === 'ACB') {
      try {
        if (!isAutoClick) {
          setLoading(true);
          // Clear previous messages - not needed with toast
        }
        
        const syncData = {
          username: rowData.username,
          password: rowData.password,
          account_number: rowData.account_number
        };

        // Use correct ACB endpoint
        const response = await api.post('/acb/get-transactions', syncData);
        
        if (response.data.success) {
          const transactionData = response.data.transactions || [];
          setTransactions(transactionData);
          setViewingTransactions(rowData.id);
          setLastRefreshTime(new Date());
          if (!isAutoClick) {
            showMessage(`✅ Đã lấy ${transactionData.length} giao dịch ACB thành công!`);
          }
        } else {
          const errorMessage = response.data.message || 'Có lỗi xảy ra khi kết nối ACB';
          if (!isAutoClick) {
            showMessage(errorMessage, true);
          }
        }
      } catch (error) {
        console.error('ACB get transactions error:', error);
        const errorMessage = error.response?.data?.message || 
                            error.response?.data?.detail || 
                            'Không thể kết nối với ACB. Vui lòng kiểm tra thông tin đăng nhập.';
        if (!isAutoClick) {
          showMessage(errorMessage, true);
        }
      } finally {
        if (!isAutoClick) {
          setLoading(false);
        }
      }
    } else if (rowData.bank_name === 'VIETCOMBANK') {
      try {
        if (!isAutoClick) {
          setLoading(true);
          // Clear previous messages - not needed with toast
        }
        
        // Convert today's date to DD/MM/YYYY format for VCB API
        const today = new Date();
        const vcbDate = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getFullYear()}`;
        
        const syncData = {
          username: rowData.username,
          password: rowData.password,
          account_number: rowData.account_number,
          date: vcbDate
        };

        // Use correct VCB endpoint
        const response = await api.post('/vcb/get-transactions', syncData);
        
        if (response.data.success) {
          const transactionData = response.data.transactions || [];
          setTransactions(transactionData);
          setViewingTransactions(rowData.id);
          setLastRefreshTime(new Date());
          if (!isAutoClick) {
            showMessage(`✅ Đã lấy ${transactionData.length} giao dịch Vietcombank ngày ${vcbDate} thành công!`);
          }
        } else {
          const errorMessage = response.data.message || 'Có lỗi xảy ra khi kết nối Vietcombank';
          if (!isAutoClick) {
            showMessage(errorMessage, true);
          }
        }
      } catch (error) {
        console.error('VCB get transactions error:', error);
        const errorMessage = error.response?.data?.message || 
                            error.response?.data?.detail || 
                            'Không thể kết nối với Vietcombank. Vui lòng kiểm tra thông tin đăng nhập.';
        if (!isAutoClick) {
          showMessage(errorMessage, true);
        }
      } finally {
        if (!isAutoClick) {
          setLoading(false);
        }
      }
    } else {
      // Fallback to database transactions for other banks
      if (!isAutoClick) {
        await fetchTransactions(rowData.id);
        setLastRefreshTime(new Date());
      }
    }
  };

  // Auto-refresh function that automatically clicks all eye icons
  const autoRefreshTransactions = useCallback(async () => {
    if (loading || bankAccounts.length === 0) {
      console.log('⏳ Auto-click skipped: loading or no bank accounts');
      return;
    }
    
    console.log('👁️ Auto-clicking all eye icons...', new Date().toLocaleTimeString());
    console.log(`📊 Bank accounts available: ${bankAccounts.length}`);
    
    let allTransactions = [];
    let successfulClicks = 0;
    
    // Loop through bankAccounts data directly instead of relying on DOM buttons
    for (let i = 0; i < bankAccounts.length; i++) {
      try {
        const rowData = bankAccounts[i];
        if (!rowData || !rowData.id) continue;
        
        console.log(`👁️ Auto-clicking eye icon for ${rowData.bank_name} ${rowData.account_number}`);
        
        // Simulate clicking the eye icon but with auto-click flag
        if (rowData.bank_name === 'ACB' && rowData.username && rowData.password && rowData.account_number) {
          try {
            const syncData = {
              username: rowData.username,
              password: rowData.password,
              account_number: rowData.account_number
            };

            const response = await api.post('/acb/get-transactions', syncData);
            
            if (response.data.success) {
              const transactionData = response.data.transactions || [];
              const accountTransactions = transactionData.map(trans => ({
                ...trans,
                source_account: rowData.account_number,
                source_bank: rowData.bank_name
              }));
              allTransactions.push(...accountTransactions);
              successfulClicks++;
              console.log(`✅ Auto-click ACB ${rowData.account_number}: ${transactionData.length} transactions`);
            } else {
              console.log(`⚠️ ACB ${rowData.account_number}: ${response.data.message || 'API returned no success'}`);
            }
          } catch (acbError) {
            console.error(`Auto-click ACB error for ${rowData.account_number}:`, acbError.message);
          }
        } else if (rowData.bank_name === 'VIETCOMBANK' && rowData.username && rowData.password && rowData.account_number) {
          try {
            const today = new Date();
            const vcbDate = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getFullYear()}`;
            
            const syncData = {
              username: rowData.username,
              password: rowData.password,
              account_number: rowData.account_number,
              date: vcbDate
            };

            const response = await api.post('/vcb/get-transactions', syncData);
            
            if (response.data.success) {
              const transactionData = response.data.transactions || [];
              const accountTransactions = transactionData.map(trans => ({
                ...trans,
                source_account: rowData.account_number,
                source_bank: rowData.bank_name
              }));
              allTransactions.push(...accountTransactions);
              successfulClicks++;
              console.log(`✅ Auto-click VCB ${rowData.account_number}: ${transactionData.length} transactions`);
            } else {
              console.log(`⚠️ VCB ${rowData.account_number}: ${response.data.message || 'API returned no success'}`);
            }
          } catch (vcbError) {
            console.error(`Auto-click VCB error for ${rowData.account_number}:`, vcbError.message);
          }
        } else {
          // For other banks, try to get database transactions
          try {
            const response = await api.get(`/bank-accounts/${rowData.id}/transactions`);
            const transactionData = response.data || [];
            const accountTransactions = transactionData.map(trans => ({
              ...trans,
              source_account: rowData.account_number,
              source_bank: rowData.bank_name
            }));
            allTransactions.push(...accountTransactions);
            successfulClicks++;
            console.log(`✅ Auto-click DB ${rowData.bank_name} ${rowData.account_number}: ${transactionData.length} transactions`);
          } catch (dbError) {
            console.error(`Auto-click DB error for ${rowData.bank_name}:`, dbError.message);
          }
        }
        
        // Add small delay between requests to avoid overwhelming servers
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (error) {
        // Silently log errors for auto-click - don't disturb user
        console.error(`Auto-click error for account ${i}:`, error.message);
      }
    }
    
    // Sort all transactions by date (newest first)
    allTransactions.sort((a, b) => {
      const dateA = new Date(a.transaction_date);
      const dateB = new Date(b.transaction_date);
      return dateB - dateA;
    });
    
    // Update state with combined transactions
    setLastRefreshTime(new Date());
    
    if (allTransactions.length > 0) {
      setTransactions(allTransactions);
      setViewingTransactions('all_accounts'); // Special ID for combined view
      
      console.log(`✅ Auto-click completed: ${allTransactions.length} total transactions from ${successfulClicks}/${bankAccounts.length} accounts`);
    } else {
      console.log(`⚠️ Auto-click completed but no transactions found from ${bankAccounts.length} accounts. Setting empty transactions to show table.`);
      // Still set empty transactions to show the table structure
      setTransactions([]);
      setViewingTransactions('all_accounts');
    }
  }, [loading, bankAccounts]);

  const handleAfterChangeBankAccounts = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = bankAccountsTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Remove loading states for better UX
    try {
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData.bank_name || rowData.username || rowData.account_number;
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API
          const bankAccountData = {
            bank_name: rowData.bank_name || '',
            username: rowData.username || '',
            password: rowData.password || '',
            account_number: rowData.account_number || '',
            status: rowData.status || 'active',
            note: rowData.note || ''
          };
          
          console.log('🔍 Bank Account Data being sent:', {
            originalRowData: rowData,
            processedData: bankAccountData,
            isUpdate: !!rowData.id
          });
          
          if (rowData.id) {
            // Update existing account
            try {
              await api.put(`/bank-accounts/${rowData.id}`, bankAccountData);
              showMessage('Đã cập nhật tài khoản ngân hàng');
            } catch (error) {
              console.error('Error updating bank account:', error);
              showMessage('Lỗi khi cập nhật tài khoản ngân hàng', true);
              // Revert the change
              if (!hotInstance.isDestroyed) {
                hotInstance.setDataAtRowProp(row, prop, oldVal);
              }
            }
          } else {
            // Create new account if we have required data
            const hasRequiredData = bankAccountData.bank_name && bankAccountData.username && bankAccountData.account_number;
            if (hasRequiredData) {
              try {
                const response = await api.post('/bank-accounts', bankAccountData);
                // Update the row with the new ID
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, 'id', response.data.id);
                  hotInstance.setDataAtRowProp(row, 'created_at', response.data.created_at);
                }
                showMessage('Đã thêm tài khoản ngân hàng mới');
              } catch (error) {
                console.error('Error creating bank account:', error);
                showMessage('Lỗi khi tạo tài khoản ngân hàng', true);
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
      console.error('Error in handleAfterChangeBankAccounts:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
  };

  const handleAfterChangeTransactions = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = transactionTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    try {
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData.description || rowData.amount || rowData.person_name;
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API
          const transactionData = {
            transaction_date: rowData.transaction_date || new Date().toISOString(),
            description: rowData.description || '',
            transaction_type: rowData.transaction_type || 'debit',
            amount: parseFloat(rowData.amount) || 0,
            person_name: rowData.person_name || '',
            reference_number: rowData.reference_number || '',
            source_account: rowData.source_account || '',
            source_bank: rowData.source_bank || ''
          };
          
          if (rowData.id) {
            // Update existing transaction (if API supports it)
            try {
              console.log('Updating transaction:', transactionData);
              // Note: API doesn't seem to have PUT endpoint for transactions, so we skip updates
              showMessage('Không thể cập nhật giao dịch đã tồn tại');
            } catch (error) {
              console.error('Error updating transaction:', error);
              showMessage('Lỗi khi cập nhật giao dịch', true);
            }
          } else {
            // Create new transaction if we have required data
            const hasRequiredData = transactionData.description && transactionData.amount !== 0;
            if (hasRequiredData && viewingTransactions) {
              try {
                console.log('Creating new transaction:', transactionData);
                const response = await api.post(`/bank-accounts/${viewingTransactions}/transactions`, transactionData);
                
                // Update the row with the new ID
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, 'id', response.data.id);
                  hotInstance.setDataAtRowProp(row, 'created_at', response.data.created_at);
                }
                
                showMessage('Đã thêm giao dịch mới thành công');
              } catch (error) {
                console.error('Error creating transaction:', error);
                const errorMsg = error.response?.data?.detail || 'Lỗi khi tạo giao dịch mới';
                showMessage(errorMsg, true);
                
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
      console.error('Error in handleAfterChangeTransactions:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu giao dịch', true);
    }
  };

  const addNewBankAccountRow = () => {
    const hotInstance = bankAccountsTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      // Generate demo password
      const generateBankPassword = () => {
        const patterns = ['bank123', 'demo2024', 'password123', 'account123', 'banking123'];
        return patterns[Math.floor(Math.random() * patterns.length)];
      };
      
      const newRow = {
        id: '',
        bank_name: '',
        username: '',
        password: generateBankPassword(), // Auto-generate password
        account_number: '',
        status: 'active',
        note: '',
        created_at: '',
        last_login: ''
      };
      
      const newData = [newRow, ...bankAccounts]; // Thêm ở đầu mảng
      setBankAccounts(newData);
      
      // Focus on the new row (now at index 0)
      setTimeout(() => {
        if (!hotInstance.isDestroyed) {
          hotInstance.selectCell(0, 0); // Focus hàng đầu tiên
        }
      }, 100);
      
      showMessage(`Đã thêm tài khoản ngân hàng mới với password demo: ${newRow.password}`);
    }
  };

  const deleteBankAccountRows = async (selectedRows = null) => {
    const hotInstance = bankAccountsTableRef.current?.hotInstance;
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

    // Remove loading states for better UX
    try {
      const rowsToDelete = [];
      selected.forEach(([startRow, , endRow]) => {
        for (let row = startRow; row <= endRow; row++) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          if (rowData && rowData.id) {
            rowsToDelete.push({ row, id: rowData.id, name: rowData.username || rowData.account_number });
          }
        }
      });

      // Delete from backend
      let deletedCount = 0;
      for (const { id, name } of rowsToDelete) {
        try {
          await api.delete(`/bank-accounts/${id}`);
          deletedCount++;
        } catch (error) {
          console.error('Error deleting bank account:', error);
          showMessage(`Lỗi khi xóa tài khoản ${name}: ${error.response?.data?.detail || error.message}`, true);
        }
      }

      if (deletedCount > 0) {
        // Remove delete notification - just refresh data
        await fetchBankAccounts();
      } else if (rowsToDelete.length === 0) {
        // Remove empty rows from UI
        const sortedRows = selected.map(([startRow, , endRow]) => 
          Array.from({length: endRow - startRow + 1}, (_, i) => startRow + i)
        ).flat().sort((a, b) => b - a);

        sortedRows.forEach(row => {
          hotInstance.alter('remove_row', row);
        });
        
        showMessage('Đã xóa hàng trống');
      }
    } catch (error) {
      console.error('Error in deleteBankAccountRows:', error);
      showMessage('Có lỗi xảy ra khi xóa dữ liệu', true);
    }
  };

  const showMessage = (message, isError = false) => {
    // Chỉ sử dụng toast notifications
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
    console.log('🔐 handleSecureFieldClick called in BankTransactionManagement:', fieldData);
    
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
      const hotInstance = bankAccountsTableRef.current?.hotInstance;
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

  // Handsontable columns for transaction history
  const transactionColumns = [
    { 
      data: 'source_account', 
      title: 'Tài khoản', 
      width: 150,
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const rowData = instance.getSourceDataAtRow(row);
        const accountNum = value || rowData.bank_account_id || 'N/A';
        const bankName = rowData.source_bank || 'Unknown';
        const bankColor = getBankColor(bankName);
        
        td.innerHTML = `<div class="flex items-center gap-2">
          <div class="w-3 h-3 ${bankColor} rounded-full"></div>
          <code class="text-xs bg-gray-100 px-1 rounded">${accountNum}</code>
        </div>`;
        return td;
      }
    },
    { 
      data: 'transaction_date', 
      title: 'Ngày giao dịch', 
      width: 150,
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value) {
          // Handle both old database format and new ACB format
          const displayDate = (typeof value === 'string' && value.includes('/')) 
            ? value  // ACB format: DD/MM/YYYY HH:MM:SS
            : formatDate(value);  // Database format
          td.innerHTML = `<div class="flex items-center gap-2">
            <i class="fas fa-clock text-gray-400 text-xs"></i>
            ${displayDate}
          </div>`;
        } else {
          td.innerHTML = '';
        }
        return td;
      }
    },
    { 
      data: 'description', 
      title: 'Mô tả', 
      width: 300,
      readOnly: false, // Allow editing
      type: 'text',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value) {
          td.innerHTML = `<div class="truncate" title="${value}">${value}</div>`;
        } else {
          td.innerHTML = '';
        }
        return td;
      }
    },
    { 
      data: 'transaction_type', 
      title: 'Loại', 
      width: 120,
      readOnly: false, // Allow editing
      type: 'dropdown',
      source: ['debit', 'credit'],
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const rowData = instance.getSourceDataAtRow(row);
        const typeDisplay = rowData.transaction_type_display || (value === 'credit' ? 'Thu nhập' : 'Chi tiêu');
        const bgColor = value === 'credit' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200';
        const icon = value === 'credit' ? 'fa-arrow-up' : 'fa-arrow-down';
        
        td.innerHTML = `<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${bgColor}">
          <i class="fas ${icon} mr-1"></i>
          ${typeDisplay}
        </span>`;
        return td;
      }
    },
    { 
      data: 'amount', 
      title: 'Số tiền', 
      width: 150,
      readOnly: false, // Allow editing
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const rowData = instance.getSourceDataAtRow(row);
        const displayAmount = rowData.amount_display || formatCurrency(Math.abs(value || 0));
        const textColor = rowData.transaction_type === 'credit' ? 'text-green-600' : 'text-red-600';
        const icon = rowData.transaction_type === 'credit' ? 'fa-plus' : 'fa-minus';
        
        td.innerHTML = `<div class="flex items-center justify-end gap-1 font-bold ${textColor}">
          <i class="fas ${icon} text-xs"></i>
          ${displayAmount}
        </div>`;
        td.style.textAlign = 'right';
        return td;
      }
    },
    { 
      data: 'person_name', 
      title: 'Họ và tên', 
      width: 200,
      readOnly: false, // Allow editing
      type: 'text',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const rowData = instance.getSourceDataAtRow(row);
        const personName = value || rowData.beneficiary || 'Không xác định';
        const icon = rowData.transaction_type === 'credit' ? 'fa-arrow-down text-green-500' : 'fa-arrow-up text-red-500';
        
        td.innerHTML = `<div class="flex items-center gap-2">
          <i class="fas ${icon} text-xs"></i>
          <span class="truncate" title="${personName}">${personName}</span>
        </div>`;
        return td;
      }
    },
    { 
      data: 'reference_number', 
      title: 'Mã tham chiếu', 
      width: 150,
      readOnly: true,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const refNum = value || 'N/A';
        td.innerHTML = `<code class="bg-gray-100 px-2 py-1 rounded text-xs">${refNum}</code>`;
        td.style.textAlign = 'center';
        return td;
      }
    }
  ];

  // Handsontable columns for payment cards management
  const paymentCardColumns = [
    { 
      data: 'bank_name', 
      title: 'Ngân hàng', 
      width: 150,
      type: 'dropdown',
      source: ['ACB', 'VIETCOMBANK', 'HDBANK', 'TECHCOMBANK', 'BIDV'],
      editor: 'dropdown',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const bankColor = getBankColor(value);
        const bankLabel = getBankLabel(value) || value || '';
        
        td.innerHTML = `<div class="flex items-center gap-2">
          <div class="w-3 h-3 ${bankColor} rounded-full"></div>
          <span class="font-medium text-sm">${bankLabel}</span>
          <span class="dropdown-arrow" style="margin-left: auto; color: #2196f3; font-size: 10px;">▼</span>
        </div>`;
        return td;
      }
    },
    { 
      data: 'card_number', 
      title: 'Số thẻ', 
      width: 150,
      type: 'text',
      readOnly: readOnly,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        if (readOnly) {
          td.innerHTML = `<code class="text-sm bg-gray-100 px-2 py-1 rounded font-mono">${displayValue}</code>`;
          td.style.backgroundColor = '#f8f9fa';
          td.style.cursor = 'default';
        } else {
          td.innerHTML = `<code class="text-sm bg-white px-2 py-1 rounded font-mono border">${displayValue}</code>`;
        }
        return td;
      }
    },
    { 
      data: 'card_holder_name', 
      title: 'Tên chủ thẻ', 
      width: 180,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<span class="text-gray-800 font-medium">${displayValue}</span>`;
        return td;
      }
    },
    { 
      data: 'expiry_date', 
      title: 'Ngày hết hạn', 
      width: 100,
      type: 'text',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && value.toString().trim()) {
          // Check if card is expired
          const [month, year] = value.split('/');
          const expiry = new Date(2000 + parseInt(year), parseInt(month) - 1);
          const now = new Date();
          const isExpired = expiry < now;
          
          const colorClass = isExpired ? 'text-red-600 bg-red-50' : 'text-green-600 bg-green-50';
          td.innerHTML = `<span class="px-2 py-1 rounded text-xs font-mono ${colorClass}">${value}</span>`;
        } else {
          td.innerHTML = '<span class="text-gray-400">--/--</span>';
        }
        return td;
      }
    },
    { 
      data: 'cvv', 
      title: 'CVV', 
      width: 80,
      renderer: createMaskedFieldRenderer('CVV', handleSecureFieldClick, {
        maskChar: '•',
        minMaskLength: 3,
        maxMaskLength: 4
      }),
      editor: 'text',
      readOnly: readOnly
    },
    { 
      data: 'card_type', 
      title: 'Loại thẻ', 
      width: 120,
      type: 'dropdown',
      source: ['Visa', 'MasterCard', 'JCB', 'American Express'],
      editor: 'dropdown',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const cardTypeColors = {
          'Visa': 'bg-blue-100 text-blue-800 border-blue-200',
          'MasterCard': 'bg-red-100 text-red-800 border-red-200',
          'JCB': 'bg-green-100 text-green-800 border-green-200',
          'American Express': 'bg-purple-100 text-purple-800 border-purple-200'
        };
        
        const colorClass = cardTypeColors[value] || 'bg-gray-100 text-gray-800 border-gray-200';
        td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
          <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${colorClass}">
            ${value || 'N/A'}
          </span>
          <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
        </div>`;
        return td;
      }
    },
    { 
      data: 'card_category', 
      title: 'Phân loại', 
      width: 120,
      type: 'dropdown',
      source: ['Debit', 'Credit'],
      editor: 'dropdown',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const isCredit = value === 'Credit';
        const colorClass = isCredit ? 'bg-orange-100 text-orange-800 border-orange-200' : 'bg-blue-100 text-blue-800 border-blue-200';
        const icon = isCredit ? 'fa-credit-card' : 'fa-university';
        
        td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
          <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${colorClass}">
            <i class="fas ${icon} mr-1"></i>
            ${value || 'N/A'}
          </span>
          <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
        </div>`;
        return td;
      }
    },
    { 
      data: 'status', 
      title: 'Trạng thái', 
      width: 120,
      type: 'dropdown',
      source: ['active', 'blocked', 'expired'],
      editor: 'dropdown',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const statusConfig = {
          'active': { text: 'Hoạt động', color: 'bg-green-100 text-green-800 border-green-200', icon: 'fa-check-circle' },
          'blocked': { text: 'Bị khóa', color: 'bg-red-100 text-red-800 border-red-200', icon: 'fa-lock' },
          'expired': { text: 'Hết hạn', color: 'bg-gray-100 text-gray-800 border-gray-200', icon: 'fa-times-circle' }
        };
        
        const config = statusConfig[value] || statusConfig['active'];
        td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
          <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
            <i class="fas ${config.icon} mr-1"></i>
            ${config.text}
          </span>
          <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
        </div>`;
        return td;
      }
    },
    { 
      data: 'credit_limit', 
      title: 'Hạn mức', 
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const rowData = instance.getSourceDataAtRow(row);
        if (rowData.card_category === 'Credit' && value && parseFloat(value) > 0) {
          const formatted = new Intl.NumberFormat('vi-VN').format(parseFloat(value));
          td.innerHTML = `<span class="text-orange-600 font-medium">${formatted} ₫</span>`;
        } else if (rowData.card_category === 'Credit') {
          td.innerHTML = '<span class="text-gray-400">Chưa thiết lập</span>';
        } else {
          td.innerHTML = '<span class="text-gray-400">N/A</span>';
        }
        td.style.textAlign = 'right';
        return td;
      }
    },
    { 
      data: 'available_balance', 
      title: 'Số dư KD', 
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        if (value && parseFloat(value) !== 0) {
          const amount = parseFloat(value);
          const formatted = new Intl.NumberFormat('vi-VN').format(Math.abs(amount));
          const colorClass = amount >= 0 ? 'text-green-600' : 'text-red-600';
          td.innerHTML = `<span class="${colorClass} font-medium">${formatted} ₫</span>`;
        } else {
          td.innerHTML = '<span class="text-gray-400">0 ₫</span>';
        }
        td.style.textAlign = 'right';
        return td;
      }
    },
    { 
      data: 'note', 
      title: 'Ghi chú', 
      width: 200,
      type: 'text',
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value || '';
        td.innerHTML = `<span class="text-gray-600 text-sm" title="${displayValue}">${displayValue}</span>`;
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
              console.log('✅ User has 2FA - opening detail modal for payment card');
              setDetailModalData(rowData);
              setDetailModalType('payment_card');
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

  const bankOptions = [
    { value: 'ACB', label: 'ACB', color: 'bg-red-500 hover:bg-red-600', icon: 'fas fa-university' },
    { value: 'VIETCOMBANK', label: 'VIETCOMBANK', color: 'bg-green-500 hover:bg-green-600', icon: 'fas fa-university' },
    { value: 'TECHCOMBANK', label: 'TECHCOMBANK', color: 'bg-blue-500 hover:bg-blue-600', icon: 'fas fa-university' },
    { value: 'HDBANK', label: 'HDBANK', color: 'bg-orange-500 hover:bg-orange-600', icon: 'fas fa-university' },
    { value: 'BIDV', label: 'BIDV', color: 'bg-purple-500 hover:bg-purple-600', icon: 'fas fa-university' }
  ];

  const getBankLabel = (bankCode) => {
    const bank = bankOptions.find(b => b.value === bankCode);
    return bank ? bank.label : bankCode;
  };

  const getBankColor = (bankCode) => {
    const bank = bankOptions.find(b => b.value === bankCode);
    return bank ? bank.color.split(' ')[0] : 'bg-gray-500';
  };

  const fetchBankAccounts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/bank-accounts');
      setBankAccounts(response.data);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      showMessage('Không thể tải danh sách tài khoản ngân hàng', true);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPaymentCards = useCallback(async () => {
    try {
      // Don't set loading here to avoid conflicts with fetchBankAccounts
      const response = await api.get('/payment-cards');
      setPaymentCards(response.data);
    } catch (error) {
      console.error('Error fetching payment cards:', error);
      // Don't show error for payment cards since it's optional
      console.warn('Payment cards API failed - this is optional functionality');
    }
  }, []);

  useEffect(() => {
    const loadInitialData = async () => {
      await fetchBankAccounts();
      await fetchPaymentCards();
    };
    loadInitialData();
  }, []);

  // Auto-refresh effect  
  useEffect(() => {
    if (autoRefreshEnabled && activeTab === 'transaction-history' && bankAccounts.length > 0) {
      // Run once immediately when enabled
      autoRefreshTransactions();
      
      // Then set up interval
      const interval = setInterval(() => {
        autoRefreshTransactions();
      }, 10000); // 10 seconds

      setAutoRefreshInterval(interval);
      
      return () => {
        if (interval) {
          clearInterval(interval);
        }
      };
    } else {
      if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        setAutoRefreshInterval(null);
      }
    }
  }, [autoRefreshEnabled, activeTab, bankAccounts.length, autoRefreshTransactions]); // Add autoRefreshTransactions as dependency

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
      }
    };
  }, []); 

  // Loading Screen Component - same as Facebook
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#4fc3f7' }}></i>
        <p style={{ marginTop: '1rem', color: '#666' }}>Đang tải dữ liệu...</p>
      </div>
    );
  }

  // Payment Cards Management Functions
  const handleAfterChangePaymentCards = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = paymentCardsTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Remove loading states for better UX
    try {
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData.bank_name || rowData.card_number || rowData.card_holder_name;
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Prepare data for API with proper validation
          const cardData = {
            bank_name: (rowData.bank_name || '').toUpperCase(),
            card_number: (rowData.card_number || '').replace(/\s/g, ''), // Remove spaces
            card_holder_name: (rowData.card_holder_name || '').trim(),
            expiry_date: rowData.expiry_date || '',
            cvv: (rowData.cvv || '').toString(),
            card_type: rowData.card_type || 'Visa',
            card_category: rowData.card_category || 'Debit',
            status: rowData.status || 'active',
            credit_limit: parseFloat(rowData.credit_limit) || 0,
            available_balance: parseFloat(rowData.available_balance) || 0,
            note: rowData.note || '',
            linked_account: rowData.linked_account || ''
          };
          
          if (rowData.id) {
            // Update existing card
            try {
              await api.put(`/payment-cards/${rowData.id}`, cardData);
              showMessage('Đã cập nhật thẻ thanh toán');
            } catch (error) {
              console.error('Error updating payment card:', error);
              const errorMsg = error.response?.data?.detail || 'Lỗi khi cập nhật thẻ thanh toán';
              showMessage(errorMsg, true);
              // Revert the change
              if (!hotInstance.isDestroyed) {
                hotInstance.setDataAtRowProp(row, prop, oldVal);
              }
            }
          } else {
            // Create new card with proper validation
            const hasRequiredData = cardData.bank_name && cardData.card_number && cardData.card_holder_name;
            if (hasRequiredData) {
              // Frontend validation before API call
              const validBanks = ['ACB', 'HDBANK', 'VIETCOMBANK', 'TECHCOMBANK', 'BIDV'];
              const validCardTypes = ['Visa', 'MasterCard', 'JCB', 'American Express'];
              const validCardCategories = ['Debit', 'Credit'];
              
              let validationError = '';
              
              if (!validBanks.includes(cardData.bank_name)) {
                validationError = `Ngân hàng phải là một trong: ${validBanks.join(', ')}`;
              } else if (cardData.card_number.length < 13) {
                validationError = 'Số thẻ phải có ít nhất 13 số';
              } else if (cardData.card_holder_name.length < 2) {
                validationError = 'Tên chủ thẻ phải có ít nhất 2 ký tự';
              } else if (cardData.cvv.length < 3) {
                validationError = 'CVV phải có ít nhất 3 số';
              } else if (!validCardTypes.includes(cardData.card_type)) {
                validationError = `Loại thẻ phải là một trong: ${validCardTypes.join(', ')}`;
              } else if (!validCardCategories.includes(cardData.card_category)) {
                validationError = `Phân loại thẻ phải là: ${validCardCategories.join(' hoặc ')}`;
              }
              
              if (validationError) {
                showMessage(validationError, true);
                // Revert the change
                if (!hotInstance.isDestroyed) {
                  hotInstance.setDataAtRowProp(row, prop, oldVal);
                }
              } else {
                try {
                  const response = await api.post('/payment-cards', cardData);
                  // Update the row with the new ID
                  if (!hotInstance.isDestroyed) {
                    hotInstance.setDataAtRowProp(row, 'id', response.data.id);
                    hotInstance.setDataAtRowProp(row, 'created_at', response.data.created_at);
                  }
                  showMessage('Đã thêm thẻ thanh toán mới');
                } catch (error) {
                  console.error('Error creating payment card:', error);
                  const errorMsg = error.response?.data?.detail || 'Lỗi khi tạo thẻ thanh toán';
                  showMessage(errorMsg, true);
                  // Revert the change
                  if (!hotInstance.isDestroyed) {
                    hotInstance.setDataAtRowProp(row, prop, oldVal);
                  }
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error in handleAfterChangePaymentCards:', error);
      showMessage('Có lỗi xảy ra khi lưu dữ liệu', true);
    }
  };

  const addNewPaymentCardRow = () => {
    const hotInstance = paymentCardsTableRef.current?.hotInstance;
    if (hotInstance && !hotInstance.isDestroyed) {
      // Generate demo CVV and card data
      const generateCVV = () => {
        const isAmex = Math.random() > 0.8; // 20% chance for 4-digit CVV (American Express)
        const length = isAmex ? 4 : 3;
        return Math.floor(Math.random() * Math.pow(10, length)).toString().padStart(length, '0');
      };
      
      const generateCardNumber = () => {
        // Generate fake card number (starting with common prefixes)
        const prefixes = ['4111', '5555', '3782', '6011']; // Visa, MC, Amex, Discover
        const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        let cardNumber = prefix;
        
        // Add remaining digits
        for (let i = 0; i < 12; i++) {
          cardNumber += Math.floor(Math.random() * 10);
        }
        
        return cardNumber;
      };
      
      const generateExpiryDate = () => {
        const currentYear = new Date().getFullYear();
        const futureYear = currentYear + Math.floor(Math.random() * 5) + 1; // 1-5 years in future
        const month = Math.floor(Math.random() * 12) + 1;
        return `${month.toString().padStart(2, '0')}/${futureYear.toString().slice(-2)}`;
      };
      
      const newRow = {
        id: '',
        bank_name: '',
        card_number: '', // Để trống cho user tự nhập
        card_holder_name: '',
        expiry_date: generateExpiryDate(), // Keep auto-generate expiry date
        cvv: generateCVV(), // Keep auto-generate CVV  
        card_type: 'Visa',
        card_category: 'Debit',
        status: 'active',
        credit_limit: Math.floor(Math.random() * 50000000) + 10000000, // Random credit limit
        available_balance: Math.floor(Math.random() * 30000000) + 5000000, // Random balance
        note: '',
        linked_account: '',
        created_at: ''
      };
      
      const newData = [newRow, ...paymentCards]; // Thêm ở đầu mảng
      setPaymentCards(newData);
      
      // Focus on the new row (now at index 0)
      setTimeout(() => {
        if (!hotInstance.isDestroyed) {
          hotInstance.selectCell(0, 0); // Focus hàng đầu tiên
        }
      }, 100);
      
      showMessage(`Đã thêm thẻ thanh toán mới với CVV: ${newRow.cvv}`);
    }
  };

  const deletePaymentCardRows = async (selectedRows = null) => {
    const hotInstance = paymentCardsTableRef.current?.hotInstance;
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

    // Remove loading states for better UX
    try {
      const rowsToDelete = [];
      selected.forEach(([startRow, , endRow]) => {
        for (let row = startRow; row <= endRow; row++) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          if (rowData && rowData.id) {
            rowsToDelete.push({ row, id: rowData.id, name: rowData.card_holder_name || rowData.card_number });
          }
        }
      });

      // Delete from backend
      let deletedCount = 0;
      for (const { id, name } of rowsToDelete) {
        try {
          await api.delete(`/payment-cards/${id}`);
          deletedCount++;
        } catch (error) {
          console.error('Error deleting payment card:', error);
          showMessage(`Lỗi khi xóa thẻ ${name}: ${error.response?.data?.detail || error.message}`, true);
        }
      }

      if (deletedCount > 0) {
        showMessage(`Đã xóa ${deletedCount} thẻ thanh toán thành công`);
        // Refresh data
        await fetchPaymentCards();
      } else if (rowsToDelete.length === 0) {
        // Remove empty rows from UI
        const sortedRows = selected.map(([startRow, , endRow]) => 
          Array.from({length: endRow - startRow + 1}, (_, i) => startRow + i)
        ).flat().sort((a, b) => b - a);

        sortedRows.forEach(row => {
          hotInstance.alter('remove_row', row);
        });
        
        showMessage('Đã xóa hàng trống');
      }
    } catch (error) {
      console.error('Error in deletePaymentCardRows:', error);
      showMessage('Có lỗi xảy ra khi xóa dữ liệu', true);
    }
  };

  const fetchTransactions = async (accountId) => {
    try {
      setLoading(true);
      const response = await api.get(`/bank-accounts/${accountId}/transactions`);
      setTransactions(response.data);
      setViewingTransactions(accountId);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      showMessage('Không thể tải lịch sử giao dịch', true);
    } finally {
      setLoading(false);
    }
  };

  const handleBankSelect = (bankValue) => {
    setSelectedBank(bankValue);
    setShowBankForm(true);
    setFormData({
      username: '',
      password: '',
      account_number: ''
    });
    // Clear any previous messages - using toast only now
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if it's one of the fake banks (remove VIETCOMBANK from fake list)
    if (['TECHCOMBANK', 'BIDV', 'HDBANK'].includes(selectedBank)) {
      toast({
        title: "Lỗi kết nối",
        description: "Api/Captcha lỗi không thể hoạt động",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setLoading(true);
      // Clear any previous messages - using toast only now

      const bankData = {
        bank_name: selectedBank,
        username: formData.username,
        password: formData.password,
        account_number: formData.account_number,
        status: 'active'
      };

      await api.post('/bank-accounts', bankData);
      await fetchBankAccounts();
      resetForm();
    } catch (error) {
      console.error('Error saving bank account:', error);
      showMessage(error.response?.data?.detail || 'Có lỗi xảy ra khi lưu tài khoản', true);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (accountId) => {
    // Use modern confirmation dialog instead of window.confirm
    const shouldDelete = await new Promise((resolve) => {
      toast({
        title: "Xác nhận xóa",
        description: "Bạn có chắc chắn muốn xóa tài khoản này?",
        action: (
          <div className="flex gap-2">
            <button
              onClick={() => {
                resolve(false);
                toast.dismiss();
              }}
              className="px-3 py-1 text-sm bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
            >
              Hủy
            </button>
            <button
              onClick={() => {
                resolve(true);
                toast.dismiss();
              }}
              className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
            >
              Xóa
            </button>
          </div>
        ),
      });
    });

    if (!shouldDelete) return;

    try {
      setLoading(true);
      await api.delete(`/bank-accounts/${accountId}`);
      await fetchBankAccounts();
      // Account deleted successfully - feedback via fetchBankAccounts refresh
    } catch (error) {
      console.error('Error deleting bank account:', error);
      showMessage(error.response?.data?.detail || 'Có lỗi xảy ra khi xóa tài khoản', true);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      account_number: ''
    });
    setShowBankForm(false);
    setSelectedBank('');
  };

  const handleViewTransactions = async (accountId, customTransactions = null, dataType = 'database', event = null) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    if (customTransactions && (dataType === 'ACB_REAL' || dataType === 'VCB_REAL')) {
      // Handle real bank data directly
      setTransactions(customTransactions);
      setViewingTransactions(accountId);
    } else {
      // Normal database fetch
      await fetchTransactions(accountId);
    }
    
    // Switch to transaction history tab
    setActiveTab('transaction-history');
    
    // Auto scroll to transaction history section
    setTimeout(() => {
      const transactionSection = document.getElementById('transaction-history-section');
      if (transactionSection) {
        transactionSection.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start'
        });
      }
    }, 100);
  };

  const getBankIntegrationComponent = (account) => {
    const props = {
      account,
      onTransactionsFetch: handleViewTransactions
    };

    switch(account.bank_name) {
      case 'ACB':
        return <ACBIntegration {...props} />;
      case 'VIETCOMBANK':
        return <VietcombankIntegration {...props} />;
      case 'TECHCOMBANK':
        return <TechcombankIntegration {...props} />;
      case 'HDBANK':
        return <HDBankIntegration {...props} />;
      case 'BIDV':
        return <BIDVIntegration {...props} />;
      default:
        return (
          <button
            onClick={(e) => handleViewTransactions(account.id, e)}
            className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-lg transition-colors"
            title="Xem lịch sử giao dịch"
            type="button"
          >
            <i className="fas fa-eye"></i>
          </button>
        );
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      
      // Format as DD/MM/YYYY-HH:MM:SS (matching ACB format)
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      const seconds = date.getSeconds().toString().padStart(2, '0');
      
      return `${day}/${month}/${year}-${hours}:${minutes}:${seconds}`;
    } catch (error) {
      console.error('Error formatting date:', error);
      return dateString; // Return original if parse fails
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };

  const groupAccountsByBank = () => {
    const grouped = {};
    bankOptions.forEach(bank => {
      const accounts = bankAccounts.filter(account => account.bank_name === bank.value);
      grouped[bank.value] = accounts;
    });
    return grouped;
  };

  const groupedAccounts = groupAccountsByBank();

  // Tab Content Components
  const renderBankAccountsTab = () => (
    <div>
      {/* Bank Accounts Management Table */}
      <div>        
        <div className="table-container" style={{ height: '1000px', width: '100%' }}>
          <HotTable
            ref={bankAccountsTableRef}
            data={bankAccounts}
            columns={getBankAccountColumns(readOnly)}
            colHeaders={getBankAccountColumns(readOnly).map(col => col.title)}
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
                    
                    setTimeout(() => {
                      const newRow = 0; // Always first row
                      hotInstance.setDataAtRowProp(newRow, 'id', null);
                      hotInstance.setDataAtRowProp(newRow, 'bank_name', '');
                      hotInstance.setDataAtRowProp(newRow, 'username', '');
                      hotInstance.setDataAtRowProp(newRow, 'password', autoGenerate.password());
                      hotInstance.setDataAtRowProp(newRow, 'account_number', '');
                      hotInstance.setDataAtRowProp(newRow, 'status', 'active');
                      hotInstance.setDataAtRowProp(newRow, 'note', '');
                      hotInstance.setDataAtRowProp(newRow, 'created_at', new Date().toISOString());
                      
                      if (window.toast) {
                        window.toast({
                          title: "Đã thêm hàng mới",
                          description: "Tự động tạo password. Vui lòng nhập tên đăng nhập và số TK",
                          variant: "default",
                        });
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
                    const hotInstance = this;
                    if (selection && selection.length > 0) {
                      deleteBankAccountRows(selection);
                    }
                  }
                },
                'separator1': '---------',
                'copy': { name: 'Sao chép' },
                'cut': { name: 'Cắt' }
              }
            }, ['bank_data', 'password'])}
            manualRowResize={true}
            manualColumnResize={true}
            manualRowMove={!readOnly}
            manualColumnMove={!readOnly}
            sortIndicator={true}
            columnSorting={true}
            filters={true}
            dropdownMenu={!readOnly}
            hiddenColumns={true}
            afterChange={readOnly ? null : handleAfterChangeBankAccounts}
            afterInit={function() {
              // Remove scrollbars from dropdowns
              const style = document.createElement('style');
              style.textContent = `
                .htDropdownMenu .wtHolder {
                  overflow-y: visible !important;
                  max-height: none !important;
                }
                .htDropdownMenu {
                  max-height: none !important;
                }
              `;
              document.head.appendChild(style);
            }}
            stretchH="all"
            licenseKey="non-commercial-and-evaluation"
            className="custom-handsontable"
          />
        </div>
      </div>
    </div>
  );

  const renderTransactionHistoryTab = () => (
    <div id="transaction-history-section">
      {/* Auto-refresh controls - Hidden but still functional */}
      <div className="mb-4 flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-3" style={{ display: 'none' }}>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                autoRefreshEnabled 
                  ? 'bg-green-500 text-white hover:bg-green-600' 
                  : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
              }`}
            >
              <i className={`fas ${autoRefreshEnabled ? 'fa-pause' : 'fa-eye'} mr-1`}></i>
              {autoRefreshEnabled ? 'Tạm dừng' : 'Bật'}
            </button>
            {/* Text removed but functionality preserved */}
          </div>
        </div>
        {/* Auto-click time removed but functionality preserved */}
      </div>

      {(viewingTransactions || autoRefreshEnabled) && (
        <div>          
          <div className="transaction-table-container" style={{ height: '1000px', width: '100%' }}>
            <HotTable
              ref={transactionTableRef}
              data={transactions}
              columns={transactionColumns}
              colHeaders={transactionColumns.map(col => col.title)}
              rowHeaders={true}
              width="100%"
              height="1000"
              readOnly={false} // Allow editing to add new transactions
              contextMenu={{
                items: {
                  'row_above': { 
                    name: 'Thêm hàng phía trên',
                    callback: function(key, selection) {
                      const hotInstance = this;
                      hotInstance.alter('insert_row_above', selection[0].start.row);
                      
                      setTimeout(() => {
                        const newRow = selection[0].start.row;
                        const currentDate = new Date().toISOString();
                        
                        hotInstance.setDataAtRowProp(newRow, 'id', null);
                        hotInstance.setDataAtRowProp(newRow, 'transaction_date', currentDate);
                        hotInstance.setDataAtRowProp(newRow, 'description', '');
                        hotInstance.setDataAtRowProp(newRow, 'transaction_type', 'debit');
                        hotInstance.setDataAtRowProp(newRow, 'amount', 0);
                        hotInstance.setDataAtRowProp(newRow, 'person_name', '');
                        hotInstance.setDataAtRowProp(newRow, 'reference_number', '');
                        hotInstance.setDataAtRowProp(newRow, 'source_account', '');
                        hotInstance.setDataAtRowProp(newRow, 'source_bank', '');
                        
                        if (window.toast) {
                          window.toast({
                            title: "Đã thêm hàng mới",
                            description: "Vui lòng nhập thông tin giao dịch",
                            variant: "default",
                          });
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
                      const hotInstance = this;
                      selection.forEach(sel => {
                        for (let row = sel.start.row; row <= sel.end.row; row++) {
                          hotInstance.alter('remove_row', row);
                        }
                      });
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
              }} // Enable context menu for adding transactions
              afterChange={handleAfterChangeTransactions}
              manualRowResize={true}
              manualColumnResize={true}
              manualRowMove={false}
              manualColumnMove={false}
              sortIndicator={true}
              columnSorting={true}
              filters={true}
              dropdownMenu={false}
              hiddenColumns={true}
              stretchH="all"
              licenseKey="non-commercial-and-evaluation"
              className="custom-handsontable"
            />
          </div>
        </div>
      )}

      {/* Loading state for transactions */}
      {loading && !transactions.length && (
        <div>
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-4xl text-blue-500 mb-4"></i>
            <p className="text-gray-600 text-lg mb-2">Đang kết nối ngân hàng...</p>
            <p className="text-sm text-gray-400">
              Vui lòng chờ trong giây lát
            </p>
          </div>
        </div>
      )}

      {/* Empty state when no transactions */}
      {!viewingTransactions && !loading && (
        <div>
          <div className="text-center py-12">
            <i className="fas fa-receipt text-4xl text-gray-300 mb-4"></i>
            <p className="text-gray-600 text-lg mb-2">Chưa có lịch sử giao dịch</p>
            <p className="text-sm text-gray-400">
              Hãy chuyển qua tab "Quản lý TK ngân hàng" và click vào icon con mắt để xem giao dịch
            </p>
          </div>
        </div>
      )}

      {/* Empty state when no transactions for selected account */}
      {viewingTransactions && transactions.length === 0 && !loading && (
        <div>
          <div className="text-center py-12">
            <i className="fas fa-receipt text-4xl text-gray-300 mb-4"></i>
            <p className="text-gray-600 text-lg mb-2">Chưa có lịch sử giao dịch</p>
            <p className="text-sm text-gray-400">
              Tài khoản này chưa có giao dịch nào hoặc chưa kết nối thành công với ngân hàng
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const renderPaymentCardsTab = () => (
    <div>
      {/* Payment Cards Management Table */}
      <div>        
        <div className="table-container" style={{ height: '1000px', width: '100%' }}>
          <HotTable
            ref={paymentCardsTableRef}
            data={paymentCards}
            columns={paymentCardColumns}
            colHeaders={paymentCardColumns.map(col => col.title)}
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
                    
                    setTimeout(() => {
                      const newRow = 0; // Always first row
                      hotInstance.setDataAtRowProp(newRow, 'id', null);
                      hotInstance.setDataAtRowProp(newRow, 'bank_name', '');
                      hotInstance.setDataAtRowProp(newRow, 'card_number', ''); // Để trống cho user tự nhập
                      hotInstance.setDataAtRowProp(newRow, 'card_holder_name', '');
                      hotInstance.setDataAtRowProp(newRow, 'expiry_date', autoGenerate.expiryDate());
                      hotInstance.setDataAtRowProp(newRow, 'cvv', autoGenerate.cvv());
                      hotInstance.setDataAtRowProp(newRow, 'card_type', 'Visa');
                      hotInstance.setDataAtRowProp(newRow, 'card_category', 'Debit');
                      hotInstance.setDataAtRowProp(newRow, 'status', 'active');
                      hotInstance.setDataAtRowProp(newRow, 'credit_limit', 0);
                      hotInstance.setDataAtRowProp(newRow, 'available_balance', 0);
                      hotInstance.setDataAtRowProp(newRow, 'note', '');
                      hotInstance.setDataAtRowProp(newRow, 'created_at', new Date().toISOString());
                      
                      if (window.toast) {
                        window.toast({
                          title: "Đã thêm hàng mới",
                          description: `CVV tự động: ${hotInstance.getDataAtRowProp(newRow, 'cvv')}`,
                          variant: "default",
                        });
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
                    // Auto-save delete without confirmation for context menu
                    deletePaymentCardRows(selection);
                  }
                },
                'separator1': '---------',
                'copy': { name: 'Sao chép' },
                'cut': { name: 'Cắt' }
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
            afterChange={readOnly ? null : handleAfterChangePaymentCards}
            afterInit={function() {
              // Remove scrollbars from dropdowns
              const style = document.createElement('style');
              style.textContent = `
                .htDropdownMenu .wtHolder {
                  overflow-y: visible !important;
                  max-height: none !important;
                }
                .htDropdownMenu {
                  max-height: none !important;
                }
              `;
              document.head.appendChild(style);
            }}
            stretchH="all"
            licenseKey="non-commercial-and-evaluation"
            className="custom-handsontable"
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Handsontable Search Bars */}
      <HandsontableSearchBar 
        hotTableRef={transactionTableRef}
        show={showTransactionSearch}
        onClose={closeTransactionSearch}
      />
      <HandsontableSearchBar 
        hotTableRef={bankAccountsTableRef}
        show={showBankAccountsSearch}
        onClose={closeBankAccountsSearch}
      />
      <HandsontableSearchBar 
        hotTableRef={paymentCardsTableRef}
        show={showPaymentCardsSearch}
        onClose={closePaymentCardsSearch}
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

      {/* Tab Navigation */}
      <div className="flex justify-start items-center mb-6">
        <div className="flex space-x-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                px-2.5 py-1 border font-medium text-xs flex items-center gap-1 transition-colors rounded-md
                ${activeTab === tab.id
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                  : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-400'
                }
              `}
            >
              <i className={`${tab.icon} text-xs`}></i>
              <span className="text-xs whitespace-nowrap">{tab.label}</span>
            </button>
          ))}
        </div>
        
        {/* Remove loading/saving indicator */}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'bank-accounts' && renderBankAccountsTab()}
        {activeTab === 'transaction-history' && renderTransactionHistoryTab()}
        {activeTab === 'payment-cards' && renderPaymentCardsTab()}
      </div>

      {/* 2FA Verification Modal */}
      <TwoFAVerificationModal
        isOpen={twoFAModalOpen}
        onClose={() => {
          setTwoFAModalOpen(false);
          setTwoFAModalData(null);
        }}
        onVerifySuccess={handleTwoFASuccess}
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
          setDetailModalType('bank_account');
        }}
        userData={detailModalData}
        dataType={detailModalType}
        title={
          detailModalType === 'bank_account' 
            ? 'Chi tiết tài khoản ngân hàng' 
            : 'Chi tiết thẻ thanh toán'
        }
      />
    </>
  );
};

export default BankTransactionManagement;