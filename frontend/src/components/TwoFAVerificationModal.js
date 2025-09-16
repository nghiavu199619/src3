import React, { useState, useEffect } from 'react';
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

const TwoFAVerificationModal = ({ 
  isOpen, 
  onClose, 
  onVerifySuccess, 
  userData = null,
  fieldType = 'CVV', // 'CVV' or 'Password'
  fieldValue = '',
  onFieldUpdate = null // New callback for updating field value
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isVerified, setIsVerified] = useState(false); // New state to track verification
  const [revealedValue, setRevealedValue] = useState(''); // Store the revealed value
  const [isEditing, setIsEditing] = useState(false); // New state for edit mode
  const [editValue, setEditValue] = useState(''); // New state for edited value
  const [updateLoading, setUpdateLoading] = useState(false); // Loading state for update

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCode('');
      setError('');
      setIsVerified(false);
      setRevealedValue('');
      setIsEditing(false);
      setEditValue('');
      
      // Debug: Log the fieldValue received
      console.log('🔍 TwoFAVerificationModal opened with:', {
        fieldType,
        fieldValue,
        fieldValueType: typeof fieldValue,
        fieldValueLength: fieldValue ? fieldValue.length : 0,
        userData: userData ? {id: userData.id, username: userData.username} : null
      });
    }
  }, [isOpen, fieldType, fieldValue, userData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!code || code.length !== 6) {
      setError('Vui lòng nhập mã 6 số từ Google Authenticator');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Get current user info from API instead of localStorage
      console.log('🔐 Getting current user info for 2FA verification...');
      const userInfoResponse = await api.get('/me');
      const currentUser = userInfoResponse.data;
      
      console.log('🔐 2FA Verification attempt:', {
        currentUser: currentUser ? {id: currentUser.id, username: currentUser.username} : null,
        userDataProp: userData ? {id: userData.id, username: userData.username} : null
      });

      // Determine data type and item ID from userData
      let dataType, itemId;
      if (fieldType === 'CVV') {
        // Could be either card or payment_card - determine from userData structure
        if (userData?.card_number) {
          dataType = 'payment_card';
        } else {
          dataType = 'card';
        }
      } else if (fieldType === 'Password' || fieldType === 'Mail Password' || fieldType === 'Backup Mail Password') {
        // Could be facebook or bank_account - determine from userData structure
        if (userData?.ten_noi_bo || userData?.id_via) {
          dataType = 'facebook';
        } else if (userData?.bank_name && userData?.account_number) {
          dataType = 'bank_account';
        } else {
          dataType = 'facebook'; // Default fallback
        }
      }
      
      itemId = userData?.id;
      
      if (!itemId) {
        throw new Error('Không tìm thấy ID của item');
      }

      // Call NEW API to get sensitive data after 2FA verification
      const response = await api.post('/get-sensitive-data', {
        data_type: dataType, 
        item_id: itemId,
        code: code,
        user_id: currentUser.id // Use current user's ID
      });

      if (response.data.success) {
        // Extract the actual sensitive value from response
        let actualValue = '';
        if (dataType === 'card' || dataType === 'payment_card') {
          actualValue = response.data.data.cvv || '';
        } else if (dataType === 'facebook') {
          // For Facebook, determine which password field based on fieldType
          if (fieldType === 'Password') {
            actualValue = response.data.data.password || '';
          } else if (fieldType === 'Mail Password') {
            actualValue = response.data.data.pass_mail || '';
          } else if (fieldType === 'Backup Mail Password') {
            actualValue = response.data.data.pass_mail_khoi_phuc || '';
          } else {
            actualValue = response.data.data.password || ''; // Default to main password
          }
        } else if (dataType === 'bank_account') {
          actualValue = response.data.data.password || '';
        }
        
        console.log('🎉 2FA verification successful, got actual sensitive data:', {
          dataType,
          fieldType,
          actualValue: actualValue ? '***hidden***' : 'empty',
          actualValueLength: actualValue ? actualValue.length : 0
        });
        
        setIsVerified(true);
        
        // If data exists, show "(đã làm)" status, otherwise show as empty for editing
        if (actualValue && actualValue.trim()) {
          setRevealedValue(actualValue); // Real value for existing data
        } else {
          setRevealedValue(''); // Empty for new data entry
          setIsEditing(true); // Automatically start editing mode for empty fields
          setEditValue(''); // Start with empty edit value
        }
        
        // Call success callback with actual revealed data
        if (onVerifySuccess) {
          onVerifySuccess(actualValue, fieldType);
        }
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

  const handleCopyValue = () => {
    if (revealedValue) {
      navigator.clipboard.writeText(revealedValue).then(() => {
        // You can show a toast here if needed
        console.log('Value copied to clipboard');
      }).catch(err => {
        console.error('Failed to copy: ', err);
      });
    }
  };

  const handleEditClick = () => {
    setIsEditing(true);
    setEditValue(revealedValue);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditValue('');
  };

  const handleSaveEdit = async () => {
    if (!editValue.trim()) {
      setError('Giá trị không được để trống');
      return;
    }

    if (fieldType === 'CVV' && (editValue.length < 3 || editValue.length > 4)) {
      setError('CVV phải có từ 3-4 chữ số');
      return;
    }

    if (fieldType === 'Password' && editValue.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setUpdateLoading(true);
    setError('');

    try {
      // Call update callback if provided
      if (onFieldUpdate) {
        await onFieldUpdate(editValue, fieldType);
      }

      // Update the revealed value
      setRevealedValue(editValue);
      setIsEditing(false);
      setEditValue('');
      
      console.log('🎉 Field updated successfully:', {
        fieldType,
        newValue: editValue
      });
    } catch (error) {
      console.error('Error updating field:', error);
      setError(
        error.response?.data?.detail || 
        `Có lỗi xảy ra khi cập nhật ${fieldType === 'CVV' ? 'CVV' : 'mật khẩu'}`
      );
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleClose = () => {
    setIsVerified(false);
    setRevealedValue('');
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

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <i className={`fas ${isVerified ? 'fa-check-shield text-green-600' : 'fa-shield-alt text-green-600'}`}></i>
            {isVerified ? 'Xác thực thành công' : 'Xác thực 2FA'}
          </DialogTitle>
          <DialogDescription>
            {isVerified 
              ? `${fieldType === 'CVV' ? 'Mã CVV' : 'Mật khẩu'} được hiển thị bên dưới:`
              : `Nhập mã xác thực 6 số từ Google Authenticator để xem ${fieldType === 'CVV' ? 'mã CVV' : 'mật khẩu'}.`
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
          // Revealed Value Display with Edit Functionality
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Label className="text-green-800 font-medium">
                  {fieldType === 'CVV' ? 'Mã CVV:' : 'Mật khẩu:'}
                </Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyValue}
                    className="h-8 px-2 text-xs"
                    disabled={isEditing}
                  >
                    <i className="fas fa-copy mr-1"></i>
                    Copy
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleEditClick}
                    className="h-8 px-2 text-xs"
                    disabled={isEditing}
                  >
                    <i className="fas fa-edit mr-1"></i>
                    Sửa
                  </Button>
                </div>
              </div>
              
              {!isEditing ? (
                // Display Mode
                <div className="bg-white p-3 rounded border border-green-300">
                  <code className="text-lg font-mono font-bold text-green-700 tracking-wide">
                    {(() => {
                      console.log('🔍 Rendering revealed value:', {
                        revealedValue,
                        type: typeof revealedValue,
                        length: revealedValue ? revealedValue.length : 0,
                        string: String(revealedValue)
                      });
                      
                      // If there's a value, show it, otherwise show "(đã làm)" status
                      if (revealedValue && revealedValue.trim()) {
                        return revealedValue;
                      } else {
                        return '(đã làm)';
                      }
                    })()}
                  </code>
                </div>
              ) : (
                // Edit Mode
                <div className="space-y-3">
                  <div className="bg-white p-3 rounded border border-green-300">
                    <Input
                      type={fieldType === 'CVV' ? 'text' : 'password'}
                      value={editValue}
                      onChange={(e) => {
                        setEditValue(e.target.value);
                        setError(''); // Clear error when typing
                      }}
                      placeholder={fieldType === 'CVV' ? 'Nhập CVV mới...' : 'Nhập mật khẩu mới...'}
                      className="font-mono text-lg"
                      maxLength={fieldType === 'CVV' ? 4 : undefined}
                      autoFocus
                    />
                  </div>
                  
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCancelEdit}
                      disabled={updateLoading}
                    >
                      <i className="fas fa-times mr-1"></i>
                      Hủy
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveEdit}
                      disabled={updateLoading || !editValue.trim()}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {updateLoading ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-1"></i>
                          Đang lưu...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-save mr-1"></i>
                          Lưu
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <Alert>
              <i className="fas fa-info-circle h-4 w-4"></i>
              <AlertDescription>
                <strong>Lưu ý bảo mật:</strong> Thông tin này rất nhạy cảm. Vui lòng không chia sẻ với bất kỳ ai khác.
                {isEditing && (
                  <><br/><strong>Chỉnh sửa:</strong> Thay đổi sẽ được lưu trực tiếp vào cơ sở dữ liệu.</>
                )}
              </AlertDescription>
            </Alert>

            <DialogFooter>
              <Button
                type="button"
                onClick={handleClose}
                className="w-full"
                disabled={isEditing}
              >
                <i className="fas fa-times mr-2"></i>
                {isEditing ? 'Đang chỉnh sửa...' : 'Đóng'}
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
                <p className="font-medium mb-1">Lưu ý bảo mật:</p>
                <ul className="text-xs space-y-1">
                  <li>• Mã xác thực có hiệu lực trong 30 giây</li>
                  <li>• Không chia sẻ mã này với bất kỳ ai</li>
                  <li>• {fieldType === 'CVV' ? 'Mã CVV' : 'Mật khẩu'} sẽ hiển thị sau khi xác thực</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TwoFAVerificationModal;