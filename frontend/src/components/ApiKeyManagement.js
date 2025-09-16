import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from './ui/dialog';

const ApiKeyManagement = ({ readOnly = false }) => {
  const [apiKeys, setApiKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordAction, setPasswordAction] = useState(null);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchApiKeys();
  }, []);

  const fetchApiKeys = async () => {
    try {
      const response = await api.get('/api-keys');
      setApiKeys(response.data);
    } catch (error) {
      console.error('Error fetching API keys:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách API keys",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const showPasswordDialog = (action) => {
    setPasswordAction(action);
    setPassword('');
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = async () => {
    if (!password) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập mật khẩu",
        variant: "destructive",
      });
      return;
    }

    setPasswordLoading(true);

    try {
      if (passwordAction === 'show') {
        // Sử dụng endpoint mới để lấy full API key
        const response = await api.post(`/get-full-api-key/${apiKeys[0].id}`, {
          password: password
        });

        if (response.data.success) {
          // Cập nhật API key với full key từ server
          const updatedApiKeys = [...apiKeys];
          updatedApiKeys[0] = {
            ...updatedApiKeys[0],
            key: response.data.api_key.key // Full API key từ server
          };
          setApiKeys(updatedApiKeys);
          setShowApiKey(true);
          
          toast({
            title: "Thành công",
            description: "Đã xác thực thành công! API key hiển thị đầy đủ.",
          });
        } else {
          toast({
            title: "Lỗi xác thực",
            description: response.data.message || "Mật khẩu không đúng!",
            variant: "destructive",
          });
        }
      } else if (passwordAction === 'generate') {
        await executeGenerateNewApiKey();
      }

      setShowPasswordModal(false);
      setPassword('');
    } catch (error) {
      console.error('Password verification error:', error);
      toast({
        title: "Lỗi xác thực",
        description: error.response?.data?.detail || "Không thể xác thực mật khẩu",
        variant: "destructive",
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleToggleApiKey = () => {
    if (!showApiKey) {
      // Cần xác thực để hiện API key
      showPasswordDialog('show');
    } else {
      // Ẩn API key và reset lại về masked version
      setShowApiKey(false);
      fetchApiKeys(); // Reload để lấy lại masked version từ server
    }
  };

  const executeGenerateNewApiKey = async () => {
    try {
      const newKey = 'kag_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15) + '_' + Date.now();
      
      await api.put(`/api-keys/${apiKeys[0].id}`, {
        name: apiKeys[0].name,
        key: newKey,
        description: 'API key toàn quyền cho hệ thống KAG Financial'
      });
      
      toast({
        title: "Thành công",
        description: "Đã tạo API key mới thành công!",
      });
      setShowApiKey(false); // Ẩn key mới sau khi tạo
      fetchApiKeys();
    } catch (error) {
      console.error('Error updating API key:', error);
      toast({
        title: "Lỗi",
        description: "Lỗi khi tạo API key mới",
        variant: "destructive",
      });
    }
  };

  const generateNewApiKey = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmGenerate = () => {
    setShowConfirmModal(false);
    showPasswordDialog('generate');
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Thành công",
        description: "Đã copy API key vào clipboard",
      });
    }).catch(() => {
      toast({
        title: "Lỗi",
        description: "Không thể copy",
        variant: "destructive",
      });
    });
  };

  const maskApiKey = (key) => {
    // Backend đã mask hoàn toàn rồi, chỉ cần return key từ server
    return key;
  };

  if (loading) {
    return (
      <div className="table-management">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#4fc3f7' }}></i>
          <p style={{ marginTop: '1rem', color: '#666' }}>Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-management">
      {/* ReadOnly Notice */}
      {readOnly && (
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3"><p class="text-blue-800 text-sm flex items-center gap-2"><i class="fas fa-eye"></i><strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.</p></div>
      )}

      {/* API Key Documentation - Compact */}
      <div style={{
        background: 'linear-gradient(135deg, #e3f2fd 0%, #f0f8ff 100%)',
        border: '1px solid #bbdefb',
        borderRadius: '6px',
        padding: '12px',
        marginBottom: '12px',
        borderLeft: '3px solid #2196f3'
      }}>
        <h4 style={{ color: '#1565c0', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', fontSize: '0.9rem' }}>
          <i className="fas fa-info-circle" style={{ marginRight: '6px', fontSize: '0.8rem' }}></i>
          API Key Full Access
        </h4>
        <div style={{ color: '#1565c0', fontSize: '0.75rem', lineHeight: '1.4' }}>
          <p style={{ margin: '0 0 6px 0' }}><strong>Full quyền truy cập tất cả API endpoints.</strong></p>
          <p style={{ margin: '0' }}><strong>Sử dụng:</strong> Header <code style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.7)', padding: '1px 3px', borderRadius: '2px' }}>X-API-Key: your_key</code></p>
        </div>
      </div>
      
      {apiKeys.length > 0 && (
        <div style={{
          background: 'white',
          border: '1px solid #ddd',
          borderRadius: '4px',
          padding: '12px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          maxWidth: '100%'
        }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '0.9rem' }}>
            <i className="fas fa-key" style={{ marginRight: '6px', color: '#4fc3f7', fontSize: '0.8rem' }}></i>
            {apiKeys[0].name}
          </h4>
          
          {/* API Key - Compact */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', color: '#555', fontSize: '0.8rem' }}>
              <i className="fas fa-lock" style={{ marginRight: '4px', color: '#dc3545', fontSize: '0.7rem' }}></i>
              API Key:
            </label>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                type="text"
                value={showApiKey ? apiKeys[0].key : maskApiKey(apiKeys[0].key)}
                readOnly
                style={{
                  flex: 1,
                  padding: '8px',
                  border: '1px solid #e3f2fd',
                  borderRadius: '3px',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  background: showApiKey ? '#fff3cd' : '#f8f9fa',
                  minWidth: '150px',
                  fontWeight: 'bold',
                  color: showApiKey ? '#856404' : '#666'
                }}
              />
              <button
                onClick={readOnly ? undefined : handleToggleApiKey}
                disabled={readOnly}
                style={{
                  padding: '8px 12px',
                  background: readOnly ? '#6c757d' : (showApiKey ? '#dc3545' : '#28a745'),
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: readOnly ? 'not-allowed' : 'pointer',
                  whiteSpace: 'nowrap',
                  fontWeight: 'bold',
                  opacity: readOnly ? 0.5 : 1,
                  fontSize: '0.75rem'
                }}
                title={readOnly ? 'Không khả dụng trong chế độ chỉ xem' : (showApiKey ? 'Ẩn API key' : 'Hiện API key (cần xác thực Admin/Giám đốc)')}
              >
                <i className={showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'} style={{ fontSize: '0.7rem' }}></i>
                {showApiKey ? ' Ẩn' : ' Hiện'}
              </button>
              {showApiKey && !readOnly && (
                <button
                  onClick={() => copyToClipboard(apiKeys[0].key)}
                  style={{
                    padding: '8px 12px',
                    background: '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '3px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    fontWeight: 'bold',
                    fontSize: '0.75rem'
                  }}
                  title="Copy API key"
                >
                  <i className="fas fa-copy" style={{ fontSize: '0.7rem' }}></i>
                  Copy
                </button>
              )}
            </div>
          </div>

          {/* Actions - Compact */}
          {!readOnly && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <button
                onClick={generateNewApiKey}
                style={{
                  padding: '8px 12px',
                  background: '#ff9800',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  whiteSpace: 'nowrap',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                title="Tạo API key mới"
              >
                <i className="fas fa-plus-circle" style={{ fontSize: '0.7rem' }}></i>
                Tạo Key Mới
              </button>
              
              <div style={{ 
                color: '#666', 
                fontSize: '0.7rem', 
                fontStyle: 'italic',
                maxWidth: '200px',
                textAlign: 'right'
              }}>
                ⚠️ Key cũ sẽ bị vô hiệu
              </div>
            </div>
          )}

          {readOnly && (
            <div style={{ 
              background: '#f8f9fa', 
              color: '#6c757d', 
              padding: '8px', 
              borderRadius: '3px',
              border: '1px solid #e9ecef',
              textAlign: 'center',
              fontStyle: 'italic',
              fontSize: '0.75rem'
            }}>
              <i className="fas fa-info-circle" style={{ marginRight: '4px' }}></i>
              Chế độ chỉ xem
            </div>
          )}

          {!readOnly && (
            <span style={{ 
              fontSize: '11px', 
              color: '#999'
            }}>
              <i className="fas fa-calendar" style={{ marginRight: '3px' }}></i>
              Tạo: {new Date(apiKeys[0].created_at).toLocaleDateString('vi-VN')}
            </span>
          )}

          {/* Security Notice - Compact */}
          <div style={{
            marginTop: '12px',
            padding: '8px',
            background: '#fff3cd',
            border: '1px solid #ffeaa7',
            borderRadius: '3px',
            borderLeft: '3px solid #ffc107'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
              <i className="fas fa-exclamation-triangle" style={{ color: '#856404', marginRight: '6px', fontSize: '0.7rem' }}></i>
              <strong style={{ color: '#856404', fontSize: '0.75rem' }}>Bảo mật:</strong>
            </div>
            <p style={{ margin: 0, color: '#856404', fontSize: '0.7rem' }}>
              Full access · Tương đương admin · Bảo mật tuyệt đối
            </p>
          </div>
        </div>
      )}

      {/* Confirmation Modal for New API Key - Compact */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent className="sm:max-w-[400px] max-w-[95vw]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <i className="fas fa-key text-orange-500 text-sm"></i>
              Tạo API Key Mới
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-3 py-3">
            {/* Warning Banner - Compact */}
            <div className="bg-red-50 border border-red-200 rounded p-3">
              <div className="flex items-center gap-2">
                <i className="fas fa-exclamation-triangle text-red-500 text-sm"></i>
                <div>
                  <h4 className="font-semibold text-red-800 text-sm">
                    Cảnh báo
                  </h4>
                  <p className="text-xs text-red-700">
                    API key cũ sẽ không sử dụng được nữa
                  </p>
                </div>
              </div>
            </div>

            {/* Action Info - Compact */}
            <div className="bg-blue-50 border border-blue-200 rounded p-3">
              <div className="flex items-center gap-2 mb-2">
                <i className="fas fa-info-circle text-blue-500 text-sm"></i>
                <h5 className="font-medium text-blue-800 text-sm">Điều gì sẽ xảy ra?</h5>
              </div>
              <ul className="space-y-1 text-xs text-blue-700">
                <li>• API key cũ sẽ bị vô hiệu hóa ngay</li>
                <li>• API key mới sẽ được tạo với cùng quyền</li>
                <li>• Cần cập nhật key mới trong ứng dụng</li>
              </ul>
            </div>

            {/* Confirmation Question - Compact */}
            <div className="text-center py-2">
              <h3 className="text-base font-semibold text-gray-800 mb-1">
                Bạn có chắc chắn?
              </h3>
              <p className="text-gray-600 text-xs">
                Hành động này không thể hoàn tác
              </p>
            </div>
          </div>
          
          <DialogFooter className="flex justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowConfirmModal(false)}
              className="flex-1 inline-flex items-center justify-center rounded text-xs font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3 py-1"
            >
              <i className="fas fa-times mr-1 text-xs"></i>
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmGenerate}
              className="flex-1 inline-flex items-center justify-center rounded text-xs font-medium bg-orange-500 text-white hover:bg-orange-600 h-8 px-3 py-1"
            >
              <i className="fas fa-key mr-1 text-xs"></i>
              Tạo key mới
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password Verification Modal - Compact */}
      <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
        <DialogContent className="sm:max-w-[350px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <i className="fas fa-shield-alt text-orange-500 text-sm"></i>
              Xác thực Admin
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-3 py-3">
            <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
              <div className="flex items-center gap-2 mb-1">
                <i className="fas fa-exclamation-triangle text-yellow-600 text-sm"></i>
                <span className="font-medium text-yellow-800 text-sm">Yêu cầu xác thực</span>
              </div>
              <p className="text-xs text-yellow-700">
                Vui lòng nhập mật khẩu Admin hoặc mật khẩu Giám đốc để xác thực.
              </p>
            </div>
            
            <div className="grid grid-cols-3 items-center gap-3">
              <label htmlFor="password" className="text-right font-medium text-sm">
                Mật khẩu:
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="col-span-2 flex h-8 w-full rounded border border-input bg-background px-2 py-1 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Nhập mật khẩu"
                onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                autoFocus
              />
            </div>
          </div>
          
          <DialogFooter className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowPasswordModal(false)}
              className="inline-flex items-center justify-center rounded text-xs font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3 py-1"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handlePasswordSubmit}
              disabled={passwordLoading}
              className="inline-flex items-center justify-center rounded text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-8 px-3 py-1"
            >
              {passwordLoading ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-1 text-xs"></i>
                  Đang xác thực...
                </>
              ) : (
                <>
                  <i className="fas fa-check mr-1 text-xs"></i>
                  Xác thực
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ApiKeyManagement;