import React, { useState } from 'react';
import api from '../../utils/api';

const ACBIntegration = ({ account, onTransactionsFetch }) => {
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);

  const handleAutoSync = async () => {
    try {
      setLoading(true);
      
      // Sử dụng API mới để get transactions trực tiếp
      const syncData = {
        username: account.username,
        password: account.password,
        account_number: account.account_number
      };

      // Sử dụng endpoint mới để get transactions
      const response = await api.post('/acb/get-transactions', syncData);
      
      if (response.data.success) {
        const transactionData = response.data.transactions || [];
        setTransactions(transactionData);
        
        // Trigger custom transaction display
        if (onTransactionsFetch) {
          // Pass custom transaction data
          onTransactionsFetch(account.id, transactionData, 'ACB_REAL');
        }
        
        // Show success message
        const message = `✅ Đã lấy ${transactionData.length} giao dịch ACB thành công!`;
        showSuccessToast(message);
        
      } else {
        // Lỗi - báo lỗi trực tiếp theo API response
        const errorMessage = response.data.message || 'Có lỗi xảy ra khi kết nối ACB';
        showErrorToast(errorMessage);
      }
    } catch (error) {
      console.error('ACB get transactions error:', error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.detail || 
                          'Không thể kết nối với ACB. Vui lòng kiểm tra thông tin đăng nhập.';
      showErrorToast(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const showSuccessToast = (message) => {
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300';
    toast.innerHTML = `
      <div class="flex items-center gap-2">
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
      </div>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  };

  const showErrorToast = (message) => {
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300 max-w-md';
    toast.innerHTML = `
      <div class="flex items-start gap-2">
        <i class="fas fa-exclamation-triangle mt-0.5"></i>
        <div>
          <div class="font-semibold">Lỗi đồng bộ ACB</div>
          <div class="text-sm text-red-100 mt-1">${message}</div>
        </div>
      </div>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 6000);
  };

  return (
    <button
      onClick={handleAutoSync}
      disabled={loading}
      className={`p-2 rounded-lg transition-colors ${
        loading 
          ? 'bg-yellow-100 text-yellow-600 cursor-not-allowed' 
          : 'bg-red-100 hover:bg-red-200 text-red-600'
      }`}
      title={loading ? 'Đang lấy dữ liệu...' : 'Lấy lịch sử giao dịch ACB'}
      type="button"
    >
      <i className={`fas ${loading ? 'fa-spinner fa-spin' : 'fa-download'}`}></i>
    </button>
  );
};

export default ACBIntegration;