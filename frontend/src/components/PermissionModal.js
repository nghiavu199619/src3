import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import AutoScrollModal from './AutoScrollModal';
import TwoFAVerificationModal from './TwoFAVerificationModal';

const PermissionModal = ({ isOpen, onClose, user, onUpdateSuccess, currentUser = null }) => {
  const [permissions, setPermissions] = useState({
    statistics: false,
    add_cards: false,
    login_fb: false,
    tools: false,
    get_token: false,
    get_cookie: false,
    url_to_uid: false,
    ads_info: false,
    two_fa_coder: false,
    calculator: false
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showTwoFAModal, setShowTwoFAModal] = useState(false);
  const [pendingPermissions, setPendingPermissions] = useState(null);
  const { toast } = useToast();

  // Định nghĩa các quyền và mô tả
  const permissionConfig = {
    statistics: { label: 'Tab Thống kê', description: 'Xem báo cáo và thống kê hệ thống', icon: 'fas fa-chart-bar', color: '#4fc3f7' },
    add_cards: { label: 'Tab Add thẻ', description: 'Thêm và quản lý thẻ ngân hàng', icon: 'fas fa-credit-card', color: '#66bb6a' },
    login_fb: { label: 'Tab Login FB', description: 'Đăng nhập và quản lý Facebook', icon: 'fab fa-facebook', color: '#42a5f5' },
    tools: { label: 'Tab Công Cụ', description: 'Truy cập các công cụ hỗ trợ', icon: 'fas fa-tools', color: '#ff7043' },
    get_token: { label: 'Tools GET Token', description: 'Lấy token Facebook', icon: 'fas fa-key', color: '#ab47bc' },
    get_cookie: { label: 'Tools GET Cookie', description: 'Lấy cookie Facebook', icon: 'fas fa-cookie-bite', color: '#ffa726' },
    url_to_uid: { label: 'Tools URL to UID', description: 'Chuyển đổi URL thành UID', icon: 'fas fa-link', color: '#26c6da' },
    ads_info: { label: 'Tools ADS Info', description: 'Xem thông tin quảng cáo', icon: 'fas fa-ad', color: '#ef5350' },
    two_fa_coder: { label: 'Tools 2FA Coder', description: 'Tạo mã xác thực 2FA', icon: 'fas fa-shield-alt', color: '#5c6bc0' },
    calculator: { label: 'Tools Máy tính', description: 'Sử dụng máy tính', icon: 'fas fa-calculator', color: '#78909c' }
  };

  useEffect(() => {
    if (isOpen && user) {
      fetchUserPermissions();
    }
  }, [isOpen, user]);

  const fetchUserPermissions = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const response = await api.get(`/users/${user.id}/permissions`);
      setPermissions(response.data);
    } catch (error) {
      console.error('Error fetching user permissions:', error);
      // Nếu có lỗi, set permissions mặc định
      setPermissions({
        statistics: false,
        add_cards: false,
        login_fb: false,
        tools: false,
        get_token: false,
        get_cookie: false,
        url_to_uid: false,
        ads_info: false,
        two_fa_coder: false,
        calculator: false
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionChange = (permissionKey) => {
    setPermissions(prev => ({
      ...prev,
      [permissionKey]: !prev[permissionKey]
    }));
  };

  // Check if current user needs 2FA verification before saving permissions
  const needsTwoFactorAuth = () => {
    if (!currentUser) return false;
    
    // Admin không cần 2FA
    if (currentUser.user_type === 'admin') return false;
    
    // Tất cả các cấp khác đều cần 2FA (áp dụng cho tất cả trừ admin)
    return true;
  };

  const checkCurrentUser2FAStatus = async () => {
    try {
      const response = await api.get('/me');
      const userData = response.data;
      
      if (!userData.two_fa_enabled) {
        toast({
          title: "Yêu cầu bảo mật",
          description: "Bạn cần cài đặt 2FA trước khi có thể thay đổi quyền của nhân viên khác",
          variant: "destructive",
        });
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error checking 2FA status:', error);
      toast({
        title: "Lỗi",
        description: "Không thể kiểm tra trạng thái 2FA. Vui lòng thử lại.",
        variant: "destructive",
      });
      return false;
    }
  };

  const handleSave = async () => {
    if (!user?.id) return;
    
    // Kiểm tra xem có cần 2FA không
    if (needsTwoFactorAuth()) {
      // Kiểm tra xem current user đã cài đặt 2FA chưa
      const has2FA = await checkCurrentUser2FAStatus();
      if (!has2FA) {
        return; // Dừng lại nếu chưa có 2FA
      }
      
      // Lưu permissions để xử lý sau khi 2FA
      setPendingPermissions(permissions);
      setShowTwoFAModal(true);
      return;
    }
    
    // Nếu không cần 2FA (admin) thì lưu trực tiếp
    await savePermissions(permissions);
  };

  const savePermissions = async (permissionsToSave) => {
    setSaving(true);
    try {
      await api.put(`/users/${user.id}/permissions`, { permissions: permissionsToSave });
      
      toast({
        title: "Thành công",
        description: "Đã cập nhật quyền thành công",
      });
      
      onUpdateSuccess && onUpdateSuccess();
      onClose();
    } catch (error) {
      console.error('Error updating permissions:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Có lỗi xảy ra khi cập nhật quyền",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTwoFASuccess = async (verifiedCode) => {
    console.log('2FA verified for permission update:', verifiedCode);
    
    // Sau khi xác thực 2FA thành công, lưu permissions
    if (pendingPermissions) {
      await savePermissions(pendingPermissions);
      setPendingPermissions(null);
    }
    
    setShowTwoFAModal(false);
  };

  const handleTwoFAClose = () => {
    setShowTwoFAModal(false);
    setPendingPermissions(null);
  };

  const handleSelectAll = () => {
    const allTrue = Object.keys(permissions).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setPermissions(allTrue);
  };

  const handleDeselectAll = () => {
    const allFalse = Object.keys(permissions).reduce((acc, key) => {
      acc[key] = false;
      return acc;
    }, {});
    setPermissions(allFalse);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <AutoScrollModal onClick={handleOverlayClick}>
        <div className="modal medium-modal permission-modal">
          <div className="modal-header">
            <h2 className="modal-title">
              <i className="fas fa-user-shield" style={{ marginRight: '6px' }}></i>
              Quyền Extension
              {needsTwoFactorAuth() && (
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded ml-2">
                  <i className="fas fa-shield-alt mr-1"></i>
                  Yêu cầu 2FA
                </span>
              )}
            </h2>
            <button className="close-btn" onClick={onClose}>
              <i className="fas fa-times"></i>
            </button>
          </div>

          <div className="user-info" style={{ flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '10px 12px', borderBottom: '1px solid #e9ecef' }}>
              <div 
                style={{ 
                  width: '28px', 
                  height: '28px', 
                  borderRadius: '50%', 
                  background: 'linear-gradient(135deg, #4fc3f7, #29b6f6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.8rem',
                  marginRight: '10px'
                }}
              >
                {user?.ho_ten?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: '600', fontSize: '0.9rem', color: '#202124' }}>
                  {user?.ho_ten}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#666' }}>
                  {user?.email} • {user?.cap_bac}
                </div>
              </div>
              <div style={{ marginLeft: 'auto', fontSize: '0.75rem', color: '#666' }}>
                {Object.values(permissions).filter(Boolean).length}/{Object.keys(permissions).length}
              </div>
            </div>
          </div>

          {needsTwoFactorAuth() && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mx-3 mt-3">
              <div className="flex items-start gap-2">
                <i className="fas fa-shield-alt text-yellow-600 mt-0.5"></i>
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">Bảo mật cao:</p>
                  <p className="text-xs">Thay đổi quyền yêu cầu xác thực 2FA để đảm bảo an toàn.</p>
                </div>
              </div>
            </div>
          )}

          <div className="modal-form">
            {/* Controls */}
            <div style={{ 
              padding: '8px 0', 
              borderBottom: '1px solid #f0f0f0',
              display: 'flex',
              gap: '6px',
              alignItems: 'center'
            }}>
              <button
                type="button"
                onClick={handleSelectAll}
                className="btn-secondary"
                style={{ fontSize: '0.75rem', padding: '4px 8px', height: '24px' }}
              >
                <i className="fas fa-check-double" style={{ marginRight: '4px' }}></i>
                Tất cả
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="btn-secondary"
                style={{ fontSize: '0.75rem', padding: '4px 8px', height: '24px' }}
              >
                <i className="fas fa-times-circle" style={{ marginRight: '4px' }}></i>
                Bỏ chọn
              </button>
            </div>

            {/* Permissions Grid - Scrollable Area */}
            <div style={{ paddingTop: '10px' }}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <i className="fas fa-spinner fa-spin" style={{ fontSize: '1.5rem', color: '#4fc3f7' }}></i>
                  <p style={{ marginTop: '8px', color: '#666', fontSize: '0.8rem' }}>Đang tải quyền...</p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '8px',
                  minHeight: '150px'
                }}>
                  {Object.entries(permissionConfig).map(([key, config]) => (
                    <div
                      key={key}
                      className="permission-card"
                      onClick={() => handlePermissionChange(key)}
                      style={{
                        border: `1px solid ${permissions[key] ? config.color : '#e0e0e0'}`,
                        borderRadius: '6px',
                        padding: '8px',
                        backgroundColor: permissions[key] ? `${config.color}08` : 'white',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        minHeight: '60px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            backgroundColor: config.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: '8px'
                          }}
                        >
                          <i className={config.icon} style={{ color: 'white', fontSize: '0.7rem' }}></i>
                        </div>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ 
                            margin: 0, 
                            fontSize: '0.75rem', 
                            fontWeight: 600,
                            color: permissions[key] ? config.color : '#333'
                          }}>
                            {config.label}
                          </h4>
                        </div>
                        <div style={{
                          width: '16px',
                          height: '16px',
                          borderRadius: '50%',
                          border: `1px solid ${permissions[key] ? config.color : '#ccc'}`,
                          backgroundColor: permissions[key] ? config.color : 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {permissions[key] && (
                            <i className="fas fa-check" style={{ color: 'white', fontSize: '0.6rem' }}></i>
                          )}
                        </div>
                      </div>
                      <p style={{ 
                        margin: 0, 
                        fontSize: '0.65rem', 
                        color: '#666',
                        lineHeight: '1.2'
                      }}>
                        {config.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={onClose}
              disabled={saving}
            >
              <i className="fas fa-times" style={{ marginRight: '8px' }}></i>
              Hủy
            </button>
            <button 
              type="button"
              className="btn-primary"
              onClick={handleSave}
              disabled={saving || loading}
            >
              {saving ? (
                <>
                  <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }}></i>
                  Đang lưu...
                </>
              ) : (
                <>
                  <i className="fas fa-save" style={{ marginRight: '8px' }}></i>
                  {needsTwoFactorAuth() ? 'Xác thực & Lưu' : 'Lưu quyền'}
                </>
              )}
            </button>
          </div>
        </div>
      </AutoScrollModal>

      {/* 2FA Verification Modal */}
      <TwoFAVerificationModal
        isOpen={showTwoFAModal}
        onClose={handleTwoFAClose}
        onVerifySuccess={handleTwoFASuccess}
        userData={currentUser}
        fieldType="Permission"
        fieldValue=""
      />
    </>
  );
};

export default PermissionModal;