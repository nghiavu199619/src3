import React, { useState, useEffect } from 'react';
import UserManagement from './UserManagement';
import CardManagement from './CardManagement';
import FacebookManagement from './FacebookManagement';
import CustomerManagement from './CustomerManagement';
import BankTransactionManagement from './BankTransactionManagement';
import AdvertisingAccountManagement from './AdvertisingAccountManagement';
import ExpenseTracking from './ExpenseTracking';
import PaymentManagement from './PaymentManagement';
import FinancialReports from './FinancialReports';
import ApiKeyManagement from './ApiKeyManagement';
import SystemSettings from './SystemSettings';
import ActivityHistory from './ActivityHistory';
import Statistics from './Statistics';
import TimeAttendance from './TimeAttendance';
import EmailTemplates from './EmailTemplates';
import TelegramTemplates from './TelegramTemplates';
import Notifications from './Notifications';
import EmailCampaigns from './EmailCampaigns';
import EmailManagement from './EmailManagement';
import AIChatAssistant from './AIChatAssistant';
import ThresholdManagement from './ThresholdManagement';
import TotalManagement from './TotalManagement';
import ExtensionDownload from './ExtensionDownload';
import NotificationButton from './NotificationButton';
import api from '../utils/api';

const Dashboard = ({ onLogout }) => {
  const [activeSection, setActiveSection] = useState(''); // Will be set after loading user permissions
  const [user, setUser] = useState(null);
  const [userPermissions, setUserPermissions] = useState({});
  const [userMenuPermissions, setUserMenuPermissions] = useState({});
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    try {
      const response = await api.get('/me');
      const userData = response.data;
      setUser(userData);
      setUserPermissions(userData.permissions || {});
      setUserMenuPermissions(userData.menu_permissions || {});
      
      // Set default active section based on user permissions
      if (!activeSection) {
        setDefaultActiveSection(userData);
      }
      
      console.log('User data:', userData);
      console.log('Menu permissions:', userData.menu_permissions);
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  const setDefaultActiveSection = (userData) => {
    const menuPermissions = userData.menu_permissions || {};
    
    // Priority order: total_management -> users -> advertising_accounts -> expense_tracking -> financial_reports -> threshold_management -> payment_management -> cards -> facebook -> time_attendance -> customers -> bank_transactions -> activity_history -> api_keys -> email_templates -> telegram_templates -> notifications -> email_campaigns -> email_management
    const menuPriority = [
      'total_management', 'users', 'advertising_accounts', 'expense_tracking', 'financial_reports', 'threshold_management', 'payment_management', 'cards', 'facebook', 'time_attendance', 'customers', 'bank_transactions', 'activity_history', 'api_keys', 'email_templates', 'telegram_templates', 'notifications', 'email_campaigns', 'email_management', 'system_settings'
    ];
    
    for (const menu of menuPriority) {
      if (menuPermissions[menu] && menuPermissions[menu] !== 'denied') {
        setActiveSection(menu);
        return;
      }
    }
    
    // Fallback to cards if no specific permissions found
    setActiveSection('cards');
  };

  const checkMenuPermission = (menuId) => {
    if (user?.user_type === 'admin') {
      return 'full';
    }
    
    // Check explicit menu permissions first
    if (userMenuPermissions[menuId]) {
      return userMenuPermissions[menuId];
    }
    
    // Default permissions for Giám đốc
    if (user?.cap_bac === 'giám đốc') {
      const directorMenus = ['total_management', 'cards', 'facebook', 'users', 'time_attendance', 'advertising_accounts', 'expense_tracking', 'financial_reports', 'threshold_management', 'payment_management', 'ai_chat_assistant'];
      if (directorMenus.includes(menuId)) {
        return 'full';
      }
    }
    
    // Default permissions for other employee levels
    if (user?.cap_bac && ['nhân viên', 'nhân viên vận hành', 'nhân viên kế toán', 'quản lý vận hành', 'quản lý kế toán', 'tổng quản lý'].includes(user.cap_bac)) {
      if (['total_management', 'cards', 'facebook', 'time_attendance', 'payment_management'].includes(menuId)) {
        return 'full';
      }
      if (menuId === 'users') {
        return 'read';
      }
    }
    
    return 'denied';
  };

  const handleLogout = () => {
    // Use the logout function passed from App component
    onLogout();
  };

  // Handle navigation from notification button
  const handleNavigateToNotifications = () => {
    setActiveSection('notifications');
    setIsSidebarOpen(false);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Menu items với phân nhóm
  const mainMenuItems = [
    {
      id: 'total_management',
      label: 'Tổng quản',
      icon: 'fas fa-chart-pie',
      permission: 'total_management'
    },
    {
      id: 'users',
      label: 'Quản lý nhân viên',
      icon: 'fas fa-users',
      permission: 'users'
    },
    {
      id: 'advertising_accounts',
      label: 'Tài khoản quảng cáo',
      icon: 'fas fa-bullhorn',
      permission: 'advertising_accounts'
    },
    {
      id: 'expense_tracking',
      label: 'Theo dõi chi phí',
      icon: 'fas fa-chart-line',
      permission: 'expense_tracking'
    },
    {
      id: 'financial_reports',
      label: 'Báo cáo tài chính',
      icon: 'fas fa-file-invoice-dollar',
      permission: 'financial_reports'
    },
    {
      id: 'cards',
      label: 'Quản lý Thẻ',
      icon: 'fas fa-credit-card',
      permission: 'cards'
    },
    {
      id: 'facebook',
      label: 'Quản lý Facebook',
      icon: 'fab fa-facebook',
      permission: 'facebook'
    },
    {
      id: 'time_attendance',
      label: 'Chấm công',
      icon: 'fas fa-clock',
      permission: 'time_attendance'
    },
    {
      id: 'customers',
      label: 'Quản lý khách hàng',
      icon: 'fas fa-user-tie',
      permission: 'customers'
    },
    {
      id: 'threshold_management',
      label: 'Quản lý ngưỡng',
      icon: 'fas fa-chart-bar',
      permission: 'threshold_management'
    },
    {
      id: 'payment_management',
      label: 'Quản lý thanh toán',
      icon: 'fas fa-money-check-alt',
      permission: 'payment_management'
    },
    {
      id: 'bank_transactions',
      label: 'Tra cứu LSGD Bank',
      icon: 'fas fa-university',
      permission: 'bank_transactions'
    },
    {
      id: 'activity_history',
      label: 'Lịch sử hoạt động',
      icon: 'fas fa-history',
      permission: 'activity_history'
    },
    {
      id: 'system_settings',
      label: 'Cài đặt hệ thống',
      icon: 'fas fa-cog',
      permission: 'system_settings'
    }
  ];

  const adminMenuItems = [
    {
      id: 'api_keys',
      label: 'Quản lý API Keys',
      icon: 'fas fa-key',
      permission: 'api_keys'
    },
    {
      id: 'extension_download',
      label: 'Extension Download',
      icon: 'fas fa-download',
      permission: 'extension_download'
    },
    {
      id: 'email_templates',
      label: 'Email Template',
      icon: 'fas fa-envelope-open-text',
      permission: 'email_templates'
    },
    {
      id: 'telegram_templates',
      label: 'Telegram Template',
      icon: 'fab fa-telegram',
      permission: 'telegram_templates'
    },
    {
      id: 'notifications',
      label: 'Thông báo',
      icon: 'fas fa-bell',
      permission: 'notifications'
    },
    {
      id: 'email_campaigns',
      label: 'Email Campaigns',
      icon: 'fas fa-paper-plane',
      permission: 'email_campaigns'
    },
    {
      id: 'email_management',
      label: 'Email Management',
      icon: 'fas fa-envelope-square',
      permission: 'email_management'
    },
    {
      id: 'ai_chat_assistant',
      label: 'AI Chat Assistant',
      icon: 'fas fa-robot',
      permission: 'ai_chat_assistant'
    }
  ];

  const renderContent = () => {
    const permission = checkMenuPermission(activeSection);
    const isReadOnly = permission === 'read';
    
    if (permission === 'denied') {
      return (
        <div style={{ 
          textAlign: 'center', 
          padding: '3rem',
          background: 'rgba(255, 255, 255, 0.9)',
          borderRadius: '12px',
          boxShadow: '0 3px 16px rgba(25, 118, 210, 0.1)'
        }}>
          <i className="fas fa-lock" style={{ fontSize: '2.5rem', color: '#999', marginBottom: '1rem' }}></i>
          <h3 style={{ color: '#666', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Không có quyền truy cập</h3>
          <p style={{ color: '#888', fontSize: '0.85rem' }}>Bạn không có quyền truy cập phần này. Vui lòng liên hệ quản trị viên.</p>
        </div>
      );
    }

    switch (activeSection) {
      case 'total_management':
        return <TotalManagement readOnly={isReadOnly} />;
      case 'users':
        return <UserManagement readOnly={isReadOnly} currentUser={user} />;
      case 'cards':
        return <CardManagement readOnly={isReadOnly} />;
      case 'facebook':
        return <FacebookManagement readOnly={isReadOnly} />;
      case 'time_attendance':
        return <TimeAttendance readOnly={isReadOnly} />;
      case 'customers':  
        return <CustomerManagement readOnly={isReadOnly} />;
      case 'threshold_management':
        return <ThresholdManagement readOnly={isReadOnly} />;
      case 'payment_management':
        return <PaymentManagement readOnly={isReadOnly} />;
      case 'financial_reports':
        return <FinancialReports readOnly={isReadOnly} />;
      case 'bank_transactions':
        return <BankTransactionManagement readOnly={isReadOnly} />;
      case 'advertising_accounts':
        return <AdvertisingAccountManagement readOnly={isReadOnly} />;
      case 'expense_tracking':
        return <ExpenseTracking readOnly={isReadOnly} />;
      case 'activity_history':
        return <ActivityHistory readOnly={isReadOnly} />;
      case 'api_keys':
        return <ApiKeyManagement readOnly={isReadOnly} />;
      case 'extension_download':
        return <ExtensionDownload readOnly={isReadOnly} />;
      case 'email_templates':
        return <EmailTemplates readOnly={isReadOnly} />;
      case 'telegram_templates':
        return <TelegramTemplates readOnly={isReadOnly} />;
      case 'notifications':
        return <Notifications readOnly={isReadOnly} />;
      case 'email_campaigns':
        return <EmailCampaigns readOnly={isReadOnly} />;
      case 'email_management':
        return <EmailManagement readOnly={isReadOnly} />;
      case 'ai_chat_assistant':
        return <AIChatAssistant readOnly={isReadOnly} />;
      case 'system_settings':
        return <SystemSettings readOnly={isReadOnly} />;
      default:
        // Show loading or first available section instead of UserManagement
        return (
          <div style={{ 
            textAlign: 'center', 
            padding: '3rem',
            background: 'rgba(255, 255, 255, 0.9)',
            borderRadius: '12px',
            boxShadow: '0 3px 16px rgba(25, 118, 210, 0.1)'
          }}>
            <i className="fas fa-spinner fa-spin" style={{ fontSize: '2.5rem', color: '#1976d2', marginBottom: '1rem' }}></i>
            <h3 style={{ color: '#666', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Đang tải...</h3>
            <p style={{ color: '#888', fontSize: '0.85rem' }}>Vui lòng chờ trong giây lát</p>
          </div>
        );
    }
  };

  const getSectionTitle = () => {
    const allMenuItems = [...mainMenuItems, ...adminMenuItems];
    const menuItem = allMenuItems.find(item => item.id === activeSection);
    return menuItem ? menuItem.label : 'Dashboard';
  };

  return (
    <div className="dashboard">
      {/* Mobile menu header */}
      <div className="mobile-menu-header">
        <h1>
          <i className="fas fa-chart-line"></i>
          KAG Financial
        </h1>
        <button onClick={toggleSidebar}>
          <i className="fas fa-bars"></i>
        </button>
      </div>

      {/* Sidebar */}
      <div className={`sidebar ${isSidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <h1 className="sidebar-title">
            <i className="fas fa-chart-line"></i>
            KAG Financial
          </h1>
        </div>
        
        <nav className="sidebar-nav">
          {/* Menu chính */}
          {mainMenuItems.map((item) => {
            const permission = checkMenuPermission(item.permission);
            if (permission === 'denied') return null;
            
            return (
              <button
                key={item.id}
                className={`nav-item ${activeSection === item.id ? 'active' : ''} ${permission === 'read' ? 'read-only' : ''}`}
                onClick={() => {
                  setActiveSection(item.id);
                  // Close sidebar on mobile after selection
                  if (window.innerWidth <= 1024) {
                    closeSidebar();
                  }
                }}
                title={permission === 'read' ? 'Chỉ xem (không chỉnh sửa)' : ''}
              >
                <i className={item.icon}></i>
                <span>{item.label}</span>
                {permission === 'read' && (
                  <i className="fas fa-eye text-xs ml-auto opacity-60" title="Chỉ xem"></i>
                )}
              </button>
            );
          })}
          
          {/* Thanh ngăn cách với chữ TOOLS */}
          <div className="sidebar-divider" style={{
            display: 'flex',
            alignItems: 'center',
            margin: '12px 16px',
            color: '#9CA3AF',
            fontSize: '11px',
            fontWeight: '500'
          }}>
            <div style={{
              flex: 1,
              height: '1px',
              background: '#4B5563',
              marginRight: '8px'
            }}></div>
            <span>TOOLS</span>
            <div style={{
              flex: 1,
              height: '1px',
              background: '#4B5563',
              marginLeft: '8px'
            }}></div>
          </div>
          
          {/* Menu admin */}
          {adminMenuItems.map((item) => {
            const permission = checkMenuPermission(item.permission);
            if (permission === 'denied') return null;
            
            return (
              <button
                key={item.id}
                className={`nav-item ${activeSection === item.id ? 'active' : ''} ${permission === 'read' ? 'read-only' : ''}`}
                onClick={() => {
                  setActiveSection(item.id);
                  // Close sidebar on mobile after selection
                  if (window.innerWidth <= 1024) {
                    closeSidebar();
                  }
                }}
                title={permission === 'read' ? 'Chỉ xem (không chỉnh sửa)' : ''}
              >
                <i className={item.icon}></i>
                <span>{item.label}</span>
                {permission === 'read' && (
                  <i className="fas fa-eye text-xs ml-auto opacity-60" title="Chỉ xem"></i>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          {user && (
            <div style={{ 
              padding: '0.5rem 0.75rem', 
              fontSize: '0.75rem', 
              color: '#666', 
              marginBottom: '0.5rem'
            }}>
              <div style={{ fontWeight: '600', color: '#333', marginBottom: '2px' }}>
                {user.ho_ten || user.username || 'User'}
              </div>
              <div>Chào mừng bạn đến với K-Loading!</div>
            </div>
          )}
          
          <button className="logout-btn" onClick={handleLogout}>
            <i className="fas fa-sign-out-alt"></i>
            Đăng xuất
          </button>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div 
          className={`mobile-overlay ${isSidebarOpen ? 'show' : ''}`}
          onClick={closeSidebar}
        ></div>
      )}

      {/* Main content */}
      <main className="main-content" onClick={closeSidebar}>
        {renderContent()}
      </main>

      {/* Notification Button */}
      <NotificationButton />

    </div>
  );
};

export default Dashboard;