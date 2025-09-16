import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const TagEmployeeModal = ({ isOpen, onClose, onSelectEmployee, currentEmployee }) => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchEmployees();
      // Parse current employee string to array
      const currentList = currentEmployee ? currentEmployee.split(', ').filter(name => name.trim()) : [];
      setSelectedEmployees(currentList);
      setSearchTerm(''); // Reset search when modal opens
    }
  }, [isOpen, currentEmployee]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users');
      // Lấy tất cả các cấp bậc nhân viên, trừ admin và giám đốc
      const employeeList = response.data.filter(user => 
        user.cap_bac !== 'admin' && 
        user.cap_bac !== 'giám đốc' &&
        user.cap_bac // Đảm bảo có cap_bac
      );
      setEmployees(employeeList);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEmployee = (employeeName) => {
    setSelectedEmployees(prev => {
      if (prev.includes(employeeName)) {
        // Remove if already selected
        return prev.filter(name => name !== employeeName);
      } else {
        // Add if not selected
        return [...prev, employeeName];
      }
    });
  };

  const handleConfirm = () => {
    // Join selected employees with comma
    const employeeString = selectedEmployees.join(', ');
    onSelectEmployee(employeeString);
    onClose();
  };

  const handleClearAll = () => {
    setSelectedEmployees([]);
  };

  const handleSelectAll = () => {
    const allNames = filteredEmployees.map(emp => emp.ho_ten);
    setSelectedEmployees(allNames);
  };

  // Filter employees based on search term
  const filteredEmployees = employees.filter(employee => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const nameMatch = employee.ho_ten?.toLowerCase().includes(searchLower);
    const positionMatch = employee.cap_bac?.toLowerCase().includes(searchLower);
    const emailMatch = employee.email?.toLowerCase().includes(searchLower);
    
    return nameMatch || positionMatch || emailMatch;
  });

  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay tag-employee-overlay" onClick={handleOverlayClick}>
      <div className="modal compact-modal permission-modal" style={{ 
        width: '600px', 
        maxWidth: '90vw', 
        display: 'flex', 
        flexDirection: 'column',
        maxHeight: '80vh'
      }}>
        <div className="modal-header" style={{ padding: '12px 16px', flexShrink: 0 }}>
          <h2 className="modal-title" style={{ fontSize: '1.1rem' }}>
            <i className="fas fa-users" style={{ marginRight: '8px' }}></i>
            Gắn tag nhân viên
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Compact Selection Summary */}
        <div className="user-info" style={{ flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid #e9ecef' }}>
            <div 
              style={{ 
                width: '32px', 
                height: '32px', 
                borderRadius: '50%', 
                background: 'linear-gradient(135deg, #4fc3f7, #29b6f6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1rem',
                marginRight: '12px'
              }}
            >
              <i className="fas fa-users"></i>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: '600', fontSize: '0.95rem', color: '#202124' }}>
                Đã chọn: {selectedEmployees.length}/{filteredEmployees.length}
                {searchTerm && ` (${employees.length} tổng)`}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#666', maxHeight: '40px', overflow: 'hidden' }}>
                {selectedEmployees.length > 0 ? 
                  `${selectedEmployees.slice(0, 3).join(', ')}${selectedEmployees.length > 3 ? `... và ${selectedEmployees.length - 3} người khác` : ''}` : 
                  'Chưa chọn nhân viên nào'
                }
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="modal-form" style={{ 
          flex: 1, 
          overflowY: 'auto',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Search Input */}
          <div style={{ 
            padding: '10px 16px', 
            borderBottom: '1px solid #f0f0f0',
            flexShrink: 0
          }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Tìm kiếm theo tên, chức vụ hoặc email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 35px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = '#4fc3f7'}
                onBlur={(e) => e.target.style.borderColor = '#ddd'}
              />
              <i 
                className="fas fa-search" 
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#999',
                  fontSize: '0.8rem'
                }}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#999',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    padding: '2px',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#f0f0f0'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                  title="Xóa tìm kiếm"
                >
                  <i className="fas fa-times"></i>
                </button>
              )}
            </div>
          </div>

          {/* Compact Controls */}
          <div style={{ 
            padding: '10px 16px', 
            borderBottom: '1px solid #f0f0f0',
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            flexShrink: 0
          }}>
            <button
              type="button"
              onClick={handleSelectAll}
              className="btn-secondary"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              disabled={loading}
            >
              <i className="fas fa-check-double" style={{ marginRight: '4px' }}></i>
              Chọn tất cả
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="btn-secondary"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              disabled={loading}
            >
              <i className="fas fa-times-circle" style={{ marginRight: '4px' }}></i>
              Bỏ chọn
            </button>
          </div>

          {/* Compact Employee Grid */}
          <div style={{ 
            padding: '15px 16px',
            flex: 1,
            overflowY: 'auto'
          }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <i className="fas fa-spinner fa-spin" style={{ fontSize: '1.5rem', color: '#4fc3f7' }}></i>
                <p style={{ marginTop: '12px', color: '#666', fontSize: '0.9rem' }}>Đang tải danh sách nhân viên...</p>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '10px'
              }}>
                {filteredEmployees.map((employee) => {
                  const isSelected = selectedEmployees.includes(employee.ho_ten);
                  const employeeColor = '#4fc3f7';
                  
                  return (
                    <div
                      key={employee.id}
                      className="permission-card"
                      onClick={() => handleToggleEmployee(employee.ho_ten)}
                      style={{
                        border: `1px solid ${isSelected ? employeeColor : '#e0e0e0'}`,
                        borderRadius: '6px',
                        padding: '10px',
                        backgroundColor: isSelected ? `${employeeColor}08` : 'white',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        minHeight: '60px',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          backgroundColor: employeeColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: '10px',
                          color: 'white',
                          fontWeight: 'bold',
                          fontSize: '0.8rem',
                          flexShrink: 0
                        }}
                      >
                        {employee.ho_ten?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 style={{ 
                          margin: 0, 
                          fontSize: '0.85rem', 
                          fontWeight: 600,
                          color: isSelected ? employeeColor : '#333',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {employee.ho_ten}
                        </h4>
                        <div style={{ 
                          margin: '2px 0 0 0', 
                          fontSize: '0.75rem', 
                          color: '#666',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {employee.cap_bac}
                        </div>
                      </div>
                      <div style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        border: `1px solid ${isSelected ? employeeColor : '#ccc'}`,
                        backgroundColor: isSelected ? employeeColor : 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {isSelected && (
                          <i className="fas fa-check" style={{ color: 'white', fontSize: '0.6rem' }}></i>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {!loading && filteredEmployees.length === 0 && employees.length > 0 && (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <i className="fas fa-search" style={{ fontSize: '3rem', color: '#ddd' }}></i>
                <p style={{ marginTop: '12px', color: '#666', fontSize: '0.9rem' }}>
                  Không tìm thấy nhân viên nào với từ khóa "{searchTerm}"
                </p>
                <button
                  onClick={() => setSearchTerm('')}
                  style={{
                    marginTop: '8px',
                    padding: '6px 12px',
                    background: '#4fc3f7',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Xóa tìm kiếm
                </button>
              </div>
            )}
            
            {!loading && employees.length === 0 && (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <i className="fas fa-users-slash" style={{ fontSize: '3rem', color: '#ddd' }}></i>
                <p style={{ marginTop: '12px', color: '#666', fontSize: '0.9rem' }}>
                  Chưa có nhân viên nào trong hệ thống
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Actions Fixed at Bottom */}
        <div className="modal-actions" style={{ 
          padding: '12px 16px',
          borderTop: '1px solid #e9ecef',
          backgroundColor: '#fff',
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '8px'
        }}>
          <button 
            type="button" 
            className="btn-secondary" 
            onClick={onClose}
            disabled={loading}
            style={{ fontSize: '0.85rem', padding: '8px 16px' }}
          >
            <i className="fas fa-times" style={{ marginRight: '6px' }}></i>
            Hủy
          </button>
          <button 
            type="button"
            className="btn-primary"
            onClick={handleConfirm}
            disabled={loading}
            style={{ fontSize: '0.85rem', padding: '8px 16px' }}
          >
            <i className="fas fa-check" style={{ marginRight: '6px' }}></i>
            Xác nhận ({selectedEmployees.length})
            {searchTerm && filteredEmployees.length < employees.length && (
              <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                {' '}• {filteredEmployees.length}/{employees.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TagEmployeeModal;