import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import AutoScrollModal from './AutoScrollModal';

const MenuPermissionModal = ({ isOpen, onClose, user, onUpdateSuccess }) => {
  const [menuPermissions, setMenuPermissions] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  // Danh sách các menu items trong hệ thống (khớp với Dashboard)
  const mainMenuItems = [
    { id: 'total_management', name: 'Tổng quản', icon: 'fas fa-chart-pie', group: 'main' },
    { id: 'users', name: 'Quản lý nhân viên', icon: 'fas fa-users', group: 'main' },
    { id: 'advertising_accounts', name: 'Tài khoản quảng cáo', icon: 'fas fa-bullhorn', group: 'main' },
    { id: 'expense_tracking', name: 'Theo dõi chi phí', icon: 'fas fa-chart-line', group: 'main' },
    { id: 'financial_reports', name: 'Báo cáo tài chính', icon: 'fas fa-file-invoice-dollar', group: 'main' },
    { id: 'cards', name: 'Quản lý Thẻ', icon: 'fas fa-credit-card', group: 'main' },
    { id: 'facebook', name: 'Quản lý Facebook', icon: 'fab fa-facebook', group: 'main' },
    { id: 'time_attendance', name: 'Chấm công', icon: 'fas fa-clock', group: 'main' },
    { id: 'customers', name: 'Quản lý khách hàng', icon: 'fas fa-user-tie', group: 'main' },
    { id: 'threshold_management', name: 'Quản lý ngưỡng', icon: 'fas fa-chart-bar', group: 'main' },
    { id: 'payment_management', name: 'Quản lý thanh toán', icon: 'fas fa-money-check-alt', group: 'main' },
    { id: 'bank_transactions', name: 'Tra cứu LSGD Bank', icon: 'fas fa-university', group: 'main' },
    { id: 'activity_history', name: 'Lịch sử hoạt động', icon: 'fas fa-history', group: 'main' },
    { id: 'system_settings', name: 'Cài đặt hệ thống', icon: 'fas fa-cog', group: 'main' },
  ];

  const adminMenuItems = [
    { id: 'api_keys', name: 'Quản lý API Keys', icon: 'fas fa-key', group: 'tools' },
    { id: 'extension_download', name: 'Extension Download', icon: 'fas fa-download', group: 'tools' },
    { id: 'email_templates', name: 'Email Template', icon: 'fas fa-envelope-open-text', group: 'tools' },
    { id: 'telegram_templates', name: 'Telegram Template', icon: 'fab fa-telegram', group: 'tools' },
    { id: 'notifications', name: 'Thông báo', icon: 'fas fa-bell', group: 'tools' },
    { id: 'email_campaigns', name: 'Email Campaigns', icon: 'fas fa-paper-plane', group: 'tools' },
    { id: 'email_management', name: 'Email Management', icon: 'fas fa-envelope-square', group: 'tools' },
    { id: 'ai_chat_assistant', name: 'AI Chat Assistant', icon: 'fas fa-robot', group: 'tools' },
  ];

  // Combine all menu items
  const menuItems = [...mainMenuItems, ...adminMenuItems];

  // Các loại quyền
  const permissionTypes = [
    { value: 'full', label: 'Toàn quyền', color: 'bg-green-100 text-green-800 border-green-300' },
    { value: 'read', label: 'Chỉ xem', color: 'bg-blue-100 text-blue-800 border-blue-300' },
    { value: 'denied', label: 'Cấm vào', color: 'bg-red-100 text-red-800 border-red-300' }
  ];

  useEffect(() => {
    if (isOpen && user) {
      loadCurrentUser();
      loadUserMenuPermissions();
    }
  }, [isOpen, user]);

  const loadCurrentUser = async () => {
    try {
      const response = await api.get('/me');
      setCurrentUser(response.data);
    } catch (error) {
      console.error('Error loading current user:', error);
      // Fallback: check token to determine if admin
      const token = localStorage.getItem('adminToken');
      setCurrentUser({ 
        user_type: token === 'admin_token_123' ? 'admin' : 'user',
        username: token === 'admin_token_123' ? 'admin' : 'user'
      });
    }
  };

  const loadUserMenuPermissions = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const response = await api.get(`/users/${user.id}/menu-permissions`);
      const userPermissions = response.data.menu_permissions || {};
      
      // Initialize permissions with default values
      const defaultPermissions = {};
      menuItems.forEach(item => {
        defaultPermissions[item.id] = userPermissions[item.id] || 'denied'; // Default to denied, will be set based on role
      });
      
      setMenuPermissions(defaultPermissions);
    } catch (error) {
      console.error('Error loading menu permissions:', error);
      // Initialize với default nếu lỗi
      const defaultPermissions = {};
      menuItems.forEach(item => {
        defaultPermissions[item.id] = 'denied';
      });
      setMenuPermissions(defaultPermissions);
    } finally {
      setLoading(false);
    }
  };

  const canEditMenuPermissions = () => {
    const isAdmin = currentUser?.user_type === 'admin';
    const isDirector = currentUser?.user_type === 'regular_user' && currentUser?.cap_bac === 'giám đốc';
    const hasFullUsersPermission = currentUser?.user_type === 'regular_user' && 
                                   currentUser?.menu_permissions?.users === 'full';
    
    if (!isAdmin && !isDirector && !hasFullUsersPermission) {
      return false;
    }
    
    // Nhân viên có full quyền không thể sửa quyền menu cho chính mình
    if (hasFullUsersPermission && !isAdmin && !isDirector) {
      if (user?.id === currentUser?.user_id) {
        return false;
      }
    }
    
    return true;
  };

  const handlePermissionChange = (menuId, permission) => {
    // Kiểm tra quyền: Admin, Giám đốc, hoặc Nhân viên có full quyền users mới được chỉnh sửa
    const isAdmin = currentUser?.user_type === 'admin';
    const isDirector = currentUser?.user_type === 'regular_user' && currentUser?.cap_bac === 'giám đốc';
    const hasFullUsersPermission = currentUser?.user_type === 'regular_user' && 
                                   currentUser?.menu_permissions?.users === 'full';
    
    if (!isAdmin && !isDirector && !hasFullUsersPermission) {
      setError('Bạn không có quyền chỉnh sửa quyền này. Chỉ Admin, Giám đốc hoặc nhân viên có toàn quyền mới có thể chỉnh sửa.');
      setTimeout(() => setError(''), 3000);
      return;
    }
    
    // Nhân viên có full quyền không thể sửa quyền menu cho chính mình
    if (hasFullUsersPermission && !isAdmin && !isDirector) {
      if (user.id === currentUser?.user_id) {
        setError('Bạn không thể thay đổi quyền menu cho chính mình.');
        setTimeout(() => setError(''), 3000);
        return;
      }
    }
    
    setMenuPermissions(prev => ({
      ...prev,
      [menuId]: permission
    }));
  };

  const handleSave = async () => {
    if (!user?.id) return;
    
    // Kiểm tra quyền: Admin, Giám đốc, hoặc Nhân viên có full quyền users mới được lưu
    const isAdmin = currentUser?.user_type === 'admin';
    const isDirector = currentUser?.user_type === 'regular_user' && currentUser?.cap_bac === 'giám đốc';
    const hasFullUsersPermission = currentUser?.user_type === 'regular_user' && 
                                   currentUser?.menu_permissions?.users === 'full';
    
    if (!isAdmin && !isDirector && !hasFullUsersPermission) {
      setError('Bạn không có quyền thao tác chức năng này. Chỉ Administrator, Giám đốc hoặc nhân viên có toàn quyền mới có thể chỉnh sửa quyền.');
      return;
    }
    
    // Nhân viên có full quyền không thể sửa quyền menu cho chính mình
    if (hasFullUsersPermission && !isAdmin && !isDirector) {
      if (user.id === currentUser?.user_id) {
        setError('Bạn không thể thay đổi quyền menu cho chính mình.');
        return;
      }
    }
    
    setLoading(true);
    setError('');
    
    try {
      await api.put(`/users/${user.id}/menu-permissions`, {
        menu_permissions: menuPermissions
      });

      onUpdateSuccess && onUpdateSuccess();
      onClose();
    } catch (err) {
      const errorMessage = err.response?.data?.detail || 'Có lỗi xảy ra khi cập nhật quyền';
      setError(errorMessage);
      console.error('Error updating menu permissions:', err);
    } finally {
      setLoading(false);
    }
  };

  const getPermissionColor = (permission) => {
    const permType = permissionTypes.find(p => p.value === permission);
    return permType ? permType.color : 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getPermissionLabel = (permission) => {
    const permType = permissionTypes.find(p => p.value === permission);
    return permType ? permType.label : permission;
  };

  if (!isOpen) return null;

  return (
    <AutoScrollModal onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal medium-modal permission-modal">
        <div className="modal-header">
          <h2 className="modal-title">
            <i className="fas fa-cogs" style={{ marginRight: '6px', color: '#4fc3f7' }}></i>
            Quyền Menu - {user?.ho_ten}
          </h2>
          <button className="close-btn" onClick={onClose} disabled={loading}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        {error && (
          <div style={{ 
            padding: '0 12px', 
            marginTop: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '4px',
            color: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.8rem',
            padding: '6px 8px'
          }}>
            <i className="fas fa-exclamation-circle"></i>
            <span>{error}</span>
          </div>
        )}

        <div className="modal-form">
          <div style={{ marginBottom: '12px', padding: '8px', backgroundColor: '#f8fafc', borderRadius: '6px' }}>
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#666' }}>
              <strong>Email:</strong> {user?.email} • <strong>Cấp bậc:</strong> {user?.cap_bac}
            </p>
            {!canEditMenuPermissions() && (
              <div style={{
                marginTop: '6px', 
                padding: '6px', 
                backgroundColor: '#fef3c7', 
                border: '1px solid #f59e0b',
                borderRadius: '4px',
                color: '#92400e',
                fontSize: '0.7rem',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <i className="fas fa-exclamation-triangle"></i>
                <span><strong>Chỉ xem:</strong> Chỉ Admin, Giám đốc hoặc nhân viên có toàn quyền mới chỉnh sửa được (và không thể sửa cho chính mình)</span>
              </div>
            )}
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <i className="fas fa-spinner fa-spin" style={{ fontSize: '1.5rem', color: '#4fc3f7' }}></i>
              <p style={{ marginTop: '8px', color: '#666', fontSize: '0.8rem' }}>Đang tải quyền...</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Main Menu Items */}
              <div>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  marginBottom: '8px',
                  color: '#374151',
                  fontSize: '0.85rem',
                  fontWeight: '600'
                }}>
                  <div style={{
                    flex: 1,
                    height: '1px',
                    background: '#d1d5db',
                    marginRight: '8px'
                  }}></div>
                  <span><i className="fas fa-home mr-1"></i>MENU CHÍNH</span>
                  <div style={{
                    flex: 1,
                    height: '1px',
                    background: '#d1d5db',
                    marginLeft: '8px'
                  }}></div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {mainMenuItems.map(item => (
                    <div key={item.id} style={{ 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '6px', 
                      padding: '8px', 
                      backgroundColor: '#f9fafb' 
                    }}>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        marginBottom: '6px' 
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <i className={`${item.icon}`} style={{ color: '#4fc3f7', marginRight: '8px', fontSize: '0.9rem' }}></i>
                          <span style={{ fontWeight: '500', color: '#374151', fontSize: '0.8rem' }}>{item.name}</span>
                        </div>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '8px',
                          fontSize: '0.7rem',
                          fontWeight: '500',
                          border: '1px solid',
                          backgroundColor: getPermissionColor(menuPermissions[item.id]).includes('green') ? '#f0fdf4' : 
                                         getPermissionColor(menuPermissions[item.id]).includes('blue') ? '#eff6ff' : '#fef2f2',
                          color: getPermissionColor(menuPermissions[item.id]).includes('green') ? '#166534' : 
                                 getPermissionColor(menuPermissions[item.id]).includes('blue') ? '#1e40af' : '#dc2626',
                          borderColor: getPermissionColor(menuPermissions[item.id]).includes('green') ? '#bbf7d0' : 
                                       getPermissionColor(menuPermissions[item.id]).includes('blue') ? '#bfdbfe' : '#fecaca'
                        }}>
                          {getPermissionLabel(menuPermissions[item.id])}
                        </span>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {permissionTypes.map(permType => (
                          <button
                            key={permType.value}
                            onClick={() => handlePermissionChange(item.id, permType.value)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '4px',
                              fontSize: '0.7rem',
                              fontWeight: '500',
                              border: '1px solid',
                              cursor: canEditMenuPermissions() ? 'pointer' : 'not-allowed',
                              opacity: canEditMenuPermissions() ? 1 : 0.6,
                              transition: 'all 0.15s ease',
                              backgroundColor: menuPermissions[item.id] === permType.value ? 
                                (permType.value === 'full' ? '#f0fdf4' : 
                                 permType.value === 'read' ? '#eff6ff' : '#fef2f2') : '#ffffff',
                              color: menuPermissions[item.id] === permType.value ? 
                                (permType.value === 'full' ? '#166534' : 
                                 permType.value === 'read' ? '#1e40af' : '#dc2626') : '#6b7280',
                              borderColor: menuPermissions[item.id] === permType.value ? 
                                (permType.value === 'full' ? '#bbf7d0' : 
                                 permType.value === 'read' ? '#bfdbfe' : '#fecaca') : '#d1d5db'
                            }}
                            disabled={loading || !canEditMenuPermissions()}
                          >
                            {permType.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin/Tools Menu Items */}
              <div>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  marginBottom: '8px',
                  color: '#374151',
                  fontSize: '0.85rem',
                  fontWeight: '600'
                }}>
                  <div style={{
                    flex: 1,
                    height: '1px',
                    background: '#d1d5db',
                    marginRight: '8px'
                  }}></div>
                  <span><i className="fas fa-tools mr-1"></i>TOOLS</span>
                  <div style={{
                    flex: 1,
                    height: '1px',
                    background: '#d1d5db',
                    marginLeft: '8px'
                  }}></div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {adminMenuItems.map(item => (
                    <div key={item.id} style={{ 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '6px', 
                      padding: '8px', 
                      backgroundColor: '#f9fafb' 
                    }}>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        marginBottom: '6px' 
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <i className={`${item.icon}`} style={{ color: '#f59e0b', marginRight: '8px', fontSize: '0.9rem' }}></i>
                          <span style={{ fontWeight: '500', color: '#374151', fontSize: '0.8rem' }}>{item.name}</span>
                        </div>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '8px',
                          fontSize: '0.7rem',
                          fontWeight: '500',
                          border: '1px solid',
                          backgroundColor: getPermissionColor(menuPermissions[item.id]).includes('green') ? '#f0fdf4' : 
                                         getPermissionColor(menuPermissions[item.id]).includes('blue') ? '#eff6ff' : '#fef2f2',
                          color: getPermissionColor(menuPermissions[item.id]).includes('green') ? '#166534' : 
                                 getPermissionColor(menuPermissions[item.id]).includes('blue') ? '#1e40af' : '#dc2626',
                          borderColor: getPermissionColor(menuPermissions[item.id]).includes('green') ? '#bbf7d0' : 
                                       getPermissionColor(menuPermissions[item.id]).includes('blue') ? '#bfdbfe' : '#fecaca'
                        }}>
                          {getPermissionLabel(menuPermissions[item.id])}
                        </span>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {permissionTypes.map(permType => (
                          <button
                            key={permType.value}
                            onClick={() => handlePermissionChange(item.id, permType.value)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '4px',
                              fontSize: '0.7rem',
                              fontWeight: '500',
                              border: '1px solid',
                              cursor: canEditMenuPermissions() ? 'pointer' : 'not-allowed',
                              opacity: canEditMenuPermissions() ? 1 : 0.6,
                              transition: 'all 0.15s ease',
                              backgroundColor: menuPermissions[item.id] === permType.value ? 
                                (permType.value === 'full' ? '#f0fdf4' : 
                                 permType.value === 'read' ? '#eff6ff' : '#fef2f2') : '#ffffff',
                              color: menuPermissions[item.id] === permType.value ? 
                                (permType.value === 'full' ? '#166534' : 
                                 permType.value === 'read' ? '#1e40af' : '#dc2626') : '#6b7280',
                              borderColor: menuPermissions[item.id] === permType.value ? 
                                (permType.value === 'full' ? '#bbf7d0' : 
                                 permType.value === 'read' ? '#bfdbfe' : '#fecaca') : '#d1d5db'
                            }}
                            disabled={loading || !canEditMenuPermissions()}
                          >
                            {permType.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button
            className="btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            <i className="fas fa-times" style={{ marginRight: '8px' }}></i>
            Hủy
          </button>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={loading || !((currentUser?.user_type === 'admin') || (currentUser?.user_type === 'regular_user' && currentUser?.cap_bac === 'giám đốc'))}
            style={{
              opacity: !((currentUser?.user_type === 'admin') || (currentUser?.user_type === 'regular_user' && currentUser?.cap_bac === 'giám đốc')) ? 0.6 : 1,
              cursor: !((currentUser?.user_type === 'admin') || (currentUser?.user_type === 'regular_user' && currentUser?.cap_bac === 'giám đốc')) ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }}></i>
                Đang lưu...
              </>
            ) : (
              <>
                <i className="fas fa-save" style={{ marginRight: '8px' }}></i>
                Lưu quyền
              </>
            )}
          </button>
        </div>
      </div>
    </AutoScrollModal>
  );
};

export default MenuPermissionModal;