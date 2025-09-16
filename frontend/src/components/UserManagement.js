import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import PermissionModal from './PermissionModal';
import MenuPermissionModal from './MenuPermissionModal';
import { useToast } from '../hooks/use-toast';
import QRCode from 'qrcode';
import {
  Dialog,
  DialogContent,
  DialogPortal,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from './ui/dialog';
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from '../lib/utils';

const UserManagement = ({ readOnly = false, currentUser = null }) => {
  const [users, setUsers] = useState([]);
  const [statistics, setStatistics] = useState({
    total_users: 0,
    active_users: 0,
    suspended_users: 0,
    directors: 0,
    employees: 0
  });
  const [loading, setLoading] = useState(true);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showMenuPermissionModal, setShowMenuPermissionModal] = useState(false);
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmData, setConfirmData] = useState(null);
  
  // New modal states
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [showEmployeeInfoModal, setShowEmployeeInfoModal] = useState(false);
  const [employeeInfo, setEmployeeInfo] = useState(null);

  const [twoFAUser, setTwoFAUser] = useState(null); // Separate state for 2FA user
  const [twoFASetup, setTwoFASetup] = useState(null);
  const [twoFAStep, setTwoFAStep] = useState('setup'); // setup, verify, success
  const [twoFAToken, setTwoFAToken] = useState('');
  const [loading2FA, setLoading2FA] = useState(false);
  
  const { toast } = useToast();
  
  // Custom DialogContent without overlay for action modal
  const DialogContentNoOverlay = React.forwardRef(({ className, children, ...props }, ref) => (
    <DialogPortal>
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg bg-white",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <span className="text-lg font-bold">&times;</span>
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  ));
  
  // Check if current user can edit permissions - Admin và Giám đốc luôn có quyền
  const canEditPermissions = (targetUser = null) => {
    if (!currentUser) {
      console.log('canEditPermissions: No currentUser');
      return false;
    }
    
    console.log('canEditPermissions check:', {
      user_type: currentUser.user_type,
      cap_bac: currentUser.cap_bac,
      menu_permissions: currentUser.menu_permissions,
      users_permission: currentUser.menu_permissions?.users
    });
    
    // Admin luôn có full quyền
    if (currentUser.user_type === 'admin') {
      console.log('canEditPermissions: Admin access granted');
      return true;
    }
    
    // Giám đốc luôn có full quyền
    if (currentUser.user_type === 'regular_user' && currentUser.cap_bac === 'giám đốc') {
      console.log('canEditPermissions: Director access granted');
      return true;
    }
    
    // Nhân viên có "toàn quyền" trong menu permissions có thể edit permissions
    if (currentUser.user_type === 'regular_user' && currentUser.menu_permissions) {
      const userMenuPermission = currentUser.menu_permissions['users'];
      if (userMenuPermission === 'full') {
        console.log('canEditPermissions: Full permission access granted');
        return true;
      }
    }
    
    console.log('canEditPermissions: Access denied');
    return false;
  };

  // Check if current user can edit this specific user's data - Theo yêu cầu mới
  const canEditUser = (targetUser) => {
    if (!currentUser || !targetUser) return false;
    
    // Admin luôn có quyền edit anyone
    if (currentUser.user_type === 'admin') return true;
    
    // Special case: New rows (no ID yet) - allow all users to edit
    if (!targetUser.id || targetUser.id === null || targetUser.id === '') {
      return true;
    }
    
    // Giám đốc luôn có full quyền với mọi user (trừ admin)
    if (currentUser.user_type === 'regular_user' && currentUser.cap_bac === 'giám đốc') {
      return true;
    }
    
    // Nhân viên với quyền "toàn quyền" có thể edit mọi user khác (trừ giám đốc)
    if (currentUser.user_type === 'regular_user' && currentUser.menu_permissions) {
      const userMenuPermission = currentUser.menu_permissions['users'];
      if (userMenuPermission === 'full') {
        // Không thể edit giám đốc
        if (targetUser.cap_bac === 'giám đốc') return false;
        return true;
      }
    }
    
    // Tất cả user có thể edit chính mình
    if (targetUser.id === currentUser.user_id) return true;
    
    return false;
  };

  // Helper functions for rendering user data
  const getBadgeForCapBac = (capBac) => {
    const badges = {
      'nhân viên': { text: 'Nhân viên vận hành', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      'nhân viên vận hành': { text: 'Nhân viên vận hành', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      'nhân viên kế toán': { text: 'Nhân viên kế toán', color: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
      'quản lý vận hành': { text: 'Quản lý vận hành', color: 'bg-purple-100 text-purple-800 border-purple-200' },
      'quản lý kế toán': { text: 'Quản lý kế toán', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
      'tổng quản lý': { text: 'Tổng quản lý', color: 'bg-orange-100 text-orange-800 border-orange-200' },
      'giám đốc': { text: 'Giám đốc', color: 'bg-red-100 text-red-800 border-red-200' }
    };
    return badges[capBac?.toLowerCase()] || { text: capBac || '', color: 'bg-gray-100 text-gray-800 border-gray-200' };
  };

  useEffect(() => {
    fetchUsers();
    fetchStatistics();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nhân viên",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await api.get('/users/statistics');
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const handleUserSaved = () => {
    fetchUsers();
    fetchStatistics();
    setShowAddModal(false);
    setEditingUser(null);
  };

  const handleModalClose = () => {
    setShowAddModal(false);
    setEditingUser(null);
  };

  const handleAddUser = () => {
    if (readOnly) return;
    setEditingUser(null);
    setShowAddModal(true);
  };

  const handleEditUser = (user) => {
    if (readOnly || !canEditUser(user)) return;
    setEditingUser(user);
    setShowAddModal(true);
  };

  // Check if current user can delete other users - CHỈ GIÁM ĐỐC/ADMIN
  const canDeleteUser = (targetUser = null) => {
    if (!currentUser) return false;
    
    // Admin luôn có quyền xóa
    if (currentUser.user_type === 'admin') return true;
    
    // Chỉ giám đốc mới có quyền xóa nhân viên khác
    if (currentUser.user_type === 'regular_user' && currentUser.cap_bac === 'giám đốc') {
      return true;
    }
    
    // Nhân viên không được xóa nhân viên khác
    return false;
  };

  const handleDeleteUser = (userId, userName) => {
    if (readOnly) return;
    
    // Kiểm tra quyền xóa
    if (!canDeleteUser()) {
      toast({
        title: "Không có quyền",
        description: "Chỉ Giám đốc hoặc Admin mới có thể xóa nhân viên",
        variant: "destructive"
      });
      return;
    }
    
    setConfirmAction({
      type: 'delete',
      message: `Bạn có chắc muốn xóa nhân viên "${userName}"? Hành động này không thể hoàn tác.`,
      data: { userId, userName }
    });
    setShowConfirmModal(true);
  };

  const handleToggleUserStatus = (userId, currentStatus, userName) => {
    if (readOnly) return;
    const newStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    const action = newStatus === 'suspended' ? 'tạm ngưng' : 'kích hoạt';
    
    setConfirmAction({
      type: 'toggle_status',
      message: `Bạn có chắc muốn ${action} tài khoản của "${userName}"?`,
      data: { userId, newStatus, userName }
    });
    setShowConfirmModal(true);
  };

  const handleConfirmAction = async () => {
    try {
      if (confirmAction?.type === 'delete') {
        await api.delete(`/users/${confirmAction.data.userId}`);
        toast({
          title: "Thành công",
          description: `Đã xóa nhân viên "${confirmAction.data.userName}"`
        });
      } else if (confirmAction?.type === 'toggle_status') {
        await api.patch(`/users/${confirmAction.data.userId}/status`, {
          status: confirmAction.data.newStatus
        });
        const action = confirmAction.data.newStatus === 'suspended' ? 'tạm ngưng' : 'kích hoạt';
        toast({
          title: "Thành công",
          description: `Đã ${action} tài khoản "${confirmAction.data.userName}"`
        });
      }
      
      fetchUsers();
      fetchStatistics();
      setShowConfirmModal(false);
      setConfirmAction(null);
    } catch (error) {
      console.error('Error performing action:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Có lỗi xảy ra",
        variant: "destructive"
      });
    }
  };

  const handlePermissionFromTable = (user) => {
    setSelectedUserForPermissions(user);
    setShowPermissionModal(true);
  };

  const handleMenuPermissionFromTable = (user) => {
    setSelectedUserForPermissions(user);
    setShowMenuPermissionModal(true);
  };

  const handlePermissionUpdateSuccess = () => {
    fetchUsers();
    setSelectedUserForPermissions(null);
    setShowPermissionModal(false);
    setShowMenuPermissionModal(false);
  };

  // New action modal handlers
  const handleOpenActionModal = (user) => {
    setSelectedUser(user);
    setShowActionModal(true);
  };

  const handleCloseActionModal = () => {
    setSelectedUser(null);
    setShowActionModal(false);
  };

  // Check if current user can manage 2FA for others - CHỈ GIÁM ĐỐC/ADMIN
  const canManage2FA = (targetUser = null) => {
    if (!currentUser) return false;
    
    // Admin luôn có quyền
    if (currentUser.user_type === 'admin') return true;
    
    // Chỉ giám đốc mới có quyền quản lý 2FA của nhân viên khác  
    if (currentUser.user_type === 'regular_user' && currentUser.cap_bac === 'giám đốc') {
      return true;
    }
    
    // Tất cả user có thể quản lý 2FA của chính mình
    if (targetUser && targetUser.id === currentUser.user_id) return true;
    
    // Nhân viên không được xóa/đặt lại 2FA của người khác
    return false;
  };

  // 2FA Modal handlers with enhanced security checks
  const handleOpen2FAModal = async () => {
    if (!selectedUser) {
      console.error('No selectedUser found for 2FA setup');
      toast({
        title: "Lỗi",
        description: "Không tìm thấy thông tin user. Vui lòng thử lại.",
        variant: "destructive"
      });
      return;
    }
    
    // Kiểm tra quyền quản lý 2FA
    if (!canManage2FA(selectedUser)) {
      toast({
        title: "Không có quyền",
        description: "Chỉ Giám đốc/Admin mới có thể quản lý 2FA của nhân viên khác",
        variant: "destructive"
      });
      return;
    }
    
    console.log('Opening 2FA modal for user:', selectedUser);
    
    // Set 2FA user and keep it persistent
    setTwoFAUser(selectedUser);
    setShow2FAModal(true);
    setTwoFAToken('');
    setLoading2FA(true);
    
    // Close action modal first
    handleCloseActionModal();
    
    // Kiểm tra trạng thái 2FA
    try {
      const statusResponse = await api.get(`/users/${selectedUser.id}/2fa/status`);
      const status = statusResponse.data;
      
      if (status.two_fa_enabled) {
        // Đã bật 2FA - cho phép reset nhưng cần xác thực 2FA của current user (nếu không phải chính mình)
        const isOwnAccount = selectedUser.id === currentUser.user_id;
        
        if (!isOwnAccount) {
          // Kiểm tra xem current user có 2FA không trước khi cho phép reset 2FA của người khác
          const currentUserResponse = await api.get('/me');
          const currentUserData = currentUserResponse.data;
          
          if (!currentUserData.two_fa_enabled) {
            toast({
              title: "Yêu cầu bảo mật",
              description: "Bạn cần cài đặt 2FA trước khi có thể quản lý 2FA của nhân viên khác",
              variant: "destructive"
            });
            setTwoFAStep('error');
            setLoading2FA(false);
            return;
          }
        }
        
        setTwoFAStep('already_enabled');
        setTwoFASetup({
          already_enabled: true,
          message: `2FA đã được kích hoạt cho ${selectedUser.ho_ten}`,
          can_reset: true,
          is_own_account: isOwnAccount
        });
        setLoading2FA(false);
      } else {
        // Chưa bật 2FA - setup mới (không cần 2FA lần đầu)
        console.log('Setting up new 2FA...');
        const setupResponse = await api.post(`/users/${selectedUser.id}/2fa/setup`);
        console.log('2FA Setup Response:', setupResponse.data);
        
        setTwoFASetup({
          ...setupResponse.data,
          is_first_time: true // Đánh dấu là lần đầu cài đặt
        });
        setTwoFAStep('verify');
        setLoading2FA(false);
        
        toast({
          title: "Thành công",
          description: "QR Code đã được tạo. Vui lòng quét mã để tiếp tục."
        });
      }
    } catch (error) {
      console.error('Error with 2FA setup:', error);
      const errorMsg = error.response?.data?.detail || error.message || "Không thể cài đặt 2FA";
      toast({
        title: "Lỗi",
        description: errorMsg,
        variant: "destructive"
      });
      setTwoFAStep('error');
      setLoading2FA(false);
    }
  };


  const verify2FA = async () => {
    console.log('verify2FA called', { 
      twoFAUser: twoFAUser?.id, 
      twoFAToken, 
      twoFATokenLength: twoFAToken.length,
      twoFAStep 
    });
    
    if (!twoFAUser) {
      toast({
        title: "Lỗi",
        description: "Không tìm thấy thông tin user",
        variant: "destructive"
      });
      return;
    }
    
    if (!twoFAToken.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập mã 2FA",
        variant: "destructive"
      });
      return;
    }
    
    if (twoFAToken.trim().length !== 6) {
      toast({
        title: "Lỗi",
        description: "Mã 2FA phải có đúng 6 ký tự",
        variant: "destructive"
      });
      return;
    }
    
    setLoading2FA(true);
    try {
      console.log('Sending verify request:', { userId: twoFAUser.id, token: twoFAToken });
      
      const response = await api.post(`/users/${twoFAUser.id}/2fa/verify`, {
        user_id: twoFAUser.id,
        token: twoFAToken.trim()
      });
      
      console.log('Verify response:', response.data);
      
      if (response.data.success) {
        // Enable 2FA
        console.log('Sending toggle request to enable 2FA');
        const enableResponse = await api.post(`/users/${twoFAUser.id}/2fa/toggle`, {
          user_id: twoFAUser.id,
          enable: true,
          token: twoFAToken.trim()
        });
        
        console.log('Toggle response:', enableResponse.data);
        
        if (enableResponse.data.success) {
          setTwoFAStep('success');
          toast({
            title: "Thành công",
            description: "2FA đã được kích hoạt thành công"
          });
          fetchUsers(); // Refresh user list
          
          // Notify other components about 2FA update
          localStorage.setItem('user_2fa_updated', Date.now().toString());
          window.dispatchEvent(new StorageEvent('storage', {
            key: 'user_2fa_updated',
            newValue: Date.now().toString()
          }));
        } else {
          const errorMsg = enableResponse.data.message || "Không thể kích hoạt 2FA";
          console.error('Failed to enable 2FA:', errorMsg);
          toast({
            title: "Lỗi",
            description: errorMsg,
            variant: "destructive"
          });
        }
      } else {
        const errorMsg = response.data.message || "Mã xác thực không đúng";
        console.error('2FA verification failed:', errorMsg);
        toast({
          title: "Lỗi",
          description: errorMsg,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers
      });
      
      const errorMessage = error.response?.data?.detail || 
                          error.response?.data?.message || 
                          error.message || 
                          "Không thể xác minh mã 2FA";
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading2FA(false);
    }
  };

  const disable2FA = async () => {
    if (!twoFAUser) {
      toast({
        title: "Lỗi", 
        description: "Không tìm thấy thông tin user",
        variant: "destructive"
      });
      return;
    }
    
    // Kiểm tra quyền
    if (!canManage2FA(twoFAUser)) {
      toast({
        title: "Không có quyền",
        description: "Chỉ Giám đốc/Admin mới có thể tắt 2FA của nhân viên khác",
        variant: "destructive"
      });
      return;
    }
    
    const isOwnAccount = twoFAUser.id === currentUser.user_id;
    
    // Nếu không phải tài khoản của mình, yêu cầu xác thực 2FA từ current user
    if (!isOwnAccount) {
      try {
        // Hiển thị modal yêu cầu nhập 2FA code của current user
        const code = prompt("Nhập mã 2FA của bạn để xác thực việc tắt 2FA cho nhân viên khác:");
        if (!code || code.length !== 6) {
          toast({
            title: "Lỗi",
            description: "Vui lòng nhập mã 2FA hợp lệ (6 số)",
            variant: "destructive"
          });
          return;
        }
        
        // Xác thực 2FA của current user trước
        const verifyResponse = await api.post('/verify-current-user-2fa', {
          code: code.trim()
        });
        
        if (!verifyResponse.data.success) {
          toast({
            title: "Lỗi",
            description: "Mã 2FA không đúng",
            variant: "destructive"
          });
          return;
        }
      } catch (error) {
        console.error('Error verifying current user 2FA:', error);
        toast({
          title: "Lỗi",
          description: "Không thể xác thực 2FA. Vui lòng thử lại.",
          variant: "destructive"
        });
        return;
      }
    }
    
    console.log('Disabling 2FA for user:', twoFAUser);
    setLoading2FA(true);
    try {
      const response = await api.post(`/users/${twoFAUser.id}/2fa/toggle`, {
        user_id: twoFAUser.id,
        enable: false
      });
      
      console.log('Disable 2FA response:', response.data);
      
      if (response.data.success) {
        toast({
          title: "Thành công",
          description: "2FA đã được tắt thành công"
        });
        setTwoFAStep('disabled');
        fetchUsers(); // Refresh user list
        
        // Notify other components about 2FA update
        localStorage.setItem('user_2fa_updated', Date.now().toString());
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'user_2fa_updated',
          newValue: Date.now().toString()
        }));
      } else {
        const errorMsg = response.data.message || "Không thể tắt 2FA";
        console.error('Failed to disable 2FA:', errorMsg);
        toast({
          title: "Lỗi",
          description: errorMsg,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      });
      
      const errorMessage = error.response?.data?.detail || 
                          error.response?.data?.message || 
                          error.message || 
                          "Không thể tắt 2FA";
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading2FA(false);
    }
  };

  const handleClose2FAModal = () => {
    setShow2FAModal(false);
    setTwoFASetup(null);
    setTwoFAToken('');
    setTwoFAStep('setup');
    setTwoFAUser(null);
    setLoading2FA(false);
  };

  // Pagination
  const totalPages = Math.ceil(users.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = users.slice(startIndex, endIndex);

  // Employee Info Modal handlers
  const handleOpenEmployeeInfo = async (user) => {
    try {
      setLoading(true);
      
      // Call new API để lấy thông tin chi tiết nhân viên
      const response = await api.get(`/employee-info/${user.id}`);
      
      setEmployeeInfo(response.data);
      setShowEmployeeInfoModal(true);
      setShowActionModal(false); // Đóng action modal
      
      toast({
        title: "Thành công",
        description: "Đã tải thông tin nhân viên"
      });
      
    } catch (error) {
      console.error('Error fetching employee info:', error);
      
      toast({
        title: "Lỗi",
        description: "Không thể tải thông tin nhân viên: " + (error.response?.data?.detail || error.message),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseEmployeeInfo = () => {
    setShowEmployeeInfoModal(false);
    setEmployeeInfo(null);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handlePreviousPage = () => {
    setCurrentPage(Math.max(1, currentPage - 1));
  };

  const handleNextPage = () => {
    setCurrentPage(Math.min(totalPages, currentPage + 1));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <i className="fas fa-users text-2xl text-blue-600"></i>
          </div>
          <p className="text-gray-600">Đang tải danh sách nhân viên...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <i className="fas fa-users text-blue-600"></i>
            Quản lý nhân viên
          </h1>
          <p className="text-gray-600 mt-1">Quản lý thông tin và quyền hạn nhân viên trong hệ thống</p>
        </div>
        
        {!readOnly && (
          <button
            onClick={handleAddUser}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <i className="fas fa-plus text-sm"></i>
            Thêm nhân viên
          </button>
        )}
      </div>

      {/* ReadOnly Notice */}
      {readOnly && (
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3"><p class="text-blue-800 text-sm flex items-center gap-2"><i class="fas fa-eye"></i><strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.</p></div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tổng nhân viên</p>
              <p className="text-2xl font-bold text-gray-900">{statistics.total_users}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-users text-xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Đang hoạt động</p>
              <p className="text-2xl font-bold text-green-600">{statistics.active_users}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-user-check text-xl text-green-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tạm ngưng</p>
              <p className="text-2xl font-bold text-red-600">{statistics.suspended_users}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-user-slash text-xl text-red-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Giám đốc</p>
              <p className="text-2xl font-bold text-purple-600">{statistics.directors}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-crown text-xl text-purple-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Nhân viên</p>
              <p className="text-2xl font-bold text-indigo-600">{statistics.employees}</p>
            </div>
            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-user-tie text-xl text-indigo-600"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Họ tên
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tên đăng nhập
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Số điện thoại
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cấp bậc
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ngày tạo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentUsers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <i className="fas fa-users text-4xl text-gray-300 mb-3"></i>
                      <p>Chưa có nhân viên nào</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Nhấn "Thêm nhân viên" để bắt đầu
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentUsers.map((user) => {
                  const badge = getBadgeForCapBac(user.cap_bac);
                  const firstLetter = user.ho_ten?.charAt(0).toUpperCase() || 'U';

                  return (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                            {firstLetter}
                          </div>
                          <div className="text-sm font-medium text-gray-900">
                            {user.ho_ten || '-'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <i className="fas fa-user text-blue-500 text-xs"></i>
                          <code className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded font-mono">
                            {user.username || '-'}
                          </code>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        {user.email || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {user.sdt || '-'}
                        </code>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-medium ${badge.color}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                          user.status === 'suspended' 
                            ? 'bg-red-100 text-red-800 border-red-200' 
                            : 'bg-green-100 text-green-800 border-green-200'
                        }`}>
                          <i className={`fas ${user.status === 'suspended' ? 'fa-ban' : 'fa-check-circle'} mr-1`}></i>
                          {user.status === 'suspended' ? 'Tạm ngưng' : 'Hoạt động'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {user.created_at ? (
                          <div className="flex items-center gap-2">
                            <i className="fas fa-calendar text-gray-400 text-xs"></i>
                            {new Date(user.created_at).toLocaleDateString('vi-VN')}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          {/* Logic kiểm tra quyền thao tác */}
                          {(() => {
                            // Kiểm tra nếu user hiện tại chỉ có quyền "read" và không phải admin/giám đốc
                            const hasReadOnlyAccess = currentUser && 
                              currentUser.user_type === 'regular_user' && 
                              currentUser.cap_bac !== 'giám đốc' &&
                              currentUser.menu_permissions && 
                              currentUser.menu_permissions['users'] === 'read';
                            
                            // Kiểm tra xem có thể thao tác với user cụ thể này không
                            const canActOnThisUser = !readOnly && canEditUser(user);
                            
                            // Kết hợp: chỉ có thể thao tác nếu không phải read-only VÀ có quyền với user này
                            const canActOnUser = canActOnThisUser && !hasReadOnlyAccess;
                            
                            return (
                              <>
                                {/* Edit Button */}
                                <button
                                  onClick={canActOnUser ? () => handleEditUser(user) : undefined}
                                  className={`p-1 transition-colors ${
                                    canActOnUser
                                      ? 'text-blue-600 hover:text-blue-900 cursor-pointer'
                                      : 'text-gray-300 cursor-not-allowed'
                                  }`}
                                  title={canActOnUser ? 'Chỉnh sửa' : 'Không có quyền chỉnh sửa'}
                                  disabled={!canActOnUser}
                                >
                                  <i className="fas fa-edit"></i>
                                </button>
                                
                                {/* Toggle Status Button */}
                                <button
                                  onClick={canActOnUser ? () => handleToggleUserStatus(user.id, user.status || 'active', user.ho_ten) : undefined}
                                  className={`p-1 transition-colors ${
                                    canActOnUser
                                      ? user.status === 'suspended' 
                                        ? 'text-green-600 hover:text-green-900 cursor-pointer' 
                                        : 'text-yellow-600 hover:text-yellow-900 cursor-pointer'
                                      : 'text-gray-300 cursor-not-allowed'
                                  }`}
                                  title={
                                    canActOnUser 
                                      ? (user.status === 'suspended' ? 'Kích hoạt' : 'Tạm ngưng')
                                      : 'Không có quyền thay đổi trạng thái'
                                  }
                                  disabled={!canActOnUser}
                                >
                                  <i className={`fas ${user.status === 'suspended' ? 'fa-play' : 'fa-pause'}`}></i>
                                </button>
                                
                                {/* Delete Button - CHỈ GIÁM ĐỐC/ADMIN */}
                                {(() => {
                                  const canDelete = canDeleteUser();
                                  return (
                                    <button
                                      onClick={canDelete ? () => handleDeleteUser(user.id, user.ho_ten) : undefined}
                                      className={`p-1 transition-colors ${
                                        canDelete
                                          ? 'text-red-600 hover:text-red-900 cursor-pointer'
                                          : 'text-gray-300 cursor-not-allowed'
                                      }`}
                                      title={canDelete ? 'Xóa nhân viên' : 'Chỉ Giám đốc/Admin mới có thể xóa nhân viên'}
                                      disabled={!canDelete}
                                    >
                                      <i className="fas fa-trash"></i>
                                    </button>
                                  );
                                })()}

                                {/* Action Menu Button - Vô hiệu hóa khi không có quyền thao tác */}
                                <button
                                  onClick={!canActOnThisUser ? undefined : () => handleOpenActionModal(user)}
                                  className={`p-1 rounded-full transition-colors ${
                                    !canActOnThisUser
                                      ? 'text-gray-300 cursor-not-allowed'
                                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 cursor-pointer'
                                  }`}
                                  title={!canActOnThisUser ? 'Không có quyền thao tác với user này' : 'Thao tác'}
                                  disabled={!canActOnThisUser}
                                >
                                  <i className="fas fa-ellipsis-v"></i>
                                </button>
                              </>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Hiển thị <span className="font-medium">{startIndex + 1}</span> đến{' '}
                <span className="font-medium">{Math.min(endIndex, users.length)}</span> trong tổng số{' '}
                <span className="font-medium">{users.length}</span> nhân viên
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

      {/* Add/Edit User Modal */}
      {showAddModal && (
        <AddUserModal
          user={editingUser}
          onClose={handleModalClose}
          onUserSaved={handleUserSaved}
          currentUser={currentUser}
        />
      )}

      {/* Permission Modals */}
      {showPermissionModal && (
        <PermissionModal
          isOpen={showPermissionModal}
          onClose={() => {
            setShowPermissionModal(false);
            setSelectedUserForPermissions(null);
          }}
          user={selectedUserForPermissions}
          currentUser={currentUser}
          onUpdateSuccess={handlePermissionUpdateSuccess}
        />
      )}

      {showMenuPermissionModal && (
        <MenuPermissionModal
          isOpen={showMenuPermissionModal}
          onClose={() => {
            setShowMenuPermissionModal(false);
            setSelectedUserForPermissions(null);
          }}
          user={selectedUserForPermissions}
          onUpdateSuccess={handlePermissionUpdateSuccess}
        />
      )}

      {/* New Action Modal */}
      <Dialog open={showActionModal} onOpenChange={setShowActionModal}>
        <DialogContentNoOverlay className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <i className="fas fa-cog text-blue-500"></i>
              Quản lý: {selectedUser?.ho_ten}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-3">
            {/* Quyền Extension - Admin, Giám đốc và nhân viên có "toàn quyền" */}
            <button
              onClick={canEditPermissions(selectedUser) ? () => {
                handlePermissionFromTable(selectedUser);
                handleCloseActionModal();
              } : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                canEditPermissions(selectedUser)
                  ? 'hover:bg-gray-50 cursor-pointer'
                  : 'bg-gray-50 cursor-not-allowed opacity-50'
              }`}
              disabled={!canEditPermissions(selectedUser)}
              title={canEditPermissions(selectedUser) ? '' : 'Không có quyền chỉnh sửa quyền extension'}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                canEditPermissions(selectedUser) ? 'bg-blue-100' : 'bg-gray-100'
              }`}>
                <i className={`fas fa-cog ${canEditPermissions(selectedUser) ? 'text-blue-600' : 'text-gray-400'}`}></i>
              </div>
              <div>
                <div className={`font-medium ${canEditPermissions(selectedUser) ? 'text-gray-900' : 'text-gray-400'}`}>
                  Quyền Extension
                </div>
                <div className={`text-sm ${canEditPermissions(selectedUser) ? 'text-gray-500' : 'text-gray-400'}`}>
                  Quản lý quyền truy cập extension
                </div>
              </div>
            </button>
            
            {/* Quyền Menu - Admin, Giám đốc và nhân viên có "toàn quyền" */}
            <button
              onClick={canEditPermissions(selectedUser) ? () => {
                handleMenuPermissionFromTable(selectedUser);
                handleCloseActionModal();
              } : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                canEditPermissions(selectedUser)
                  ? 'hover:bg-gray-50 cursor-pointer'
                  : 'bg-gray-50 cursor-not-allowed opacity-50'
              }`}
              disabled={!canEditPermissions(selectedUser)}
              title={canEditPermissions(selectedUser) ? '' : 'Không có quyền chỉnh sửa quyền menu'}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                canEditPermissions(selectedUser) ? 'bg-green-100' : 'bg-gray-100'
              }`}>
                <i className={`fas fa-cogs ${canEditPermissions(selectedUser) ? 'text-green-600' : 'text-gray-400'}`}></i>
              </div>
              <div>
                <div className={`font-medium ${canEditPermissions(selectedUser) ? 'text-gray-900' : 'text-gray-400'}`}>
                  Quyền Menu
                </div>
                <div className={`text-sm ${canEditPermissions(selectedUser) ? 'text-gray-500' : 'text-gray-400'}`}>
                  Quản lý quyền truy cập menu
                </div>
              </div>
            </button>

            {/* 2FA Setup - CHỈ GIÁM ĐỐC/ADMIN HOẶC TỰ QUẢN LÝ */}
            <button
              onClick={(() => {
                const canManage2FAForUser = canManage2FA(selectedUser);
                return canManage2FAForUser ? handleOpen2FAModal : undefined;
              })()}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                canManage2FA(selectedUser) 
                  ? 'hover:bg-gray-50 cursor-pointer' 
                  : 'cursor-not-allowed opacity-50'
              }`}
              disabled={!canManage2FA(selectedUser)}
              title={canManage2FA(selectedUser) ? '' : 'Chỉ Giám đốc/Admin hoặc chính bản thân mới có thể quản lý 2FA'}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                canManage2FA(selectedUser) ? 'bg-purple-100' : 'bg-gray-100'
              }`}>
                <i className={`fas fa-shield-alt ${canManage2FA(selectedUser) ? 'text-purple-600' : 'text-gray-400'}`}></i>
              </div>
              <div>
                <div className={`font-medium ${canManage2FA(selectedUser) ? 'text-gray-900' : 'text-gray-400'}`}>
                  2FA
                  {selectedUser?.id === currentUser?.user_id && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded ml-2">
                      Của bạn
                    </span>
                  )}
                </div>
                <div className={`text-sm ${canManage2FA(selectedUser) ? 'text-gray-500' : 'text-gray-400'}`}>
                  {canManage2FA(selectedUser) 
                    ? 'Cài đặt bảo mật 2 yếu tố' 
                    : 'Không có quyền quản lý 2FA'}
                </div>
              </div>
            </button>

            {/* Thông tin - Tất cả user đều có thể xem */}
            <button
              onClick={() => handleOpenEmployeeInfo(selectedUser)}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <i className="fas fa-user-circle text-blue-600"></i>
              </div>
              <div>
                <div className="font-medium text-gray-900">Thông tin</div>
                <div className="text-sm text-gray-500">Xem thông tin chi tiết và quyền hạn</div>
              </div>
            </button>
          </div>
          <DialogFooter>
            <button
              onClick={handleCloseActionModal}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Đóng
            </button>
          </DialogFooter>
        </DialogContentNoOverlay>
      </Dialog>

      {/* 2FA Setup Modal */}
      <Dialog open={show2FAModal} onOpenChange={setShow2FAModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <i className="fas fa-shield-alt text-purple-500"></i>
              Cài đặt 2FA - {twoFAUser?.ho_ten || selectedUser?.ho_ten}
            </DialogTitle>
          </DialogHeader>
          
          {(loading2FA || twoFAStep === 'setup') && (
            <div className="py-4 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Đang thiết lập 2FA...</p>
            </div>
          )}

          {twoFAStep === 'error' && (
            <div className="py-4 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                <i className="fas fa-exclamation-triangle text-2xl text-red-600"></i>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Có lỗi xảy ra</h3>
              <p className="text-sm text-gray-600 mb-4">
                Không thể cài đặt 2FA. Vui lòng thử lại sau.
              </p>
            </div>
          )}

          {twoFAStep === 'verify' && twoFASetup && (
            <div className="py-4 space-y-4">
              {/* Security Notice for first-time vs reset */}
              {twoFASetup.is_first_time ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <i className="fas fa-info-circle text-green-600 mt-0.5"></i>
                    <div className="text-sm text-green-800">
                      <p className="font-medium mb-1">Cài đặt 2FA lần đầu:</p>
                      <p className="text-xs">Lần đầu cài đặt không cần mã 2FA xác thực. Chỉ cần quét QR và nhập mã để hoàn tất.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <i className="fas fa-shield-alt text-orange-600 mt-0.5"></i>
                    <div className="text-sm text-orange-800">
                      <p className="font-medium mb-1">Đặt lại 2FA:</p>
                      <p className="text-xs">Đang thay đổi/đặt lại 2FA. Điều này yêu cầu xác thực để đảm bảo an toàn tránh bị botnet hoặc hack máy.</p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-4">
                  Quét mã QR bằng ứng dụng Google Authenticator hoặc nhập mã thủ công:
                </p>
                
                {/* QR Code */}
                <div className="flex justify-center mb-4">
                  <img 
                    src={twoFASetup.qr_code} 
                    alt="QR Code for 2FA"
                    className="w-48 h-48 border rounded-lg"
                  />
                </div>

                {/* Manual Entry */}
                <div className="mb-4">
                  <p className="text-xs font-medium text-gray-700 mb-2">Mã nhập thủ công:</p>
                  <code className="text-xs bg-gray-100 px-3 py-2 rounded block select-all">
                    {twoFASetup.manual_entry_key}
                  </code>
                </div>

                {/* Verification Input */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Nhập mã 6 chữ số từ ứng dụng:
                  </label>
                  <input
                    type="text"
                    value={twoFAToken}
                    onChange={(e) => setTwoFAToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-center text-lg font-mono"
                    placeholder="123456"
                    maxLength={6}
                  />
                </div>
              </div>
            </div>
          )}

          {twoFAStep === 'success' && (
            <div className="py-4 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                <i className="fas fa-check text-2xl text-green-600"></i>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">2FA đã được kích hoạt!</h3>
              <p className="text-sm text-gray-600">
                Tài khoản của {twoFAUser?.ho_ten || selectedUser?.ho_ten} đã được bảo mật bằng xác thực 2 yếu tố.
              </p>
            </div>
          )}

          {twoFAStep === 'already_enabled' && twoFASetup && (
            <div className="py-4 space-y-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <i className="fas fa-shield-alt text-2xl text-blue-600"></i>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">2FA đã được kích hoạt</h3>
                <p className="text-sm text-gray-600 mb-4">
                  {twoFASetup.message}
                </p>
                
                {/* Security Notice */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center mb-2">
                    <i className="fas fa-exclamation-triangle text-yellow-600 mr-2"></i>
                    <span className="font-medium text-yellow-800">Tùy chọn quản lý bảo mật</span>
                  </div>
                  <p className="text-sm text-yellow-700 mb-2">
                    {twoFASetup.is_own_account 
                      ? "Bạn có thể tắt 2FA hoặc tạo lại mã QR mới nếu cần thiết."
                      : "Chỉ có thể thực hiện sau khi xác thực 2FA của bạn để đảm bảo bảo mật."}
                  </p>
                  {!twoFASetup.is_own_account && (
                    <div className="text-xs text-yellow-600 bg-yellow-100 rounded px-2 py-1">
                      <i className="fas fa-info-circle mr-1"></i>
                      Yêu cầu xác thực 2FA của bạn trước khi thao tác
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {twoFAStep === 'disabled' && (
            <div className="py-4 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                <i className="fas fa-times text-2xl text-red-600"></i>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">2FA đã được tắt</h3>
              <p className="text-sm text-gray-600">
                Xác thực 2 yếu tố đã được tắt cho tài khoản {twoFAUser?.ho_ten || selectedUser?.ho_ten}.
              </p>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            {twoFAStep === 'verify' && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  console.log('Button clicked!', { loading2FA, twoFAToken, tokenLength: twoFAToken.length });
                  verify2FA();
                }}
                disabled={loading2FA || twoFAToken.trim().length !== 6}
                className={`
                  px-4 py-2 text-white rounded-lg transition-colors
                  ${loading2FA || twoFAToken.trim().length !== 6 
                    ? 'bg-purple-400 cursor-not-allowed' 
                    : 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
                  }
                `}
                type="button"
              >
                {loading2FA ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Đang xác minh...
                  </div>
                ) : (
                  `Xác minh & Kích hoạt ${twoFAToken.trim().length}/6`
                )}
              </button>
            )}
            
            {twoFAStep === 'already_enabled' && (
              <>
                <button
                  onClick={async () => {
                    setLoading2FA(true);
                    try {
                      const setupResponse = await api.post(`/users/${twoFAUser.id}/2fa/setup`);
                      setTwoFASetup(setupResponse.data);
                      setTwoFAStep('verify');
                      setTwoFAToken('');
                      toast({
                        title: "Thành công",
                        description: "QR Code mới đã được tạo."
                      });
                    } catch (error) {
                      console.error('Error recreating 2FA:', error);
                      toast({
                        title: "Lỗi",
                        description: "Không thể tạo lại QR Code",
                        variant: "destructive"
                      });
                    } finally {
                      setLoading2FA(false);
                    }
                  }}
                  disabled={loading2FA}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
                >
                  <i className="fas fa-redo mr-2"></i>
                  Tạo lại QR
                </button>
                <button
                  onClick={disable2FA}
                  disabled={loading2FA}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-red-400"
                >
                  {loading2FA ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Đang tắt...
                    </div>
                  ) : (
                    <>
                      <i className="fas fa-times mr-2"></i>
                      Tắt 2FA
                    </>
                  )}
                </button>
              </>
            )}
            
            <button
              onClick={handleClose2FAModal}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading2FA}
            >
              {(twoFAStep === 'success' || twoFAStep === 'disabled') ? 'Hoàn thành' : (twoFAStep === 'error' ? 'Đóng' : 'Hủy')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Employee Info Modal - New Modal */}
      <Dialog open={showEmployeeInfoModal} onOpenChange={setShowEmployeeInfoModal}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
                {employeeInfo?.ho_ten?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <h2 className="text-xl font-semibold">Thông tin nhân viên</h2>
                <p className="text-sm text-gray-500">{employeeInfo?.ho_ten || 'Đang tải...'}</p>
              </div>
            </DialogTitle>
          </DialogHeader>
          
          {employeeInfo ? (
            <div className="py-6 space-y-6">
              {/* Thông tin cơ bản */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <i className="fas fa-user text-blue-500"></i>
                  Thông tin cơ bản
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
                    <div className="flex items-center gap-2">
                      <i className="fas fa-id-card text-gray-400"></i>
                      <span className="text-gray-900 font-medium">{employeeInfo.ho_ten || '-'}</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tên đăng nhập</label>
                    <div className="flex items-center gap-2">
                      <i className="fas fa-at text-gray-400"></i>
                      <span className="text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded">{employeeInfo.username || '-'}</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <div className="flex items-center gap-2">
                      <i className="fas fa-envelope text-gray-400"></i>
                      <span className="text-gray-900">{employeeInfo.email || '-'}</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                    <div className="flex items-center gap-2">
                      <i className="fas fa-phone text-gray-400"></i>
                      <span className="text-gray-900">{employeeInfo.sdt || '-'}</span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cấp bậc</label>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getBadgeForCapBac(employeeInfo.cap_bac).color}`}>
                      <i className="fas fa-user-tie mr-2"></i>
                      {getBadgeForCapBac(employeeInfo.cap_bac).text}
                    </span>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      employeeInfo.status === 'suspended' 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      <i className={`fas ${employeeInfo.status === 'suspended' ? 'fa-ban' : 'fa-check-circle'} mr-2`}></i>
                      {employeeInfo.status === 'suspended' ? 'Tạm ngưng' : 'Hoạt động'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quyền Extension */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <i className="fas fa-puzzle-piece text-green-500"></i>
                  Quyền Extension
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.entries(employeeInfo.permissions || {}).map(([key, value]) => (
                    <div key={key} className={`flex items-center justify-between p-3 rounded-lg border ${
                      value 
                        ? 'bg-green-50 border-green-200 text-green-800' 
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}>
                      <span className="font-medium capitalize">{key.replace(/_/g, ' ')}</span>
                      <i className={`fas ${value ? 'fa-check-circle text-green-600' : 'fa-times-circle text-gray-400'}`}></i>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quyền Menu */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <i className="fas fa-bars text-purple-500"></i>
                  Quyền Menu
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.entries(employeeInfo.menu_permissions || {}).map(([key, value]) => (
                    <div key={key} className={`flex items-center justify-between p-3 rounded-lg border ${
                      value === 'full' 
                        ? 'bg-green-50 border-green-200 text-green-800' 
                        : value === 'read'
                        ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}>
                      <span className="font-medium capitalize">{key.replace(/_/g, ' ')}</span>
                      <div className="flex items-center gap-1">
                        <i className={`fas ${
                          value === 'full' ? 'fa-check-circle text-green-600' : 
                          value === 'read' ? 'fa-eye text-yellow-600' : 'fa-times-circle text-gray-400'
                        }`}></i>
                        <span className="text-xs font-medium capitalize">{value || 'Không'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bảo mật và thống kê */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Bảo mật */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                    <i className="fas fa-shield-alt text-blue-500"></i>
                    Bảo mật
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">2FA Authentication</span>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${employeeInfo.two_fa_enabled ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                        <span className={`text-sm font-medium ${employeeInfo.two_fa_enabled ? 'text-green-600' : 'text-gray-600'}`}>
                          {employeeInfo.two_fa_enabled ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Ngày tạo tài khoản</span>
                      <span className="text-sm text-gray-600">
                        {employeeInfo.created_at ? new Date(employeeInfo.created_at).toLocaleDateString('vi-VN') : '-'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Được tạo bởi</span>
                      <span className="text-sm text-gray-600">
                        {employeeInfo.created_by_display || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Thống kê hoạt động */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                    <i className="fas fa-chart-line text-indigo-500"></i>
                    Thống kê
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between py-2 px-3 bg-indigo-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Tổng số thẻ quản lý</span>
                      <span className="text-lg font-bold text-indigo-600">{employeeInfo.stats?.total_cards || 0}</span>
                    </div>
                    
                    <div className="flex items-center justify-between py-2 px-3 bg-green-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Facebook accounts</span>
                      <span className="text-lg font-bold text-green-600">{employeeInfo.stats?.facebook_accounts || 0}</span>
                    </div>
                    
                    <div className="flex items-center justify-between py-2 px-3 bg-orange-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Khách hàng quản lý</span>
                      <span className="text-lg font-bold text-orange-600">{employeeInfo.stats?.customers || 0}</span>
                    </div>
                    
                    <div className="flex items-center justify-between py-2 px-3 bg-purple-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Hoạt động trong tháng</span>
                      <span className="text-lg font-bold text-purple-600">{employeeInfo.stats?.monthly_activities || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
              <p className="text-gray-500">Đang tải thông tin nhân viên...</p>
            </div>
          )}

          <DialogFooter className="border-t border-gray-200 pt-4 flex gap-3 justify-end">
            {/* Logic phân quyền cho các button hành động */}
            {currentUser && employeeInfo && (
              <>
                {/* Giám đốc có full quyền với nhân viên trong team */}
                {(currentUser.user_type === 'admin' || 
                  (currentUser.user_type === 'regular_user' && 
                   currentUser.cap_bac === 'giám đốc' && 
                   (employeeInfo.created_by === currentUser.user_id || employeeInfo.id === currentUser.user_id))) && (
                  <>
                    <button
                      onClick={() => {
                        setSelectedUserForPermissions(employeeInfo);
                        setShowPermissionModal(true);
                        setShowEmployeeInfoModal(false);
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                    >
                      <i className="fas fa-puzzle-piece mr-2"></i>
                      Quyền Extension
                    </button>
                    
                    <button
                      onClick={() => {
                        setSelectedUserForPermissions(employeeInfo);
                        setShowMenuPermissionModal(true);
                        setShowEmployeeInfoModal(false);
                      }}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                    >
                      <i className="fas fa-bars mr-2"></i>
                      Quyền Menu
                    </button>
                    
                    <button
                      onClick={() => handleToggleUserStatus(employeeInfo.id, employeeInfo.status, employeeInfo.ho_ten)}
                      className={`px-4 py-2 rounded-lg transition-colors font-medium ${
                        employeeInfo.status === 'suspended' 
                          ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                          : 'bg-orange-600 hover:bg-orange-700 text-white'
                      }`}
                    >
                      <i className={`fas ${employeeInfo.status === 'suspended' ? 'fa-play' : 'fa-pause'} mr-2`}></i>
                      {employeeInfo.status === 'suspended' ? 'Kích hoạt' : 'Tạm ngưng'}
                    </button>
                    
                    <button
                      onClick={() => handleDeleteUser(employeeInfo.id, employeeInfo.ho_ten)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                    >
                      <i className="fas fa-trash mr-2"></i>
                      Xóa
                    </button>
                  </>
                )}
                
                {/* Tất cả user (kể cả nhân viên) có thể bật/tắt 2FA của chính mình */}
                {employeeInfo.id === currentUser.user_id && (
                  <button
                    onClick={() => {
                      setTwoFAUser(employeeInfo);
                      setShow2FAModal(true);
                      setShowEmployeeInfoModal(false);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    <i className="fas fa-shield-alt mr-2"></i>
                    Cài đặt 2FA
                  </button>
                )}
                
                {/* Giám đốc có thể quản lý 2FA của nhân viên */}
                {(currentUser.user_type === 'admin' || 
                  (currentUser.user_type === 'regular_user' && 
                   currentUser.cap_bac === 'giám đốc' && 
                   employeeInfo.created_by === currentUser.user_id &&
                   employeeInfo.id !== currentUser.user_id)) && (
                  <button
                    onClick={() => {
                      setTwoFAUser(employeeInfo);
                      setShow2FAModal(true);
                      setShowEmployeeInfoModal(false);
                    }}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                  >
                    <i className="fas fa-shield-alt mr-2"></i>
                    Quản lý 2FA
                  </button>
                )}
              </>
            )}
            
            <button
              onClick={handleCloseEmployeeInfo}
              className="px-6 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              <i className="fas fa-times mr-2"></i>
              Đóng
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Modal */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <i className="fas fa-exclamation-triangle text-yellow-500"></i>
              Xác nhận hành động
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-700">
              {confirmAction?.message}
            </p>
          </div>
          <DialogFooter className="flex gap-2">
            <button
              onClick={() => setShowConfirmModal(false)}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              onClick={handleConfirmAction}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Xác nhận
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Add User Modal Component
const AddUserModal = ({ user, onClose, onUserSaved }) => {
  const [formData, setFormData] = useState({
    ho_ten: '',
    username: '',
    email: '',
    sdt: '',
    password: '123456789',
    cap_bac: 'nhân viên vận hành'
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Generate unique username helper
  const generateUniqueUsername = () => {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substr(2, 6);
    return `user_${timestamp}_${randomSuffix}`;
  };

  useEffect(() => {
    if (user) {
      setFormData({
        ho_ten: user.ho_ten || '',
        username: user.username || '',
        email: user.email || '',
        sdt: user.sdt || '',
        password: user.password || '123456789',
        cap_bac: user.cap_bac || 'nhân viên vận hành'
      });
    } else {
      // Generate username for new user
      setFormData(prev => ({
        ...prev,
        username: generateUniqueUsername()
      }));
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.ho_ten.trim() || !formData.email.trim() || !formData.username.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập đầy đủ họ tên, email và tên đăng nhập",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      if (user) {
        // Update existing user
        await api.put(`/users/${user.id}`, formData);
        toast({
          title: "Thành công",
          description: "Cập nhật nhân viên thành công"
        });
      } else {
        // Create new user
        await api.post('/users', formData);
        toast({
          title: "Thành công",
          description: "Thêm nhân viên thành công"
        });
      }
      onUserSaved();
    } catch (error) {
      console.error('Error saving user:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Có lỗi xảy ra khi lưu nhân viên",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-transparent flex items-center justify-center z-50 p-4 overflow-y-auto"
         onClick={(e) => {
           if (e.target === e.currentTarget) {
             onClose();
           }
         }}>
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-lg border border-gray-200"
           ref={(el) => {
             if (el) {
               setTimeout(() => {
                 el.scrollIntoView({ behavior: 'smooth', block: 'center' });
               }, 100);
             }
           }}>
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800">
              {user ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
          <p className="text-gray-600 text-sm mt-2">
            {user ? 'Cập nhật thông tin nhân viên.' : 'Tạo tài khoản nhân viên mới trong hệ thống.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Họ tên *
              </label>
              <input
                type="text"
                name="ho_ten"
                value={formData.ho_ten}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nguyễn Văn A"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên đăng nhập *
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="user123"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="user@example.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số điện thoại
              </label>
              <input
                type="tel"
                name="sdt"
                value={formData.sdt}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0123-456-789"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cấp bậc
              </label>
              <select
                name="cap_bac"
                value={formData.cap_bac}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="nhân viên vận hành">Nhân viên vận hành</option>
                <option value="nhân viên kế toán">Nhân viên kế toán</option>
                <option value="quản lý vận hành">Quản lý vận hành</option>
                <option value="quản lý kế toán">Quản lý kế toán</option>
                <option value="tổng quản lý">Tổng quản lý</option>
                <option value="giám đốc">Giám đốc</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mật khẩu
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="••••••••"
              />
              <p className="text-xs text-gray-500 mt-1">Mặc định: 123456789</p>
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
                user ? 'Cập nhật nhân viên' : 'Thêm nhân viên'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserManagement;