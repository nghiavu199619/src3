import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const NotificationButton = ({ onNavigateToNotifications }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadNotifications();
    // Poll for new notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      
      let allNotifications = [];
      let hasAuth = false;
      
      // Check if we have authentication token
      const token = localStorage.getItem('adminToken');
      
      if (token) {
        try {
          // Try to load authenticated notifications first (preferred method)
          const [systemResponse, employeeResponse] = await Promise.all([
            api.get('/notifications/system/received').catch((err) => {
              console.log('System notifications auth failed:', err.response?.status);
              return { data: [] };
            }),
            api.get('/notifications/employee/received').catch((err) => {
              console.log('Employee notifications auth failed:', err.response?.status);
              return { data: [] };
            })
          ]);

          // Combine and sort notifications by date
          allNotifications = [
            ...(systemResponse.data || []).map(n => ({ ...n, type: 'system' })),
            ...(employeeResponse.data || []).map(n => ({ ...n, type: 'employee' }))
          ];
          
          if (allNotifications.length > 0) {
            hasAuth = true;
            // Log info about access permissions
            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
            const userType = currentUser.user_type || currentUser.role;
            console.log('✅ Loaded authenticated notifications:', {
              count: allNotifications.length,
              userType: userType,
              accessLevel: userType === 'admin' ? 'All system notifications' : 'Team notifications only',
              systemNotifications: (systemResponse.data || []).length,
              employeeNotifications: (employeeResponse.data || []).length
            });
          }
        } catch (authError) {
          console.log('❌ Authentication failed:', authError);
        }
      }
      
      // If no authenticated notifications loaded, try public API as fallback
      if (!hasAuth) {
        try {
          // Try to get current user from localStorage to include user_id
          const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
          const userId = currentUser.user_id || currentUser.id;
          
          const publicUrl = userId 
            ? `${process.env.REACT_APP_BACKEND_URL}/api/notifications/public?user_id=${userId}`
            : `${process.env.REACT_APP_BACKEND_URL}/api/notifications/public`;
            
          const publicResponse = await fetch(publicUrl);
          if (publicResponse.ok) {
            const publicData = await publicResponse.json();
            allNotifications = publicData || [];
            console.log('📢 Loaded public notifications (fallback):', allNotifications.length);
          }
        } catch (publicError) {
          console.log('❌ Public API also failed:', publicError);
        }
      }
      
      // Sort by sent date
      allNotifications.sort((a, b) => new Date(b.sentAt || b.createdAt) - new Date(a.sentAt || a.createdAt));

      setNotifications(allNotifications);
      
      // Count unread notifications
      const unread = allNotifications.filter(n => !n.isRead).length;
      setUnreadCount(unread);

      // Log for debugging
      console.log(`📊 Final: ${allNotifications.length} notifications, ${unread} unread`, {
        hasAuth,
        token: token ? 'present' : 'missing',
        notifications: allNotifications.map(n => ({ id: n.id, title: n.title, isRead: n.isRead }))
      });
    } catch (error) {
      console.error('❌ Error loading notifications:', error);
      // Set empty state on error
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      // Get current user info for logging
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const currentUserId = currentUser.user_id || currentUser.id || 'unknown';
      
      console.log(`📖 Marking notification ${notificationId} as read for user ${currentUserId}`);
      
      // Call API to mark as read in database
      const response = await api.post(`/notifications/${notificationId}/read`);
      
      console.log(`✅ Successfully marked notification ${notificationId} as read:`, response.data);
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      // Show success toast
      toast({
        title: "Thành công",
        description: "Đã đánh dấu thông báo là đã đọc",
        duration: 2000
      });
      
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      
      // Show error toast
      toast({
        title: "Lỗi",
        description: "Không thể đánh dấu thông báo đã đọc. Đã cập nhật cục bộ.",
        variant: "destructive",
        duration: 3000
      });
      
      // Mark as read locally anyway to improve UX
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  const markAllAsRead = async () => {
    try {
      // Get current user info for logging
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const currentUserId = currentUser.user_id || currentUser.id || 'unknown';
      
      const unreadNotifications = notifications.filter(n => !n.isRead);
      
      console.log(`📚 User ${currentUserId} marking all notifications as read:`, {
        totalNotifications: notifications.length,
        unreadCount: unreadNotifications.length,
        unreadIds: unreadNotifications.map(n => n.id),
        timestamp: new Date().toISOString()
      });
      
      // Call API to mark all as read
      const response = await api.post('/notifications/mark-all-read');
      
      console.log(`✅ Successfully marked all notifications as read:`, response.data);
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, isRead: true }))
      );
      setUnreadCount(0);
      
      toast({
        title: "Thành công",
        description: `Đã đánh dấu ${unreadNotifications.length} thông báo là đã đọc`
      });
      
    } catch (error) {
      console.error('❌ Error marking all notifications as read:', error);
      
      toast({
        title: "Lỗi",
        description: "Không thể đánh dấu tất cả thông báo đã đọc. Đã cập nhật cục bộ.",
        variant: "destructive"
      });
      
      // Mark all as read locally anyway to improve UX
      setNotifications(prev => 
        prev.map(n => ({ ...n, isRead: true }))
      );
      setUnreadCount(0);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'urgent': return 'fa-exclamation';
      case 'high': return 'fa-exclamation-triangle';
      case 'medium': return 'fa-info-circle';
      default: return 'fa-info-circle';
    }
  };

  const getPriorityText = (priority) => {
    switch (priority) {
      case 'urgent': return 'Khẩn cấp';
      case 'high': return 'Cao';
      case 'medium': return 'Trung bình';
      default: return 'Trung bình';
    }
  };

  const getTypeIcon = (type) => {
    return type === 'system' ? 'fa-broadcast-tower' : 'fa-users';
  };

  const handleNotificationClick = async (notification) => {
    try {
      // Get current user info for logging
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const currentUserId = currentUser.user_id || currentUser.id || 'unknown';
      
      console.log(`🔔 User ${currentUserId} clicked on notification:`, {
        id: notification.id,
        title: notification.title,
        type: notification.type,
        isRead: notification.isRead,
        timestamp: new Date().toISOString()
      });
      
      // Mark as read first if not already read
      if (!notification.isRead) {
        console.log(`📖 Notification ${notification.id} is unread, marking as read...`);
        await markAsRead(notification.id);
      }
      
      // Log the view action
      console.log(`👁️ Opening detail view for notification:`, {
        id: notification.id,
        title: notification.title,
        user: currentUserId,
        timestamp: new Date().toISOString()
      });
      
      // Show detail modal
      setSelectedNotification(notification);
      setShowDetailModal(true);
      
    } catch (error) {
      console.error('❌ Error handling notification click:', error);
      
      // Still show the modal even if marking as read failed
      setSelectedNotification(notification);
      setShowDetailModal(true);
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return 'Không xác định';
    
    try {
      const date = new Date(dateString);
      const now = new Date();
      
      // Kiểm tra xem date có hợp lệ không
      if (isNaN(date.getTime())) {
        return 'Thời gian không hợp lệ';
      }
      
      // Tính hiệu số thời gian bằng milliseconds
      const diffInMs = now.getTime() - date.getTime();
      const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
      const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
      const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
      
      // Xử lý trường hợp thời gian trong tương lai (có thể do lệch múi giờ)
      if (diffInMs < 0) {
        return 'Vừa xong';
      }
      
      if (diffInMinutes < 1) return 'Vừa xong';
      if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
      if (diffInHours < 24) return `${diffInHours} giờ trước`;
      if (diffInDays < 30) return `${diffInDays} ngày trước`;
      if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} tháng trước`;
      return `${Math.floor(diffInDays / 365)} năm trước`;
    } catch (error) {
      console.error('Error formatting time:', error, dateString);
      return 'Thời gian không hợp lệ';
    }
  };

  return (
    <>
      {/* Notification Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-all duration-200 transform hover:scale-105"
          title="Thông báo"
        >
          <i className="fas fa-bell text-xl"></i>
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1 animate-pulse">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Notification Popup */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-96 bg-white rounded-lg shadow-2xl border border-gray-200 max-h-[500px] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50 rounded-t-lg">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <i className="fas fa-bell text-blue-600"></i>
              Thông báo ({notifications.length})
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                title="Đóng"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center">
                <i className="fas fa-spinner fa-spin text-2xl text-blue-600 mb-3"></i>
                <p className="text-gray-600">Đang tải thông báo...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center">
                <i className="fas fa-bell-slash text-4xl text-gray-300 mb-3"></i>
                <p className="text-gray-600">Không có thông báo nào</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-100 last:border-b-0 ${
                      !notification.isRead ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                    }`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="flex items-start gap-3">
                      {/* Icon */}
                      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border ${getPriorityColor(notification.priority)}`}>
                        <i className={`fas ${getPriorityIcon(notification.priority)} text-sm`}></i>
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className={`text-sm font-medium ${!notification.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                            {notification.title}
                          </p>
                          <div className="flex items-center gap-1 text-xs text-gray-400">
                            <i className={`fas ${getTypeIcon(notification.type)}`}></i>
                            <span>{notification.type === 'system' ? 'HT' : 'NV'}</span>
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-600 line-clamp-3 mb-2">
                          {notification.message}
                        </p>
                        
                        <div className="flex items-center justify-end">
                          <div className="flex items-center gap-2">
                            {!notification.isRead ? (
                              <span className="text-xs text-orange-600 flex items-center gap-1">
                                <i className="fas fa-circle text-orange-500"></i>
                                Chưa đọc
                              </span>
                            ) : (
                              <span className="text-xs text-green-600 flex items-center gap-1">
                                <i className="fas fa-check-circle"></i>
                                Đã đọc
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer - Removed "View All" button */}
          {notifications.length > 0 && (
            <div className="p-2 border-t border-gray-200 bg-gray-50 rounded-b-lg">
              <div className="text-center text-xs text-gray-500">
                Tổng {notifications.length} thông báo
              </div>
            </div>
          )}
        </div>
      )}

      {/* Overlay to close popup when clicking outside */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setIsOpen(false)}
        ></div>
      )}

      {/* Notification Detail Modal */}
      {showDetailModal && selectedNotification && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${getPriorityColor(selectedNotification.priority)}`}>
                  <i className={`fas ${getPriorityIcon(selectedNotification.priority)}`}></i>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedNotification.title}
                  </h3>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <i className={`fas ${getTypeIcon(selectedNotification.type)}`}></i>
                      {selectedNotification.type === 'system' ? 'Thông báo hệ thống' : 'Thông báo nhân viên'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedNotification(null);
                }}
                className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Đóng"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            {/* Priority Badge */}
            <div className="px-6 py-3 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getPriorityColor(selectedNotification.priority)}`}>
                  <i className={`fas ${getPriorityIcon(selectedNotification.priority)} mr-2`}></i>
                  {getPriorityText(selectedNotification.priority)}
                </span>
                
                {/* Sender Info - GET đúng thông tin người tạo thông báo */}
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <i className="fas fa-user text-gray-400"></i>
                    {selectedNotification.senderName || 'Hệ thống'}
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-2">
                    <i className="fas fa-id-badge text-gray-400"></i>
                    {selectedNotification.senderRole || 'Quản trị viên'}
                  </div>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-96">


              {/* Message Content */}
              <div className="prose prose-sm max-w-none">
                <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                  <i className="fas fa-comment-alt text-green-600"></i>
                  Nội dung thông báo
                </h4>
                <div className="p-4 bg-white border border-gray-200 rounded-lg">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {selectedNotification.message}
                  </p>
                </div>
              </div>



              {/* Timestamps */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {selectedNotification.sentAt && (
                    <div>
                      <span className="font-medium text-gray-700">Thời gian gửi:</span>
                      <div className="text-gray-600 mt-1">
                        {new Date(new Date(selectedNotification.sentAt).getTime() + (7 * 60 * 60 * 1000)).toLocaleString('vi-VN', {
                          timeZone: 'Asia/Ho_Chi_Minh',
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </div>
                    </div>
                  )}
                  {selectedNotification.createdAt && (
                    <div>
                      <span className="font-medium text-gray-700">Thời gian tạo:</span>
                      <div className="text-gray-600 mt-1">
                        {new Date(new Date(selectedNotification.createdAt).getTime() + (7 * 60 * 60 * 1000)).toLocaleString('vi-VN', {
                          timeZone: 'Asia/Ho_Chi_Minh',
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedNotification(null);
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default NotificationButton;