import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const BalanceTopupModal = ({ isOpen, onClose, customer, onTopupComplete }) => {
  const [formData, setFormData] = useState({
    so_tien: '',
    thang: new Date().getMonth() + 1,
    nam: new Date().getFullYear(),
    ghi_chu: ''
  });
  const [loading, setLoading] = useState(false);
  const [previousMonthBalance, setPreviousMonthBalance] = useState(null);
  const [loadingPreviousBalance, setLoadingPreviousBalance] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && customer) {
      // Reset form data when modal opens
      setFormData({
        so_tien: '',
        thang: new Date().getMonth() + 1,
        nam: new Date().getFullYear(),
        ghi_chu: ''
      });
      setPreviousMonthBalance(null);
    }
  }, [isOpen, customer]);

  // Fetch previous month balance when month/year changes
  useEffect(() => {
    if (isOpen && customer && formData.thang && formData.nam) {
      fetchPreviousMonthBalance();
    }
  }, [formData.thang, formData.nam, isOpen, customer]);

  const fetchHistory = async () => {
    if (!customer) return;
    
    setLoadingHistory(true);
    try {
      const response = await api.get(`/customers/${customer.id}/balance-topup-history`);
      setHistory(response.data.history || []);
    } catch (error) {
      console.error('Error fetching history:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải lịch sử nạp số dư",
        variant: "destructive"
      });
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleShowHistory = () => {
    setShowHistory(true);
    fetchHistory();
  };

  const handleDeleteHistory = async (historyId) => {
    try {
      await api.delete(`/balance-topup-history/${historyId}`);
      toast({
        title: "Thành công",
        description: "Xóa lịch sử thành công"
      });
      fetchHistory(); // Refresh history
    } catch (error) {
      console.error('Error deleting history:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể xóa lịch sử",
        variant: "destructive"
      });
    }
  };

  const fetchPreviousMonthBalance = async () => {
    if (!customer) return;
    
    setLoadingPreviousBalance(true);
    try {
      // Calculate previous month
      let prevMonth = formData.thang - 1;
      let prevYear = formData.nam;
      
      if (prevMonth === 0) {
        prevMonth = 12;
        prevYear = formData.nam - 1;
      }

      const response = await api.get('/financial-reports', {
        params: {
          ma_kh: customer.ma_khach_hang,
          thang: prevMonth,
          nam: prevYear
        }
      });

      if (response.data && response.data.length > 0) {
        const report = response.data[0];
        setPreviousMonthBalance({
          month: prevMonth,
          year: prevYear,
          balance: report.con_lai || 0
        });
      } else {
        setPreviousMonthBalance(null);
      }
    } catch (error) {
      console.error('Error fetching previous month balance:', error);
      setPreviousMonthBalance(null);
    } finally {
      setLoadingPreviousBalance(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'so_tien' ? value : (name === 'thang' || name === 'nam' ? parseInt(value) : value)
    }));
  };

  const handleUsePreviousBalance = () => {
    if (previousMonthBalance) {
      setFormData(prev => ({
        ...prev,
        so_tien: previousMonthBalance.balance.toString(),
        ghi_chu: `Số dư từ tháng ${previousMonthBalance.month}/${previousMonthBalance.year}`
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.so_tien || isNaN(parseFloat(formData.so_tien))) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập số tiền hợp lệ",
        variant: "destructive"
      });
      return;
    }

    if (parseFloat(formData.so_tien) < 0) {
      toast({
        title: "Lỗi",
        description: "Số tiền không thể âm",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const requestData = {
        ma_khach_hang: customer.ma_khach_hang,
        so_tien: parseFloat(formData.so_tien),
        thang: formData.thang,
        nam: formData.nam,
        ghi_chu: formData.ghi_chu
      };

      const response = await api.post(`/customers/${customer.id}/balance-topup`, requestData);
      
      toast({
        title: "Thành công",
        description: response.data.message || "Nạp số dư đầu kỳ thành công"
      });

      if (onTopupComplete) {
        onTopupComplete();
      }
      onClose();
    } catch (error) {
      console.error('Error topping up balance:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Có lỗi xảy ra khi nạp số dư đầu kỳ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !customer) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full relative z-10 max-h-[95vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <i className={`fas ${showHistory ? 'fa-history text-blue-600' : 'fa-plus-circle text-green-600'}`}></i>
              {showHistory ? 'Lịch sử nạp số dư' : 'Nạp số dư đầu kỳ'}
            </h2>
            <div className="flex items-center space-x-3">
              {!showHistory ? (
                <button
                  onClick={handleShowHistory}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 hover:text-blue-800 rounded-lg border border-blue-200 hover:border-blue-300 transition-colors"
                >
                  <i className="fas fa-history"></i>
                  <span className="text-sm font-medium">Lịch sử</span>
                </button>
              ) : (
                <button
                  onClick={() => setShowHistory(false)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-50 hover:bg-green-100 text-green-700 hover:text-green-800 rounded-lg border border-green-200 hover:border-green-300 transition-colors"
                >
                  <i className="fas fa-plus-circle"></i>
                  <span className="text-sm font-medium">Nạp số dư</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
          </div>
          <p className="text-gray-600 text-sm mt-2">
            Khách hàng: <span className="font-semibold text-gray-800">{customer.ten_khach_hang}</span>
          </p>
          <p className="text-gray-600 text-sm">
            Mã KH: <span className="font-semibold text-blue-600">{customer.ma_khach_hang}</span>
          </p>
        </div>

        <div className="flex">
          {/* Form Section - Chỉ hiện khi không show history */}
          {!showHistory && (
            <div className="w-full p-6">
              <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                {/* Month/Year Selection */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tháng áp dụng *
                    </label>
                    <select
                      name="thang"
                      value={formData.thang}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          Tháng {i + 1}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Năm áp dụng *
                    </label>
                    <select
                      name="nam"
                      value={formData.nam}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      {Array.from({ length: 5 }, (_, i) => {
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

                {/* Previous month balance info */}
                {loadingPreviousBalance ? (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="text-sm text-gray-600">Đang tải số dư tháng trước...</span>
                    </div>
                  </div>
                ) : previousMonthBalance ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-blue-800">
                          <i className="fas fa-info-circle mr-1"></i>
                          Số dư cuối tháng {previousMonthBalance.month}/{previousMonthBalance.year}:
                        </p>
                        <p className="font-semibold text-blue-900">
                          {previousMonthBalance.balance.toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleUsePreviousBalance}
                        className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors"
                      >
                        Sử dụng
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm text-yellow-800">
                      <i className="fas fa-exclamation-triangle mr-1"></i>
                      Không tìm thấy báo cáo tháng trước
                    </p>
                  </div>
                )}

                {/* Amount Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Số tiền nạp *
                  </label>
                  <input
                    type="number"
                    name="so_tien"
                    value={formData.so_tien}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                    min="0"
                    required
                  />
                  {formData.so_tien && !isNaN(parseFloat(formData.so_tien)) && (
                    <p className="text-sm text-green-600 mt-1">
                      {parseFloat(formData.so_tien).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ghi chú
                  </label>
                  <textarea
                    name="ghi_chu"
                    value={formData.ghi_chu}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ghi chú về nguồn số dư hoặc lý do nạp..."
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-4 mt-6">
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
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-plus-circle"></i>
                      Nạp số dư
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
          )}

          {/* History Section - Hiện full khi showHistory = true */}
          {showHistory && (
            <div className="w-full p-6">
              {loadingHistory ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : history.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <i className="fas fa-clipboard-list text-4xl text-gray-300 mb-3"></i>
                  <p>Chưa có lịch sử nạp số dư</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {history.map((item) => (
                    <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              item.activity_type === 'NẠP SỐ DƯ ĐẦU KỲ' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-blue-100 text-blue-800'
                            }`}>
                              {item.activity_type}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{item.description}</p>
                          
                          {/* Hiển thị ghi chú nếu có */}
                          {item.ghi_chu && (
                            <div className="bg-blue-50 border border-blue-200 rounded p-2 mb-2">
                              <p className="text-xs text-blue-800">
                                <i className="fas fa-sticky-note mr-1"></i>
                                <span className="font-medium">Ghi chú:</span> {item.ghi_chu}
                              </p>
                            </div>
                          )}
                          
                          <div className="text-xs text-gray-500 space-y-1">
                            <p>
                              <i className="fas fa-user mr-1"></i>
                              Người tạo: <span className="font-medium">{item.user_name}</span>
                              {item.user_cap_bac && (
                                <span className="ml-1 text-blue-600">({item.user_cap_bac})</span>
                              )}
                            </p>
                            <p>
                              <i className="fas fa-clock mr-1"></i>
                              Ngày tạo: {new Date(item.created_at).toLocaleString('vi-VN', {
                                timeZone: 'Asia/Ho_Chi_Minh',
                                year: 'numeric',
                                month: '2-digit', 
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit'
                              })}
                            </p>
                            {item.old_value && item.new_value && (
                              <p>
                                <i className="fas fa-exchange-alt mr-1"></i>
                                {parseFloat(item.old_value).toLocaleString('vi-VN')} → {parseFloat(item.new_value).toLocaleString('vi-VN')}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteHistory(item.id)}
                          className="text-red-500 hover:text-red-700 p-1 ml-2"
                          title="Xóa lịch sử"
                        >
                          <i className="fas fa-trash text-sm"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BalanceTopupModal;