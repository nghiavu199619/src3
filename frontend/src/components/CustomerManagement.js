import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import TagEmployeeModal from './TagEmployeeModal';
import FeeManagementModal from './FeeManagementModal';
import BalanceTopupModal from './BalanceTopupModal';

const CustomerManagement = ({ readOnly = false }) => {
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]); // To store user data for name mapping
  const [statistics, setStatistics] = useState({
    total_customers: 0,
    active_customers: 0,
    tax_value: 0,
    assigned_customers: 0
  });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [showTagEmployeeModal, setShowTagEmployeeModal] = useState(false);
  const [tagEmployeeCustomerId, setTagEmployeeCustomerId] = useState(null);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [selectedCustomerForFee, setSelectedCustomerForFee] = useState(null);
  const [showBalanceTopupModal, setShowBalanceTopupModal] = useState(false);
  const [selectedCustomerForTopup, setSelectedCustomerForTopup] = useState(null);
  const [showReconciliationModal, setShowReconciliationModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchCustomers();
    fetchStatistics();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      // Chỉ lấy nhân viên, không lấy giám đốc
      const employeesOnly = response.data.filter(user => 
        user.cap_bac && user.cap_bac !== 'giám đốc'
      );
      setUsers(employeesOnly);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers');
      setCustomers(response.data);
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách khách hàng",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await api.get('/customers/statistics');
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const handleAddCustomer = () => {
    setEditingCustomer(null);
    setShowAddModal(true);
  };

  const handleEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setShowAddModal(true);
  };

  const handleDeleteCustomer = async (customerId, customerName) => {
    setCustomerToDelete({ id: customerId, name: customerName });
    setShowDeleteModal(true);
  };

  const confirmDeleteCustomer = async () => {
    if (!customerToDelete) return;

    try {
      await api.delete(`/customers/${customerToDelete.id}`);
      await fetchCustomers();
      await fetchStatistics();
      toast({
        title: "Thành công",
        description: "Xóa khách hàng thành công"
      });
    } catch (error) {
      console.error('Error deleting customer:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể xóa khách hàng",
        variant: "destructive"
      });
    } finally {
      setShowDeleteModal(false);
      setCustomerToDelete(null);
    }
  };

  const handleDeleteModalClose = () => {
    setShowDeleteModal(false);
    setCustomerToDelete(null);
  };

  const handleModalClose = () => {
    setShowAddModal(false);
    setEditingCustomer(null);
  };

  const handleCustomerSaved = () => {
    fetchCustomers();
    fetchStatistics();
    handleModalClose();
  };

  const handleTagEmployee = (customerId) => {
    setTagEmployeeCustomerId(customerId);
    setShowTagEmployeeModal(true);
  };

  const handleTagEmployeeClose = () => {
    setShowTagEmployeeModal(false);
    setTagEmployeeCustomerId(null);
  };

  const handleFeeManagement = (customer) => {
    setSelectedCustomerForFee(customer);
    setShowFeeModal(true);
  };

  const handleFeeModalClose = (dataChanged = false) => {
    setShowFeeModal(false);
    setSelectedCustomerForFee(null);
    
    // If data was changed (immediate fee update), refresh the customer list
    if (dataChanged) {
      fetchCustomers();
    }
  };

  const handleBalanceTopup = (customer) => {
    setSelectedCustomerForTopup(customer);
    setShowBalanceTopupModal(true);
  };

  const handleBalanceTopupClose = () => {
    setShowBalanceTopupModal(false);
    setSelectedCustomerForTopup(null);
  };

  const handleTopupComplete = () => {
    // Refresh customer data if needed
    fetchCustomers();
  };

  const handleReconciliationReport = () => {
    setShowReconciliationModal(true);
  };

  const handleReconciliationModalClose = () => {
    setShowReconciliationModal(false);
  };

  // Pagination calculations
  const totalPages = Math.ceil(customers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentCustomers = customers.slice(startIndex, endIndex);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getEmployeeNameById = (employeeId) => {
    const user = users.find(u => u.username === employeeId);
    return user ? user.ho_ten : employeeId; // Fallback to username if not found
  };

  const getEmployeeNamesFromString = (employeeString) => {
    if (!employeeString) return '';
    
    // If it's already names (contains spaces), return as is
    if (employeeString.includes(' ')) {
      return employeeString;
    }
    
    // If it's usernames, try to convert to names
    const employeeUsernames = employeeString.split(',').map(username => username.trim());
    const employeeNames = employeeUsernames.map(username => {
      const user = users.find(u => u.username === username);
      return user ? user.ho_ten : username;
    });
    
    return employeeNames.join(', ');
  };

  const handleEmployeeSelected = async (employeeNames) => {
    try {
      const response = await api.put(`/customers/${tagEmployeeCustomerId}`, {
        nhan_vien_phu_trach: employeeNames
      });

      await fetchCustomers();
      toast({
        title: "Thành công",
        description: "Đã gắn tag nhân viên thành công"
      });
    } catch (error) {
      console.error('Error updating employee tag:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể gắn tag nhân viên",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-2">
          <i className="fas fa-users text-blue-600"></i>
          Quản lý khách hàng
        </h2>
        {readOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
            <p className="text-blue-800 text-sm flex items-center gap-2">
              <i className="fas fa-eye"></i>
              <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
            </p>
          </div>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{statistics.total_customers}</h3>
              <p className="text-gray-600 text-sm">Tổng khách hàng</p>
            </div>
            <div className="text-3xl text-blue-500">
              <i className="fas fa-users"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{statistics.active_customers}</h3>
              <p className="text-gray-600 text-sm">Đang hoạt động</p>
            </div>
            <div className="text-3xl text-green-500">
              <i className="fas fa-user-check"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{statistics.tax_value}</h3>
              <p className="text-gray-600 text-sm">Tổng giá trị thuế</p>
            </div>
            <div className="text-3xl text-yellow-500">
              <i className="fas fa-percentage"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{statistics.assigned_customers}</h3>
              <p className="text-gray-600 text-sm">Tài khoản được gắn</p>
            </div>
            <div className="text-3xl text-purple-500">
              <i className="fas fa-link"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Customer List */}
      <div className="rounded-lg">
        {/* Header - Outside white background */}
        <div className="mb-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-800">
              Danh sách khách hàng ({customers.length})
            </h3>
            {totalPages > 1 && (
              <div className="text-sm text-gray-600">
                Trang {currentPage} / {totalPages} • Hiển thị {startIndex + 1}-{Math.min(endIndex, customers.length)} của {customers.length}
              </div>
            )}
            {!readOnly && (
              <div className="flex gap-3">
                <button
                  onClick={handleReconciliationReport}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <i className="fas fa-file-contract"></i>
                  Tạo đối soát khách hàng
                </button>
                <button
                  onClick={handleAddCustomer}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <i className="fas fa-plus"></i>
                  Thêm khách hàng
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Table - With white background and no additional margin/padding restrictions */}
        <div className="bg-white shadow-md overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tên NV
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mã khách hàng
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mã hệ thống
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Liên hệ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phí thuê tài khoản
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tổng chi tiêu
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Chi tiêu T.này
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Chi tiêu T.trước
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Links đối soát
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Số dư đầu kỳ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan="11" className="px-6 py-8 text-center text-gray-500">
                    <div className="flex flex-col items-center">
                      <i className="fas fa-users text-4xl text-gray-300 mb-3"></i>
                      <p>Chưa có khách hàng nào</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Nhấn "Thêm khách hàng" để bắt đầu
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {customer.nhan_vien_phu_trach ? (
                          <>
                            <div className="text-sm font-medium text-gray-900">
                              {getEmployeeNamesFromString(customer.nhan_vien_phu_trach)}
                            </div>
                            <button
                              onClick={() => handleTagEmployee(customer.id)}
                              className="text-blue-600 hover:text-blue-800 p-1"
                              title="Gắn tag nhân viên"
                              disabled={readOnly}
                            >
                              <i className="fas fa-tag text-sm"></i>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleTagEmployee(customer.id)}
                            className="flex items-center gap-2 text-gray-500 hover:text-blue-600 p-2 border border-dashed border-gray-300 rounded-lg hover:border-blue-300 transition-colors"
                            title="Gắn tag nhân viên"
                            disabled={readOnly}
                          >
                            <i className="fas fa-user-tag"></i>
                            <span className="text-xs">Gắn tag NV</span>
                          </button>
                        )}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {customer.ten_khach_hang}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {customer.ma_khach_hang}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {customer.ma_he_thong || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{customer.email || '-'}</div>
                      <div className="text-sm text-gray-500">{customer.so_dien_thoai || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {customer.phi_thue_tai_khoan > 0 ? (
                          <>
                            <span className="text-sm font-medium text-green-600">
                              {customer.phi_thue_tai_khoan}%
                            </span>
                            <button
                              onClick={() => handleFeeManagement(customer)}
                              className="text-blue-600 hover:text-blue-800 p-1 hover:bg-blue-50 rounded transition-colors"
                              title="Quản lý phí thuê tài khoản"
                              disabled={readOnly}
                            >
                              <i className="fas fa-percentage text-sm"></i>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleFeeManagement(customer)}
                            className="flex items-center gap-2 text-gray-500 hover:text-blue-600 px-3 py-2 border border-dashed border-gray-300 rounded-lg hover:border-blue-300 transition-colors"
                            title="Cài đặt phí thuê tài khoản"
                            disabled={readOnly}
                          >
                            <i className="fas fa-percentage"></i>
                            <span className="text-xs">Cài phí</span>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {customer.tong_chi_tieu.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {customer.chi_tieu_thang_nay.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {customer.chi_tieu_thang_truoc.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <i className="fas fa-sticky-note text-yellow-500"></i>
                        <span className="italic">Note</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleBalanceTopup(customer)}
                        className="flex items-center gap-2 bg-green-50 hover:bg-green-100 text-green-700 hover:text-green-800 px-3 py-2 rounded-lg border border-green-200 hover:border-green-300 transition-colors"
                        title="Nạp số dư đầu kỳ"
                        disabled={readOnly}
                      >
                        <i className="fas fa-plus-circle"></i>
                        <span className="text-sm font-medium">Nạp số dư</span>
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {!readOnly && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleEditCustomer(customer)}
                            className="text-blue-600 hover:text-blue-900 p-1"
                            title="Chỉnh sửa"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteCustomer(customer.id, customer.ten_khach_hang)}
                            className="text-red-600 hover:text-red-900 p-1"
                            title="Xóa"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Hiển thị <span className="font-medium">{startIndex + 1}</span> đến{' '}
                <span className="font-medium">{Math.min(endIndex, customers.length)}</span> trong tổng số{' '}
                <span className="font-medium">{customers.length}</span> khách hàng
              </div>

              <div className="flex items-center space-x-2">
                {/* Previous Button */}
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentPage === 1
                      ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <i className="fas fa-chevron-left mr-1"></i>
                  Trước
                </button>

                {/* Page Numbers */}
                <div className="flex space-x-1">
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, index) => {
                    let pageNumber;
                    
                    if (totalPages <= 7) {
                      pageNumber = index + 1;
                    } else if (currentPage <= 4) {
                      pageNumber = index + 1;
                    } else if (currentPage >= totalPages - 3) {
                      pageNumber = totalPages - 6 + index;
                    } else {
                      pageNumber = currentPage - 3 + index;
                    }

                    if (pageNumber < 1 || pageNumber > totalPages) return null;

                    return (
                      <button
                        key={pageNumber}
                        onClick={() => handlePageChange(pageNumber)}
                        className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          currentPage === pageNumber
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                </div>

                {/* Next Button */}
                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentPage === totalPages
                      ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Sau
                  <i className="fas fa-chevron-right ml-1"></i>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Customer Modal */}
      {showAddModal && (
        <AddCustomerModal
          customer={editingCustomer}
          onClose={handleModalClose}
          onCustomerSaved={handleCustomerSaved}
        />
      )}

      {/* Tag Employee Modal */}
      {showTagEmployeeModal && (
        <TagEmployeeModal
          isOpen={showTagEmployeeModal}
          onClose={handleTagEmployeeClose}
          onSelectEmployee={handleEmployeeSelected}
          currentEmployee={customers.find(c => c.id === tagEmployeeCustomerId)?.nhan_vien_phu_trach || ''}
        />
      )}

      {/* Fee Management Modal */}
      {showFeeModal && selectedCustomerForFee && (
        <FeeManagementModal
          isOpen={showFeeModal}
          onClose={handleFeeModalClose}
          customerId={selectedCustomerForFee.id}
          customerName={selectedCustomerForFee.ten_khach_hang}
          currentFee={selectedCustomerForFee.phi_thue_tai_khoan || 0}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && customerToDelete && (
        <DeleteConfirmModal
          isOpen={showDeleteModal}
          onClose={handleDeleteModalClose}
          onConfirm={confirmDeleteCustomer}
          customerName={customerToDelete.name}
        />
      )}

      {/* Balance Topup Modal */}
      {showBalanceTopupModal && selectedCustomerForTopup && (
        <BalanceTopupModal
          isOpen={showBalanceTopupModal}
          onClose={handleBalanceTopupClose}
          customer={selectedCustomerForTopup}
          onTopupComplete={handleTopupComplete}
        />
      )}

      {/* Reconciliation Modal */}
      {showReconciliationModal && (
        <ReconciliationModal
          isOpen={showReconciliationModal}
          onClose={handleReconciliationModalClose}
          customers={customers}
        />
      )}
    </div>
  );
};

// Add Customer Modal Component
const AddCustomerModal = ({ customer, onClose, onCustomerSaved }) => {
  const [formData, setFormData] = useState({
    ten_khach_hang: '',
    ma_khach_hang: '',
    ma_he_thong: '',
    email: '',
    so_dien_thoai: '',
    nguoi_lien_he: '',
    nhan_vien_phu_trach: '',
    dia_chi: ''
  });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (customer) {
      setFormData({
        ten_khach_hang: customer.ten_khach_hang || '',
        ma_khach_hang: customer.ma_khach_hang || '',
        ma_he_thong: customer.ma_he_thong || '',
        email: customer.email || '',
        so_dien_thoai: customer.so_dien_thoai || '',
        nguoi_lien_he: customer.nguoi_lien_he || '',
        nhan_vien_phu_trach: customer.nhan_vien_phu_trach || '',
        dia_chi: customer.dia_chi || ''
      });
    }
    fetchEmployees();
  }, [customer]);

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/users');
      // Chỉ lấy nhân viên, không lấy giám đốc
      const employeesOnly = response.data.filter(user => 
        user.cap_bac && user.cap_bac !== 'giám đốc'
      );
      setEmployees(employeesOnly);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.ten_khach_hang.trim() || !formData.ma_khach_hang.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập đầy đủ tên khách hàng và mã khách hàng",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      if (customer) {
        // Update existing customer
        await api.put(`/customers/${customer.id}`, formData);
        toast({
          title: "Thành công",
          description: "Cập nhật khách hàng thành công"
        });
      } else {
        // Create new customer
        await api.post('/customers', formData);
        toast({
          title: "Thành công",
          description: "Thêm khách hàng thành công"
        });
      }
      onCustomerSaved();
    } catch (error) {
      console.error('Error saving customer:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Có lỗi xảy ra khi lưu khách hàng",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800">
              {customer ? 'Cập nhật khách hàng' : 'Thêm khách hàng mới'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
          <p className="text-gray-600 text-sm mt-2">
            Tạo khách hàng mới để quản lý tài khoản và hợp đồng thuế.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên khách hàng *
              </label>
              <input
                type="text"
                name="ten_khach_hang"
                value={formData.ten_khach_hang}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Công ty ABC"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mã khách hàng *
              </label>
              <input
                type="text"
                name="ma_khach_hang"
                value={formData.ma_khach_hang}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="KH001"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mã hệ thống
              </label>
              <input
                type="text"
                name="ma_he_thong"
                value={formData.ma_he_thong}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="SYS001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="contact@company.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số điện thoại
              </label>
              <input
                type="tel"
                name="so_dien_thoai"
                value={formData.so_dien_thoai}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0123-456-789"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Người liên hệ
              </label>
              <input
                type="text"
                name="nguoi_lien_he"
                value={formData.nguoi_lien_he}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nguyễn Văn A"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nhân viên phụ trách
              </label>
              <select
                name="nhan_vien_phu_trach"
                value={formData.nhan_vien_phu_trach}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Chọn nhân viên...</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.username}>
                    {employee.ho_ten} ({employee.cap_bac})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Địa chỉ
              </label>
              <textarea
                name="dia_chi"
                value={formData.dia_chi}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Địa chỉ công ty..."
              />
            </div>
          </div>

          <div className="flex justify-end space-x-4 mt-8">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Đang lưu...
                </div>
              ) : (
                customer ? 'Cập nhật khách hàng' : 'Thêm khách hàng'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Delete Confirmation Modal Component
const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, customerName }) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    await onConfirm();
    setIsDeleting(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      {/* Modal */}
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 relative z-10">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
            <i className="fas fa-trash text-red-600 text-xl"></i>
          </div>
          
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Xác nhận xóa khách hàng
            </h3>
            <p className="text-gray-600 mb-6">
              Bạn có chắc chắn muốn xóa khách hàng{' '}
              <span className="font-semibold text-gray-900">"{customerName}"</span>?
              <br />
              <span className="text-sm text-red-600 mt-2 block">
                Hành động này không thể hoàn tác!
              </span>
            </p>
          </div>

          {/* Actions */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isDeleting}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isDeleting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Đang xóa...
                </div>
              ) : (
                'Xóa khách hàng'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Reconciliation Modal Component
const ReconciliationModal = ({ isOpen, onClose, customers }) => {
  const [reportType, setReportType] = useState('single'); // 'single', 'multiple', 'system'
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return now.getMonth() + 1; // 1-12
  });
  const [currentYear] = useState(() => {
    const now = new Date();
    return now.getFullYear();
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  if (!isOpen) return null;

  const handleCustomerToggle = (customerId) => {
    setSelectedCustomers(prev => {
      if (prev.includes(customerId)) {
        return prev.filter(id => id !== customerId);
      } else {
        return [...prev, customerId];
      }
    });
  };

  const handleSelectAllCustomers = () => {
    if (selectedCustomers.length === customers.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(customers.map(c => c.id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate inputs
    if (reportType === 'single' && !selectedCustomer) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn khách hàng",
        variant: "destructive"
      });
      return;
    }
    
    if (reportType === 'multiple' && selectedCustomers.length === 0) {
      toast({
        title: "Lỗi", 
        description: "Vui lòng chọn ít nhất một khách hàng",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const requestData = {
        report_type: reportType,
        month: `${currentYear}-${String(selectedMonth).padStart(2, '0')}`,
        ...(reportType === 'single' && { customer_id: selectedCustomer }),
        ...(reportType === 'multiple' && { customer_ids: selectedCustomers })
      };

      // Call API to generate reconciliation report
      const response = await api.post('/customers/reconciliation-report', requestData);
      
      if (response.data.success) {
        toast({
          title: "Thành công",
          description: `Đã tạo báo cáo đối soát ${getReportTypeName(reportType)} cho tháng ${selectedMonth}/${currentYear}`,
        });
        
        // If there's a download link, open it
        if (response.data.download_url) {
          window.open(response.data.download_url, '_blank');
        }
        
        onClose();
      }
    } catch (error) {
      console.error('Error creating reconciliation report:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể tạo báo cáo đối soát",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getReportTypeName = (type) => {
    switch (type) {
      case 'single': return 'đơn lẻ';
      case 'multiple': return 'nhiều khách hàng';
      case 'system': return 'tổng hợp hệ thống';
      default: return '';
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose}></div>
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <i className="fas fa-file-contract text-green-600"></i>
              Tạo link đối soát khách hàng
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
          <p className="text-gray-600 text-sm mt-2">
            Tạo báo cáo đối soát tài chính cho khách hàng theo tháng
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Report Type Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Loại báo cáo đối soát *
            </label>
            <div className="space-y-3">
              <label className="flex items-start">
                <input
                  type="radio"
                  name="reportType"
                  value="single"
                  checked={reportType === 'single'}
                  onChange={(e) => setReportType(e.target.value)}
                  className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <div className="ml-3">
                  <div className="text-sm font-medium text-gray-900">
                    Tạo đơn lẻ
                  </div>
                  <div className="text-sm text-gray-500">
                    Báo cáo đối soát cho 1 khách hàng cụ thể
                  </div>
                </div>
              </label>

              <label className="flex items-start">
                <input
                  type="radio"
                  name="reportType"
                  value="multiple"
                  checked={reportType === 'multiple'}
                  onChange={(e) => setReportType(e.target.value)}
                  className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <div className="ml-3">
                  <div className="text-sm font-medium text-gray-900">
                    Điền nhiều khách hàng
                  </div>
                  <div className="text-sm text-gray-500">
                    Chọn nhiều khách hàng để báo cùng một lúc
                  </div>
                </div>
              </label>

              <label className="flex items-start">
                <input
                  type="radio"
                  name="reportType"
                  value="system"
                  checked={reportType === 'system'}
                  onChange={(e) => setReportType(e.target.value)}
                  className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <div className="ml-3">
                  <div className="text-sm font-medium text-gray-900">
                    Báo cáo theo hệ thống
                  </div>
                  <div className="text-sm text-gray-500">
                    Tạo báo cáo tổng hợp cho toàn bộ hệ thống
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Single Customer Selection */}
          {reportType === 'single' && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Chọn khách hàng *
              </label>
              <select
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Chọn khách hàng...</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.ten_khach_hang} ({customer.ma_khach_hang})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Multiple Customer Selection */}
          {reportType === 'multiple' && (
            <div className="mb-6">
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Chọn khách hàng * ({selectedCustomers.length} đã chọn)
                </label>
                <button
                  type="button"
                  onClick={handleSelectAllCustomers}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {selectedCustomers.length === customers.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                </button>
              </div>
              <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto">
                {customers.map((customer) => (
                  <label key={customer.id} className="flex items-center p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0">
                    <input
                      type="checkbox"
                      checked={selectedCustomers.includes(customer.id)}
                      onChange={() => handleCustomerToggle(customer.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">
                        {customer.ten_khach_hang}
                      </div>
                      <div className="text-sm text-gray-500">
                        {customer.ma_khach_hang}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Month Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chọn tháng báo cáo *
            </label>
            <div className="flex items-center gap-4">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Chọn tháng...</option>
                <option value={1}>Tháng 1</option>
                <option value={2}>Tháng 2</option>
                <option value={3}>Tháng 3</option>
                <option value={4}>Tháng 4</option>
                <option value={5}>Tháng 5</option>
                <option value={6}>Tháng 6</option>
                <option value={7}>Tháng 7</option>
                <option value={8}>Tháng 8</option>
                <option value={9}>Tháng 9</option>
                <option value={10}>Tháng 10</option>
                <option value={11}>Tháng 11</option>
                <option value={12}>Tháng 12</option>
              </select>
              <div className="text-sm text-gray-600 whitespace-nowrap">
                Năm: <span className="font-semibold text-blue-600">{currentYear}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-green-400 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Đang tạo...
                </>
              ) : (
                <>
                  <i className="fas fa-file-export"></i>
                  Tạo báo cáo đối soát
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerManagement;