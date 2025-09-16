import React, { useState, useEffect } from 'react';
import { useToast } from '../hooks/use-toast';

const AccountAssignmentModal = ({ isOpen, onClose, onSave, selectedCustomer, expenseData = [] }) => {
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Reset selection when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedAccountId('');
      
      // Hide Handsontable elements when modal is open to prevent z-index issues
      const handsontableElements = document.querySelectorAll('.handsontable, .htCore, .ht_master, .ht_clone_left, .ht_clone_top, .ht_clone_corner');
      handsontableElements.forEach(el => {
        el.style.zIndex = '1';
      });
      
      // Also hide any dropdown menus
      const dropdownMenus = document.querySelectorAll('.htDropdownMenu, .htContextMenu');
      dropdownMenus.forEach(el => {
        el.style.display = 'none';
      });
    } else {
      // Restore Handsontable z-index when modal closes
      const handsontableElements = document.querySelectorAll('.handsontable, .htCore, .ht_master, .ht_clone_left, .ht_clone_top, .ht_clone_corner');
      handsontableElements.forEach(el => {
        el.style.zIndex = '';
      });
      
      // Restore dropdown menus
      const dropdownMenus = document.querySelectorAll('.htDropdownMenu, .htContextMenu');
      dropdownMenus.forEach(el => {
        el.style.display = '';
      });
    }
  }, [isOpen]);

  // Handle account selection
  const handleAccountSelect = (accountId) => {
    setSelectedAccountId(accountId);
  };

  // Handle save
  const handleSave = () => {
    if (!selectedAccountId) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn một tài khoản",
        variant: "destructive",
      });
      return;
    }

    const selectedAccount = expenseData.find(item => item.id === selectedAccountId);
    if (selectedAccount) {
      onSave(selectedCustomer, selectedAccount);
      onClose();
    }
  };

  // Filter accounts that have account_name
  const availableAccounts = expenseData.filter(item => item.account_name && item.account_name.trim() !== '');

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center" 
      style={{ 
        zIndex: 10001, // Higher than customer modal
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0
      }}
    >
      <div 
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden" 
        style={{ 
          zIndex: 10002,
          position: 'relative'
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-link text-blue-600 text-sm"></i>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Gán khách hàng cho tài khoản
              </h2>
              <p className="text-sm text-gray-600">
                Khách hàng: <span className="font-medium text-blue-600">{selectedCustomer?.ten_khach_hang}</span> 
                {selectedCustomer?.ma_khach_hang && (
                  <span className="text-gray-500"> (Mã: {selectedCustomer?.ma_khach_hang})</span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto" style={{ maxHeight: 'calc(80vh - 160px)' }}>
          <div className="p-6">
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-4">
                Chọn tài khoản để gán mã khách hàng <strong>{selectedCustomer?.ma_khach_hang || selectedCustomer?.ten_khach_hang}</strong> vào cột 111:
              </p>
            </div>

            {/* Account List */}
            <div className="space-y-2">
              {availableAccounts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <i className="fas fa-inbox text-4xl mb-2"></i>
                  <p>Không có tài khoản nào để gán</p>
                  <p className="text-xs">Vui lòng thêm tài khoản quảng cáo trước</p>
                </div>
              ) : (
                availableAccounts.map((account, index) => (
                  <div
                    key={account.id || index}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedAccountId === account.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                    onClick={() => handleAccountSelect(account.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="account"
                            checked={selectedAccountId === account.id}
                            onChange={() => handleAccountSelect(account.id)}
                            className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                          />
                          <div>
                            <p className="font-medium text-gray-900">
                              {account.account_name}
                            </p>
                            <div className="flex items-center gap-4 mt-1">
                              <span className="text-xs text-gray-500">
                                Hàng {index + 1}
                              </span>
                              <span className="text-xs text-gray-500">
                                Cột 111 hiện tại: <span className="font-mono">{account.col_111 || 'Trống'}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      {account.trang_thai && (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          account.trang_thai === 'Đang dùng' 
                            ? 'bg-green-100 text-green-800 border-green-200'
                            : 'bg-gray-100 text-gray-800 border-gray-200'
                        }`}>
                          {account.trang_thai}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={!selectedAccountId || loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i className="fas fa-save text-xs"></i>
            {loading ? 'Đang lưu...' : 'Gán khách hàng'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountAssignmentModal;