import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const PaymentManagement = ({ readOnly = false }) => {
  const [paymentData, setPaymentData] = useState([]);
  const [statistics, setStatistics] = useState({
    tong_giao_dich: 0,
    da_check: 0,
    chua_check: 0,
    tong_tien: 0
  });
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isLoading, setIsLoading] = useState(false);
  
  // Modal states
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingTransaction, setDeletingTransaction] = useState(null);
  
  // Data for dropdowns
  const [currencies, setCurrencies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [customers, setCustomers] = useState([]);
  
  // Form data
  const [depositForm, setDepositForm] = useState({
    ngay: new Date().toISOString().split('T')[0],
    so_tien: '',
    don_vi_tien_te: 'VND',
    ma_khach: '',
    note: '',
    nap_tk: '',
    ten_tk: '',
    da_check: false
  });
  
  const [refundForm, setRefundForm] = useState({
    ngay: new Date().toISOString().split('T')[0],
    so_tien: '',
    don_vi_tien_te: 'VND',
    ma_khach: '',
    note: '',
    da_check: false
  });

  useEffect(() => {
    fetchPaymentData();
    fetchStatistics();
    fetchCurrencies();
    fetchBankAccounts();
    fetchCustomers();
  }, [selectedMonth, selectedYear]);

  const fetchPaymentData = async () => {
    try {
      setIsLoading(true);
      const response = await api.get(`/payment-transactions?thang=${selectedMonth}&nam=${selectedYear}`);
      
      // Transform data for HTML table
      const tableData = response.data.map(transaction => ({
        ngay: new Date(transaction.ngay).toLocaleDateString('vi-VN'),
        so_tien: transaction.so_tien,
        loai_giao_dich: transaction.loai_giao_dich || 'nap_tien', // Default to nap_tien if not set
        don_vi_tien_te: transaction.don_vi_tien_te,
        ma_khach: transaction.ma_khach,
        note: transaction.note,
        nap_tk: transaction.nap_tk,
        ten_tk: transaction.ten_tk,
        da_check: transaction.da_check,
        id: transaction.id
      }));
      
      setPaymentData(tableData);
    } catch (error) {
      console.error('Error fetching payment data:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể tải danh sách giao dịch thanh toán",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await api.get(`/payment-statistics?thang=${selectedMonth}&nam=${selectedYear}`);
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching payment statistics:', error);
    }
  };

  // Fetch currencies from settings
  const fetchCurrencies = async () => {
    try {
      const response = await api.get('/currencies');
      setCurrencies(response.data || []);
    } catch (error) {
      console.error('Error fetching currencies:', error);
      // Set default currencies if API fails
      setCurrencies([
        { code: 'VND', symbol: 'đ' },
        { code: 'USD', symbol: '$' },
        { code: 'EUR', symbol: '€' }
      ]);
    }
  };

  // Fetch bank accounts from settings
  const fetchBankAccounts = async () => {
    try {
      const response = await api.get('/bank-account-stk');
      setBankAccounts(response.data || []);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      setBankAccounts([]);
    }
  };

  // Fetch customers
  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers');
      setCustomers(response.data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
      setCustomers([]);
    }
  };

  // Modal handlers
  const handleShowAddTransactionModal = () => {
    setShowAddTransactionModal(true);
  };

  const handleCloseAllModals = () => {
    setShowAddTransactionModal(false);
    setShowDepositModal(false);
    setShowRefundModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setEditingTransaction(null);
    setDeletingTransaction(null);
  };

  const handleShowDepositModal = () => {
    setShowAddTransactionModal(false);
    setShowDepositModal(true);
  };

  const handleShowRefundModal = () => {
    setShowAddTransactionModal(false);
    setShowRefundModal(true);
  };

  const handleBackToSelection = () => {
    setShowDepositModal(false);
    setShowRefundModal(false);
    setShowAddTransactionModal(true);
  };

  // Form submission handlers
  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      const formData = {
        ...depositForm,
        ngay: new Date(depositForm.ngay).toISOString(),
        so_tien: parseFloat(depositForm.so_tien),
        loai_giao_dich: "nap_tien"
      };
      
      await api.post('/payment-transactions', formData);
      
      window.toast?.({
        title: "Thành công",
        description: "Thêm giao dịch nạp tiền thành công",
        variant: "default"
      });
      
      // Reset form and close modal
      setDepositForm({
        ngay: new Date().toISOString().split('T')[0],
        so_tien: '',
        don_vi_tien_te: 'VND',
        ma_khach: '',
        note: '',
        nap_tk: '',
        ten_tk: '',
        da_check: false
      });
      
      handleCloseAllModals();
      fetchPaymentData();
      fetchStatistics();
      
    } catch (error) {
      console.error('Error creating deposit transaction:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể thêm giao dịch nạp tiền",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      const formData = {
        ...refundForm,
        ngay: new Date(refundForm.ngay).toISOString(),
        so_tien: parseFloat(refundForm.so_tien),
        loai_giao_dich: "hoan_tien",
        nap_tk: '',
        ten_tk: ''
      };
      
      await api.post('/payment-transactions', formData);
      
      window.toast?.({
        title: "Thành công",
        description: "Thêm giao dịch hoàn tiền thành công",
        variant: "default"
      });
      
      // Reset form and close modal
      setRefundForm({
        ngay: new Date().toISOString().split('T')[0],
        so_tien: '',
        don_vi_tien_te: 'VND',
        ma_khach: '',
        note: '',
        da_check: false
      });
      
      handleCloseAllModals();
      fetchPaymentData();
      fetchStatistics();
      
    } catch (error) {
      console.error('Error creating refund transaction:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể thêm giao dịch hoàn tiền",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(value);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('vi-VN').format(value);
  };

  const handleToggleCheck = async (transactionId, currentValue) => {
    if (readOnly) return;
    
    try {
      await api.put(`/payment-transactions/${transactionId}`, {
        da_check: !currentValue
      });
      
      // Refresh data after update
      fetchPaymentData();
      fetchStatistics();
      
      window.toast?.({
        title: "Thành công",
        description: "Cập nhật trạng thái check thành công",
        variant: "default"
      });
    } catch (error) {
      console.error('Error updating check status:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể cập nhật trạng thái check",
        variant: "destructive"
      });
    }
  };

  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setShowEditModal(true);
  };

  const handleDeleteTransaction = (transaction) => {
    setDeletingTransaction(transaction);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTransaction) return;

    try {
      setIsLoading(true);
      await api.delete(`/payment-transactions/${deletingTransaction.id}`);
      
      window.toast?.({
        title: "Thành công",
        description: "Xóa giao dịch thành công",
        variant: "default"
      });
      
      setShowDeleteModal(false);
      setDeletingTransaction(null);
      fetchPaymentData();
      fetchStatistics();
      
    } catch (error) {
      console.error('Error deleting transaction:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể xóa giao dịch",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateTransaction = async (updatedData) => {
    if (!editingTransaction) return;

    try {
      setIsLoading(true);
      await api.put(`/payment-transactions/${editingTransaction.id}`, updatedData);
      
      window.toast?.({
        title: "Thành công",
        description: "Cập nhật giao dịch thành công",
        variant: "default"
      });
      
      setShowEditModal(false);
      setEditingTransaction(null);
      fetchPaymentData();
      fetchStatistics();
      
    } catch (error) {
      console.error('Error updating transaction:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể cập nhật giao dịch",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-2">
              <i className="fas fa-money-check-alt text-blue-600"></i>
              Quản lý Thanh toán
            </h2>
            <p className="text-gray-600">Quản lý danh sách giao dịch thanh toán</p>
          </div>
          
          {!readOnly && (
            <button 
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
              onClick={handleShowAddTransactionModal}
              disabled={isLoading}
            >
              <i className="fas fa-plus"></i>
              Thêm giao dịch
            </button>
          )}
        </div>
        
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
              <h3 className="text-lg font-semibold text-gray-800">{statistics.tong_giao_dich.toLocaleString()}</h3>
              <p className="text-gray-600 text-sm">Tổng giao dịch</p>
            </div>
            <div className="text-3xl text-blue-500">
              <i className="fas fa-list-ol"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{statistics.da_check.toLocaleString()}</h3>
              <p className="text-gray-600 text-sm">Đã check</p>
            </div>
            <div className="text-3xl text-green-500">
              <i className="fas fa-check-circle"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{statistics.chua_check.toLocaleString()}</h3>
              <p className="text-gray-600 text-sm">Chưa check</p>
            </div>
            <div className="text-3xl text-yellow-500">
              <i className="fas fa-clock"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{formatCurrency(statistics.tong_tien)}</h3>
              <p className="text-gray-600 text-sm">Tổng tiền</p>
            </div>
            <div className="text-3xl text-purple-500">
              <i className="fas fa-dollar-sign"></i>
            </div>
          </div>
        </div>
      </div>



      {/* Payment Transactions Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <i className="fas fa-exchange-alt text-blue-600"></i>
              Danh sách giao dịch thanh toán
            </h3>
            
            {/* Filter trong header */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <i className="fas fa-calendar-alt text-gray-500"></i>
                <span className="text-sm font-medium text-gray-700">Lọc theo:</span>
              </div>
              <select 
                value={selectedMonth} 
                onChange={(e) => {
                  setSelectedMonth(parseInt(e.target.value));
                  // Auto refresh data when month changes
                  setTimeout(() => {
                    fetchPaymentData();
                    fetchStatistics();
                  }, 100);
                }}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {Array.from({length: 12}, (_, i) => (
                  <option key={i + 1} value={i + 1}>Tháng {i + 1}</option>
                ))}
              </select>
              <select 
                value={selectedYear} 
                onChange={(e) => {
                  setSelectedYear(parseInt(e.target.value));
                  // Auto refresh data when year changes
                  setTimeout(() => {
                    fetchPaymentData();
                    fetchStatistics();
                  }, 100);
                }}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {Array.from({length: 5}, (_, i) => {
                  const year = new Date().getFullYear() - 2 + i;
                  return <option key={year} value={year}>{year}</option>;
                })}
              </select>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <i className="fas fa-spinner fa-spin text-3xl text-blue-600 mb-3"></i>
                <p className="text-gray-600">Đang tải dữ liệu...</p>
              </div>
            </div>
          ) : paymentData.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <i className="fas fa-inbox text-3xl text-gray-400 mb-3"></i>
                <p className="text-gray-600">Không có giao dịch nào trong tháng {selectedMonth}/{selectedYear}</p>
              </div>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ghi có
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ghi nợ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tiền tệ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mã khách
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ghi chú
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nạp TK
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tên TK
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Đã Check
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paymentData.map((transaction, index) => (
                  <tr key={transaction.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.ngay}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                      {transaction.loai_giao_dich === 'nap_tien' ? formatNumber(transaction.so_tien) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                      {transaction.loai_giao_dich === 'hoan_tien' ? formatNumber(transaction.so_tien) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {transaction.don_vi_tien_te}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.ma_khach || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate" title={transaction.note}>
                      {transaction.note || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.nap_tk || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.ten_tk || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                          transaction.da_check
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        <i className={`fas ${transaction.da_check ? 'fa-check-circle' : 'fa-times-circle'} mr-1`}></i>
                        {transaction.da_check ? 'Đã check' : 'Chưa check'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {!readOnly && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditTransaction(transaction)}
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-full transition-colors"
                            title="Chỉnh sửa giao dịch"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteTransaction(transaction)}
                            className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-full transition-colors"
                            title="Xóa giao dịch"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      )}
                      {readOnly && (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal: Chọn loại giao dịch */}
      {showAddTransactionModal && (
        <div className="fixed inset-0 flex items-center justify-center z-[9999] bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  <i className="fas fa-plus text-blue-600"></i>
                  Thêm giao dịch mới
                </h3>
                <p className="text-gray-600 text-sm mt-1">Chọn loại giao dịch bạn muốn thêm vào hệ thống</p>
              </div>
              <button
                onClick={handleCloseAllModals}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Giao dịch nạp tiền */}
              <div 
                className="border-2 border-gray-200 rounded-lg p-6 hover:border-green-300 hover:bg-green-50 cursor-pointer transition-all group"
                onClick={handleShowDepositModal}
              >
                <div className="text-center">
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-green-200">
                    <i className="fas fa-arrow-down text-2xl text-green-600"></i>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">Giao dịch nạp tiền</h4>
                  <p className="text-gray-600 text-sm mb-4">Thêm giao dịch nạp tiền vào tài khoản của khách hàng</p>
                  <div className="text-xs text-gray-500">
                    <strong>NGÀY • SỐ TIỀN • TIỀN TỆ • MÃ KHÁCH •<br/>NOTE • SỐ TK • TÊN TK</strong>
                  </div>
                </div>
              </div>

              {/* Giao dịch hoàn tiền */}
              <div 
                className="border-2 border-gray-200 rounded-lg p-6 hover:border-orange-300 hover:bg-orange-50 cursor-pointer transition-all group"
                onClick={handleShowRefundModal}
              >
                <div className="text-center">
                  <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-orange-200">
                    <i className="fas fa-arrow-up text-2xl text-orange-600"></i>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">Giao dịch hoàn tiền</h4>
                  <p className="text-gray-600 text-sm mb-4">Thêm giao dịch hoàn tiền cho khách hàng</p>
                  <div className="text-xs text-gray-500">
                    <strong>NGÀY • SỐ TIỀN • TIỀN TỆ • MÃ KHÁCH •<br/>NOTE</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={handleCloseAllModals}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Thêm giao dịch nạp tiền */}
      {showDepositModal && (
        <div className="fixed inset-0 flex items-center justify-center z-[9999] bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  <i className="fas fa-plus text-blue-600"></i>
                  Thêm giao dịch mới
                </h3>
                <p className="text-gray-600 text-sm mt-1">Chọn loại giao dịch bạn muốn thêm vào hệ thống</p>
              </div>
              <button
                onClick={handleCloseAllModals}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="mb-6">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border-l-4 border-green-500">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <i className="fas fa-arrow-down text-green-600"></i>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800">Giao dịch nạp tiền</h4>
                </div>
                <button
                  onClick={handleBackToSelection}
                  className="text-gray-500 hover:text-gray-700 flex items-center gap-1 text-sm"
                >
                  ← Quay lại
                </button>
              </div>
            </div>

            <form onSubmit={handleDepositSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Ngày */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-calendar text-gray-500"></i>
                    Ngày
                  </label>
                  <input
                    type="date"
                    value={depositForm.ngay}
                    onChange={(e) => setDepositForm({...depositForm, ngay: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                {/* Số tiền */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-dollar-sign text-gray-500"></i>
                    Số tiền
                  </label>
                  <input
                    type="text"
                    placeholder="VD: 1,000,000"
                    value={depositForm.so_tien}
                    onChange={(e) => setDepositForm({...depositForm, so_tien: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Đơn vị tiền tệ */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Đơn vị tiền tệ</label>
                  <select
                    value={depositForm.don_vi_tien_te}
                    onChange={(e) => setDepositForm({...depositForm, don_vi_tien_te: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {currencies.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Mã khách hàng */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-user text-gray-500"></i>
                    Mã khách hàng
                  </label>
                  <select
                    value={depositForm.ma_khach}
                    onChange={(e) => setDepositForm({...depositForm, ma_khach: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Chọn khách hàng</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.ma_khach_hang}>
                        {customer.ma_khach_hang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Số TK được nạp */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-credit-card text-gray-500"></i>
                    Số TK được nạp
                  </label>
                  <select
                    value={depositForm.nap_tk}
                    onChange={(e) => {
                      const selectedValue = e.target.value;
                      const selectedAccount = bankAccounts.find(acc => `${acc.bank_code}-${acc.account_number}-${acc.account_holder}` === selectedValue);
                      setDepositForm({
                        ...depositForm, 
                        nap_tk: selectedValue,
                        ten_tk: selectedAccount ? selectedAccount.account_number : ''
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Chọn số tài khoản</option>
                    {bankAccounts.map((account) => (
                      <option 
                        key={account.id} 
                        value={`${account.bank_code}-${account.account_number}-${account.account_holder}`}
                      >
                        {account.bank_code}-{account.account_number}-{account.account_holder}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tên TK được nạp */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-building text-gray-500"></i>
                    Tên TK được nạp
                  </label>
                  <input
                    type="text"
                    placeholder="Tự động điền khi chọn STK"
                    value={depositForm.ten_tk}
                    onChange={(e) => setDepositForm({...depositForm, ten_tk: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    readOnly
                  />
                </div>
              </div>

              {/* Ghi chú */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                  <i className="fas fa-sticky-note text-gray-500"></i>
                  Ghi chú
                </label>
                <textarea
                  placeholder="Ghi chú về giao dịch (không bắt buộc)"
                  value={depositForm.note}
                  onChange={(e) => setDepositForm({...depositForm, note: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseAllModals}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-md flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <i className="fas fa-arrow-down"></i>
                  {isLoading ? 'Đang thêm...' : 'Thêm giao dịch nạp tiền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Thêm giao dịch hoàn tiền */}
      {showRefundModal && (
        <div className="fixed inset-0 flex items-center justify-center z-[9999] bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  <i className="fas fa-plus text-blue-600"></i>
                  Thêm giao dịch mới
                </h3>
                <p className="text-gray-600 text-sm mt-1">Chọn loại giao dịch bạn muốn thêm vào hệ thống</p>
              </div>
              <button
                onClick={handleCloseAllModals}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="mb-6">
              <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border-l-4 border-orange-500">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                    <i className="fas fa-arrow-up text-orange-600"></i>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800">Giao dịch hoàn tiền</h4>
                </div>
                <button
                  onClick={handleBackToSelection}
                  className="text-gray-500 hover:text-gray-700 flex items-center gap-1 text-sm"
                >
                  ← Quay lại
                </button>
              </div>
            </div>

            <form onSubmit={handleRefundSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Ngày */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-calendar text-gray-500"></i>
                    Ngày
                  </label>
                  <input
                    type="date"
                    value={refundForm.ngay}
                    onChange={(e) => setRefundForm({...refundForm, ngay: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                {/* Số tiền */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-dollar-sign text-gray-500"></i>
                    Số tiền
                  </label>
                  <input
                    type="text"
                    placeholder="VD: 1,000,000"
                    value={refundForm.so_tien}
                    onChange={(e) => setRefundForm({...refundForm, so_tien: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Đơn vị tiền tệ */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Đơn vị tiền tệ</label>
                  <select
                    value={refundForm.don_vi_tien_te}
                    onChange={(e) => setRefundForm({...refundForm, don_vi_tien_te: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {currencies.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Mã khách hàng */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                    <i className="fas fa-user text-gray-500"></i>
                    Mã khách hàng
                  </label>
                  <select
                    value={refundForm.ma_khach}
                    onChange={(e) => setRefundForm({...refundForm, ma_khach: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Chọn khách hàng</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.ma_khach_hang}>
                        {customer.ma_khach_hang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Ghi chú */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                  <i className="fas fa-sticky-note text-gray-500"></i>
                  Ghi chú
                </label>
                <textarea
                  placeholder="Ghi chú về giao dịch (không bắt buộc)"
                  value={refundForm.note}
                  onChange={(e) => setRefundForm({...refundForm, note: e.target.value})}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseAllModals}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-md flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <i className="fas fa-arrow-up"></i>
                  {isLoading ? 'Đang thêm...' : 'Thêm giao dịch hoàn tiền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Xác nhận xóa giao dịch - KHÔNG có background đen */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center z-[9999]">
          <div className="bg-white rounded-lg shadow-xl border-2 border-gray-200 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <i className="fas fa-exclamation-triangle text-red-500"></i>
                Xác nhận xóa
              </h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-600 mb-3">
                Bạn có chắc chắn muốn xóa giao dịch này không?
              </p>
              {deletingTransaction && (
                <div className="bg-gray-50 rounded-lg p-3 text-sm">
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-600">Ngày:</span>
                    <span className="font-medium">{deletingTransaction.ngay}</span>
                  </div>
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-600">Số tiền:</span>
                    <span className="font-medium">{formatNumber(deletingTransaction.so_tien)} {deletingTransaction.don_vi_tien_te}</span>
                  </div>
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-600">Loại:</span>
                    <span className={`font-medium ${deletingTransaction.loai_giao_dich === 'nap_tien' ? 'text-green-600' : 'text-red-600'}`}>
                      {deletingTransaction.loai_giao_dich === 'nap_tien' ? 'Nạp tiền' : 'Hoàn tiền'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Mã khách:</span>
                    <span className="font-medium">{deletingTransaction.ma_khach || '-'}</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <i className="fas fa-trash"></i>
                {isLoading ? 'Đang xóa...' : 'Xóa giao dịch'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Chỉnh sửa giao dịch - KHÔNG có background đen */}
      {showEditModal && editingTransaction && (
        <div className="fixed inset-0 flex items-center justify-center z-[9999]">
          <div className="bg-white rounded-lg shadow-xl border-2 border-gray-200 p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  <i className="fas fa-edit text-blue-600"></i>
                  Chỉnh sửa giao dịch
                </h3>
                <p className="text-gray-600 text-sm mt-1">Cập nhật thông tin giao dịch thanh toán</p>
              </div>
              <button
                onClick={handleCloseAllModals}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <EditTransactionForm 
              transaction={editingTransaction}
              currencies={currencies}
              customers={customers}
              bankAccounts={bankAccounts}
              onSave={handleUpdateTransaction}
              onCancel={handleCloseAllModals}
              isLoading={isLoading}
            />
          </div>
        </div>
      )}
    </>
  );
};

// Component form chỉnh sửa giao dịch
const EditTransactionForm = ({ transaction, currencies, customers, bankAccounts, onSave, onCancel, isLoading }) => {
  // Helper function to safely format date
  const formatDateForInput = (dateValue) => {
    if (!dateValue) {
      return new Date().toISOString().split('T')[0];
    }
    
    try {
      // Try to parse the date
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) {
        // If invalid date, return today
        return new Date().toISOString().split('T')[0];
      }
      return date.toISOString().split('T')[0];
    } catch (error) {
      // If any error, return today
      return new Date().toISOString().split('T')[0];
    }
  };

  const [formData, setFormData] = useState({
    ngay: formatDateForInput(transaction.ngay),
    so_tien: transaction.so_tien || '',
    loai_giao_dich: transaction.loai_giao_dich || 'nap_tien',
    don_vi_tien_te: transaction.don_vi_tien_te || 'VND',
    ma_khach: transaction.ma_khach || '',
    note: transaction.note || '',
    nap_tk: transaction.nap_tk || '',
    ten_tk: transaction.ten_tk || '',
    da_check: transaction.da_check || false
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate date before submitting
    let validDate;
    try {
      validDate = new Date(formData.ngay);
      if (isNaN(validDate.getTime())) {
        throw new Error('Invalid date');
      }
    } catch (error) {
      console.error('Invalid date provided:', formData.ngay);
      window.toast?.({
        title: "Lỗi",
        description: "Ngày không hợp lệ, vui lòng chọn lại",
        variant: "destructive"
      });
      return;
    }

    const updatedData = {
      ...formData,
      ngay: validDate.toISOString(),
      so_tien: parseFloat(formData.so_tien)
    };
    onSave(updatedData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Ngày */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-calendar text-gray-500"></i>
            Ngày
          </label>
          <input
            type="date"
            value={formData.ngay}
            onChange={(e) => setFormData({...formData, ngay: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        {/* Số tiền */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-dollar-sign text-gray-500"></i>
            Số tiền
          </label>
          <input
            type="number"
            step="0.01"
            value={formData.so_tien}
            onChange={(e) => setFormData({...formData, so_tien: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Loại giao dịch */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Loại giao dịch</label>
          <select
            value={formData.loai_giao_dich}
            onChange={(e) => setFormData({...formData, loai_giao_dich: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="nap_tien">Nạp tiền</option>
            <option value="hoan_tien">Hoàn tiền</option>
          </select>
        </div>

        {/* Đơn vị tiền tệ */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Đơn vị tiền tệ</label>
          <select
            value={formData.don_vi_tien_te}
            onChange={(e) => setFormData({...formData, don_vi_tien_te: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {currencies.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Mã khách hàng */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-user text-gray-500"></i>
            Mã khách hàng
          </label>
          <select
            value={formData.ma_khach}
            onChange={(e) => setFormData({...formData, ma_khach: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Chọn khách hàng</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.ma_khach_hang}>
                {customer.ma_khach_hang}
              </option>
            ))}
          </select>
        </div>

        {/* Đã check */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-check-circle text-gray-500"></i>
            Trạng thái
          </label>
          <select
            value={formData.da_check ? 'true' : 'false'}
            onChange={(e) => setFormData({...formData, da_check: e.target.value === 'true'})}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="false">Chưa check</option>
            <option value="true">Đã check</option>
          </select>
        </div>
      </div>

      {formData.loai_giao_dich === 'nap_tien' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Số TK được nạp */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
              <i className="fas fa-credit-card text-gray-500"></i>
              Số TK được nạp
            </label>
            <select
              value={formData.nap_tk}
              onChange={(e) => {
                const selectedValue = e.target.value;
                const selectedAccount = bankAccounts.find(acc => `${acc.bank_code}-${acc.account_number}-${acc.account_holder}` === selectedValue);
                setFormData({
                  ...formData, 
                  nap_tk: selectedValue,
                  ten_tk: selectedAccount ? selectedAccount.account_number : ''
                });
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Chọn số tài khoản</option>
              {bankAccounts.map((account) => (
                <option 
                  key={account.id} 
                  value={`${account.bank_code}-${account.account_number}-${account.account_holder}`}
                >
                  {account.bank_code}-{account.account_number}-{account.account_holder}
                </option>
              ))}
            </select>
          </div>

          {/* Tên TK được nạp */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
              <i className="fas fa-building text-gray-500"></i>
              Tên TK được nạp
            </label>
            <input
              type="text"
              placeholder="Tự động điền khi chọn STK"
              value={formData.ten_tk}
              onChange={(e) => setFormData({...formData, ten_tk: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              readOnly
            />
          </div>
        </div>
      )}

      {/* Ghi chú */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
          <i className="fas fa-sticky-note text-gray-500"></i>
          Ghi chú
        </label>
        <textarea
          placeholder="Ghi chú về giao dịch (không bắt buộc)"
          value={formData.note}
          onChange={(e) => setFormData({...formData, note: e.target.value})}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <i className="fas fa-save"></i>
          {isLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </div>
    </form>
  );
};

export default PaymentManagement;