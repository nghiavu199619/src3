import React, { useState, useEffect, useRef } from 'react';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import { registerAllModules } from 'handsontable/registry';
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

// Register Handsontable's modules
registerAllModules();

const ThresholdManagement = ({ readOnly = false }) => {
  const [activeTab, setActiveTab] = useState('thresholds');
  const [thresholdData, setThresholdData] = useState([]);
  const [bankOrderData, setBankOrderData] = useState([]);
  const [originalBankOrderData, setOriginalBankOrderData] = useState([]);
  const [originalThresholdData, setOriginalThresholdData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const thresholdTableRef = useRef(null);
  const bankOrderTableRef = useRef(null);
  
  // Search functionality for both tables
  const { showSearch: showThresholdSearch, closeSearch: closeThresholdSearch } = useHandsontableSearch(thresholdTableRef, activeTab === 'thresholds');
  const { showSearch: showBankOrderSearch, closeSearch: closeBankOrderSearch } = useHandsontableSearch(bankOrderTableRef, activeTab === 'bank-orders');
  
  // Date filters - like ExpenseTracking
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Utility function to format datetime to Vietnam timezone
  const formatVietnamDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      
      // Kiểm tra nếu date không hợp lệ
      if (isNaN(date.getTime())) {
        console.warn('Invalid date:', dateString);
        return 'N/A';
      }
      
      return date.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Ho_Chi_Minh'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'N/A';
    }
  };
  
  // Filter states for thresholds
  const [filters, setFilters] = useState({
    searchText: '',
    trangThai: '',
    chotThang: '',
    filterMonth: '',
    filterYear: ''
  });

  // Modal states
  const [showAddTKQCModal, setShowAddTKQCModal] = useState(false);
  const [showCreateBankOrderModal, setShowCreateBankOrderModal] = useState(false);
  const [showBankOrderDetailModal, setShowBankOrderDetailModal] = useState(false);
  const [selectedBankOrderForDetail, setSelectedBankOrderForDetail] = useState(null);
  const [bankOrderDetailData, setBankOrderDetailData] = useState(null);
  const [loadingBankOrderDetail, setLoadingBankOrderDetail] = useState(false);
  const [advertisingAccounts, setAdvertisingAccounts] = useState([]);
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAccounts, setSelectedAccounts] = useState(new Set());
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  
  // Delete confirmation modal states
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [selectedOrderForDelete, setSelectedOrderForDelete] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  
  // Bank Order Modal states for creating orders
  const [bankOrderModalFilters, setBankOrderModalFilters] = useState({
    tagKH: '',
    chotThang: ''
  });
  
  // Bank Order Display Filters for filtering the bank orders table
  const [bankOrderFilters, setBankOrderFilters] = useState({
    searchText: '',
    trangThai: '',
    duyetKH: '',
    duyetVH: '',
    daBank: '',
    filterMonth: new Date().getMonth() + 1, // Tự động chọn tháng hiện tại
    filterYear: new Date().getFullYear() // Tự động chọn năm hiện tại
  });
  const [bankInfo, setBankInfo] = useState({
    bankName: '',
    accountName: '',
    accountNumber: ''
  });
  const [selectedTKQCForBankOrder, setSelectedTKQCForBankOrder] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loadingBankOrderCreation, setLoadingBankOrderCreation] = useState(false);
  
  const { toast } = useToast();

  // Function to check for duplicate thresholds
  const checkThresholdDuplicate = async (idTKQC) => {
    try {
      const response = await api.get(`/thresholds/check-duplicate/${idTKQC}`, {
        params: {
          month: selectedMonth,
          year: selectedYear
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Error checking threshold duplicate:', error);
      return null;
    }
  };

  // Function to show duplicate warning
  const showDuplicateWarning = (duplicateData) => {
    if (duplicateData && duplicateData.warning_message) {
      toast({
        title: "⚠️ Cảnh báo chia trùng ngưỡng",
        description: duplicateData.warning_message,
        variant: "destructive",
        duration: 8000, // Show longer for warning
      });
    }
  };

  useEffect(() => {
    fetchData();
    fetchCurrentUser();
  }, []);

  // Refetch data when month/year changes
  useEffect(() => {
    if (selectedMonth && selectedYear) {
      fetchData();
    }
  }, [selectedMonth, selectedYear]);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/me');
      setCurrentUser(response.data);
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  // Fetch advertising accounts when modal opens
  useEffect(() => {
    if (showAddTKQCModal) {
      fetchAdvertisingAccounts();
      setSearchTerm('');
    }
  }, [showAddTKQCModal]);

  // Filter accounts based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredAccounts(advertisingAccounts);
    } else {
      const filtered = advertisingAccounts.filter(account => 
        account.ten_tk?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.id_tkqc?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.tag_kh?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredAccounts(filtered);
    }
  }, [searchTerm, advertisingAccounts]);

  // Fetch bank orders with filtering from backend
  const fetchBankOrdersWithFilter = async () => {
    try {
      // Build query parameters from filters
      const params = {};
      
      if (bankOrderFilters.searchText?.trim()) {
        params.search = bankOrderFilters.searchText.trim();
      }
      if (bankOrderFilters.trangThai) {
        params.trang_thai = bankOrderFilters.trangThai;
      }
      if (bankOrderFilters.duyetKH) {
        params.duyet_kh = bankOrderFilters.duyetKH;
      }
      if (bankOrderFilters.duyetVH) {
        params.duyet_vh = bankOrderFilters.duyetVH;
      }
      if (bankOrderFilters.daBank) {
        params.da_bank = bankOrderFilters.daBank;
      }
      if (bankOrderFilters.filterMonth) {
        params.month = parseInt(bankOrderFilters.filterMonth);
      }
      if (bankOrderFilters.filterYear) {
        params.year = parseInt(bankOrderFilters.filterYear);
      }
      
      const bankOrderResponse = await api.get('/bank-orders', { params });
      const bankOrderObjects = bankOrderResponse.data || [];
      
      // Convert object format to array format for Handsontable
      const rawBankOrderData = bankOrderObjects.map(order => [
        order.ma_lenh || '',
        order.tieu_de || '',
        order.tong_tien || 0,
        order.trang_thai || 'Chờ duyệt',
        order.duyet_kh || 'Chưa',
        order.duyet_vh || 'Chưa',
        order.ngay_tao ? formatVietnamDateTime(order.ngay_tao) : '',
        order.da_bank || 'Chưa'
      ]);
      
      setBankOrderData(rawBankOrderData);
      setOriginalBankOrderData(rawBankOrderData);
      
    } catch (error) {
      console.error('Error fetching bank orders:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu lệnh bank. Vui lòng thử lại.",
        variant: "destructive",
      });
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch threshold data with month/year filter
      const params = {
        month: selectedMonth,
        year: selectedYear
      };
      const thresholdResponse = await api.get('/thresholds', { params });
      const thresholdObjects = thresholdResponse.data || [];
      
      // Convert object format to array format for Handsontable (removed báo cáo tháng and năm BC columns)
      const rawThresholdData = thresholdObjects.map(threshold => [
        threshold.id_tkqc || '',
        threshold.name || '',
        threshold.tag_kh || '',
        threshold.trang_thai || 'Hoạt động',
        threshold.tong_nguong || 0,
        threshold.phan_tram_chia || 0,
        threshold.chia_vnd || 0,
        threshold.chi_tieu_thang || 0,
        threshold.phan_tram_cat || 0,
        threshold.cat_vnd || 0,
        threshold.chot_thang || 'Chưa chốt',
        threshold.da_tao_lenh || 'Chưa'
      ]);
      
      setOriginalThresholdData(rawThresholdData);
      setThresholdData(rawThresholdData);
      
      // Fetch bank order data with current filters
      await fetchBankOrdersWithFilter();
      
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Không thể tải dữ liệu. Vui lòng thử lại.');
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu. Vui lòng thử lại.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch data without loading screen (for refresh after operations)
  const refreshDataSilently = async () => {
    try {
      setError('');
      
      // Fetch threshold data with month/year filter
      const params = {
        month: selectedMonth,
        year: selectedYear
      };
      const thresholdResponse = await api.get('/thresholds', { params });
      const thresholdObjects = thresholdResponse.data || [];
      
      // Convert object format to array format for Handsontable
      const rawThresholdData = thresholdObjects.map(threshold => [
        threshold.id_tkqc || '',
        threshold.name || '',
        threshold.tag_kh || '',
        threshold.trang_thai || 'Hoạt động',
        threshold.tong_nguong || 0,
        threshold.phan_tram_chia || 0,
        threshold.chia_vnd || 0,
        threshold.chi_tieu_thang || 0,
        threshold.phan_tram_cat || 0,
        threshold.cat_vnd || 0,
        threshold.chot_thang || 'Chưa chốt',
        threshold.da_tao_lenh || 'Chưa'
      ]);
      
      setOriginalThresholdData(rawThresholdData);
      setThresholdData(rawThresholdData);
      
      // Fetch bank order data with current filters
      await fetchBankOrdersWithFilter();
      
    } catch (error) {
      console.error('Error refreshing data:', error);
      // Silent refresh - don't show loading errors unless critical
    }
  };

  const addNewThresholdRow = () => {
    const hotInstance = thresholdTableRef.current?.hotInstance;
    if (hotInstance) {
      hotInstance.alter('insert_row_above', 0);
    }
  };

  const addNewBankOrderRow = () => {
    const newRow = ['', '', 0, 'Chờ duyệt', 'Chưa', 'Chưa', formatVietnamDateTime(new Date()), 'Chưa'];
    setBankOrderData([newRow, ...bankOrderData]);
  };

  const handleAfterChangeThresholds = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = thresholdTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    try {
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData[0] || rowData[1]; // ID TKQC or Name
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Map array data to object format for API (updated for new column structure)
          const thresholdData = {
            id_tkqc: rowData[0] || '',
            name: rowData[1] || '',
            tag_kh: rowData[2] || '',
            trang_thai: rowData[3] || 'Hoạt động',
            tong_nguong: parseFloat(rowData[4]) || 0,
            phan_tram_chia: parseFloat(rowData[5]) || 0,
            chia_vnd: parseFloat(rowData[6]) || 0,
            chi_tieu_thang: parseFloat(rowData[7]) || 0,
            phan_tram_cat: parseFloat(rowData[8]) || 0,
            cat_vnd: parseFloat(rowData[9]) || 0,
            chot_thang: rowData[10] || 'Chưa chốt',
            da_tao_lenh: rowData[11] || 'Chưa',
            month: selectedMonth,
            year: selectedYear
          };
          
          console.log('🔍 Threshold Data being saved:', {
            rowIndex: row,
            prop: prop,
            oldVal: oldVal,
            newVal: newVal,
            processedData: thresholdData
          });
          
          // Find existing threshold by ID TKQC
          const existingThreshold = originalThresholdData.find(originalRow => originalRow[0] === thresholdData.id_tkqc);
          
          if (existingThreshold || thresholdData.id_tkqc) {
            // Check for duplicates before creating/updating
            if (thresholdData.id_tkqc && !existingThreshold) {
              // Check if this is a new threshold that might have duplicates
              const duplicateCheck = await checkThresholdDuplicate(thresholdData.id_tkqc);
              if (duplicateCheck) {
                if (duplicateCheck.has_duplicate) {
                  toast({
                    title: "❌ Lỗi chia trùng",
                    description: `Tài khoản ${thresholdData.id_tkqc} đã có ngưỡng trong tháng ${selectedMonth}/${selectedYear}`,
                    variant: "destructive",
                  });
                  // Revert the change
                  if (!hotInstance.isDestroyed) {
                    hotInstance.setDataAtRowProp(row, prop, oldVal);
                  }
                  continue;
                }
                showDuplicateWarning(duplicateCheck);
              }
            }
            
            // Update existing threshold or create new one with ID
            try {
              await api.post('/thresholds/update-single', thresholdData);
              // Removed success toast - only show on error
            } catch (error) {
              console.error('Error updating threshold:', error);
              const errorMessage = error.response?.data?.detail || "Lỗi khi cập nhật ngưỡng";
              toast({
                title: "Lỗi",
                description: errorMessage,
                variant: "destructive",
              });
              // Revert the change
              if (!hotInstance.isDestroyed) {
                hotInstance.setDataAtRowProp(row, prop, oldVal);
              }
            }
          } else {
            // Create new threshold if we have required data
            const hasRequiredData = thresholdData.id_tkqc && thresholdData.name;
            if (hasRequiredData) {
              // Check for duplicates before creating
              const duplicateCheck = await checkThresholdDuplicate(thresholdData.id_tkqc);
              if (duplicateCheck) {
                if (duplicateCheck.has_duplicate) {
                  toast({
                    title: "❌ Lỗi chia trùng",
                    description: `Tài khoản ${thresholdData.id_tkqc} đã có ngưỡng trong tháng ${selectedMonth}/${selectedYear}`,
                    variant: "destructive",
                  });
                  // Revert the change
                  if (!hotInstance.isDestroyed) {
                    hotInstance.setDataAtRowProp(row, prop, oldVal);
                  }
                  continue;
                }
                showDuplicateWarning(duplicateCheck);
              }
              
              try {
                const response = await api.post('/thresholds', thresholdData);
                // Removed success toast - only show on error
                // Refresh data to get the updated list
                fetchData();
              } catch (error) {
                console.error('Error creating threshold:', error);
                const errorMessage = error.response?.data?.detail || "Lỗi khi tạo ngưỡng mới";
                toast({
                  title: "Lỗi",
                  description: errorMessage,
                  variant: "destructive",
                });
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
      console.error('Error in handleAfterChangeThresholds:', error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi lưu dữ liệu",
        variant: "destructive",
      });
    }
  };

  const handleAfterChangeBankOrders = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    const hotInstance = bankOrderTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    try {
      setSaving(true);
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Only proceed if there's meaningful data
          const hasData = rowData[0] || rowData[1]; // Mã lệnh or Tiêu đề
          if (!hasData && !newVal) {
            continue; // Skip empty rows with no data
          }
          
          // Map array data to object format for API
          const bankOrderData = {
            ma_lenh: rowData[0] || '',
            tieu_de: rowData[1] || '',
            tong_tien: parseFloat(rowData[2]) || 0,
            trang_thai: rowData[3] || 'Chờ duyệt',
            duyet_kh: rowData[4] || 'Chưa',
            duyet_vh: rowData[5] || 'Chưa',
            ngay_tao: rowData[6] ? new Date(rowData[6]).toISOString() : new Date().toISOString(),
            da_bank: rowData[7] || 'Chưa'
          };
          
          console.log('🔍 Bank Order Data being saved:', {
            rowIndex: row,
            prop: prop,
            oldVal: oldVal,
            newVal: newVal,
            processedData: bankOrderData
          });
          
          // Create or update bank order
          try {
            await api.post('/bank-orders/update-single', bankOrderData);
            toast({
              title: "Đã lưu",
              description: `Đã cập nhật lệnh bank ${bankOrderData.ma_lenh || 'mới'}`,
              variant: "default",
            });
          } catch (error) {
            console.error('Error updating bank order:', error);
            toast({
              title: "Lỗi",
              description: "Lỗi khi cập nhật lệnh bank",
              variant: "destructive",
            });
            // Revert the change
            if (!hotInstance.isDestroyed) {
              hotInstance.setDataAtRowProp(row, prop, oldVal);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error in handleAfterChangeBankOrders:', error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi lưu dữ liệu",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveThresholdData = async () => {
    try {
      setError('');
      setSuccessMessage('');
      
      const hotInstance = thresholdTableRef.current?.hotInstance;
      if (!hotInstance) return;
      
      const data = hotInstance.getData();
      const cleanedData = data.filter(row => row.some(cell => cell !== null && cell !== ''));
      
      console.log('Saving threshold data:', cleanedData); // Debug log
      
      const response = await api.post('/thresholds/bulk-update', { data: cleanedData });
      console.log('Save response:', response.data); // Debug log
      
      // Removed success toast and message - only show on error
      
      // Refresh data after save
      await fetchData();
      
    } catch (error) {
      console.error('Error saving threshold data:', error);
      const errorMessage = error.response?.data?.detail || 'Không thể lưu dữ liệu. Vui lòng thử lại.';
      setError(errorMessage);
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const saveBankOrderData = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccessMessage('');
      
      const hotInstance = bankOrderTableRef.current?.hotInstance;
      if (!hotInstance) return;
      
      const data = hotInstance.getData();
      const cleanedData = data.filter(row => row.some(cell => cell !== null && cell !== ''));
      
      await api.post('/bank-orders/bulk-update', { data: cleanedData });
      
      setSuccessMessage('Dữ liệu lệnh bank đã được lưu thành công!');
      toast({
        title: "Thành công",
        description: "Dữ liệu lệnh bank đã được lưu thành công!",
        variant: "default",
      });
      
      await fetchData();
      
    } catch (error) {
      console.error('Error saving bank order data:', error);
      const errorMessage = error.response?.data?.detail || 'Không thể lưu dữ liệu. Vui lòng thử lại.';
      setError(errorMessage);
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Filter function for threshold data
  const applyFilters = () => {
    let filteredData = [...originalThresholdData];

    // Search filter (ID TKQC, Name, Tag KH)
    if (filters.searchText.trim()) {
      const searchLower = filters.searchText.toLowerCase().trim();
      filteredData = filteredData.filter(row => {
        const idTkqc = (row[0] || '').toString().toLowerCase();
        const name = (row[1] || '').toString().toLowerCase();
        const tagKh = (row[2] || '').toString().toLowerCase();
        
        return idTkqc.includes(searchLower) || 
               name.includes(searchLower) || 
               tagKh.includes(searchLower);
      });
    }

    // Status filter
    if (filters.trangThai) {
      filteredData = filteredData.filter(row => row[3] === filters.trangThai);
    }

    // Chốt tháng filter
    if (filters.chotThang) {
      filteredData = filteredData.filter(row => row[12] === filters.chotThang);
    }

    // Month filter (based on Báo cáo tháng column - index 10)
    if (filters.month) {
      const targetMonth = `Tháng ${filters.month}`;
      filteredData = filteredData.filter(row => {
        const baoCaoThang = row[10] || ''; // Index 10 is "Báo cáo tháng"
        return baoCaoThang === targetMonth;
      });
    }

    // Year filter (based on Năm BC column - index 11)
    if (filters.year) {
      const targetYear = filters.year;
      filteredData = filteredData.filter(row => {
        const namBC = (row[11] || '').toString(); // Index 11 is "Năm BC"
        return namBC === targetYear;
      });
    }

    setThresholdData(filteredData);
  };

  // Apply bank order filters by fetching from backend
  const applyBankOrderFilters = async () => {
    await fetchBankOrdersWithFilter();
  };

  // Apply bank order filters when filter values change
  useEffect(() => {
    const applyFilters = async () => {
      await applyBankOrderFilters();
    };
    applyFilters();
  }, [bankOrderFilters]);

  // Clear bank order filters
  const clearBankOrderFilters = () => {
    setBankOrderFilters({
      searchText: '',
      trangThai: '',
      duyetKH: '',
      duyetVH: '',
      daBank: '',
      filterMonth: new Date().getMonth() + 1, // Reset về tháng hiện tại
      filterYear: new Date().getFullYear() // Reset về năm hiện tại
    });
  };

  // Update total amount when bank order modal filters change
  useEffect(() => {
    if (showCreateBankOrderModal) {
      const filteredTKQC = getFilteredTKQCForBankOrder();
      setSelectedTKQCForBankOrder(filteredTKQC);
      setTotalAmount(calculateTotalAmount(filteredTKQC));
    }
  }, [bankOrderModalFilters, originalThresholdData, showCreateBankOrderModal]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      searchText: '',
      trangThai: '',
      chotThang: '',
      month: '',
      year: ''
    });
  };

  // Generate year options (current year ± 5 years)
  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear - 5; i <= currentYear + 5; i++) {
      years.push(i);
    }
    return years;
  };

  // Generate month options
  const monthOptions = [
    { value: '1', label: 'Tháng 1' },
    { value: '2', label: 'Tháng 2' },
    { value: '3', label: 'Tháng 3' },
    { value: '4', label: 'Tháng 4' },
    { value: '5', label: 'Tháng 5' },
    { value: '6', label: 'Tháng 6' },
    { value: '7', label: 'Tháng 7' },
    { value: '8', label: 'Tháng 8' },
    { value: '9', label: 'Tháng 9' },
    { value: '10', label: 'Tháng 10' },
    { value: '11', label: 'Tháng 11' },
    { value: '12', label: 'Tháng 12' }
  ];

  // Fetch advertising accounts
  const fetchAdvertisingAccounts = async () => {
    try {
      setLoadingAccounts(true);
      const response = await api.get('/advertising-accounts');
      setAdvertisingAccounts(response.data || []);
      setFilteredAccounts(response.data || []);
    } catch (error) {
      console.error('Error fetching advertising accounts:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách tài khoản quảng cáo",
        variant: "destructive",
      });
    } finally {
      setLoadingAccounts(false);
    }
  };

  // Handle account selection
  const handleAccountToggle = (accountId) => {
    const newSelected = new Set(selectedAccounts);
    if (newSelected.has(accountId)) {
      newSelected.delete(accountId);
    } else {
      newSelected.add(accountId);
    }
    setSelectedAccounts(newSelected);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedAccounts.size === filteredAccounts.length) {
      setSelectedAccounts(new Set());
    } else {
      setSelectedAccounts(new Set(filteredAccounts.map(acc => acc.id)));
    }
  };

  // Handle add TKQC to threshold table
  const handleAddTKQC = async () => {
    if (selectedAccounts.size === 0) {
      toast({
        title: "Thông báo",
        description: "Vui lòng chọn ít nhất một tài khoản",
        variant: "destructive",
      });
      return;
    }

    try {
      const selectedAccountIds = Array.from(selectedAccounts);
      const accountsToAdd = advertisingAccounts.filter(acc => selectedAccountIds.includes(acc.id));
      
      let addedCount = 0;
      let existingCount = 0;
      let errorCount = 0;

      for (const account of accountsToAdd) {
        try {
          // Check if this TKQC already exists
          const existingTKQC = originalThresholdData.find(row => row[0] === account.id_tkqc);
          if (existingTKQC) {
            existingCount++;
            continue;
          }

          // Create new threshold object to save directly to backend
          const newThresholdData = {
            id_tkqc: account.id_tkqc || '',
            name: account.ten_tk || '',
            tag_kh: account.tag_kh || '',
            trang_thai: 'Hoạt động',
            tong_nguong: 0,
            phan_tram_chia: 0,
            chia_vnd: 0,
            chi_tieu_thang: 0,
            phan_tram_cat: 0,
            cat_vnd: 0,
            bao_cao_thang: 0,
            nam_bc: new Date().getFullYear(),
            chot_thang: 'Chưa chốt',
            da_tao_lenh: 'Chưa'
          };

          console.log('Creating new threshold:', newThresholdData); // Debug log

          // Save directly to backend first
          const response = await api.post('/thresholds', newThresholdData);
          console.log('Create threshold response:', response.data); // Debug log
          
          addedCount++;
          
        } catch (error) {
          console.error(`Error adding TKQC ${account.id_tkqc}:`, error);
          errorCount++;
        }
      }

      // Only show message if there are errors or existing items
      if (existingCount > 0 || errorCount > 0) {
        let message = '';
        if (existingCount > 0) {
          message += `${existingCount} TKQC đã tồn tại. `;
        }
        if (errorCount > 0) {
          message += `${errorCount} TKQC gặp lỗi khi thêm.`;
        }

        toast({
          title: "Thông báo",
          description: message.trim(),
          variant: "destructive",
        });
      }

      // Refresh data to show the new records
      if (addedCount > 0) {
        await fetchData();
      }

      // Close modal and reset
      setShowAddTKQCModal(false);
      setSelectedAccounts(new Set());
      setSearchTerm('');
      
    } catch (error) {
      console.error('Error adding TKQCs:', error);
      const errorMessage = error.response?.data?.detail || 'Không thể thêm TKQC. Vui lòng thử lại.';
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // Close modal
  const handleCloseModal = () => {
    setShowAddTKQCModal(false);
    setSelectedAccounts(new Set());
    setSearchTerm('');
  };

  // Bank Order Modal Functions
  const handleCloseBankOrderModal = () => {
    setShowCreateBankOrderModal(false);
    setBankOrderModalFilters({
      tagKH: '',
      chotThang: '',
      thang: '',
      nam: ''
    });
    setBankInfo({
      bankName: '',
      accountName: '',
      accountNumber: ''
    });
    setSelectedTKQCForBankOrder([]);
    setTotalAmount(0);
  };

  const handleBankOrderModalFilterChange = (key, value) => {
    setBankOrderModalFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleBankInfoChange = (key, value) => {
    setBankInfo(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Filter TKQC based on bank order modal filters
  const getFilteredTKQCForBankOrder = () => {
    let filtered = [...originalThresholdData];

    // Tag KH filter
    if (bankOrderModalFilters.tagKH) {
      filtered = filtered.filter(row => row[2] === bankOrderModalFilters.tagKH);
    }

    // Chốt tháng filter
    if (bankOrderModalFilters.chotThang) {
      filtered = filtered.filter(row => row[12] === bankOrderModalFilters.chotThang);
    }

    // Tháng filter
    if (bankOrderModalFilters.thang) {
      const targetMonth = `Tháng ${bankOrderModalFilters.thang}`;
      filtered = filtered.filter(row => row[10] === targetMonth);
    }

    // Năm filter
    if (bankOrderModalFilters.nam) {
      filtered = filtered.filter(row => row[11] == bankOrderModalFilters.nam);
    }

    return filtered;
  };

  // Calculate total amount from selected TKQC
  const calculateTotalAmount = (tkqcList) => {
    return tkqcList.reduce((total, tkqc) => {
      const chiaVND = parseFloat(tkqc[6]) || 0; // Index 6 is "Chia (VND)"
      return total + chiaVND;
    }, 0);
  };

  // Handle create bank order
  const handleCreateBankOrder = async () => {
    // Validate form
    if (!bankOrderModalFilters.tagKH) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn TAG KH",
        variant: "destructive",
      });
      return;
    }

    if (selectedTKQCForBankOrder.length === 0) {
      toast({
        title: "Lỗi", 
        description: "Vui lòng chọn ít nhất một TKQC",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoadingBankOrderCreation(true);

      // Generate unique order code with format BKxxxxxxxxxxxxx (BK + 13 random digits)
      const generateOrderCode = () => {
        const timestamp = Date.now().toString(); // Get current timestamp
        const randomSuffix = Math.floor(Math.random() * 100000).toString().padStart(5, '0'); // 5 random digits
        return `BK${timestamp}${randomSuffix}`.substring(0, 15); // Ensure total length is 15 (BK + 13 digits)
      };
      const orderCode = generateOrderCode();
      
      // Generate title with format "Lệnh Bank [TAG_KH]"
      const orderTitle = `Lệnh Bank ${bankOrderModalFilters.tagKH}`;

      // Create bank order data
      const bankOrderData = {
        ma_lenh: orderCode,
        tieu_de: orderTitle,
        tong_tien: totalAmount,
        trang_thai: 'Chờ duyệt',
        duyet_kh: 'Chưa',
        duyet_vh: 'Chưa',
        // Không gửi ngay_tao, để backend tự set với vietnam_now_naive()
        da_bank: 'Chưa',
        // Thêm thông tin ngân hàng
        bank_name: bankInfo.bankName,
        account_name: bankInfo.accountName,
        account_number: bankInfo.accountNumber,
        // Thêm tag_kh để tự động cập nhật threshold status
        tag_kh: bankOrderModalFilters.tagKH
      };

      console.log('Creating bank order:', bankOrderData);

      // Call API to create bank order
      const response = await api.post('/bank-orders', bankOrderData);

      toast({
        title: "Thành công",
        description: `Đã tạo lệnh bank ${orderCode} (${orderTitle}) với tổng tiền ${totalAmount.toLocaleString('vi-VN')} VND. Trạng thái các TKQC với TAG KH '${bankOrderModalFilters.tagKH}' đã được cập nhật thành 'Đã tạo: ${orderCode}'.`,
        variant: "default",
      });

      // Refresh data
      await fetchData();

      // Close modal
      handleCloseBankOrderModal();

    } catch (error) {
      console.error('Error creating bank order:', error);
      const errorMessage = error.response?.data?.detail || 'Không thể tạo lệnh bank. Vui lòng thử lại.';
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoadingBankOrderCreation(false);
    }
  };

  // Handle update bank order
  const handleUpdateBankOrder = async (index, field, value) => {
    try {
      const updatedData = [...bankOrderData];
      const fieldIndex = {
        'ma_lenh': 0,
        'tieu_de': 1,
        'tong_tien': 2,
        'trang_thai': 3,
        'duyet_kh': 4,
        'duyet_vh': 5,
        'ngay_tao': 6,
        'da_bank': 7
      };
      
      updatedData[index][fieldIndex[field]] = value;
      setBankOrderData(updatedData);

      // Map array data to object format for API
      const rowData = updatedData[index];
      const bankOrderData = {
        ma_lenh: rowData[0] || '',
        tieu_de: rowData[1] || '',
        tong_tien: parseFloat(rowData[2]) || 0,
        trang_thai: rowData[3] || 'Chờ duyệt',
        duyet_kh: rowData[4] || 'Chưa',
        duyet_vh: rowData[5] || 'Chưa',
        ngay_tao: rowData[6] ? new Date(rowData[6]).toISOString() : new Date().toISOString(),
        da_bank: rowData[7] || 'Chưa'
      };

      await api.post('/bank-orders/update-single', bankOrderData);
      toast({
        title: "Đã lưu",
        description: `Đã cập nhật lệnh bank ${bankOrderData.ma_lenh || 'mới'}`,
        variant: "default",
      });

    } catch (error) {
      console.error('Error updating bank order:', error);
      toast({
        title: "Lỗi",
        description: "Lỗi khi cập nhật lệnh bank",
        variant: "destructive",
      });
    }
  };

  // Show delete confirmation modal
  const showDeleteConfirmation = (index) => {
    const orderToDelete = bankOrderData[index];
    setSelectedOrderForDelete({ index, order: orderToDelete });
    setShowDeleteConfirmModal(true);
  };

  // Close delete confirmation modal
  const closeDeleteConfirmModal = () => {
    setShowDeleteConfirmModal(false);
    setSelectedOrderForDelete(null);
    setDeletingOrder(false);
  };

  // Handle delete bank order (actual deletion)
  const handleDeleteBankOrder = async () => {
    if (!selectedOrderForDelete) return;
    
    try {
      setDeletingOrder(true);
      const { index, order } = selectedOrderForDelete;
      const maLenh = order[0]; // Mã lệnh is in column 0
      
      if (maLenh) {
        await api.delete(`/bank-orders/${maLenh}`);
      }
      
      // Remove from local state
      const updatedData = bankOrderData.filter((_, i) => i !== index);
      setBankOrderData(updatedData);
      
      toast({
        title: "Thành công",
        description: "Đã xóa lệnh bank",
        variant: "default",
      });
      
      // Close modal
      closeDeleteConfirmModal();
      
    } catch (error) {
      console.error('Error deleting bank order:', error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi xóa lệnh bank",
        variant: "destructive",
      });
      setDeletingOrder(false);
    }
  };

  // Generate unique tag KH options
  const getUniqueTagKH = () => {
    const tags = new Set();
    originalThresholdData.forEach(row => {
      if (row[2]) tags.add(row[2]); // Index 2 is Tag KH
    });
    return Array.from(tags).sort();
  };

  // Function to show bank order detail modal
  const handleViewBankOrderDetail = async (order, index) => {
    try {
      setLoadingBankOrderDetail(true);
      setSelectedBankOrderForDetail({ order, index });
      setShowBankOrderDetailModal(true);

      // Get detailed information
      const maLenh = order[0];
      if (maLenh) {
        // Fetch bank order details from API
        const response = await api.get(`/bank-orders/${maLenh}/detail`);
        setBankOrderDetailData(response.data);
      } else {
        setBankOrderDetailData({
          bankOrder: {
            ma_lenh: order[0] || '',
            tieu_de: order[1] || '',
            tong_tien: order[2] || 0,
            trang_thai: order[3] || 'Chờ duyệt',
            duyet_kh: order[4] || 'Chưa',
            duyet_vh: order[5] || 'Chưa',
            ngay_tao: order[6] || '',
            da_bank: order[7] || 'Chưa'
          },
          createdBy: null,
          relatedAccounts: [],
          bankSettings: []
        });
      }
    } catch (error) {
      console.error('Error fetching bank order detail:', error);
      // Set basic data even if API fails
      setBankOrderDetailData({
        bankOrder: {
          ma_lenh: order[0] || '',
          tieu_de: order[1] || '',
          tong_tien: order[2] || 0,
          trang_thai: order[3] || 'Chờ duyệt',
          duyet_kh: order[4] || 'Chưa',
          duyet_vh: order[5] || 'Chưa',
          ngay_tao: order[6] || '',
          da_bank: order[7] || 'Chưa'
        },
        createdBy: null,
        relatedAccounts: [],
        bankSettings: []
      });
      toast({
        title: "Thông báo",
        description: "Không thể tải đầy đủ thông tin chi tiết, hiển thị thông tin cơ bản",
        variant: "default",
      });
    } finally {
      setLoadingBankOrderDetail(false);
    }
  };

  // Function to handle approval
  const handleApproval = async (approvalType) => {
    if (!selectedBankOrderForDetail || !bankOrderDetailData) return;
    
    try {
      const maLenh = selectedBankOrderForDetail.order[0];
      const response = await api.post(`/bank-orders/${maLenh}/approve`, {
        approval_type: approvalType // 'duyet_kh' or 'duyet_vh'
      });
      
      toast({
        title: "Thành công",
        description: `Đã duyệt ${approvalType === 'duyet_kh' ? 'QL Vận Hành' : 'QL Kế Toán'}`,
        variant: "default",
      });
      
      // Check if both approvals are now complete after this approval
      const updatedBankOrder = response.data;
      
      // If both are approved, show notification about automatic bank status update
      if (updatedBankOrder.duyet_kh === 'Đã duyệt' && updatedBankOrder.duyet_vh === 'Đã duyệt' && updatedBankOrder.da_bank === 'Đã bank') {
        toast({
          title: "Thông báo",
          description: "Cả hai duyệt đã hoàn thành, trạng thái 'Đã bank' đã được tự động cập nhật",
          variant: "default",
        });
      }
      
      // Refresh data
      await fetchData();
      // Reload detail modal
      await handleViewBankOrderDetail(selectedBankOrderForDetail.order, selectedBankOrderForDetail.index);
      
    } catch (error) {
      console.error('Error approving bank order:', error);
      const errorMessage = error.response?.data?.detail || 'Không thể duyệt lệnh bank';
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // Check if current user can approve specific type
  const canApprove = (approvalType) => {
    if (!currentUser) return false;
    
    const userCapBac = currentUser.cap_bac?.toLowerCase() || '';
    const userType = currentUser.user_type || '';
    
    // Admin can approve everything
    if (userType === 'admin') {
      return true;
    }
    
    // Giám đốc can approve everything
    if (userCapBac === 'giám đốc') {
      return true;
    }
    
    if (approvalType === 'duyet_kh') {
      // "quản lý vận hành" can approve QL Vận Hành
      return userCapBac === 'quản lý vận hành';
    } else if (approvalType === 'duyet_vh') {
      // "quản lý kế toán" can approve QL Kế Toán  
      return userCapBac === 'quản lý kế toán';
    }
    
    return false;
  };

  // Close bank order detail modal
  const handleCloseBankOrderDetailModal = () => {
    setShowBankOrderDetailModal(false);
    setSelectedBankOrderForDetail(null);
    setBankOrderDetailData(null);
  };

  // BankOrderRow Component
  const BankOrderRow = ({ order, index, readOnly, onUpdate, onDelete, onViewDetail }) => {
    // Remove editing functionality - disable inline editing
    const getStatusBadge = (status) => {
      const statusConfig = {
        'Chờ duyệt': 'bg-yellow-100 text-yellow-800 border-yellow-200',
        'Đã duyệt': 'bg-green-100 text-green-800 border-green-200',
        'Từ chối': 'bg-red-100 text-red-800 border-red-200',
        'Hoàn thành': 'bg-blue-100 text-blue-800 border-blue-200'
      };
      const colorClass = statusConfig[status] || 'bg-gray-100 text-gray-800 border-gray-200';
      return (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${colorClass}`}>
          {status || 'Chờ duyệt'}
        </span>
      );
    };

    const getApprovalBadge = (status) => {
      const colorClass = status === 'Đã duyệt' || status === 'Có' || status === 'Done' 
        ? 'bg-green-100 text-green-800 border-green-200'
        : 'bg-gray-100 text-gray-800 border-gray-200';
      return (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${colorClass}`}>
          {status || 'Chưa'}
        </span>
      );
    };

    return (
      <tr key={index} className="hover:bg-gray-50">
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          {order[0] || '-'}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          {order[1] || '-'}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          {typeof order[2] === 'number' ? order[2].toLocaleString('vi-VN') + ' đ' : (order[2] || '-')}
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          {getStatusBadge(order[3])}
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          {getApprovalBadge(order[4])}
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          {getApprovalBadge(order[5])}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          {order[6] || '-'}
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          {getApprovalBadge(order[7])}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
          <div className="flex space-x-2">
            <button
              onClick={() => onViewDetail(order, index)}
              className="text-blue-600 hover:text-blue-900 p-1"
              title="Xem chi tiết"
            >
              <i className="fas fa-eye"></i>
            </button>
            {!readOnly && (
              <button
                onClick={() => onDelete(index)}
                className="text-red-600 hover:text-red-900 p-1"
                title="Xóa"
              >
                <i className="fas fa-trash"></i>
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  // Threshold columns (removed báo cáo tháng and năm BC columns)
  const thresholdColumns = [
    { data: 0, title: 'ID TKQC', type: 'text', width: 120 },
    { data: 1, title: 'Name', type: 'text', width: 200 },
    { data: 2, title: 'Tag KH', type: 'text', width: 120 },
    { 
      data: 3, 
      title: 'Trạng thái', 
      type: 'dropdown', 
      source: ['Hoạt động', 'Tạm dừng', 'Khóa'], 
      width: 120,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const statusConfig = {
          'Hoạt động': { color: 'bg-green-100 text-green-800 border-green-200' },
          'Tạm dừng': { color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
          'Khóa': { color: 'bg-red-100 text-red-800 border-red-200' }
        };
        
        const config = statusConfig[value] || { color: 'bg-gray-100 text-gray-800 border-gray-200' };
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Hoạt động'}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Hoạt động'}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { data: 4, title: 'Tổng ngưỡng', type: 'numeric', numericFormat: { pattern: '0,0', culture: 'vi-VN' }, width: 120 },
    { 
      data: 5, 
      title: '% Chia', 
      type: 'numeric', 
      numericFormat: { pattern: '0.00' }, 
      width: 100,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value ? `${parseFloat(value).toFixed(2)}%` : '0.00%';
        td.innerHTML = displayValue;
        td.style.textAlign = 'right';
        return td;
      }
    },
    { data: 6, title: 'Chia (VND)', type: 'numeric', numericFormat: { pattern: '0,0', culture: 'vi-VN' }, width: 120 },
    { data: 7, title: 'Chi tiêu tháng', type: 'numeric', numericFormat: { pattern: '0,0', culture: 'vi-VN' }, width: 130 },
    { 
      data: 8, 
      title: '% Cắt', 
      type: 'numeric', 
      numericFormat: { pattern: '0.00' }, 
      width: 100,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const displayValue = value ? `${parseFloat(value).toFixed(2)}%` : '0.00%';
        td.innerHTML = displayValue;
        td.style.textAlign = 'right';
        return td;
      }
    },
    { data: 9, title: 'Cắt (VND)', type: 'numeric', numericFormat: { pattern: '0,0', culture: 'vi-VN' }, width: 120 },
    { 
      data: 10, 
      title: 'Chốt tháng', 
      type: 'dropdown', 
      source: ['Chưa chốt', 'Đã chốt'], 
      width: 120,
      renderer: (instance, td, row, col, prop, value, cellProperties) => {
        const statusConfig = {
          'Chưa chốt': { color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
          'Đã chốt': { color: 'bg-green-100 text-green-800 border-green-200' }
        };
        
        const config = statusConfig[value] || { color: 'bg-gray-100 text-gray-800 border-gray-200' };
        
        if (readOnly) {
          td.innerHTML = `<div style="display: flex; align-items: center;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Chưa chốt'}
            </span>
          </div>`;
        } else {
          td.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}">
              ${value || 'Chưa chốt'}
            </span>
            <span class="dropdown-arrow" style="color: #2196f3; font-size: 10px;">▼</span>
          </div>`;
        }
        return td;
      }
    },
    { data: 11, title: 'Đã tạo lệnh', type: 'text', width: 120 }
  ];

  // Bank Order columns
  const bankOrderColumns = [
    { data: 0, title: 'Mã lệnh', type: 'text', width: 120 },
    { data: 1, title: 'Tiêu đề', type: 'text', width: 250 },
    { data: 2, title: 'Tổng tiền', type: 'numeric', numericFormat: { pattern: '0,0', culture: 'vi-VN' }, width: 120 },
    { data: 3, title: 'Trạng thái', type: 'dropdown', source: ['Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Hoàn thành'], width: 120 },
    { data: 4, title: 'QL Vận Hành', type: 'text', width: 100 },
    { data: 5, title: 'QL Kế Toán', type: 'text', width: 100 },
    { data: 6, title: 'Ngày tạo', type: 'date', dateFormat: 'DD/MM/YYYY', width: 120 },
    { data: 7, title: 'Đã bank', type: 'text', width: 100 }
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#1976d2' }}></i>
        <div style={{ marginTop: '1rem', color: '#666' }}>Đang tải dữ liệu...</div>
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

      {/* Tab Navigation */}
      <div style={{ 
        borderBottom: '1px solid #e0e0e0',
        display: 'flex',
        width: '100%'
      }}>
        <button
          onClick={() => setActiveTab('thresholds')}
          style={{
            flex: 1,
            padding: '1rem 2rem',
            border: 'none',
            background: activeTab === 'thresholds' ? 'transparent' : 'transparent',
            borderBottom: activeTab === 'thresholds' ? '2px solid #1976d2' : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'thresholds' ? '600' : '400',
            color: activeTab === 'thresholds' ? '#1976d2' : '#666',
            transition: 'all 0.3s ease',
            textAlign: 'center'
          }}
        >
          <i className="fas fa-sliders-h" style={{ marginRight: '0.5rem' }}></i>
          QL Ngưỡng
        </button>
        <button
          onClick={() => setActiveTab('bank-orders')}
          style={{
            flex: 1,
            padding: '1rem 2rem',
            border: 'none',
            background: activeTab === 'bank-orders' ? 'transparent' : 'transparent',
            borderBottom: activeTab === 'bank-orders' ? '2px solid #1976d2' : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'bank-orders' ? '600' : '400',
            color: activeTab === 'bank-orders' ? '#1976d2' : '#666',
            transition: 'all 0.3s ease',
            textAlign: 'center'
          }}
        >
          <i className="fas fa-university" style={{ marginRight: '0.5rem' }}></i>
          Lệnh Bank
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div style={{ 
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

      {/* Tab Content */}
      {activeTab === 'thresholds' && (
        <div>
          {/* Filter Section */}
          <div style={{
            padding: '1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            border: '1px solid #e9ecef'
          }}>
            <div style={{ 
              margin: '0 0 1rem 0', 
              fontSize: '0.95rem', 
              fontWeight: '600', 
              color: '#495057',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <i className="fas fa-filter"></i>
                Bộ lọc
              </div>
              
              {/* Data Display Info */}
              <div className="text-sm text-gray-500">
                <i className="fas fa-calendar-alt mr-1"></i>
                Hiển thị dữ liệu: {selectedMonth}/{selectedYear}
              </div>
            </div>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              alignItems: 'end'
            }}>
              {/* Search Input */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Tìm kiếm (ID TKQC, Name, Tag KH)
                </label>
                <input
                  type="text"
                  value={filters.searchText}
                  onChange={(e) => handleFilterChange('searchText', e.target.value)}
                  placeholder="Nhập từ khóa tìm kiếm..."
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#1976d2'}
                  onBlur={(e) => e.target.style.borderColor = '#ced4da'}
                />
              </div>

              {/* Status Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Trạng thái
                </label>
                <select
                  value={filters.trangThai}
                  onChange={(e) => handleFilterChange('trangThai', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="Hoạt động">Hoạt động</option>
                  <option value="Tạm dừng">Tạm dừng</option>
                  <option value="Khóa">Khóa</option>
                </select>
              </div>

              {/* Chốt tháng Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Chốt tháng
                </label>
                <select
                  value={filters.chotThang}
                  onChange={(e) => handleFilterChange('chotThang', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Tất cả</option>
                  <option value="Chưa chốt">Chưa chốt</option>
                  <option value="Đã chốt">Đã chốt</option>
                </select>
              </div>

              {/* Month Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Tháng
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {Array.from({length: 12}, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Tháng {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Năm
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {Array.from({length: 10}, (_, i) => {
                    const year = new Date().getFullYear() - 2 + i;
                    return (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    );
                  })}
                </select>
              </div>

            </div>

            {/* Filter Results Info */}
            <div style={{
              marginTop: '0.75rem',
              fontSize: '0.85rem',
              color: '#6c757d',
              fontStyle: 'italic'
            }}>
              Hiển thị {thresholdData.length} / {originalThresholdData.length} kết quả
            </div>
          </div>

          {!readOnly && (
            <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setShowAddTKQCModal(true)}
                style={{
                  padding: '0.4rem 0.8rem',
                  background: 'linear-gradient(135deg, #2196f3 0%, #1976d2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  boxShadow: '0 1px 4px rgba(33, 150, 243, 0.3)',
                  height: '30px'
                }}
              >
                <i className="fas fa-plus-circle" style={{ marginRight: '0.4rem', fontSize: '0.7rem' }}></i>
                Thêm/Xóa TKQC
              </button>

            </div>
          )}

          <div className="table-container">
            <HotTable
              ref={thresholdTableRef}
              data={thresholdData}
              columns={thresholdColumns}
              colHeaders={true}
              rowHeaders={true}
              width="100%"
              height="1000"
              manualColumnResize={true}
              manualRowResize={true}
              contextMenu={!readOnly ? {
                items: {
                  "row_above": {
                    name: 'Thêm hàng phía trên',
                    callback: function(key, selection, clickEvent) {
                      this.alter('insert_row_above', selection[0].start.row);
                    }
                  },
                  "row_below": {
                    name: 'Thêm hàng phía dưới',
                    callback: function(key, selection, clickEvent) {
                      this.alter('insert_row_below', selection[0].start.row);
                    }
                  },
                  "remove_row": {
                    name: 'Xóa hàng',
                    callback: async function(key, selection, clickEvent) {
                      const hotInstance = thresholdTableRef.current?.hotInstance;
                      if (!hotInstance) return;
                      
                      const selectedRows = selection.map(sel => sel.start.row);
                      
                      try {
                        // Delete from backend first
                        for (const rowIndex of selectedRows) {
                          const rowData = hotInstance.getSourceDataAtRow(rowIndex);
                          const idTkqc = rowData[0]; // ID TKQC is in column 0
                          
                          if (idTkqc) {
                            try {
                              await api.delete(`/thresholds/${idTkqc}`);
                              console.log(`Deleted threshold with ID: ${idTkqc}`);
                            } catch (error) {
                              console.error(`Failed to delete threshold ${idTkqc}:`, error);
                              toast({
                                title: "Lỗi",
                                description: `Không thể xóa ngưỡng ${idTkqc}`,
                                variant: "destructive",
                              });
                            }
                          }
                        }
                        
                        // Remove rows from table (UI only - no refresh needed)
                        hotInstance.alter('remove_row', selectedRows[0], selectedRows.length);
                        
                        // No refresh - avoid any loading screen
                        
                      } catch (error) {
                        console.error('Error deleting rows:', error);
                        toast({
                          title: "Lỗi",
                          description: "Có lỗi xảy ra khi xóa dữ liệu",
                          variant: "destructive",
                        });
                      }
                    }
                  },
                  "hsep1": "---------",
                  "copy": {
                    name: 'Sao chép'
                  },
                  "cut": {
                    name: 'Cắt'
                  }
                }
              } : false}
              readOnly={readOnly}
              stretchH="all"
              licenseKey="non-commercial-and-evaluation"
              className="handsontable-custom"
              afterChange={handleAfterChangeThresholds}
            />
          </div>
        </div>
      )}

      {activeTab === 'bank-orders' && (
        <div>
          {/* Bank Order Filter Section */}
          <div style={{
            padding: '1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            border: '1px solid #e9ecef'
          }}>
            <div style={{ 
              margin: '0 0 1rem 0', 
              fontSize: '0.95rem', 
              fontWeight: '600', 
              color: '#495057',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <i className="fas fa-filter"></i>
                Bộ lọc lệnh Bank
              </div>
              
              {/* Data Display Info */}
              <div className="text-sm text-gray-500">
                <i className="fas fa-calendar-alt mr-1"></i>
                Hiển thị dữ liệu: Tháng {bankOrderFilters.filterMonth}/{bankOrderFilters.filterYear}
              </div>
            </div>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              alignItems: 'end'
            }}>
              {/* Search Input */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Tìm kiếm (Mã lệnh, Tiêu đề)
                </label>
                <input
                  type="text"
                  value={bankOrderFilters.searchText}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, searchText: e.target.value}))}
                  placeholder="Nhập từ khóa tìm kiếm..."
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#1976d2'}
                  onBlur={(e) => e.target.style.borderColor = '#ced4da'}
                />
              </div>

              {/* Status Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Trạng thái
                </label>
                <select
                  value={bankOrderFilters.trangThai}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, trangThai: e.target.value}))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="Chờ duyệt">Chờ duyệt</option>
                  <option value="Đã duyệt">Đã duyệt</option>
                  <option value="Từ chối">Từ chối</option>
                  <option value="Hoàn thành">Hoàn thành</option>
                </select>
              </div>

              {/* Duyet KH Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  QL Vận Hành
                </label>
                <select
                  value={bankOrderFilters.duyetKH}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, duyetKH: e.target.value}))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Tất cả</option>
                  <option value="Chưa">Chưa</option>
                  <option value="Đã duyệt">Đã duyệt</option>
                </select>
              </div>

              {/* Duyet VH Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  QL Kế Toán
                </label>
                <select
                  value={bankOrderFilters.duyetVH}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, duyetVH: e.target.value}))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Tất cả</option>
                  <option value="Chưa">Chưa</option>
                  <option value="Đã duyệt">Đã duyệt</option>
                </select>
              </div>

              {/* Da Bank Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Đã Bank
                </label>
                <select
                  value={bankOrderFilters.daBank}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, daBank: e.target.value}))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Tất cả</option>
                  <option value="Chưa">Chưa</option>
                  <option value="Đã bank">Đã bank</option>
                </select>
              </div>

              {/* Month Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Tháng
                </label>
                <select
                  value={bankOrderFilters.filterMonth}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, filterMonth: e.target.value}))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {Array.from({length: 12}, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Tháng {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year Filter */}
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.25rem', 
                  fontSize: '0.85rem', 
                  fontWeight: '500',
                  color: '#495057'
                }}>
                  Năm
                </label>
                <select
                  value={bankOrderFilters.filterYear}
                  onChange={(e) => setBankOrderFilters(prev => ({...prev, filterYear: e.target.value}))}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #ced4da',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    outline: 'none',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {Array.from({length: 10}, (_, i) => {
                    const year = new Date().getFullYear() - 2 + i;
                    return (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    );
                  })}
                </select>
              </div>

            </div>

            {/* Filter Results Info */}
            <div style={{
              marginTop: '0.75rem',
              fontSize: '0.85rem',
              color: '#6c757d',
              fontStyle: 'italic'
            }}>
              Hiển thị {bankOrderData.length} / {originalBankOrderData.length} kết quả
            </div>
          </div>

          {/* Header Section */}
          <div className="bg-white rounded-lg p-6 mb-6 border border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-university text-blue-600"></i>
                Danh sách lệnh Bank ({bankOrderData.length})
              </h3>
              {!readOnly && (
                <button
                  onClick={() => setShowCreateBankOrderModal(true)}
                  disabled={saving}
                  className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <i className={saving ? "fas fa-spinner fa-spin" : "fas fa-university"}></i>
                  {saving ? 'Đang tạo...' : 'Tạo lệnh bank'}
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white shadow-md overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mã lệnh
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tiêu đề
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tổng tiền
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    QL Vận Hành
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    QL Kế Toán
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày tạo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Đã bank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {bankOrderData.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-6 py-8 text-center text-gray-500">
                      <div className="flex flex-col items-center">
                        <i className="fas fa-university text-4xl text-gray-300 mb-3"></i>
                        <p>Chưa có lệnh bank nào</p>
                        <p className="text-sm text-gray-400 mt-1">
                          Nhấn "Tạo lệnh bank" để bắt đầu
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  bankOrderData.map((order, index) => (
                    <BankOrderRow
                      key={index}
                      order={order}
                      index={index}
                      readOnly={readOnly}
                      onUpdate={handleUpdateBankOrder}
                      onDelete={showDeleteConfirmation}
                      onViewDetail={handleViewBankOrderDetail}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add TKQC Modal */}
      {showAddTKQCModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '0',
            width: '95%',
            maxWidth: '1400px',
            maxHeight: '100vh',
            overflow: 'hidden',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            position: 'relative',
            zIndex: 1001
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.5rem',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <div style={{
                  width: '2rem',
                  height: '2rem',
                  backgroundColor: '#dbeafe',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <i className="fas fa-cog" style={{ 
                    color: '#2563eb', 
                    fontSize: '0.875rem' 
                  }}></i>
                </div>
                <h2 style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#111827',
                  margin: 0
                }}>
                  Thêm TKQC vào Quản Lý Ngưỡng
                </h2>
              </div>
              <button
                onClick={handleCloseModal}
                style={{
                  color: '#9ca3af',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '1.25rem',
                  lineHeight: 1,
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.color = '#6b7280'}
                onMouseLeave={(e) => e.target.style.color = '#9ca3af'}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* Search */}
            <div style={{
              padding: '1.5rem',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <div style={{ position: 'relative' }}>
                <i className="fas fa-search" style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#9ca3af'
                }}></i>
                <input
                  type="text"
                  placeholder="Tìm theo tên, ID tài khoản, hoặc số thứ tự..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    paddingLeft: '2.5rem',
                    paddingRight: '1rem',
                    paddingTop: '0.5rem',
                    paddingBottom: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#3b82f6';
                    e.target.style.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#d1d5db';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            {/* Content */}
            <div style={{ 
              flex: 1,
              overflow: 'auto',
              maxHeight: 'calc(90vh - 180px)'
            }}>
              {loadingAccounts ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2rem'
                }}>
                  <i className="fas fa-spinner fa-spin" style={{ 
                    fontSize: '1.5rem', 
                    color: '#3b82f6',
                    marginRight: '0.5rem'
                  }}></i>
                  <span style={{ color: '#6b7280' }}>Đang tải...</span>
                </div>
              ) : (
                <div style={{ padding: '1.5rem' }}>
                  {/* Table Header */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '1rem'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center'
                    }}>
                      <input
                        type="checkbox"
                        checked={filteredAccounts.length > 0 && selectedAccounts.size === filteredAccounts.length}
                        onChange={handleSelectAll}
                        style={{
                          width: '1rem',
                          height: '1rem',
                          accentColor: '#3b82f6',
                          borderColor: '#d1d5db',
                          borderRadius: '0.25rem'
                        }}
                      />
                      <span style={{
                        marginLeft: '0.5rem',
                        fontSize: '0.875rem',
                        color: '#6b7280'
                      }}>
                        Chọn tất cả ({selectedAccounts.size}/{filteredAccounts.length})
                      </span>
                    </div>
                  </div>

                  {/* Table */}
                  <div style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ backgroundColor: '#f9fafb' }}>
                        <tr>
                          <th style={{
                            width: '48px',
                            padding: '0.75rem 1rem',
                            textAlign: 'left'
                          }}></th>
                          <th style={{
                            padding: '0.75rem 1rem',
                            textAlign: 'left',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#6b7280',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>
                            Tên tài khoản
                          </th>
                          <th style={{
                            padding: '0.75rem 1rem',
                            textAlign: 'left',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#6b7280',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>
                            ID tài khoản
                          </th>
                          <th style={{
                            padding: '0.75rem 1rem',
                            textAlign: 'left',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#6b7280',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>
                            Trạng thái
                          </th>
                          <th style={{
                            padding: '0.75rem 1rem',
                            textAlign: 'left',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#6b7280',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>
                            Tag
                          </th>
                        </tr>
                      </thead>
                      <tbody style={{ backgroundColor: 'white' }}>
                        {filteredAccounts.length === 0 ? (
                          <tr>
                            <td colSpan="5" style={{
                              padding: '2rem 1rem',
                              textAlign: 'center',
                              color: '#6b7280'
                            }}>
                              {searchTerm ? 'Không tìm thấy tài khoản nào phù hợp' : 'Chưa có tài khoản quảng cáo nào'}
                            </td>
                          </tr>
                        ) : (
                          filteredAccounts.map((account) => {
                            const renderStatusBadge = (status) => {
                              const statusConfig = {
                                'Đang dùng': 'bg-green-100 text-green-800 border-green-200',
                                'Đã Chốt': 'bg-blue-100 text-blue-800 border-blue-200',
                                'Đã khóa': 'bg-red-100 text-red-800 border-red-200',
                                'Chờ kích hoạt': 'bg-yellow-100 text-yellow-800 border-yellow-200',
                                'Vi phạm': 'bg-purple-100 text-purple-800 border-purple-200'
                              };
                              const colorClass = statusConfig[status] || 'bg-gray-100 text-gray-800 border-gray-200';
                              return (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  padding: '0.125rem 0.625rem',
                                  borderRadius: '9999px',
                                  fontSize: '0.75rem',
                                  fontWeight: '500',
                                  border: '1px solid',
                                  backgroundColor: colorClass.includes('green') ? '#dcfce7' :
                                    colorClass.includes('blue') ? '#dbeafe' :
                                    colorClass.includes('red') ? '#fee2e2' :
                                    colorClass.includes('yellow') ? '#fef3c7' :
                                    colorClass.includes('purple') ? '#f3e8ff' : '#f3f4f6',
                                  color: colorClass.includes('green') ? '#16a34a' :
                                    colorClass.includes('blue') ? '#2563eb' :
                                    colorClass.includes('red') ? '#dc2626' :
                                    colorClass.includes('yellow') ? '#d97706' :
                                    colorClass.includes('purple') ? '#9333ea' : '#6b7280',
                                  borderColor: colorClass.includes('green') ? '#bbf7d0' :
                                    colorClass.includes('blue') ? '#bfdbfe' :
                                    colorClass.includes('red') ? '#fecaca' :
                                    colorClass.includes('yellow') ? '#fed7aa' :
                                    colorClass.includes('purple') ? '#e9d5ff' : '#d1d5db'
                                }}>
                                  {status || 'Không xác định'}
                                </span>
                              );
                            };

                            return (
                              <tr
                                key={account.id}
                                onClick={() => handleAccountToggle(account.id)}
                                style={{
                                  cursor: 'pointer',
                                  backgroundColor: selectedAccounts.has(account.id) ? '#eff6ff' : 'white'
                                }}
                                onMouseEnter={(e) => {
                                  if (!selectedAccounts.has(account.id)) {
                                    e.currentTarget.style.backgroundColor = '#f9fafb';
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  if (!selectedAccounts.has(account.id)) {
                                    e.currentTarget.style.backgroundColor = 'white';
                                  }
                                }}
                              >
                                <td style={{ padding: '0.75rem 1rem' }}>
                                  <input
                                    type="checkbox"
                                    checked={selectedAccounts.has(account.id)}
                                    onChange={() => handleAccountToggle(account.id)}
                                    style={{
                                      width: '1rem',
                                      height: '1rem',
                                      accentColor: '#3b82f6',
                                      borderColor: '#d1d5db',
                                      borderRadius: '0.25rem'
                                    }}
                                  />
                                </td>
                                <td style={{
                                  padding: '0.75rem 1rem',
                                  fontSize: '0.875rem',
                                  color: '#111827'
                                }}>
                                  {account.ten_tk || 'Chưa có tên'}
                                </td>
                                <td style={{
                                  padding: '0.75rem 1rem',
                                  fontSize: '0.875rem',
                                  color: '#111827'
                                }}>
                                  {account.id_tkqc || 'Chưa có ID'}
                                </td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                  {renderStatusBadge(account.trang_thai)}
                                </td>
                                <td style={{
                                  padding: '0.75rem 1rem',
                                  fontSize: '0.875rem',
                                  color: '#111827'
                                }}>
                                  {account.tag_kh || ''}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              padding: '1rem',
              borderTop: '1px solid #e5e7eb',
              backgroundColor: '#f9fafb'
            }}>
              <button
                onClick={handleCloseModal}
                style={{
                  padding: '0.5rem 1rem',
                  color: '#374151',
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '400',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f9fafb'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
              >
                Hủy
              </button>
              <button
                onClick={handleAddTKQC}
                disabled={selectedAccounts.size === 0 || loadingAccounts}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: selectedAccounts.size > 0 && !loadingAccounts ? '#2563eb' : '#9ca3af',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: selectedAccounts.size > 0 && !loadingAccounts ? 'pointer' : 'not-allowed',
                  fontSize: '0.875rem',
                  fontWeight: '400',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (selectedAccounts.size > 0 && !loadingAccounts) {
                    e.target.style.backgroundColor = '#1d4ed8';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedAccounts.size > 0 && !loadingAccounts) {
                    e.target.style.backgroundColor = '#2563eb';
                  }
                }}
              >
                <i className="fas fa-save" style={{ fontSize: '0.75rem' }}></i>
                Lưu thay đổi ({selectedAccounts.size})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Bank Order Modal */}
      {showCreateBankOrderModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            width: '90%',
            maxWidth: '1000px',
            maxHeight: '85vh',
            overflow: 'hidden',
            boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)',
            position: 'relative',
            zIndex: 1001
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem',
              borderBottom: '1px solid #e5e7eb',
              backgroundColor: '#f8f9fa'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <div style={{
                  width: '1.5rem',
                  height: '1.5rem',
                  backgroundColor: '#fff3cd',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <i className="fas fa-university" style={{ 
                    color: '#856404', 
                    fontSize: '0.75rem' 
                  }}></i>
                </div>
                <h2 style={{
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#111827',
                  margin: 0
                }}>
                  Tạo Lệnh Bank
                </h2>
              </div>
              <button
                onClick={handleCloseBankOrderModal}
                style={{
                  color: '#9ca3af',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '1.25rem',
                  lineHeight: 1,
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.color = '#6b7280'}
                onMouseLeave={(e) => e.target.style.color = '#9ca3af'}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* Content */}
            <div style={{ 
              flex: 1,
              overflow: 'auto',
              maxHeight: 'calc(85vh - 140px)',
              padding: '1rem'
            }}>
              {/* Bộ lọc TKQC */}
              <div style={{
                padding: '0.75rem',
                borderRadius: '6px',
                marginBottom: '1rem',
                border: '1px solid #e9ecef',
                backgroundColor: '#f8f9fa'
              }}>
                <h4 style={{ 
                  margin: '0 0 1rem 0', 
                  fontSize: '1rem', 
                  fontWeight: '600', 
                  color: '#495057',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <i className="fas fa-filter"></i>
                  Bộ lọc TKQC
                </h4>
                
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem',
                  alignItems: 'end'
                }}>
                  {/* Tag KH */}
                  <div>
                    <label style={{ 
                      display: 'block', 
                      marginBottom: '0.25rem', 
                      fontSize: '0.85rem', 
                      fontWeight: '500',
                      color: '#495057'
                    }}>
                      Tag KH <span style={{ color: '#dc3545' }}>*</span>
                    </label>
                    <select
                      value={bankOrderModalFilters.tagKH}
                      onChange={(e) => handleBankOrderModalFilterChange('tagKH', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        border: bankOrderFilters.tagKH ? '1px solid #ced4da' : '1px solid #dc3545',
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        outline: 'none',
                        background: 'white',
                        cursor: 'pointer'
                      }}
                      required
                    >
                      <option value="">Chọn Tag KH...</option>
                      {getUniqueTagKH().map(tag => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Chốt tháng */}
                  <div>
                    <label style={{ 
                      display: 'block', 
                      marginBottom: '0.25rem', 
                      fontSize: '0.85rem', 
                      fontWeight: '500',
                      color: '#495057'
                    }}>
                      Chốt tháng
                    </label>
                    <select
                      value={bankOrderModalFilters.chotThang}
                      onChange={(e) => handleBankOrderModalFilterChange('chotThang', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        border: '1px solid #ced4da',
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        outline: 'none',
                        background: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="">Chọn trạng thái chốt...</option>
                      <option value="Chưa chốt">Chưa chốt</option>
                      <option value="Đã chốt">Đã chốt</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Thông tin ngân hàng */}
              <div style={{
                padding: '0.75rem',
                borderRadius: '6px',
                marginBottom: '1rem',
                border: '1px solid #e9ecef'
              }}>
                <h4 style={{ 
                  margin: '0 0 1rem 0', 
                  fontSize: '1rem', 
                  fontWeight: '600', 
                  color: '#495057',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <i className="fas fa-building"></i>
                  Thông tin ngân hàng
                </h4>
                
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '1rem'
                }}>
                  {/* Tên ngân hàng (NH) */}
                  <div>
                    <label style={{ 
                      display: 'block', 
                      marginBottom: '0.25rem', 
                      fontSize: '0.85rem', 
                      fontWeight: '500',
                      color: '#495057'
                    }}>
                      Tên ngân hàng (NH)
                    </label>
                    <input
                      type="text"
                      value={bankInfo.bankName}
                      onChange={(e) => handleBankInfoChange('bankName', e.target.value)}
                      placeholder="Ví dụ: Vietcombank, BIDV..."
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        border: '1px solid #ced4da',
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        outline: 'none',
                        transition: 'border-color 0.2s'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#1976d2'}
                      onBlur={(e) => e.target.style.borderColor = '#ced4da'}
                    />
                  </div>

                  {/* Tên tài khoản (TÊN TK) */}
                  <div>
                    <label style={{ 
                      display: 'block', 
                      marginBottom: '0.25rem', 
                      fontSize: '0.85rem', 
                      fontWeight: '500',
                      color: '#495057'
                    }}>
                      Tên tài khoản (TÊN TK)
                    </label>
                    <input
                      type="text"
                      value={bankInfo.accountName}
                      onChange={(e) => handleBankInfoChange('accountName', e.target.value)}
                      placeholder="Tên chủ tài khoản"
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        border: '1px solid #ced4da',
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        outline: 'none',
                        transition: 'border-color 0.2s'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#1976d2'}
                      onBlur={(e) => e.target.style.borderColor = '#ced4da'}
                    />
                  </div>

                  {/* Số tài khoản (STK) */}
                  <div>
                    <label style={{ 
                      display: 'block', 
                      marginBottom: '0.25rem', 
                      fontSize: '0.85rem', 
                      fontWeight: '500',
                      color: '#495057'
                    }}>
                      Số tài khoản (STK)
                    </label>
                    <input
                      type="text"
                      value={bankInfo.accountNumber}
                      onChange={(e) => handleBankInfoChange('accountNumber', e.target.value)}
                      placeholder="Số tài khoản ngân hàng"
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        border: '1px solid #ced4da',
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        outline: 'none',
                        transition: 'border-color 0.2s'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#1976d2'}
                      onBlur={(e) => e.target.style.borderColor = '#ced4da'}
                    />
                  </div>
                </div>
              </div>

              {/* TKQC được chọn */}
              <div style={{
                padding: '0.75rem',
                borderRadius: '6px',
                marginBottom: '1rem',
                border: '1px solid #e9ecef'
              }}>
                <h4 style={{ 
                  margin: '0 0 1rem 0', 
                  fontSize: '1rem', 
                  fontWeight: '600', 
                  color: '#495057',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <i className="fas fa-list"></i>
                  TKQC được chọn ({getFilteredTKQCForBankOrder().length})
                </h4>

                {getFilteredTKQCForBankOrder().length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '2rem',
                    color: '#6c757d',
                    fontStyle: 'italic'
                  }}>
                    Không có TKQC nào phù hợp với bộ lọc
                  </div>
                ) : (
                  <div style={{
                    maxHeight: '200px',
                    overflowY: 'auto',
                    border: '1px solid #dee2e6',
                    borderRadius: '4px'
                  }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0 }}>
                        <tr>
                          <th style={{ padding: '0.5rem', textAlign: 'left', fontSize: '0.8rem', borderBottom: '1px solid #dee2e6' }}>ID TKQC</th>
                          <th style={{ padding: '0.5rem', textAlign: 'left', fontSize: '0.8rem', borderBottom: '1px solid #dee2e6' }}>Name</th>
                          <th style={{ padding: '0.5rem', textAlign: 'left', fontSize: '0.8rem', borderBottom: '1px solid #dee2e6' }}>Tag KH</th>
                          <th style={{ padding: '0.5rem', textAlign: 'right', fontSize: '0.8rem', borderBottom: '1px solid #dee2e6' }}>Chia (VND)</th>
                          <th style={{ padding: '0.5rem', textAlign: 'right', fontSize: '0.8rem', borderBottom: '1px solid #dee2e6' }}>Cắt (VND)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getFilteredTKQCForBankOrder().map((tkqc, index) => (
                          <tr key={index} style={{ backgroundColor: index % 2 === 0 ? 'white' : '#f8f9fa' }}>
                            <td style={{ padding: '0.5rem', fontSize: '0.8rem', borderBottom: '1px solid #f1f3f4' }}>{tkqc[0]}</td>
                            <td style={{ padding: '0.5rem', fontSize: '0.8rem', borderBottom: '1px solid #f1f3f4' }}>{tkqc[1]}</td>
                            <td style={{ padding: '0.5rem', fontSize: '0.8rem', borderBottom: '1px solid #f1f3f4' }}>{tkqc[2]}</td>
                            <td style={{ padding: '0.5rem', fontSize: '0.8rem', borderBottom: '1px solid #f1f3f4', textAlign: 'right' }}>
                              {(parseFloat(tkqc[6]) || 0).toLocaleString('vi-VN')} đ
                            </td>
                            <td style={{ padding: '0.5rem', fontSize: '0.8rem', borderBottom: '1px solid #f1f3f4', textAlign: 'right' }}>
                              {(parseFloat(tkqc[9]) || 0).toLocaleString('vi-VN')} đ
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Tổng tiền */}
              <div style={{
                padding: '1rem',
                borderRadius: '8px',
                marginBottom: '1rem',
                border: '2px solid #28a745',
                backgroundColor: '#f8fff9'
              }}>
                <h4 style={{ 
                  margin: '0', 
                  fontSize: '1.1rem', 
                  fontWeight: '600', 
                  color: '#28a745',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <i className="fas fa-calculator"></i>
                  Tổng tiền: {calculateTotalAmount(getFilteredTKQCForBankOrder()).toLocaleString('vi-VN')} đ
                </h4>
              </div>
            </div>

            {/* Footer */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              padding: '1rem',
              borderTop: '1px solid #e5e7eb',
              backgroundColor: '#f9fafb'
            }}>
              <button
                onClick={handleCloseBankOrderModal}
                style={{
                  padding: '0.5rem 1rem',
                  color: '#374151',
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f9fafb'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
              >
                Hủy
              </button>
              <button
                onClick={handleCreateBankOrder}
                disabled={loadingBankOrderCreation || !bankInfo.bankName || !bankInfo.accountName || !bankInfo.accountNumber || getFilteredTKQCForBankOrder().length === 0}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: (!loadingBankOrderCreation && bankInfo.bankName && bankInfo.accountName && bankInfo.accountNumber && getFilteredTKQCForBankOrder().length > 0) ? '#28a745' : '#9ca3af',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: (!loadingBankOrderCreation && bankInfo.bankName && bankInfo.accountName && bankInfo.accountNumber && getFilteredTKQCForBankOrder().length > 0) ? 'pointer' : 'not-allowed',
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (!loadingBankOrderCreation && bankInfo.bankName && bankInfo.accountName && bankInfo.accountNumber && getFilteredTKQCForBankOrder().length > 0) {
                    e.target.style.backgroundColor = '#218838';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loadingBankOrderCreation && bankInfo.bankName && bankInfo.accountName && bankInfo.accountNumber && getFilteredTKQCForBankOrder().length > 0) {
                    e.target.style.backgroundColor = '#28a745';
                  }
                }}
              >
                <i className={loadingBankOrderCreation ? "fas fa-spinner fa-spin" : "fas fa-university"} style={{ fontSize: '0.7rem' }}></i>
                {loadingBankOrderCreation ? 'Đang tạo...' : 'Tạo lệnh Bank'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bank Order Detail Modal */}
      {showBankOrderDetailModal && selectedBankOrderForDetail && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '0',
            width: '95%',
            maxWidth: '1400px',
            maxHeight: '100vh',
            overflow: 'hidden',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            position: 'relative',
            zIndex: 1001
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.5rem',
              borderBottom: '1px solid #e5e7eb',
              backgroundColor: '#f8fafc'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <div style={{
                  width: '2.5rem',
                  height: '2.5rem',
                  backgroundColor: '#dbeafe',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <i className="fas fa-eye" style={{ 
                    color: '#2563eb', 
                    fontSize: '1rem' 
                  }}></i>
                </div>
                <div>
                  <h2 style={{
                    fontSize: '1.25rem',
                    fontWeight: '600',
                    color: '#111827',
                    margin: 0
                  }}>
                    Chi tiết lệnh Bank
                  </h2>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#6b7280',
                    margin: '0.25rem 0 0 0'
                  }}>
                    Mã lệnh: {selectedBankOrderForDetail.order[0] || 'N/A'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseBankOrderDetailModal}
                style={{
                  color: '#9ca3af',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseEnter={(e) => {
                  e.target.style.color = '#6b7280';
                  e.target.style.backgroundColor = '#f3f4f6';
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = '#9ca3af';
                  e.target.style.backgroundColor = 'transparent';
                }}
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div style={{
              padding: '1.5rem',
              maxHeight: 'calc(90vh - 140px)',
              overflowY: 'auto'
            }}>
              {loadingBankOrderDetail ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#1976d2' }}></i>
                  <div style={{ marginTop: '1rem', color: '#666' }}>Đang tải chi tiết...</div>
                </div>
              ) : bankOrderDetailData ? (
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  {/* Basic Information */}
                  <div style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    border: '1px solid #e2e8f0'
                  }}>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#374151',
                      margin: '0 0 1rem 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <i className="fas fa-info-circle text-blue-600"></i>
                      Thông tin cơ bản
                    </h3>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                      gap: '1rem'
                    }}>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Mã lệnh</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          fontWeight: '500',
                          marginTop: '0.25rem'
                        }}>
                          {bankOrderDetailData.bankOrder?.ma_lenh || 'N/A'}
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Tiêu đề</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          marginTop: '0.25rem'
                        }}>
                          {bankOrderDetailData.bankOrder?.tieu_de || 'N/A'}
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Tổng tiền</label>
                        <div style={{
                          fontSize: '1rem',
                          color: '#059669',
                          fontWeight: '600',
                          marginTop: '0.25rem'
                        }}>
                          {typeof bankOrderDetailData.bankOrder?.tong_tien === 'number' 
                            ? bankOrderDetailData.bankOrder.tong_tien.toLocaleString('vi-VN') + ' đ'
                            : (bankOrderDetailData.bankOrder?.tong_tien || '0') + ' đ'
                          }
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Trạng thái</label>
                        <div style={{ marginTop: '0.25rem' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            backgroundColor: bankOrderDetailData.bankOrder?.trang_thai === 'Đã duyệt' ? '#dcfce7' : 
                                           bankOrderDetailData.bankOrder?.trang_thai === 'Từ chối' ? '#fee2e2' : '#fef3c7',
                            color: bankOrderDetailData.bankOrder?.trang_thai === 'Đã duyệt' ? '#166534' : 
                                   bankOrderDetailData.bankOrder?.trang_thai === 'Từ chối' ? '#991b1b' : '#92400e'
                          }}>
                            {bankOrderDetailData.bankOrder?.trang_thai || 'Chờ duyệt'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Thông tin ngân hàng */}
                  <div style={{
                    backgroundColor: '#f0fdf4',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    border: '1px solid #22c55e'
                  }}>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#374151',
                      margin: '0 0 1rem 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <i className="fas fa-university text-green-600"></i>
                      Thông tin ngân hàng
                    </h3>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                      gap: '1rem'
                    }}>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#15803d',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Tên ngân hàng</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          fontWeight: '500',
                          marginTop: '0.25rem'
                        }}>
                          {bankOrderDetailData.bankOrder?.bank_name || 'Chưa có thông tin'}
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#15803d',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Tên tài khoản</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          marginTop: '0.25rem'
                        }}>
                          {bankOrderDetailData.bankOrder?.account_name || 'Chưa có thông tin'}
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#15803d',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Số tài khoản</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          fontWeight: '500',
                          marginTop: '0.25rem'
                        }}>
                          {bankOrderDetailData.bankOrder?.account_number || 'Chưa có thông tin'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Creator Information */}
                  {bankOrderDetailData.createdBy && (
                    <div style={{
                      backgroundColor: '#fefce8',
                      borderRadius: '8px',
                      padding: '1.25rem',
                      border: '1px solid #facc15'
                    }}>
                      <h3 style={{
                        fontSize: '1rem',
                        fontWeight: '600',
                        color: '#374151',
                        margin: '0 0 1rem 0',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <i className="fas fa-user text-yellow-600"></i>
                        Người tạo
                      </h3>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '1rem'
                      }}>
                        <div>
                          <label style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#92400e',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>Họ tên</label>
                          <div style={{
                            fontSize: '0.875rem',
                            color: '#111827',
                            fontWeight: '500',
                            marginTop: '0.25rem'
                          }}>
                            {bankOrderDetailData.createdBy?.ho_ten || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <label style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#92400e',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>Cấp bậc</label>
                          <div style={{
                            fontSize: '0.875rem',
                            color: '#111827',
                            marginTop: '0.25rem'
                          }}>
                            {bankOrderDetailData.createdBy?.cap_bac || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <label style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: '#92400e',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>Ngày tạo</label>
                          <div style={{
                            fontSize: '0.875rem',
                            color: '#111827',
                            marginTop: '0.25rem'
                          }}>
                            {formatVietnamDateTime(bankOrderDetailData.bankOrder?.ngay_tao || bankOrderDetailData.bankOrder?.created_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bank Settings */}
                  {bankOrderDetailData.bankSettings && bankOrderDetailData.bankSettings.length > 0 && (
                    <div style={{
                      backgroundColor: '#f0f9ff',
                      borderRadius: '8px',
                      padding: '1.25rem',
                      border: '1px solid #0ea5e9'
                    }}>
                      <h3 style={{
                        fontSize: '1rem',
                        fontWeight: '600',
                        color: '#374151',
                        margin: '0 0 1rem 0',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <i className="fas fa-university text-blue-600"></i>
                        Cài đặt ngân hàng ({bankOrderDetailData.bankSettings.length})
                      </h3>
                      <div style={{
                        display: 'grid',
                        gap: '0.75rem'
                      }}>
                        {bankOrderDetailData.bankSettings.map((bank, index) => (
                          <div key={index} style={{
                            backgroundColor: 'white',
                            padding: '0.75rem',
                            borderRadius: '6px',
                            border: '1px solid #e2e8f0',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '0.5rem'
                          }}>
                            <div>
                              <span style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: '500' }}>Mã NH:</span>
                              <span style={{ fontSize: '0.875rem', color: '#111827', marginLeft: '0.5rem', fontWeight: '500' }}>
                                {bank.ma_nh || 'N/A'}
                              </span>
                            </div>
                            <div>
                              <span style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: '500' }}>Tên đầy đủ:</span>
                              <span style={{ fontSize: '0.875rem', color: '#111827', marginLeft: '0.5rem' }}>
                                {bank.ten_day_du || 'N/A'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}



                  {/* Approval Status */}
                  <div style={{
                    backgroundColor: '#fef7ff',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    border: '1px solid #c084fc'
                  }}>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#374151',
                      margin: '0 0 1rem 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <i className="fas fa-check-circle text-purple-600"></i>
                      Trạng thái duyệt
                    </h3>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '1rem'
                    }}>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#7c3aed',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>QL Vận Hành</label>
                        <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            backgroundColor: (bankOrderDetailData.bankOrder?.duyet_kh === 'Đã duyệt' || bankOrderDetailData.bankOrder?.duyet_kh === 'Có') ? '#dcfce7' : '#fee2e2',
                            color: (bankOrderDetailData.bankOrder?.duyet_kh === 'Đã duyệt' || bankOrderDetailData.bankOrder?.duyet_kh === 'Có') ? '#166534' : '#991b1b'
                          }}>
                            {bankOrderDetailData.bankOrder?.duyet_kh || 'Chưa'}
                          </span>
                          {canApprove('duyet_kh') && (bankOrderDetailData.bankOrder?.duyet_kh !== 'Đã duyệt' && bankOrderDetailData.bankOrder?.duyet_kh !== 'Có') && (
                            <button
                              onClick={() => handleApproval('duyet_kh')}
                              style={{
                                padding: '0.25rem 0.5rem',
                                backgroundColor: '#059669',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: '500',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                transition: 'all 0.2s'
                              }}
                              onMouseEnter={(e) => e.target.style.backgroundColor = '#047857'}
                              onMouseLeave={(e) => e.target.style.backgroundColor = '#059669'}
                              title="Duyệt QL Vận Hành"
                            >
                              <i className="fas fa-check" style={{ fontSize: '0.7rem' }}></i>
                              Duyệt
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#7c3aed',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>QL Kế Toán</label>
                        <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            backgroundColor: (bankOrderDetailData.bankOrder?.duyet_vh === 'Đã duyệt' || bankOrderDetailData.bankOrder?.duyet_vh === 'Có') ? '#dcfce7' : '#fee2e2',
                            color: (bankOrderDetailData.bankOrder?.duyet_vh === 'Đã duyệt' || bankOrderDetailData.bankOrder?.duyet_vh === 'Có') ? '#166534' : '#991b1b'
                          }}>
                            {bankOrderDetailData.bankOrder?.duyet_vh || 'Chưa'}
                          </span>
                          {canApprove('duyet_vh') && (bankOrderDetailData.bankOrder?.duyet_vh !== 'Đã duyệt' && bankOrderDetailData.bankOrder?.duyet_vh !== 'Có') && (
                            <button
                              onClick={() => handleApproval('duyet_vh')}
                              style={{
                                padding: '0.25rem 0.5rem',
                                backgroundColor: '#059669',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: '500',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                transition: 'all 0.2s'
                              }}
                              onMouseEnter={(e) => e.target.style.backgroundColor = '#047857'}
                              onMouseLeave={(e) => e.target.style.backgroundColor = '#059669'}
                              title="Duyệt QL Kế Toán"
                            >
                              <i className="fas fa-check" style={{ fontSize: '0.7rem' }}></i>
                              Duyệt
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#7c3aed',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Đã Bank</label>
                        <div style={{ marginTop: '0.25rem' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            backgroundColor: (bankOrderDetailData.bankOrder?.da_bank === 'Đã duyệt' || bankOrderDetailData.bankOrder?.da_bank === 'Có') ? '#dcfce7' : '#fee2e2',
                            color: (bankOrderDetailData.bankOrder?.da_bank === 'Đã duyệt' || bankOrderDetailData.bankOrder?.da_bank === 'Có') ? '#166534' : '#991b1b'
                          }}>
                            {bankOrderDetailData.bankOrder?.da_bank || 'Chưa'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Approver Information */}
                  <div style={{
                    backgroundColor: '#f0f9ff',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    border: '1px solid #0ea5e9'
                  }}>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#374151',
                      margin: '0 0 1rem 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <i className="fas fa-user-check text-blue-600"></i>
                      Người duyệt
                    </h3>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '1rem'
                    }}>
                      {/* QL Vận Hành Approver */}
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#0369a1',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Người duyệt QL Vận Hành</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          marginTop: '0.25rem',
                          fontWeight: '500'
                        }}>
                          {bankOrderDetailData.approverKH ? 
                            `${bankOrderDetailData.approverKH.ho_ten} (${bankOrderDetailData.approverKH.cap_bac})` : 
                            'Chưa có'
                          }
                        </div>
                      </div>
                      
                      {/* QL Kế Toán Approver */}
                      <div>
                        <label style={{
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          color: '#0369a1',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>Người duyệt QL Kế Toán</label>
                        <div style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                          marginTop: '0.25rem',
                          fontWeight: '500'
                        }}>
                          {bankOrderDetailData.approverVH ? 
                            `${bankOrderDetailData.approverVH.ho_ten} (${bankOrderDetailData.approverVH.cap_bac})` : 
                            'Chưa có'
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <i className="fas fa-exclamation-triangle text-4xl text-gray-300 mb-3"></i>
                  <p style={{ color: '#666' }}>Không thể tải thông tin chi tiết</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              padding: '1rem 1.5rem',
              borderTop: '1px solid #e5e7eb',
              backgroundColor: '#f9fafb'
            }}>
              <button
                onClick={handleCloseBankOrderDetailModal}
                style={{
                  padding: '0.5rem 1.5rem',
                  color: '#374151',
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f3f4f6'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && selectedOrderForDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '400px',
            width: '90%',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            position: 'relative'
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                width: '2.5rem',
                height: '2.5rem',
                backgroundColor: '#fee2e2',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '1rem'
              }}>
                <i className="fas fa-exclamation-triangle" style={{ color: '#dc2626', fontSize: '1.25rem' }}></i>
              </div>
              <div>
                <h3 style={{
                  margin: 0,
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#111827'
                }}>
                  Xác nhận xóa lệnh bank
                </h3>
              </div>
            </div>

            {/* Content */}
            <div style={{ marginBottom: '2rem' }}>
              <p style={{
                margin: 0,
                fontSize: '0.875rem',
                color: '#6b7280',
                lineHeight: '1.5'
              }}>
                Bạn có chắc chắn muốn xóa lệnh bank <strong>"{selectedOrderForDelete.order[0]}"</strong> không?
              </p>
              <p style={{
                margin: '0.5rem 0 0 0',
                fontSize: '0.875rem',
                color: '#dc2626',
                fontWeight: '500'
              }}>
                Hành động này không thể hoàn tác!
              </p>
              {selectedOrderForDelete.order[1] && (
                <div style={{
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '6px',
                  border: '1px solid #e5e7eb'
                }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>
                    <strong>Tiêu đề:</strong> {selectedOrderForDelete.order[1]}
                  </p>
                  {selectedOrderForDelete.order[2] && (
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#6b7280' }}>
                      <strong>Tổng tiền:</strong> {typeof selectedOrderForDelete.order[2] === 'number' 
                        ? selectedOrderForDelete.order[2].toLocaleString('vi-VN') + ' đ' 
                        : selectedOrderForDelete.order[2]}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem'
            }}>
              <button
                onClick={closeDeleteConfirmModal}
                disabled={deletingOrder}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#f9fafb',
                  color: '#374151',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  cursor: deletingOrder ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  transition: 'all 0.2s',
                  opacity: deletingOrder ? 0.5 : 1
                }}
                onMouseEnter={(e) => !deletingOrder && (e.target.style.backgroundColor = '#f3f4f6')}
                onMouseLeave={(e) => !deletingOrder && (e.target.style.backgroundColor = '#f9fafb')}
              >
                Hủy
              </button>
              <button
                onClick={handleDeleteBankOrder}
                disabled={deletingOrder}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: deletingOrder ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  transition: 'all 0.2s',
                  opacity: deletingOrder ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
                onMouseEnter={(e) => !deletingOrder && (e.target.style.backgroundColor = '#b91c1c')}
                onMouseLeave={(e) => !deletingOrder && (e.target.style.backgroundColor = '#dc2626')}
              >
                {deletingOrder && <i className="fas fa-spinner fa-spin"></i>}
                {deletingOrder ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Bars */}
      <HandsontableSearchBar 
        hotTableRef={thresholdTableRef}
        show={showThresholdSearch}
        onClose={closeThresholdSearch}
      />
      
      <HandsontableSearchBar 
        hotTableRef={bankOrderTableRef}
        show={showBankOrderSearch}
        onClose={closeBankOrderSearch}
      />
    </>
  );
};

export default ThresholdManagement;