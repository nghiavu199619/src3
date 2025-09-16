import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const CustomerSelectionModal = ({ isOpen, onClose, onSave, selectedCustomers = [] }) => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerNames, setSelectedCustomerNames] = useState(new Set(selectedCustomers));
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Fetch customers
  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/customers');
      setCustomers(response.data || []);
      setFilteredCustomers(response.data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách khách hàng",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter customers based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredCustomers(customers);
    } else {
      const filtered = customers.filter(customer => 
        customer.ten_khach_hang?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.ma_khach_hang?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.so_dien_thoai?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCustomers(filtered);
    }
  }, [searchTerm, customers]);

  // Load data when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchCustomers();
      setSelectedCustomerNames(new Set(selectedCustomers));
      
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
  }, [isOpen, selectedCustomers]);

  // Handle customer selection
  const handleCustomerToggle = (customerName) => {
    const newSelected = new Set(selectedCustomerNames);
    if (newSelected.has(customerName)) {
      newSelected.delete(customerName);
    } else {
      newSelected.add(customerName);
    }
    setSelectedCustomerNames(newSelected);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedCustomerNames.size === filteredCustomers.length) {
      setSelectedCustomerNames(new Set());
    } else {
      setSelectedCustomerNames(new Set(filteredCustomers.map(customer => customer.ten_khach_hang)));
    }
  };

  // Handle save
  const handleSave = () => {
    const selectedCustomerData = customers.filter(customer => selectedCustomerNames.has(customer.ten_khach_hang));
    onSave(selectedCustomerData);
    onClose();
  };

  // Render status badge
  const renderStatusBadge = (status) => {
    const statusConfig = {
      'active': 'bg-green-100 text-green-800 border-green-200',
      'inactive': 'bg-red-100 text-red-800 border-red-200'
    };

    const colorClass = statusConfig[status] || 'bg-gray-100 text-gray-800 border-gray-200';

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}>
        {status === 'active' ? 'Hoạt động' : status === 'inactive' ? 'Không hoạt động' : (status || 'Không xác định')}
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
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-users text-green-600 text-sm"></i>
            </div>
            <h2 className="text-lg font-semibold text-gray-900">
              Quản lý Khách hàng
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
              placeholder="Tìm theo tên, mã khách hàng, email, hoặc số điện thoại..."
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
                    checked={filteredCustomers.length > 0 && selectedCustomerNames.size === filteredCustomers.length}
                    onChange={handleSelectAll}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-600">
                    Chọn tất cả ({selectedCustomerNames.size}/{filteredCustomers.length})
                  </span>
                </div>
              </div>

              {/* Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="w-12 px-4 py-3 text-left"></th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tên khách hàng
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Mã khách hàng
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Số điện thoại
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                          {searchTerm ? 'Không tìm thấy khách hàng nào phù hợp' : 'Chưa có khách hàng nào'}
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className={`hover:bg-gray-50 cursor-pointer ${
                            selectedCustomerNames.has(customer.ten_khach_hang) ? 'bg-blue-50' : ''
                          }`}
                          onClick={() => handleCustomerToggle(customer.ten_khach_hang)}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selectedCustomerNames.has(customer.ten_khach_hang)}
                              onChange={() => handleCustomerToggle(customer.ten_khach_hang)}
                              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {customer.ten_khach_hang || 'Chưa có tên'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {customer.ma_khach_hang || 'Chưa có mã'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {customer.email || ''}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {customer.so_dien_thoai || ''}
                          </td>
                          <td className="px-4 py-3">
                            {renderStatusBadge(customer.trang_thai)}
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
    </div>
  );
};

export default CustomerSelectionModal;