import React, { useState, useEffect } from 'react';
import AutoScrollModal from './AutoScrollModal';

const AddUserModal = ({ onClose, onSubmit, editingUser, currentUser = null }) => {
  const [formData, setFormData] = useState({
    ho_ten: '',
    email: '',
    sdt: '',
    password: '',
    cap_bac: 'nhân viên vận hành'
  });

  const [errors, setErrors] = useState({});
  const isEditing = !!editingUser;

  // Danh sách cấp bậc được phép (bỏ "giám đốc")
  const allowedCapBac = [
    'nhân viên vận hành',
    'nhân viên kế toán', 
    'quản lý vận hành',
    'quản lý kế toán',
    'tổng quản lý'
  ];

  useEffect(() => {
    if (editingUser) {
      setFormData({
        ho_ten: editingUser.ho_ten || '',
        email: editingUser.email || '',
        sdt: editingUser.sdt || '',
        password: '', // Don't prefill password for security
        cap_bac: editingUser.cap_bac || 'nhân viên vận hành'
      });
    }
  }, [editingUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.ho_ten.trim()) {
      newErrors.ho_ten = 'Họ tên không được để trống';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email không được để trống';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email không hợp lệ';
    }

    if (!formData.sdt.trim()) {
      newErrors.sdt = 'Số điện thoại không được để trống';
    } else if (!/^[0-9]{10,11}$/.test(formData.sdt.replace(/\s/g, ''))) {
      newErrors.sdt = 'Số điện thoại không hợp lệ';
    }

    if (!formData.password.trim() && !isEditing) {
      newErrors.password = 'Mật khẩu không được để trống';
    } else if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      // For editing, only send password if it's provided
      const submitData = { ...formData };
      if (isEditing && !submitData.password) {
        delete submitData.password;
      }
      onSubmit(submitData);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <AutoScrollModal onClick={handleOverlayClick}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">
            <i className={`fas ${isEditing ? 'fa-user-edit' : 'fa-user-plus'}`} style={{ marginRight: '10px' }}></i>
            {isEditing ? 'Chỉnh sửa nhân viên' : 'Thêm nhân viên mới'}
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-user" style={{ marginRight: '8px' }}></i>
              Họ và tên *
            </label>
            <input
              type="text"
              name="ho_ten"
              className="form-input"
              value={formData.ho_ten}
              onChange={handleChange}
              placeholder="Nhập họ tên đầy đủ"
            />
            {errors.ho_ten && <div className="error-message">{errors.ho_ten}</div>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-envelope" style={{ marginRight: '8px' }}></i>
                Email *
              </label>
              <input
                type="email"
                name="email"
                className="form-input"
                value={formData.email}
                onChange={handleChange}
                placeholder="example@email.com"
              />
              {errors.email && <div className="error-message">{errors.email}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-phone" style={{ marginRight: '8px' }}></i>
                Số điện thoại *
              </label>
              <input
                type="tel"
                name="sdt"
                className="form-input"
                value={formData.sdt}
                onChange={handleChange}
                placeholder="0xxxxxxxxx"
              />
              {errors.sdt && <div className="error-message">{errors.sdt}</div>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-lock" style={{ marginRight: '8px' }}></i>
                Mật khẩu {isEditing ? '' : '*'}
              </label>
              <input
                type="password"
                name="password"
                className="form-input"
                value={formData.password}
                onChange={handleChange}
                placeholder={isEditing ? "Để trống nếu không đổi mật khẩu" : "Tối thiểu 6 ký tự"}
              />
              {errors.password && <div className="error-message">{errors.password}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-medal" style={{ marginRight: '8px' }}></i>
                Cấp bậc *
              </label>
              <select
                name="cap_bac"
                className="form-select"
                value={formData.cap_bac}
                onChange={handleChange}
              >
                {allowedCapBac.map(capBac => (
                  <option key={capBac} value={capBac}>
                    {capBac}
                  </option>
                ))}
              </select>
              <div className="text-xs text-gray-500 mt-1">
                <i className="fas fa-info-circle mr-1"></i>
                Cấp bậc "Giám đốc" chỉ được tạo khi đăng ký mới
              </div>
            </div>
          </div>
        </form>

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            <i className="fas fa-times" style={{ marginRight: '8px' }}></i>
            Hủy
          </button>
          <button type="submit" className="btn-primary" onClick={handleSubmit}>
            <i className={`fas ${isEditing ? 'fa-save' : 'fa-save'}`} style={{ marginRight: '8px' }}></i>
            {isEditing ? 'Cập nhật nhân viên' : 'Lưu nhân viên'}
          </button>
        </div>
      </div>
    </AutoScrollModal>
  );
};

export default AddUserModal;