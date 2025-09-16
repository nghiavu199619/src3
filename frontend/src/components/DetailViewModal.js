import React, { useState, useEffect, useRef } from 'react';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import { registerAllModules } from 'handsontable/registry';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import api from '../utils/api';

// Register Handsontable's modules
registerAllModules();

const DetailViewModal = ({ 
  isOpen, 
  onClose, 
  userData = null,
  dataType = 'card', // 'card', 'facebook', 'bank_account', 'payment_card'
  title = 'Chi tiết thông tin'
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const hotTableRef = useRef(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCode('');
      setError('');
      setIsVerified(false);
      setDetailData(null);
      
      console.log('🔍 DetailViewModal opened with:', {
        dataType,
        userData: userData ? {id: userData.id} : null
      });
    }
  }, [isOpen, dataType, userData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!code || code.length !== 6) {
      setError('Vui lòng nhập mã 6 số từ Google Authenticator');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Get current user info from API
      const userInfoResponse = await api.get('/me');
      const currentUser = userInfoResponse.data;
      
      const itemId = userData?.id;
      if (!itemId) {
        throw new Error('Không tìm thấy ID của item');
      }

      // Call API to get sensitive data after 2FA verification
      const response = await api.post('/get-sensitive-data', {
        data_type: dataType, 
        item_id: itemId,
        code: code,
        user_id: currentUser.id
      });

      if (response.data.success) {
        console.log('🎉 2FA verification successful for detail view');
        
        setIsVerified(true);
        // Combine original data with sensitive data
        const combinedData = {
          ...userData,
          ...response.data.data
        };
        setDetailData(combinedData);
      } else {
        setError('Mã xác thực không đúng. Vui lòng kiểm tra lại.');
      }
    } catch (error) {
      console.error('2FA verification error:', error);
      setError(
        error.response?.data?.detail || 
        'Có lỗi xảy ra khi xác thực. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setIsVerified(false);
    setDetailData(null);
    onClose();
  };

  const handleInputChange = (e) => {
    const value = e.target.value.replace(/\D/g, ''); // Only numbers
    if (value.length <= 6) {
      setCode(value);
      setError('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  // Generate columns based on data type
  const getColumns = () => {
    if (!detailData) return [];

    switch (dataType) {
      case 'card':
        return [
          { data: 'field', title: 'Trường', width: 150, readOnly: true },
          { data: 'value', title: 'Giá trị', width: 300, readOnly: true }
        ];
      case 'facebook':
        return [
          { data: 'field', title: 'Trường', width: 150, readOnly: true },
          { data: 'value', title: 'Giá trị', width: 300, readOnly: true }
        ];
      case 'bank_account':
        return [
          { data: 'field', title: 'Trường', width: 150, readOnly: true },
          { data: 'value', title: 'Giá trị', width: 300, readOnly: true }
        ];
      case 'payment_card':
        return [
          { data: 'field', title: 'Trường', width: 150, readOnly: true },
          { data: 'value', title: 'Giá trị', width: 300, readOnly: true }
        ];
      default:
        return [];
    }
  };

  // Generate data rows based on data type
  const getTableData = () => {
    if (!detailData) return [];

    const formatValue = (value) => {
      if (value === null || value === undefined) return '';
      if (typeof value === 'boolean') return value ? 'Có' : 'Không';
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
    };

    switch (dataType) {
      case 'card':
        return [
          { field: 'ID Bank', value: formatValue(detailData.id_bank) },
          { field: 'Ngân hàng', value: formatValue(detailData.bank) },
          { field: 'Tên chủ thẻ', value: formatValue(detailData.name) },
          { field: 'Số thẻ', value: formatValue(detailData.so_the) },
          { field: 'Ngày hết hạn', value: formatValue(detailData.date) },
          { field: 'CVV', value: formatValue(detailData.cvv) },
          { field: 'Số tài khoản', value: formatValue(detailData.stk) },
          { field: 'Số lần đã add', value: formatValue(detailData.sl_da_add) },
          { field: 'Phân cho nhân viên', value: formatValue(detailData.phan_cho_nv) },
          { field: 'Ghi chú', value: formatValue(detailData.note) },
          { field: 'Người tạo', value: formatValue(detailData.created_by) },
          { field: 'Ngày tạo', value: detailData.created_at ? new Date(detailData.created_at).toLocaleString('vi-VN') : '' }
        ];
      
      case 'facebook':
        return [
          { field: 'Tên nội bộ', value: formatValue(detailData.ten_noi_bo) },
          { field: 'ID Via', value: formatValue(detailData.id_via) },
          { field: 'Mật khẩu', value: formatValue(detailData.password) },
          { field: '2FA', value: formatValue(detailData.two_fa) },
          { field: 'Email', value: formatValue(detailData.mail) },
          { field: 'Mật khẩu email', value: formatValue(detailData.pass_mail) },
          { field: 'Email khôi phục', value: formatValue(detailData.mail_khoi_phuc) },
          { field: 'Mật khẩu email khôi phục', value: formatValue(detailData.pass_mail_khoi_phuc) },
          { field: 'Phân cho nhân viên', value: formatValue(detailData.phan_cho_nhan_vien) },
          { field: 'Ghi chú nội bộ', value: formatValue(detailData.ghi_chu_noi_bo) },
          { field: 'Người tạo', value: formatValue(detailData.created_by) },
          { field: 'Ngày tạo', value: detailData.created_at ? new Date(detailData.created_at).toLocaleString('vi-VN') : '' }
        ];
      
      case 'bank_account':
        return [
          { field: 'Ngân hàng', value: formatValue(detailData.bank_name) },
          { field: 'Tên đăng nhập', value: formatValue(detailData.username) },
          { field: 'Mật khẩu', value: formatValue(detailData.password) },
          { field: 'Số tài khoản', value: formatValue(detailData.account_number) },
          { field: 'Trạng thái', value: formatValue(detailData.status) },
          { field: 'Ghi chú', value: formatValue(detailData.note) },
          { field: 'Lần đăng nhập cuối', value: detailData.last_login ? new Date(detailData.last_login).toLocaleString('vi-VN') : '' },
          { field: 'Người tạo', value: formatValue(detailData.created_by) },
          { field: 'Ngày tạo', value: detailData.created_at ? new Date(detailData.created_at).toLocaleString('vi-VN') : '' }
        ];
      
      case 'payment_card':
        return [
          { field: 'Ngân hàng', value: formatValue(detailData.bank_name) },
          { field: 'Số thẻ', value: formatValue(detailData.card_number) },
          { field: 'Tên chủ thẻ', value: formatValue(detailData.card_holder_name) },
          { field: 'Ngày hết hạn', value: formatValue(detailData.expiry_date) },
          { field: 'CVV', value: formatValue(detailData.cvv) },
          { field: 'Loại thẻ', value: formatValue(detailData.card_type) },
          { field: 'Phân loại', value: formatValue(detailData.card_category) },
          { field: 'Trạng thái', value: formatValue(detailData.status) },
          { field: 'Hạn mức tín dụng', value: detailData.credit_limit ? new Intl.NumberFormat('vi-VN').format(detailData.credit_limit) + ' ₫' : '' },
          { field: 'Số dư khả dụng', value: detailData.available_balance ? new Intl.NumberFormat('vi-VN').format(detailData.available_balance) + ' ₫' : '' },
          { field: 'Ghi chú', value: formatValue(detailData.note) },
          { field: 'Tài khoản liên kết', value: formatValue(detailData.linked_account) },
          { field: 'Ngày phát hành', value: detailData.issued_date ? new Date(detailData.issued_date).toLocaleString('vi-VN') : '' },
          { field: 'Lần sử dụng cuối', value: detailData.last_used ? new Date(detailData.last_used).toLocaleString('vi-VN') : '' },
          { field: 'Người tạo', value: formatValue(detailData.created_by) },
          { field: 'Ngày tạo', value: detailData.created_at ? new Date(detailData.created_at).toLocaleString('vi-VN') : '' }
        ];
      
      default:
        return [];
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <i className={`fas ${isVerified ? 'fa-table text-blue-600' : 'fa-shield-alt text-green-600'}`}></i>
            {isVerified ? title : 'Xác thực 2FA'}
          </DialogTitle>
          <DialogDescription>
            {isVerified 
              ? 'Thông tin chi tiết được hiển thị bên dưới (bao gồm dữ liệu nhạy cảm):'
              : 'Nhập mã xác thực 6 số từ Google Authenticator để xem thông tin chi tiết.'
            }
          </DialogDescription>
        </DialogHeader>

        {!isVerified ? (
          // 2FA Code Input Form
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="twofa-code">Mã xác thực</Label>
              <div className="relative">
                <Input
                  id="twofa-code"
                  type="text"
                  placeholder="123456"
                  value={code}
                  onChange={handleInputChange}
                  onKeyPress={handleKeyPress}
                  className="text-center text-2xl font-mono tracking-widest"
                  maxLength={6}
                  autoComplete="off"
                  autoFocus
                  disabled={loading}
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <i className="fas fa-mobile-alt text-gray-400"></i>
                </div>
              </div>
              <p className="text-xs text-gray-500">
                Mở ứng dụng Google Authenticator và nhập mã 6 số hiển thị cho tài khoản này.
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <i className="fas fa-exclamation-triangle h-4 w-4"></i>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                <i className="fas fa-times mr-2"></i>
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={loading || code.length !== 6}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang xác thực...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check mr-2"></i>
                    Xác thực
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          // Detail View with Handsontable
          <div className="space-y-4">
            <div className="border border-gray-200 rounded-lg">
              <div className="p-4 bg-blue-50 border-b border-blue-200">
                <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2">
                  <i className="fas fa-table"></i>
                  Bảng thông tin chi tiết
                </h3>
                <p className="text-sm text-blue-700 mt-1">
                  Tất cả thông tin bao gồm dữ liệu nhạy cảm (CVV, mật khẩu) được hiển thị không bị che.
                </p>
              </div>
              
              <div className="p-4" style={{ height: '400px', overflow: 'auto' }}>
                <HotTable
                  ref={hotTableRef}
                  data={getTableData()}
                  columns={getColumns()}
                  width="100%"
                  height="360"
                  licenseKey="non-commercial-and-evaluation"
                  settings={{
                    readOnly: true,
                    contextMenu: false,
                    columnSorting: false,
                    rowHeaders: false,
                    colHeaders: true,
                    manualColumnResize: true,
                    stretchH: 'all',
                    wordWrap: true,
                    autoWrapRow: true,
                    autoWrapCol: true,
                    cell: [
                      {
                        row: 0,
                        col: 0,
                        className: 'htMiddle htCenter font-bold'
                      }
                    ]
                  }}
                />
              </div>
            </div>

            <Alert>
              <i className="fas fa-exclamation-triangle h-4 w-4"></i>
              <AlertDescription>
                <strong>Cảnh báo bảo mật:</strong> Thông tin này bao gồm dữ liệu cực kỳ nhạy cảm như CVV và mật khẩu. 
                Vui lòng không chụp màn hình hoặc chia sẻ với bất kỳ ai khác.
              </AlertDescription>
            </Alert>

            <DialogFooter>
              <Button
                type="button"
                onClick={handleClose}
                className="w-full"
              >
                <i className="fas fa-times mr-2"></i>
                Đóng
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* Additional info - only show when not verified */}
        {!isVerified && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start gap-2">
              <i className="fas fa-info-circle text-blue-600 mt-0.5"></i>
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Lưu ý về chức năng xem chi tiết:</p>
                <ul className="text-xs space-y-1">
                  <li>• Hiển thị tất cả thông tin trong bảng Handsontable</li>
                  <li>• Bao gồm dữ liệu nhạy cảm (CVV, mật khẩu) không bị che</li>
                  <li>• Mã xác thực có hiệu lực trong 30 giây</li>
                  <li>• Tuyệt đối không chia sẻ thông tin này</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default DetailViewModal;