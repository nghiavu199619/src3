import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import SpendingFilterModal from './SpendingFilterModal';

const AdAccountSelectionModal = ({ isOpen, onClose, onSave, selectedAccounts = [] }) => {
  const [adAccounts, setAdAccounts] = useState([]);
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [expenseData, setExpenseData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAccountNames, setSelectedAccountNames] = useState(new Set(selectedAccounts));
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Spending Filter Modal states
  const [spendingFilterModalOpen, setSpendingFilterModalOpen] = useState(false);

  // Fetch advertising accounts
  const fetchAdAccounts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/advertising-accounts');
      setAdAccounts(response.data || []);
      setFilteredAccounts(response.data || []);
    } catch (error) {
      console.error('Error fetching advertising accounts:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách tài khoản quảng cáo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch expense data for the last 12 months (to support custom filtering)
  const fetchExpenseData = async () => {
    try {
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();
      
      // Get data for current month and 11 previous months (12 months total)
      const expensePromises = [];
      for (let i = 0; i < 12; i++) {
        let month = currentMonth - i;
        let year = currentYear;
        
        if (month <= 0) {
          month += 12;
          year -= 1;
        }
        
        expensePromises.push(
          api.get('/expense-tracking', { params: { month, year } })
            .then(response => ({
              month,
              year,
              data: response.data || []
            }))
            .catch(error => {
              console.error(`Error fetching expense data for ${month}/${year}:`, error);
              return { month, year, data: [] };
            })
        );
      }
      
      const expenseResults = await Promise.all(expensePromises);
      setExpenseData(expenseResults);
    } catch (error) {
      console.error('Error fetching expense data:', error);
    }
  };

  // Filter accounts based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredAccounts(adAccounts);
    } else {
      const filtered = adAccounts.filter(account => 
        account.ten_tk?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.id_tkqc?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.tag_kh?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredAccounts(filtered);
    }
  }, [searchTerm, adAccounts]);

  // Load data when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchAdAccounts();
      fetchExpenseData();
      setSelectedAccountNames(new Set(selectedAccounts));
      
      // Hide Handsontable elements when modal is open to prevent z-index issues
      const handsontableElements = document.querySelectorAll('.handsontable, .htCore, .ht_master, .ht_clone_left, .ht_clone_top, .ht_clone_corner');
      handsontableElements.forEach(el => {
        el.style.zIndex = '1';
      });
      
      // Also hide any dropdown menus
      const dropdownMenus = document.querySelectorAll('.htDropdownMenu, .htContextMenu');
      dropdownMenus.forEach(el => {
        el.style.display = 'none';
      });
    } else {
      // Restore Handsontable z-index when modal closes
      const handsontableElements = document.querySelectorAll('.handsontable, .htCore, .ht_master, .ht_clone_left, .ht_clone_top, .ht_clone_corner');
      handsontableElements.forEach(el => {
        el.style.zIndex = '';
      });
      
      // Restore dropdown menus
      const dropdownMenus = document.querySelectorAll('.htDropdownMenu, .htContextMenu');
      dropdownMenus.forEach(el => {
        el.style.display = '';
      });
    }
  }, [isOpen, selectedAccounts]);

  // Handle account selection
  const handleAccountToggle = (accountName) => {
    const newSelected = new Set(selectedAccountNames);
    if (newSelected.has(accountName)) {
      newSelected.delete(accountName);
    } else {
      newSelected.add(accountName);
    }
    setSelectedAccountNames(newSelected);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedAccountNames.size === filteredAccounts.length) {
      setSelectedAccountNames(new Set());
    } else {
      setSelectedAccountNames(new Set(filteredAccounts.map(acc => acc.ten_tk)));
    }
  };

  // Smart selection: Select accounts with spending this month
  const handleSelectAccountsWithSpendingThisMonth = () => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    // Find current month expense data
    const currentMonthData = expenseData.find(data => 
      data.month === currentMonth && data.year === currentYear
    );
    
    if (!currentMonthData) {
      toast({
        title: "Không có dữ liệu",
        description: "Không tìm thấy dữ liệu chi tiêu tháng này",
        variant: "destructive",
      });
      return;
    }
    
    // Find accounts with any spending this month (any column > 0)
    const accountsWithSpending = currentMonthData.data.filter(expense => {
      const totalSpending = (expense.col_111 || 0) + (expense.col_222 || 0) + (expense.col_333 || 0) + 
                           (expense.admin_client_1 || 0) + (expense.admin_client_2 || 0) + 
                           (expense.abc_fashion || 0) + (expense.def_technology || 0) + 
                           (expense.ghi_shoes || 0) + (expense.jkl_food || 0) + 
                           (expense.mno_home_decor || 0) + (expense.xyz_beauty || 0) + 
                           (expense.nam || 0) + (expense.nam2 || 0) + (expense.nam3 || 0) + 
                           (expense.test2 || 0);
      return totalSpending > 0;
    });
    
    const accountNames = accountsWithSpending.map(expense => expense.account_name).filter(Boolean);
    setSelectedAccountNames(new Set(accountNames));
    
    toast({
      title: "Đã chọn",
      description: `Đã chọn ${accountNames.length} tài khoản có chi tiêu tháng này`,
      variant: "default",
    });
  };

  // Smart selection: Deselect accounts with no spending in custom period
  const handleDeselectAccountsWithoutSpendingCustomPeriod = (fromMonth, fromYear) => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Collect all accounts that have spending from the specified period to now
    const accountsWithSpending = new Set();
    
    expenseData.forEach(monthData => {
      // Check if this month is within the range from (fromMonth, fromYear) to now
      const isInRange = (monthData.year > fromYear) || 
                       (monthData.year === fromYear && monthData.month >= fromMonth) ||
                       (monthData.year === currentYear && monthData.month <= currentMonth);
      
      if (isInRange) {
        monthData.data.forEach(expense => {
          if (expense.account_name) {
            const totalSpending = (expense.col_111 || 0) + (expense.col_222 || 0) + (expense.col_333 || 0) + 
                                 (expense.admin_client_1 || 0) + (expense.admin_client_2 || 0) + 
                                 (expense.abc_fashion || 0) + (expense.def_technology || 0) + 
                                 (expense.ghi_shoes || 0) + (expense.jkl_food || 0) + 
                                 (expense.mno_home_decor || 0) + (expense.xyz_beauty || 0) + 
                                 (expense.nam || 0) + (expense.nam2 || 0) + (expense.nam3 || 0) + 
                                 (expense.test2 || 0);
            
            if (totalSpending > 0) {
              accountsWithSpending.add(expense.account_name);
            }
          }
        });
      }
    });
    
    // Remove accounts from selection if they don't have spending in the specified period
    const newSelected = new Set();
    selectedAccountNames.forEach(accountName => {
      if (accountsWithSpending.has(accountName)) {
        newSelected.add(accountName);
      }
    });
    
    const removedCount = selectedAccountNames.size - newSelected.size;
    setSelectedAccountNames(newSelected);
    
    toast({
      title: "Đã bỏ chọn",
      description: `Đã bỏ chọn ${removedCount} tài khoản không có chi tiêu từ ${fromMonth}/${fromYear} đến hiện tại`,
      variant: "default",
    });
  };

  // Smart selection: Deselect accounts with no spending in last 3 months
  const handleDeselectAccountsWithoutSpending3Months = () => {
    // Open filter modal instead of directly executing
    setSpendingFilterModalOpen(true);
  };

  // Handle save
  const handleSave = () => {
    const selectedAccountData = adAccounts.filter(acc => selectedAccountNames.has(acc.ten_tk));
    onSave(selectedAccountData);
    onClose();
  };

  // Render status badge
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
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}>
        {status || 'Không xác định'}
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center" 
      style={{ 
        zIndex: 9999,
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0
      }}
    >
      <div 
        className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden" 
        style={{ 
          zIndex: 10000,
          position: 'relative'
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-cog text-blue-600 text-sm"></i>
            </div>
            <h2 className="text-lg font-semibold text-gray-900">
              Quản lý Tài khoản Quảng cáo
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Search */}
        <div className="p-6 border-b border-gray-200">
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            <input
              type="text"
              placeholder="Tìm theo tên, ID tài khoản, hoặc số thứ tự..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto" style={{ maxHeight: 'calc(90vh - 180px)' }}>
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <i className="fas fa-spinner fa-spin text-2xl text-blue-600"></i>
              <span className="ml-2 text-gray-600">Đang tải...</span>
            </div>
          ) : (
            <div className="p-6">
              {/* Table Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filteredAccounts.length > 0 && selectedAccountNames.size === filteredAccounts.length}
                    onChange={handleSelectAll}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-600">
                    Chọn tất cả ({selectedAccountNames.size}/{filteredAccounts.length})
                  </span>
                </div>
                
                {/* Smart Selection Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAccountsWithSpendingThisMonth}
                    className="px-3 py-1.5 text-xs bg-green-100 text-green-700 border border-green-200 rounded-md hover:bg-green-200 transition-colors flex items-center gap-1"
                    title="Chọn toàn bộ TKQC có chi tiêu tháng này"
                  >
                    <i className="fas fa-chart-line text-xs"></i>
                    <span>Có chi tiêu tháng này</span>
                  </button>
                  
                  <button
                    onClick={handleDeselectAccountsWithoutSpending3Months}
                    className="px-3 py-1.5 text-xs bg-orange-100 text-orange-700 border border-orange-200 rounded-md hover:bg-orange-200 transition-colors flex items-center gap-1"
                    title="Bỏ chọn toàn bộ tài khoản không chi tiêu 3 tháng gần đây"
                  >
                    <i className="fas fa-times-circle text-xs"></i>
                    <span>Bỏ không chi tiêu 3T</span>
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="w-12 px-4 py-3 text-left"></th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tên tài khoản
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ID tài khoản
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Trạng thái
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tag
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredAccounts.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                          {searchTerm ? 'Không tìm thấy tài khoản nào phù hợp' : 'Chưa có tài khoản quảng cáo nào'}
                        </td>
                      </tr>
                    ) : (
                      filteredAccounts.map((account) => (
                        <tr
                          key={account.id}
                          className={`hover:bg-gray-50 cursor-pointer ${
                            selectedAccountNames.has(account.ten_tk) ? 'bg-blue-50' : ''
                          }`}
                          onClick={() => handleAccountToggle(account.ten_tk)}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selectedAccountNames.has(account.ten_tk)}
                              onChange={() => handleAccountToggle(account.ten_tk)}
                              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {account.ten_tk || 'Chưa có tên'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {account.id_tkqc || 'Chưa có ID'}
                          </td>
                          <td className="px-4 py-3">
                            {renderStatusBadge(account.trang_thai)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {account.tag_kh || ''}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <i className="fas fa-save text-xs"></i>
            Lưu thay đổi
          </button>
        </div>
      </div>

      {/* Spending Filter Modal */}
      <SpendingFilterModal
        isOpen={spendingFilterModalOpen}
        onClose={() => setSpendingFilterModalOpen(false)}
        onConfirm={handleDeselectAccountsWithoutSpendingCustomPeriod}
      />
    </div>
  );
};

export default AdAccountSelectionModal;