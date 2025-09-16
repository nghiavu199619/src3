import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const FeeManagementModal = ({ isOpen, onClose, customerId, customerName, currentFee = 0 }) => {
  const [activeTab, setActiveTab] = useState('schedule'); // schedule, history, pending
  const [formData, setFormData] = useState({
    currentFee: currentFee,
    newFee: '',
    changeType: 'immediate',
    scheduledDate: '',
    description: ''
  });
  const [feeHistory, setFeeHistory] = useState([]);
  const [pendingFees, setPendingFees] = useState([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && customerId) {
      setFormData(prev => ({
        ...prev,
        currentFee: currentFee
      }));
      fetchFeeHistory();
      fetchPendingFees();
    }
  }, [isOpen, customerId, currentFee]);

  const fetchFeeHistory = async () => {
    try {
      const response = await api.get(`/customers/${customerId}/fee-history`);
      setFeeHistory(response.data);
    } catch (error) {
      console.error('Error fetching fee history:', error);
    }
  };

  const fetchPendingFees = async () => {
    try {
      const response = await api.get(`/customers/${customerId}/pending-fees`);
      setPendingFees(response.data);
    } catch (error) {
      console.error('Error fetching pending fees:', error);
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

    if (!formData.newFee || formData.newFee === '') {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập phí mới",
        variant: "destructive"
      });
      return;
    }

    const newFeeValue = parseFloat(formData.newFee);
    if (isNaN(newFeeValue) || newFeeValue < 0) {
      toast({
        title: "Lỗi", 
        description: "Phí mới phải là số dương",
        variant: "destructive"
      });
      return;
    }

    if (formData.changeType === 'scheduled' && !formData.scheduledDate) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn ngày áp dụng khi lên lịch thay đổi",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        customer_id: customerId,
        old_fee: formData.currentFee,
        new_fee: newFeeValue,
        change_type: formData.changeType,
        scheduled_date: formData.changeType === 'scheduled' ? new Date(formData.scheduledDate).toISOString() : null,
        description: formData.description || `${formData.changeType === 'immediate' ? 'Sửa ngay lập tức' : 'Lên lịch thay đổi'} phí từ ${formData.currentFee}% thành ${newFeeValue}%`
      };

      const response = await api.post(`/customers/${customerId}/update-fee`, payload);
      
      toast({
        title: "Thành công",
        description: response.data.message
      });

      // Reset form
      setFormData({
        currentFee: newFeeValue,
        newFee: '',
        changeType: 'immediate',
        scheduledDate: '',
        description: ''
      });

      // Refresh data
      fetchFeeHistory();
      fetchPendingFees();

      // If immediate change, close modal and refresh parent
      if (formData.changeType === 'immediate') {
        onClose(true); // Pass true to indicate data changed
      }

    } catch (error) {
      console.error('Error updating fee:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật phí",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit', 
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <i className="fas fa-percentage text-blue-600"></i>
                Quản lý phí thuê - {customerName}
              </h2>
              <p className="text-gray-600 text-sm mt-1">
                Xem lịch sử, lên lịch và quản lý phí thuê tài khoản cho khách hàng.
              </p>
            </div>
            <button
              onClick={() => onClose()}
              className="text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'schedule'
                ? 'border-blue-500 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <i className="fas fa-calendar-plus"></i>
            Lên lịch sửa phí
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <i className="fas fa-history"></i>
            Lịch sử thay đổi
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'pending'
                ? 'border-blue-500 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <i className="fas fa-clock"></i>
            Lịch chờ xử lý {pendingFees.length > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                {pendingFees.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {/* Schedule Tab */}
          {activeTab === 'schedule' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phí hiện tại
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={formData.currentFee}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
                      readOnly
                      step="0.01"
                    />
                    <span className="absolute right-3 top-2 text-green-600 font-semibold text-lg">%</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phí mới (%)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="newFee"
                      value={formData.newFee}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                      step="0.01"
                      min="0"
                      required
                    />
                    <span className="absolute right-3 top-2 text-gray-400">%</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Loại thay đổi
                </label>
                <select
                  name="changeType"
                  value={formData.changeType}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="immediate">
                    <i className="fas fa-bolt"></i> Sửa ngay lập tức
                  </option>
                  <option value="scheduled">Lên lịch thay đổi</option>
                </select>
              </div>

              {formData.changeType === 'scheduled' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ngày áp dụng
                  </label>
                  <input
                    type="datetime-local"
                    name="scheduledDate"
                    value={formData.scheduledDate}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min={new Date().toISOString().slice(0, 16)}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ghi chú (tùy chọn)
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Mô tả lý do thay đổi phí..."
                />
              </div>

              <div className="flex justify-end space-x-4 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => onClose()}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400 flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save"></i>
                      Cập nhật phí
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* History Tab */}
          {activeTab === 'history' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Lịch sử thay đổi phí</h3>
              {feeHistory.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-history text-4xl text-gray-300 mb-3"></i>
                  <p className="text-gray-500">Chưa có lịch sử thay đổi phí</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {feeHistory.map((history) => (
                    <div key={history.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium">
                              {history.old_fee}%
                            </span>
                            <i className="fas fa-arrow-right text-gray-400"></i>
                            <span className="bg-blue-100 text-blue-600 px-2 py-1 rounded text-xs font-medium">
                              {history.new_fee}%
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              history.status === 'applied' ? 'bg-green-100 text-green-600' :
                              history.status === 'pending' ? 'bg-yellow-100 text-yellow-600' :
                              'bg-red-100 text-red-600'
                            }`}>
                              {history.status === 'applied' ? 'Đã áp dụng' :
                               history.status === 'pending' ? 'Chờ xử lý' : 'Đã hủy'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{history.description}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Bởi: {history.created_by} • {formatDate(history.created_at)}
                          </p>
                        </div>
                        <div className="text-right text-xs text-gray-500">
                          {history.change_type === 'immediate' ? (
                            <span className="flex items-center gap-1">
                              <i className="fas fa-bolt text-yellow-500"></i>
                              Ngay lập tức
                            </span>
                          ) : (
                            <span className="flex items-center gap-1">
                              <i className="fas fa-calendar text-blue-500"></i>
                              Theo lịch
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Pending Tab */}
          {activeTab === 'pending' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Lịch chờ xử lý</h3>
              {pendingFees.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-clock text-4xl text-gray-300 mb-3"></i>
                  <p className="text-gray-500">Không có thay đổi phí nào đang chờ xử lý</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingFees.map((fee) => (
                    <div key={fee.id} className="border border-yellow-200 bg-yellow-50 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium">
                              {fee.old_fee}%
                            </span>
                            <i className="fas fa-arrow-right text-gray-400"></i>
                            <span className="bg-yellow-100 text-yellow-600 px-2 py-1 rounded text-xs font-medium">
                              {fee.new_fee}%
                            </span>
                            <span className="bg-yellow-100 text-yellow-600 px-2 py-1 rounded text-xs font-medium">
                              <i className="fas fa-clock mr-1"></i>
                              Chờ xử lý
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{fee.description}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Lên lịch bởi: {fee.created_by} • {formatDate(fee.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">Ngày áp dụng:</p>
                          <p className="text-sm font-medium text-yellow-600">
                            {formatDate(fee.scheduled_date)}
                          </p>
                        </div>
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

export default FeeManagementModal;