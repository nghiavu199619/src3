import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const Notifications = ({ readOnly = false }) => {
  const [activeTab, setActiveTab] = useState('system');
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [employeeNotifications, setEmployeeNotifications] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingNotification, setDeletingNotification] = useState(null);
  const [editingNotification, setEditingNotification] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    priority: 'medium', // medium, high, urgent
    sendTime: 'now', // now, scheduled
    scheduledDate: '',
    scheduledTime: '',
    emails: '', // For employee notifications - comma separated
    selectedEmployees: [], // Array of selected employee IDs
    type: 'system' // system, employee
  });
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadSystemNotifications(),
        loadEmployeeNotifications(),
        loadEmployees()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSystemNotifications = async () => {
    try {
      const response = await api.get('/notifications/system');
      setSystemNotifications(response.data || []);
    } catch (error) {
      console.error('Error loading system notifications:', error);
      // Use mock data for now
      setSystemNotifications([
        {
          id: '1',
          title: 'Bảo trì hệ thống',
          message: 'Hệ thống sẽ bảo trì từ 2:00 - 4:00 AM ngày mai',
          priority: 'high',
          sendTime: 'scheduled',
          scheduledAt: '2024-01-20T02:00:00',
          status: 'scheduled',
          createdAt: '2024-01-19T10:00:00',
          sentAt: null
        },
        {
          id: '2',
          title: 'Cập nhật tính năng mới',
          message: 'Chúng tôi vừa ra mắt tính năng quản lý ngưỡng chi phí',
          priority: 'medium',
          sendTime: 'now',
          status: 'sent',
          createdAt: '2024-01-18T15:30:00',
          sentAt: '2024-01-18T15:30:00'
        }
      ]);
    }
  };

  const loadEmployeeNotifications = async () => {
    try {
      const response = await api.get('/notifications/employee');
      setEmployeeNotifications(response.data || []);
    } catch (error) {
      console.error('Error loading employee notifications:', error);
      // Use mock data for now
      setEmployeeNotifications([
        {
          id: '1',
          title: 'Họp team hàng tuần',
          message: 'Nhắc nhở tham gia họp team vào thứ 2 lúc 9:00 AM',
          priority: 'medium',
          emails: 'nv1@company.com, nv2@company.com, nv3@company.com',
          sendTime: 'scheduled',
          scheduledAt: '2024-01-22T09:00:00',
          status: 'scheduled',
          createdAt: '2024-01-19T14:00:00',
          sentAt: null
        },
        {
          id: '2',
          title: 'Cập nhật thông tin cá nhân',
          message: 'Vui lòng cập nhật thông tin cá nhân trước ngày 25/01',
          priority: 'urgent',
          emails: 'all@company.com',
          sendTime: 'now',
          status: 'sent',
          createdAt: '2024-01-19T11:00:00',
          sentAt: '2024-01-19T11:05:00'
        }
      ]);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await api.get('/users');
      setEmployees(response.data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
      setEmployees([]);
    }
  };

  const handleSave = async () => {
    try {
      if (!formData.title.trim() || !formData.message.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ tiêu đề và nội dung",
          variant: "destructive"
        });
        return;
      }

      if (formData.type === 'employee' && !formData.emails.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập email nhân viên",
          variant: "destructive"
        });
        return;
      }

      if (formData.sendTime === 'scheduled' && (!formData.scheduledDate || !formData.scheduledTime)) {
        toast({
          title: "Lỗi",
          description: "Vui lòng chọn ngày và giờ gửi",
          variant: "destructive"
        });
        return;
      }

      const notificationData = {
        ...formData,
        scheduledAt: formData.sendTime === 'scheduled' 
          ? `${formData.scheduledDate}T${formData.scheduledTime}:00`
          : null,
        status: formData.sendTime === 'now' ? 'sent' : 'scheduled',
        sentAt: formData.sendTime === 'now' ? new Date().toISOString() : null,
        createdAt: new Date().toISOString()
      };

      if (editingNotification) {
        // Update notification
        const endpoint = formData.type === 'system' ? '/notifications/system' : '/notifications/employee';
        await api.put(`${endpoint}/${editingNotification.id}`, notificationData);
        
        if (formData.type === 'system') {
          setSystemNotifications(prev => 
            prev.map(n => n.id === editingNotification.id ? { ...n, ...notificationData } : n)
          );
        } else {
          setEmployeeNotifications(prev => 
            prev.map(n => n.id === editingNotification.id ? { ...n, ...notificationData } : n)
          );
        }
        
        toast({
          title: "Thành công",
          description: "Cập nhật thông báo thành công"
        });
      } else {
        // Create new notification
        const newNotification = {
          id: Date.now().toString(),
          ...notificationData
        };

        const endpoint = formData.type === 'system' ? '/notifications/system' : '/notifications/employee';
        await api.post(endpoint, notificationData);

        if (formData.type === 'system') {
          setSystemNotifications(prev => [...prev, newNotification]);
        } else {
          setEmployeeNotifications(prev => [...prev, newNotification]);
        }

        toast({
          title: "Thành công",
          description: `${formData.sendTime === 'now' ? 'Gửi' : 'Tạo'} thông báo thành công`
        });
      }

      setShowModal(false);
      setEditingNotification(null);
      resetForm();
    } catch (error) {
      console.error('Error saving notification:', error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu thông báo",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (notification, type) => {
    if (readOnly) return;
    
    setEditingNotification(notification);
    
    // Find selected employee IDs from emails
    const emails = notification.emails ? notification.emails.split(',').map(e => e.trim()) : [];
    const selectedIds = employees.filter(emp => emails.includes(emp.email)).map(emp => emp.id);
    
    setFormData({
      title: notification.title,
      message: notification.message,
      priority: notification.priority,
      sendTime: notification.sendTime,
      scheduledDate: notification.scheduledAt ? notification.scheduledAt.split('T')[0] : '',
      scheduledTime: notification.scheduledAt ? notification.scheduledAt.split('T')[1].substring(0, 5) : '',
      emails: notification.emails || '',
      selectedEmployees: selectedIds,
      type: type
    });
    setEmployeeSearchTerm('');
    setShowModal(true);
  };

  const handleDelete = async (notificationId, notificationTitle, type) => {
    if (readOnly) return;
    
    // Lưu thông tin thông báo cần xóa và hiển thị modal xác nhận
    setDeletingNotification({
      id: notificationId,
      title: notificationTitle,
      type: type
    });
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deletingNotification) return;
    
    try {
      const endpoint = deletingNotification.type === 'system' ? '/notifications/system' : '/notifications/employee';
      await api.delete(`${endpoint}/${deletingNotification.id}`);
      
      if (deletingNotification.type === 'system') {
        setSystemNotifications(prev => prev.filter(n => n.id !== deletingNotification.id));
      } else {
        setEmployeeNotifications(prev => prev.filter(n => n.id !== deletingNotification.id));
      }
      
      toast({
        title: "Thành công",
        description: `Đã xóa thông báo "${deletingNotification.title}"`
      });
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa thông báo",
        variant: "destructive"
      });
    } finally {
      setShowDeleteModal(false);
      setDeletingNotification(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setDeletingNotification(null);
  };

  const handleSendNow = async (notificationId, type) => {
    if (readOnly) return;
    
    try {
      const endpoint = type === 'system' ? '/notifications/system' : '/notifications/employee';
      await api.post(`${endpoint}/${notificationId}/send`);
      
      if (type === 'system') {
        setSystemNotifications(prev => 
          prev.map(n => 
            n.id === notificationId 
              ? { ...n, status: 'sent', sentAt: new Date().toISOString() }
              : n
          )
        );
      } else {
        setEmployeeNotifications(prev => 
          prev.map(n => 
            n.id === notificationId 
              ? { ...n, status: 'sent', sentAt: new Date().toISOString() }
              : n
          )
        );
      }
      
      toast({
        title: "Thành công",
        description: "Đã gửi thông báo"
      });
    } catch (error) {
      console.error('Error sending notification:', error);
      toast({
        title: "Lỗi",
        description: "Không thể gửi thông báo",
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      message: '',
      priority: 'medium',
      sendTime: 'now',
      scheduledDate: '',
      scheduledTime: '',
      emails: '',
      selectedEmployees: [],
      type: activeTab === 'system' ? 'system' : 'employee'
    });
    setEmployeeSearchTerm('');
  };

  const openCreateModal = (type) => {
    resetForm();
    setFormData(prev => ({ ...prev, type }));
    setEditingNotification(null);
    setShowModal(true);
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      'medium': { text: 'Trung bình', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: 'fa-info-circle' },
      'high': { text: 'Cao', color: 'bg-orange-100 text-orange-800 border-orange-200', icon: 'fa-exclamation-triangle' },
      'urgent': { text: 'Khẩn cấp', color: 'bg-red-100 text-red-800 border-red-200', icon: 'fa-exclamation' }
    };
    return badges[priority] || badges['medium'];
  };

  const getStatusBadge = (status) => {
    const badges = {
      'scheduled': { text: 'Đã lên lịch', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      'sent': { text: 'Đã gửi', color: 'bg-green-100 text-green-800 border-green-200' },
      'failed': { text: 'Thất bại', color: 'bg-red-100 text-red-800 border-red-200' }
    };
    return badges[status] || badges['scheduled'];
  };

  const addEmployeeToSelection = (employee) => {
    const currentEmails = formData.emails.split(',').map(e => e.trim()).filter(e => e);
    const currentSelectedIds = formData.selectedEmployees || [];
    
    if (!currentEmails.includes(employee.email)) {
      const newEmails = [...currentEmails, employee.email].join(', ');
      const newSelectedIds = [...currentSelectedIds, employee.id];
      setFormData(prev => ({ 
        ...prev, 
        emails: newEmails,
        selectedEmployees: newSelectedIds
      }));
    }
  };

  const removeEmployeeFromSelection = (employee) => {
    const currentEmails = formData.emails.split(',').map(e => e.trim()).filter(e => e);
    const currentSelectedIds = formData.selectedEmployees || [];
    
    const newEmails = currentEmails.filter(email => email !== employee.email).join(', ');
    const newSelectedIds = currentSelectedIds.filter(id => id !== employee.id);
    
    setFormData(prev => ({ 
      ...prev, 
      emails: newEmails,
      selectedEmployees: newSelectedIds
    }));
  };

  // Filter employees based on search term
  const filteredEmployees = employees.filter(employee => 
    employee.ho_ten.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
    employee.cap_bac.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
    employee.email.toLowerCase().includes(employeeSearchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <i className="fas fa-bell text-2xl text-blue-600"></i>
          </div>
          <p className="text-gray-600">Đang tải danh sách thông báo...</p>
        </div>
      </div>
    );
  }

  const currentNotifications = activeTab === 'system' ? systemNotifications : employeeNotifications;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <i className="fas fa-bell text-blue-600"></i>
            Quản lý Thông báo
          </h1>
          <p className="text-gray-600 mt-1">Gửi thông báo hệ thống và thông báo cho nhân viên</p>
          {readOnly && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
              <p className="text-blue-800 text-sm flex items-center gap-2">
                <i className="fas fa-eye"></i>
                <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('system')}
              className={`flex-1 py-4 px-6 border-b-2 font-medium text-sm transition-colors text-center ${
                activeTab === 'system'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-broadcast-tower mr-2"></i>
              TB Hệ thống
            </button>
            <button
              onClick={() => setActiveTab('employee')}
              className={`flex-1 py-4 px-6 border-b-2 font-medium text-sm transition-colors text-center ${
                activeTab === 'employee'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-users mr-2"></i>
              TB Nhân viên
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* Create Button */}
          {!readOnly && (
            <div className="mb-6">
              <button
                onClick={() => openCreateModal(activeTab)}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
              >
                <i className="fas fa-plus text-sm"></i>
                {activeTab === 'system' ? 'Tạo thông báo hệ thống' : 'Tạo thông báo nhân viên'}
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">Tổng số</p>
                  <p className="text-2xl font-bold text-blue-800">{currentNotifications.length}</p>
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <i className="fas fa-bell text-blue-600"></i>
                </div>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600">Đã gửi</p>
                  <p className="text-2xl font-bold text-green-800">
                    {currentNotifications.filter(n => n.status === 'sent').length}
                  </p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <i className="fas fa-check-circle text-green-600"></i>
                </div>
              </div>
            </div>

            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-600">Chờ gửi</p>
                  <p className="text-2xl font-bold text-orange-800">
                    {currentNotifications.filter(n => n.status === 'scheduled').length}
                  </p>
                </div>
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <i className="fas fa-clock text-orange-600"></i>
                </div>
              </div>
            </div>
          </div>

          {/* Notifications Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thông báo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Người tạo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mức độ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái 
                  </th>
                  {activeTab === 'employee' && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thời gian
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentNotifications.length === 0 ? (
                  <tr>
                    <td colSpan={activeTab === 'employee' ? "7" : "6"} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <i className="fas fa-bell text-4xl text-gray-300 mb-3"></i>
                        <p>Chưa có thông báo nào</p>
                        <p className="text-sm text-gray-400 mt-1">
                          Nhấn "Tạo thông báo" để bắt đầu
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentNotifications.map((notification) => {
                    const priorityBadge = getPriorityBadge(notification.priority);
                    const statusBadge = getStatusBadge(notification.status);
                    
                    return (
                      <tr key={notification.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm font-medium text-gray-900 mb-1">
                              {notification.title}
                            </div>
                            <div className="text-sm text-gray-500 line-clamp-2">
                              {notification.message}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {notification.senderName || 'Hệ thống'}
                            </div>
                            <div className="text-xs text-gray-500">
                              {notification.senderRole || 'Quản trị viên'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${priorityBadge.color}`}>
                            <i className={`fas ${priorityBadge.icon} mr-1`}></i>
                            {priorityBadge.text}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${statusBadge.color}`}>
                            {statusBadge.text}
                          </span>
                        </td>
                        {activeTab === 'employee' && (
                          <td className="px-6 py-4 text-sm text-gray-500">
                            <div className="max-w-48 truncate" title={notification.emails}>
                              {notification.emails}
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div>
                            <div className="flex items-center gap-2">
                              <i className="fas fa-calendar text-gray-400 text-xs"></i>
                              {new Date(notification.createdAt).toLocaleDateString('vi-VN')}
                            </div>
                            {notification.scheduledAt && (
                              <div className="flex items-center gap-2 mt-1">
                                <i className="fas fa-clock text-gray-400 text-xs"></i>
                                {new Date(notification.scheduledAt).toLocaleString('vi-VN')}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleEdit(notification, activeTab)}
                              className={`p-1 transition-colors ${
                                readOnly
                                  ? 'text-gray-300 cursor-not-allowed'
                                  : 'text-blue-600 hover:text-blue-900 cursor-pointer'
                              }`}
                              title={readOnly ? 'Chỉ xem' : 'Chỉnh sửa'}
                              disabled={readOnly}
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            
                            {!readOnly && (
                              <>
                                {notification.status === 'scheduled' && (
                                  <button
                                    onClick={() => handleSendNow(notification.id, activeTab)}
                                    className="p-1 text-green-600 hover:text-green-900 transition-colors"
                                    title="Gửi ngay"
                                  >
                                    <i className="fas fa-paper-plane"></i>
                                  </button>
                                )}
                                
                                <button
                                  onClick={() => handleDelete(notification.id, notification.title, activeTab)}
                                  className="p-1 text-red-600 hover:text-red-900 transition-colors"
                                  title="Xóa"
                                >
                                  <i className="fas fa-trash"></i>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto border border-gray-300">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-bell text-blue-600"></i>
                {editingNotification ? 'Cập nhật' : 'Tạo'} thông báo {formData.type === 'system' ? 'hệ thống' : 'nhân viên'}
              </h2>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tiêu đề <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nhập tiêu đề thông báo"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <i className="fas fa-align-left text-green-500 mr-2"></i>
                  Nội dung <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                  placeholder="Nhập nội dung thông báo chi tiết..."
                />
                <div className="text-xs text-gray-500 mt-1">
                  Ký tự: {formData.message.length}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-exclamation-triangle text-orange-500 mr-2"></i>
                    Mức độ ưu tiên
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="medium">Trung bình</option>
                    <option value="high">Cao</option>
                    <option value="urgent">Khẩn cấp</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-clock text-blue-500 mr-2"></i>
                    Thời gian gửi
                  </label>
                  <select
                    value={formData.sendTime}
                    onChange={(e) => setFormData(prev => ({ ...prev, sendTime: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="now">Gửi ngay lập tức</option>
                    <option value="scheduled">Lên lịch gửi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-info-circle text-gray-500 mr-2"></i>
                    Loại thông báo
                  </label>
                  <div className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700">
                    {formData.type === 'system' ? 'Hệ thống' : 'Nhân viên'}
                  </div>
                </div>
              </div>

              {formData.sendTime === 'scheduled' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ngày gửi <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.scheduledDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduledDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Giờ gửi <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      value={formData.scheduledTime}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {formData.type === 'employee' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <i className="fas fa-envelope text-blue-500 mr-2"></i>
                    Email nhân viên <span className="text-red-500">*</span>
                  </label>
                  <div className="space-y-4">
                    <textarea
                      value={formData.emails}
                      onChange={(e) => setFormData(prev => ({ ...prev, emails: e.target.value }))}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                      placeholder="Nhập email cách nhau bởi dấu phẩy (,) - VD: nv1@company.com, nv2@company.com"
                    />
                    <div className="text-xs text-gray-500 flex items-center justify-between">
                      <span>Email được phân tách bởi dấu phẩy</span>
                      <span className="flex items-center gap-2">
                        <i className="fas fa-users text-blue-500"></i>
                        Đã chọn: {formData.selectedEmployees?.length || 0} nhân viên
                      </span>
                    </div>
                    <details className="bg-gray-50 p-4 rounded-lg">
                      <summary className="text-sm font-medium text-gray-700 cursor-pointer flex items-center gap-2">
                        <i className="fas fa-users text-blue-600"></i>
                        Chọn từ danh sách nhân viên ({filteredEmployees.length})
                      </summary>
                      
                      {/* Search Input */}
                      <div className="mt-4 mb-4">
                        <div className="relative">
                          <input
                            type="text"
                            value={employeeSearchTerm}
                            onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm nhân viên theo tên hoặc cấp bậc..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          />
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center">
                            <i className="fas fa-search text-gray-400"></i>
                          </div>
                          {employeeSearchTerm && (
                            <button
                              type="button"
                              onClick={() => setEmployeeSearchTerm('')}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center"
                            >
                              <i className="fas fa-times text-gray-400 hover:text-gray-600"></i>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-2 max-h-60 overflow-y-auto">
                        {filteredEmployees.length > 0 && (
                          <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                            <button
                              type="button"
                              onClick={() => {
                                const allEmails = filteredEmployees.map(emp => emp.email).join(', ');
                                const allIds = filteredEmployees.map(emp => emp.id);
                                setFormData(prev => ({ 
                                  ...prev, 
                                  emails: allEmails,
                                  selectedEmployees: allIds
                                }));
                              }}
                              className="text-center p-2 text-xs bg-blue-50 border border-blue-300 hover:bg-blue-100 rounded-md transition-all duration-200 hover:shadow-sm"
                            >
                              <div className="font-medium text-blue-900">
                                <i className="fas fa-users text-blue-600 text-xs mr-1"></i>
                                Chọn tất cả ({filteredEmployees.length})
                              </div>
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({ 
                                  ...prev, 
                                  emails: '',
                                  selectedEmployees: []
                                }));
                              }}
                              className="text-center p-2 text-xs bg-red-50 border border-red-300 hover:bg-red-100 rounded-md transition-all duration-200 hover:shadow-sm"
                            >
                              <div className="font-medium text-red-900">
                                <i className="fas fa-times-circle text-red-600 text-xs mr-1"></i>
                                Xóa tất cả
                              </div>
                            </button>
                          </div>
                        )}
                        
                        {filteredEmployees.length === 0 && employeeSearchTerm && (
                          <div className="col-span-full text-center py-8 text-gray-500">
                            <i className="fas fa-search text-2xl mb-2"></i>
                            <p>Không tìm thấy nhân viên nào</p>
                            <p className="text-xs">Thử tìm kiếm với từ khóa khác</p>
                          </div>
                        )}
                        
                        {filteredEmployees.map((employee) => {
                          const isSelected = formData.emails.split(',').map(e => e.trim()).includes(employee.email);
                          return (
                            <button
                              key={employee.id}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  removeEmployeeFromSelection(employee);
                                } else {
                                  addEmployeeToSelection(employee);
                                }
                              }}
                              className={`text-left p-2 text-xs border rounded-md transition-all duration-200 hover:shadow-sm ${
                                isSelected 
                                  ? 'bg-green-50 border-green-300 hover:bg-green-100' 
                                  : 'hover:bg-blue-50 border-gray-200 hover:border-blue-300'
                              }`}
                            >
                              <div className={`font-medium truncate leading-tight ${isSelected ? 'text-green-900' : 'text-gray-900'}`} title={employee.ho_ten}>
                                <i className={`fas ${isSelected ? 'fa-user-check text-green-600' : 'fa-user text-gray-400'} text-xs mr-1`}></i>
                                {employee.ho_ten}
                              </div>
                              <div className={`text-xs truncate leading-tight ${isSelected ? 'text-green-700' : 'text-gray-500'}`} title={employee.cap_bac}>
                                <i className={`fas fa-id-badge ${isSelected ? 'text-green-500' : 'text-gray-400'} mr-1`}></i>
                                {employee.cap_bac}
                              </div>
                              {isSelected && (
                                <div className="mt-0.5">
                                  <span className="inline-flex items-center px-1 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                    <i className="fas fa-check mr-1 text-xs"></i>
                                    Chọn
                                  </span>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </details>
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingNotification(null);
                  resetForm();
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingNotification ? 'Cập nhật' : (formData.sendTime === 'now' ? 'Gửi ngay' : 'Lên lịch')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && deletingNotification && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md z-10 border border-gray-300">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <i className="fas fa-exclamation-triangle text-red-600"></i>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Xác nhận xóa
                  </h3>
                  <p className="text-sm text-gray-500">
                    Hành động này không thể hoàn tác
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Bạn có chắc chắn muốn xóa thông báo này không?
              </p>
              <div className="bg-gray-50 p-3 rounded-lg border-l-4 border-l-red-500">
                <div className="flex items-center gap-2 mb-1">
                  <i className="fas fa-bell text-gray-600"></i>
                  <span className="font-medium text-gray-900 text-sm">
                    {deletingNotification.title}
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  {deletingNotification.type === 'system' ? 'Thông báo hệ thống' : 'Thông báo nhân viên'}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-lg">
              <button
                onClick={cancelDelete}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <i className="fas fa-times mr-2"></i>
                Hủy
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <i className="fas fa-trash mr-2"></i>
                Xóa thông báo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;