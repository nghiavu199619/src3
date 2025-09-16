import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const ActivityHistory = ({ readOnly = false }) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('Tất cả hoạt động');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const response = await api.get('/activity-history');
      setActivities(response.data);
    } catch (error) {
      console.error('Error fetching activities:', error);
      setError('Không thể tải dữ liệu lịch sử hoạt động');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteActivity = async (activityId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bản ghi này?')) {
      return;
    }

    try {
      await api.delete(`/activity-history/${activityId}`);
      setActivities(activities.filter(activity => activity.id !== activityId));
    } catch (error) {
      console.error('Error deleting activity:', error);
      setError('Không thể xóa bản ghi lịch sử');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử hoạt động? Hành động này không thể hoàn tác.')) {
      return;
    }

    try {
      await api.delete('/activity-history');
      setActivities([]);
    } catch (error) {
      console.error('Error clearing activities:', error);
      setError('Không thể xóa toàn bộ lịch sử');
    }
  };

  const getActivityTypeColor = (type) => {
    const colors = {
      'ĐĂNG NHẬP': 'bg-yellow-100 text-yellow-800',
      'SỬA TÀI KHOẢN': 'bg-blue-100 text-blue-800',
      'TẠO TÀI KHOẢN': 'bg-green-100 text-green-800',
      'XÓA TÀI KHOẢN': 'bg-red-100 text-red-800',
      'TẠO THẺ': 'bg-purple-100 text-purple-800',
      'SỬA THẺ': 'bg-indigo-100 text-indigo-800',
      'XÓA THẺ': 'bg-red-100 text-red-800',
      'TẠO FACEBOOK': 'bg-blue-100 text-blue-800',
      'SỬA FACEBOOK': 'bg-cyan-100 text-cyan-800',
      'XÓA FACEBOOK': 'bg-red-100 text-red-800',
      'ĐĂNG NHẬP THẤT BẠI': 'bg-red-100 text-red-800',
      'XÓA LỊCH SỬ': 'bg-orange-100 text-orange-800',
      'XÓA TOÀN BỘ LỊCH SỬ': 'bg-red-100 text-red-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const filteredActivities = activities.filter(activity => {
    const matchesSearch = activity.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.activity_type.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = selectedType === 'Tất cả hoạt động' || activity.activity_type === selectedType;
    
    return matchesSearch && matchesType;
  });

  const activityTypes = ['Tất cả hoạt động', ...new Set(activities.map(a => a.activity_type))];

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-gray-600">Đang tải dữ liệu...</span>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lịch sử hoạt động</h1>
          <p className="text-gray-600">Theo dõi tất cả hoạt động trong hệ thống</p>
        </div>
        
        {!readOnly && (
          <button
            onClick={fetchActivities}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <i className="fas fa-sync-alt"></i>
            Tải lại
          </button>
        )}
      </div>

      {/* ReadOnly Notice */}
      {readOnly && (
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3"><p class="text-blue-800 text-sm flex items-center gap-2"><i class="fas fa-eye"></i><strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.</p></div>
      )}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
              <input
                type="text"
                placeholder="Tìm kiếm hoạt động..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="lg:w-64">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {activityTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          {!readOnly && activities.length > 0 && (
            <button
              onClick={handleClearAll}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
            >
              <i className="fas fa-trash"></i>
              Xóa tất cả
            </button>
          )}
        </div>
      </div>

      {/* Activity Count */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <i className="fas fa-bolt text-yellow-500"></i>
          Nhật ký hoạt động ({filteredActivities.length})
        </h3>
      </div>

      {/* Activities Table */}
      {filteredActivities.length === 0 ? (
        <div className="text-center py-12">
          <i className="fas fa-history text-gray-300 text-6xl mb-4"></i>
          <p className="text-gray-500 text-lg">Không có hoạt động nào được tìm thấy</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Loại
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mô tả
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ghi trí cũ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ghi trí mới
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Người dùng
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thời gian
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    IP Address
                  </th>
                  {!readOnly && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Hành động
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredActivities.map((activity) => (
                  <tr key={activity.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getActivityTypeColor(activity.activity_type)}`}>
                        {activity.activity_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs">
                        {activity.description}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-red-600 max-w-xs">
                        {activity.old_value || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-green-600 max-w-xs">
                        {activity.new_value || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <i className="fas fa-user-circle text-gray-400 mr-2"></i>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {activity.user_name || 'Không xác định'}
                          </div>
                          <div className="text-sm text-gray-500">Loading</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <i className="fas fa-clock mr-2 text-gray-400"></i>
                        <div>
                          <div>{formatTime(activity.created_at)}</div>
                          <div className="text-xs text-gray-500">
                            {formatDateTime(activity.created_at).split(' ')[0]}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <i className="fas fa-globe mr-2 text-gray-400"></i>
                        {activity.ip_address || 'N/A'}
                      </div>
                    </td>
                    {!readOnly && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleDeleteActivity(activity.id)}
                          className="text-red-600 hover:text-red-900 transition-colors"
                          title="Xóa bản ghi"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityHistory;