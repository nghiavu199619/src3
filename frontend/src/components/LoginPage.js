import React, { useState } from 'react';
import axios from 'axios';
import { useToast } from '../hooks/use-toast';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LoginPage = ({ onLogin }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isRegisterMode) {
        // Handle registration
        if (password !== confirmPassword) {
          setError('Mật khẩu xác nhận không khớp');
          setLoading(false);
          return;
        }

        if (password.length < 6) {
          setError('Mật khẩu phải có ít nhất 6 ký tự');
          setLoading(false);
          return;
        }

        const response = await axios.post(`${API}/register`, {
          username,
          password,
          ho_ten: fullName,
          email,
          sdt: phone
        });

        if (response.data.success) {
          setSuccess('Đăng ký thành công! Đang đăng nhập...');
          toast({
            title: "Thành công",
            description: "Đăng ký thành công! Đang đăng nhập...",
          });
          // Auto login after successful registration
          setTimeout(() => {
            onLogin(response.data.token);
          }, 1500);
        } else {
          setError(response.data.message);
          toast({
            title: "Lỗi đăng ký",
            description: response.data.message,
            variant: "destructive",
          });
        }
      } else {
        // Handle login
        console.log('Attempting login to:', `${API}/login`);
        console.log('Login credentials:', { username, password: '***' });
        
        const response = await axios.post(`${API}/login`, {
          username,
          password
        });

        console.log('Login response:', response.data);

        if (response.data.success) {
          console.log('Login successful, calling onLogin with token:', response.data.token);
          
          // Save user info to localStorage for 2FA verification
          if (response.data.user_info) {
            localStorage.setItem('currentUser', JSON.stringify(response.data.user_info));
          }
          
          toast({
            title: "Đăng nhập thành công",
            description: `Chào mừng bạn đến với K-Loading!`,
          });
          onLogin(response.data.token);
        } else {
          console.log('Login failed:', response.data.message);
          setError(response.data.message);
          toast({
            title: "Lỗi đăng nhập",
            description: response.data.message,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Auth error full object:', error);
      console.error('Error response:', error.response);
      console.error('Error status:', error.response?.status);
      console.error('Error data:', error.response?.data);
      
      const errorMessage = error.response?.data?.detail || error.response?.data?.message || `Có lỗi xảy ra khi ${isRegisterMode ? 'đăng ký' : 'đăng nhập'}`;
      setError(errorMessage);
      toast({
        title: `Lỗi ${isRegisterMode ? 'đăng ký' : 'đăng nhập'}`,
        description: errorMessage,
        variant: "destructive",
      });
      console.error('Auth error:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setEmail('');
    setPhone('');
    setError('');
    setSuccess('');
  };

  const switchMode = () => {
    setIsRegisterMode(!isRegisterMode);
    resetForm();
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">
          {isRegisterMode ? 'Đăng ký K-Loading' : 'Đăng nhập K-Loading'}
        </h1>
        {!isRegisterMode && (
          <p style={{ textAlign: 'center', color: '#666', marginBottom: '1.5rem' }}>
            Hệ thống quản lý tài chính doanh nghiệp
          </p>
        )}
        {isRegisterMode && (
          <p style={{ textAlign: 'center', color: '#666', marginBottom: '1.5rem' }}>
            Tạo tài khoản mới cho hệ thống quản lý tài chính
          </p>
        )}
        
        <form onSubmit={handleSubmit}>
          {isRegisterMode && (
            <div className="form-group">
              <label className="form-label">
                Họ và tên
              </label>
              <input
                type="text"
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              {isRegisterMode ? 'Tên đăng nhập' : 'Tên đăng nhập hoặc Email'}
            </label>
            <input
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isRegisterMode ? "username" : "Nhập tài khoản hoặc Email"}
              required
            />
          </div>

          {isRegisterMode && (
            <>
              <div className="form-group">
                <label className="form-label">
                  Email
                </label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0123456789"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">
              Mật khẩu
            </label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {isRegisterMode && (
            <div className="form-group">
              <label className="form-label">
                Xác nhận mật khẩu
              </label>
              <input
                type="password"
                className="form-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          )}

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? (
              isRegisterMode ? 'Đang đăng ký...' : 'Đang đăng nhập...'
            ) : (
              isRegisterMode ? 'Đăng ký' : 'Đăng nhập'
            )}
          </button>
        </form>

        <div className="switch-mode">
          <p style={{ textAlign: 'center', margin: '1rem 0', color: '#666', fontSize: '0.9rem' }}>
            {isRegisterMode ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}
            <button 
              type="button"
              onClick={switchMode}
              className="switch-btn"
              disabled={loading}
            >
              {isRegisterMode ? 'Đăng nhập ngay' : 'Đăng ký ngay'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;