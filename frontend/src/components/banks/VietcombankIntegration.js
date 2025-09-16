import React, { useState } from 'react';
import api from '../../utils/api';

const VietcombankIntegration = ({ account, onTransactionsFetch }) => {
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // Today's date

  const handleAutoSync = async (useDate = null) => {
    try {
      setLoading(true);
      
      // Convert date from YYYY-MM-DD to DD/MM/YYYY format for VCB API
      const dateToUse = useDate || selectedDate;
      const dateObj = new Date(dateToUse);
      const vcbDate = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()}`;

      // Use account info from database (already stored)
      const syncData = {
        username: account.username,
        password: account.password, // Should be stored in database
        account_number: account.account_number,
        date: vcbDate
      };

      console.log('VCB Auto sync with data:', { ...syncData, password: '***' });

      // Use endpoint to get transactions directly
      const response = await api.post('/vcb/get-transactions', syncData);
      
      if (response.data.success) {
        const transactionData = response.data.transactions || [];
        
        // Trigger custom transaction display
        if (onTransactionsFetch) {
          // Pass custom transaction data
          onTransactionsFetch(account.id, transactionData, 'VCB_REAL');
        }
        
        // Show success message
        const message = `✅ Đã lấy ${transactionData.length} giao dịch Vietcombank ngày ${vcbDate} thành công!`;
        showSuccessToast(message);
        
        // Hide date picker after successful sync
        setShowDatePicker(false);
        
      } else {
        // Error - show error toast
        const errorMessage = response.data.message || 'Có lỗi xảy ra khi kết nối Vietcombank';
        showErrorToast(errorMessage);
      }
    } catch (error) {
      console.error('VCB get transactions error:', error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.detail || 
                          'Không thể kết nối với Vietcombank. Vui lòng kiểm tra thông tin đăng nhập.';
      showErrorToast(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSync = () => {
    // Quick sync with today's date
    handleAutoSync(new Date().toISOString().split('T')[0]);
  };

  const handleDatePickerToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setShowDatePicker(!showDatePicker);
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  const handleDateSync = () => {
    handleAutoSync(selectedDate);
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
          <div class="font-semibold">Lỗi đồng bộ Vietcombank</div>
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

  const formatDateForDisplay = (dateString) => {
    const dateObj = new Date(dateString);
    return `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()}`;
  };

  return (
    <div className="relative">
      {/* Main sync button */}
      <button
        onClick={handleQuickSync}
        disabled={loading}
        className={`p-2 rounded-lg transition-colors ${
          loading 
            ? 'bg-yellow-100 text-yellow-600 cursor-not-allowed' 
            : 'bg-green-100 hover:bg-green-200 text-green-600'
        }`}
        title={loading ? 'Đang lấy dữ liệu...' : 'Lấy lịch sử giao dịch Vietcombank hôm nay'}
        type="button"
      >
        <i className={`fas ${loading ? 'fa-spinner fa-spin' : 'fa-download'}`}></i>
      </button>

      {/* Date picker button */}
      <button
        onClick={handleDatePickerToggle}
        disabled={loading}
        className={`ml-1 p-2 rounded-lg transition-colors ${
          showDatePicker 
            ? 'bg-green-200 text-green-700' 
            : 'bg-green-50 hover:bg-green-100 text-green-600'
        }`}
        title="Chọn ngày tra cứu"
        type="button"
      >
        <i className="fas fa-calendar-alt text-xs"></i>
      </button>

      {/* Date picker dropdown */}
      {showDatePicker && (
        <div className="absolute top-full right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-50 min-w-[250px]">
          <div className="flex items-center gap-2 mb-3">
            <i className="fas fa-calendar text-green-500"></i>
            <span className="text-sm font-medium text-gray-700">Chọn ngày tra cứu</span>
          </div>
          
          <div className="space-y-3">
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              max={new Date().toISOString().split('T')[0]} // Can't select future dates
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
            />
            
            <div className="text-xs text-gray-500">
              Định dạng VCB: {formatDateForDisplay(selectedDate)}
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setShowDatePicker(false)}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 text-gray-600 rounded-md hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleDateSync}
                disabled={loading}
                className="flex-1 px-3 py-2 text-sm bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-1"></i>
                    Đang lấy...
                  </>
                ) : (
                  <>
                    <i className="fas fa-download mr-1"></i>
                    Lấy giao dịch
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VietcombankIntegration;