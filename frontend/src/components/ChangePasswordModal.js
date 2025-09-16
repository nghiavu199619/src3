import React, { useState } from 'react';
import api from '../utils/api';
import AutoScrollModal from './AutoScrollModal';

const ChangePasswordModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Validate new password
    if (formData.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      setLoading(false);
      return;
    }

    // Validate password confirmation
    if (formData.newPassword !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      setLoading(false);
      return;
    }

    try {
      // Gọi API thực để đổi mật khẩu
      const response = await api.post('/change-password', {
        current_password: formData.currentPassword,
        new_password: formData.newPassword
      });

      if (response.data.success) {
        setSuccess(response.data.message);
        
        // Clear form after success
        setTimeout(() => {
          setFormData({
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          });
          setSuccess('');
          onClose();
          
          // Force logout after password change
          localStorage.removeItem('adminToken');
          window.location.reload();
        }, 2000);
      } else {
        setError(response.data.message);
      }
      
    } catch (error) {
      if (error.response && error.response.data && error.response.data.message) {
        setError(error.response.data.message);
      } else {
        setError('Có lỗi xảy ra khi đổi mật khẩu');
      }
      console.error('Change password error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setError('');
    setSuccess('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AutoScrollModal onClick={(e) => e.target === e.currentTarget && handleClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">
            <i className="fas fa-key" style={{ marginRight: '10px', color: '#4fc3f7' }}></i>
            Đổi Mật Khẩu Admin
          </h2>
          <button className="close-btn" onClick={handleClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-lock" style={{ marginRight: '8px' }}></i>
              Mật khẩu hiện tại
            </label>
            <input
              type="password"
              name="currentPassword"
              className="form-input"
              value={formData.currentPassword}
              onChange={handleChange}
              placeholder="Nhập mật khẩu hiện tại"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-key" style={{ marginRight: '8px' }}></i>
              Mật khẩu mới
            </label>
            <input
              type="password"
              name="newPassword"
              className="form-input"
              value={formData.newPassword}
              onChange={handleChange}
              placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)"
              required
              minLength="6"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-shield-alt" style={{ marginRight: '8px' }}></i>
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              name="confirmPassword"
              className="form-input"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Nhập lại mật khẩu mới"
              required
            />
          </div>

          {error && (
            <div className="error-message">
              <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }}></i>
              {error}
            </div>
          )}

          {success && (
            <div className="success-message">
              <i className="fas fa-check-circle" style={{ marginRight: '8px' }}></i>
              {success}
            </div>
          )}

          <div style={{ 
            padding: '16px', 
            backgroundColor: '#e1f5fe', 
            borderRadius: '8px', 
            border: '1px solid #b3e5fc' 
          }}>
            <div style={{ display: 'flex', alignItems: 'center', color: '#0277bd' }}>
              <i className="fas fa-info-circle" style={{ marginRight: '8px' }}></i>
              <strong>Lưu ý:</strong>
            </div>
            <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem', color: '#0277bd' }}>
              Sau khi đổi mật khẩu thành công, bạn sẽ được tự động đăng xuất và cần đăng nhập lại với mật khẩu mới.
            </p>
          </div>
        </form>

        <div className="modal-actions">
          <button 
            type="button" 
            className="btn-secondary" 
            onClick={handleClose}
            disabled={loading}
          >
            <i className="fas fa-times" style={{ marginRight: '8px' }}></i>
            Hủy
          </button>
          <button 
            type="submit" 
            className="btn-primary" 
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }}></i>
                Đang xử lý...
              </>
            ) : (
              <>
                <i className="fas fa-save" style={{ marginRight: '8px' }}></i>
                Đổi Mật Khẩu
              </>
            )}
          </button>
        </div>
      </div>
    </AutoScrollModal>
  );
};

export default ChangePasswordModal;