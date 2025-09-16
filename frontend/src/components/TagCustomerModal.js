import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const TagCustomerModal = ({ isOpen, onClose, onSelectCustomer, currentCustomer }) => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchCustomers();
      // Parse current customer string to array
      const currentList = currentCustomer ? currentCustomer.split(', ').filter(name => name.trim()) : [];
      setSelectedCustomers(currentList);
      setSearchTerm(''); // Reset search when modal opens
    }
  }, [isOpen, currentCustomer]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/customers');
      // Lọc khách hàng có trạng thái active
      const customerList = response.data.filter(customer => 
        customer.trang_thai === 'active' &&
        customer.ten_khach_hang && 
        customer.ma_khach_hang
      );
      setCustomers(customerList);
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCustomer = (customerTag) => {
    setSelectedCustomers(prev => {
      if (prev.includes(customerTag)) {
        // Remove if already selected
        return prev.filter(name => name !== customerTag);
      } else {
        // Add if not selected
        return [...prev, customerTag];
      }
    });
  };

  const handleConfirm = () => {
    // Join selected customers with comma
    const customerString = selectedCustomers.join(', ');
    onSelectCustomer(customerString);
    onClose();
  };

  const handleClearAll = () => {
    setSelectedCustomers([]);
  };

  const handleSelectAll = () => {
    const allTags = filteredCustomers.map(customer => `${customer.ten_khach_hang} (${customer.ma_khach_hang})`);
    setSelectedCustomers(allTags);
  };

  // Filter customers based on search term
  const filteredCustomers = customers.filter(customer => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const nameMatch = customer.ten_khach_hang?.toLowerCase().includes(searchLower);
    const codeMatch = customer.ma_khach_hang?.toLowerCase().includes(searchLower);
    const staffMatch = customer.nhan_vien_phu_trach?.toLowerCase().includes(searchLower);
    
    return nameMatch || codeMatch || staffMatch;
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
        width: '700px', 
        maxWidth: '90vw', 
        display: 'flex', 
        flexDirection: 'column',
        maxHeight: '80vh'
      }}>
        <div className="modal-header" style={{ padding: '12px 16px', flexShrink: 0 }}>
          <h2 className="modal-title" style={{ fontSize: '1.1rem' }}>
            <i className="fas fa-tags" style={{ marginRight: '8px' }}></i>
            Gắn tag khách hàng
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
                background: 'linear-gradient(135deg, #66bb6a, #4caf50)',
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
                Đã chọn: {selectedCustomers.length}/{filteredCustomers.length}
                {searchTerm && ` (${customers.length} tổng)`}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#666', maxHeight: '40px', overflow: 'hidden' }}>
                {selectedCustomers.length > 0 ? 
                  `${selectedCustomers.slice(0, 2).join(', ')}${selectedCustomers.length > 2 ? `... và ${selectedCustomers.length - 2} khách hàng khác` : ''}` : 
                  'Chưa chọn khách hàng nào'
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
                placeholder="Tìm kiếm theo tên, mã KH hoặc nhân viên phụ trách..."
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
                onFocus={(e) => e.target.style.borderColor = '#66bb6a'}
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

          {/* Compact Customer Grid */}
          <div style={{ 
            padding: '15px 16px',
            flex: 1,
            overflowY: 'auto'
          }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <i className="fas fa-spinner fa-spin" style={{ fontSize: '1.5rem', color: '#66bb6a' }}></i>
                <p style={{ marginTop: '12px', color: '#666', fontSize: '0.9rem' }}>Đang tải danh sách khách hàng...</p>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '10px'
              }}>
                {filteredCustomers.map((customer) => {
                  const customerTag = `${customer.ten_khach_hang} (${customer.ma_khach_hang})`;
                  const isSelected = selectedCustomers.includes(customerTag);
                  const customerColor = '#66bb6a';
                  
                  return (
                    <div
                      key={customer.id}
                      className="permission-card"
                      onClick={() => handleToggleCustomer(customerTag)}
                      style={{
                        border: `1px solid ${isSelected ? customerColor : '#e0e0e0'}`,
                        borderRadius: '6px',
                        padding: '12px',
                        backgroundColor: isSelected ? `${customerColor}08` : 'white',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        minHeight: '70px',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '6px',
                          backgroundColor: customerColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: '12px',
                          color: 'white',
                          fontWeight: 'bold',
                          fontSize: '0.9rem',
                          flexShrink: 0
                        }}
                      >
                        {customer.ten_khach_hang?.charAt(0)?.toUpperCase() || 'C'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 style={{ 
                          margin: 0, 
                          fontSize: '0.9rem', 
                          fontWeight: 600,
                          color: isSelected ? customerColor : '#333',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {customer.ten_khach_hang}
                        </h4>
                        <div style={{ 
                          margin: '4px 0 0 0', 
                          fontSize: '0.8rem', 
                          color: '#666',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          Mã KH: {customer.ma_khach_hang}
                        </div>
                        {customer.nhan_vien_phu_trach && (
                          <div style={{ 
                            margin: '2px 0 0 0', 
                            fontSize: '0.75rem', 
                            color: '#888',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            NV phụ trách: {customer.nhan_vien_phu_trach}
                          </div>
                        )}
                      </div>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: `1px solid ${isSelected ? customerColor : '#ccc'}`,
                        backgroundColor: isSelected ? customerColor : 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {isSelected && (
                          <i className="fas fa-check" style={{ color: 'white', fontSize: '0.7rem' }}></i>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {!loading && filteredCustomers.length === 0 && customers.length > 0 && (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <i className="fas fa-search" style={{ fontSize: '3rem', color: '#ddd' }}></i>
                <p style={{ marginTop: '12px', color: '#666', fontSize: '0.9rem' }}>
                  Không tìm thấy khách hàng nào với từ khóa "{searchTerm}"
                </p>
                <button
                  onClick={() => setSearchTerm('')}
                  style={{
                    marginTop: '8px',
                    padding: '6px 12px',
                    background: '#66bb6a',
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
            
            {!loading && customers.length === 0 && (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <i className="fas fa-users-slash" style={{ fontSize: '3rem', color: '#ddd' }}></i>
                <p style={{ marginTop: '12px', color: '#666', fontSize: '0.9rem' }}>
                  Chưa có khách hàng nào trong hệ thống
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
            Xác nhận ({selectedCustomers.length})
            {searchTerm && filteredCustomers.length < customers.length && (
              <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                {' '}• {filteredCustomers.length}/{customers.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TagCustomerModal;