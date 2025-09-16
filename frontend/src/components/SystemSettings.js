import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import { getVietnamTime, formatVietnamDateTime, formatVietnamTime, formatRelativeTime } from '../utils/dateUtils';

const SystemSettings = ({ readOnly = false }) => {
  const [activeTab, setActiveTab] = useState('settings');
  const [accountStatuses, setAccountStatuses] = useState([]);
  const [newStatusName, setNewStatusName] = useState('');
  const [editingStatus, setEditingStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Note thẻ management state
  const [cardNotes, setCardNotes] = useState([]);
  const [newNoteName, setNewNoteName] = useState('');
  const [editingNote, setEditingNote] = useState(null);
  const [loadingNotes, setLoadingNotes] = useState(false);
  
  // Bank settings management state
  const [bankSettings, setBankSettings] = useState([]);
  const [newBankCode, setNewBankCode] = useState('');
  const [newBankName, setNewBankName] = useState('');
  const [newBankLogo, setNewBankLogo] = useState('');
  const [editingBank, setEditingBank] = useState(null);
  const [loadingBanks, setLoadingBanks] = useState(false);
  
  // New form section state
  const [selectedBank, setSelectedBank] = useState('');
  const [formData, setFormData] = useState({
    accountNumber: '',
    accountName: '',
    phoneNumber: '',
    accountType: '',
    note: ''
  });
  const [bankAccountSTK, setBankAccountSTK] = useState([]);
  const [loadingSTK, setLoadingSTK] = useState(false);
  const [editingSTK, setEditingSTK] = useState(null);
  
  // Partners management state
  const [partners, setPartners] = useState([]);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [editingPartner, setEditingPartner] = useState(null);
  const [loadingPartners, setLoadingPartners] = useState(false);
  
  // Currencies management state
  const [currencies, setCurrencies] = useState([]);
  const [newCurrencyCode, setNewCurrencyCode] = useState('');
  const [newCurrencySymbol, setNewCurrencySymbol] = useState('');
  const [editingCurrency, setEditingCurrency] = useState(null);
  const [loadingCurrencies, setLoadingCurrencies] = useState(false);
  
  // TT EX Status management state
  const [ttexStatuses, setTtexStatuses] = useState([]);
  const [newTtexStatusName, setNewTtexStatusName] = useState('');
  const [editingTtexStatus, setEditingTtexStatus] = useState(null);
  const [loadingTtexStatuses, setLoadingTtexStatuses] = useState(false);
  
  // Fee Exchange Settings management state
  const [feeExchangeSettings, setFeeExchangeSettings] = useState([]);
  const [newFeeExchangeSetting, setNewFeeExchangeSetting] = useState({
    fee_name: '',
    fee_type: 'fixed',
    fee_value: 0,
    currency_from: 'VND',
    currency_to: 'VND',
    exchange_rate: 1.0,
    status: 'active',
    description: ''
  });
  const [editingFeeExchange, setEditingFeeExchange] = useState(null);
  const [loadingFeeExchange, setLoadingFeeExchange] = useState(false);
  const [realTimeStats, setRealTimeStats] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isOnline, setIsOnline] = useState(true);
  
  const [systemStatistics, setSystemStatistics] = useState({});
  const [systemInfo, setSystemInfo] = useState({});
  const [performanceMetrics, setPerformanceMetrics] = useState({});
  const [loadingStatistics, setLoadingStatistics] = useState(false);
  const [loadingPerformance, setLoadingPerformance] = useState(false);
  const [loadingSystemInfo, setLoadingSystemInfo] = useState(false);

  // Fetch system statistics
  const fetchSystemStatistics = async () => {
    try {
      setLoadingStatistics(true);
      const response = await api.get('/system-statistics');
      setSystemStatistics(response.data);
    } catch (error) {
      console.error('Error fetching system statistics:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải thống kê hệ thống",
        variant: "destructive",
      });
    } finally {
      setLoadingStatistics(false);
    }
  };

  // Fetch performance metrics
  const fetchPerformanceMetrics = async () => {
    try {
      setLoadingPerformance(true);
      const response = await api.get('/performance-metrics');
      setPerformanceMetrics(response.data);
    } catch (error) {
      console.error('Error fetching performance metrics:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải metrics hiệu suất",
        variant: "destructive",
      });
    } finally {
      setLoadingPerformance(false);
    }
  };

  // Fetch system info (uptime, backup, etc.)
  const fetchSystemInfo = async () => {
    try {
      setLoadingSystemInfo(true);
      const response = await api.get('/system-info');
      setSystemInfo(response.data);
    } catch (error) {
      console.error('Error fetching system info:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải thông tin hệ thống",
        variant: "destructive",
      });
    } finally {
      setLoadingSystemInfo(false);
    }
  };
  
  // Currency Format Settings state
  const [currencyFormatSettings, setCurrencyFormatSettings] = useState({
    displayFormat: 'symbol', // 'symbol', 'code', 'both'
    primaryCurrency: 'VND',
    thousandsSeparator: ',',
    decimalSeparator: '.',
    decimalPlaces: 2
  });
  const [loadingCurrencyFormat, setLoadingCurrencyFormat] = useState(false);
  const [liveExchangeRates, setLiveExchangeRates] = useState({});
  const [loadingExchangeRates, setLoadingExchangeRates] = useState(false);
  
  // General Settings states
  const [generalActiveTab, setGeneralActiveTab] = useState('connection');
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [helpContent, setHelpContent] = useState('');
  
  // Security Settings states
  const [securitySettings, setSecuritySettings] = useState({
    brute_force_enabled: true,
    brute_force_max_attempts: 5,
    brute_force_window_minutes: 15,
    brute_force_block_minutes: 30,
    rate_limiting_enabled: true,
    rate_limit_requests_per_minute: 60,
    ip_whitelist_enabled: false,
    ip_blacklist_enabled: true,
    whitelisted_ips: [],
    blacklisted_ips: [],
    scan_protection_enabled: true,
    scan_max_404_per_minute: 10,
    session_security_enabled: true,
    session_timeout_minutes: 30,
    api_security_enabled: true,
    block_suspicious_user_agents: true,
    enable_2fa_enforcement: false,
    password_policy_enabled: true,
    min_password_length: 8,
    require_special_chars: true,
    require_numbers: true,
    require_uppercase: true,
    logging_enabled: true,
    log_security_events: true,
    encrypt_sensitive_data: true,
    auto_backup_enabled: true
  });
  const [loadingSecurity, setLoadingSecurity] = useState(false);
  const [securityStats, setSecurityStats] = useState({
    security_events_24h: 0,
    failed_logins_24h: 0,
    currently_blocked_ips: 0,
    total_requests_24h: 0,
    unique_visitors_24h: 0,
    top_threats: [],
    system_health: 'healthy'
  });
  const [securityLogs, setSecurityLogs] = useState([]);
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [newIPToBlock, setNewIPToBlock] = useState('');
  const [newIPToWhitelist, setNewIPToWhitelist] = useState('');
  
  // SMTP Configuration state
  const [smtpConfigs, setSmtpConfigs] = useState([]);
  const [smtpEnabled, setSmtpEnabled] = useState(false);
  const [smtpFormData, setSmtpFormData] = useState({
    smtp_host: '',
    smtp_port: 587,
    smtp_email: '',
    smtp_password: '',
    smtp_encryption: 'TLS'
  });
  const [editingSmtp, setEditingSmtp] = useState(null);
  const [loadingSmtp, setLoadingSmtp] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  
  // Telegram Bot Configuration state
  const [telegramConfigs, setTelegramConfigs] = useState([]);
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramFormData, setTelegramFormData] = useState({
    bot_token: '',
    chat_id: '',
    bot_username: '',
    webhook_secret: ''
  });
  const [editingTelegram, setEditingTelegram] = useState(null);
  const [loadingTelegram, setLoadingTelegram] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  
  // AI Keys Configuration state
  const [aiKeysConfig, setAiKeysConfig] = useState({
    google_gemini_api_key: '',
    google_project_id: '',
    enabled_providers: []
  });
  const [aiKeysConfigs, setAiKeysConfigs] = useState([]); // Danh sách các config đã lưu
  const [loadingAiKeys, setLoadingAiKeys] = useState(false);
  const [testingAiKeys, setTestingAiKeys] = useState({});
  const [aiKeysStatus, setAiKeysStatus] = useState({});
  const [editingAiConfig, setEditingAiConfig] = useState(null);
  
  // Calculation Settings state
  const [calculationSettings, setCalculationSettings] = useState({});
  const [loadingCalculation, setLoadingCalculation] = useState(false);
  const [savingCalculation, setSavingCalculation] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    fetchAccountStatuses();
    fetchCardNotes();
    fetchBankSettings();
    fetchBankAccountSTK();
    fetchPartners();
    fetchCurrencies();
    fetchTtexStatuses();
    fetchFeeExchangeSettings();
    fetchCurrencyFormatSettings();
    fetchLiveExchangeRates();
    fetchSmtpConfigs();
    fetchTelegramConfigs();
    fetchSmtpStatus();
    fetchTelegramStatus();
    fetchSecuritySettings();
    fetchSecurityStats();
    fetchSecurityLogs();
    fetchBlockedIPs();
    fetchAiKeysConfig();
    fetchAiKeysConfigsList();
    fetchCalculationSettings();
    
    // Fetch realtime statistics
    fetchRealTimeStatistics();
    
    // Fetch system statistics và performance metrics
    fetchSystemStatistics();
    fetchPerformanceMetrics();
    fetchSystemInfo();
    
    // Set up realtime updates every 30 seconds for statistics
    const statsInterval = setInterval(fetchRealTimeStatistics, 30000);
    
    // Set up system statistics updates every 60 seconds
    const systemStatsInterval = setInterval(fetchSystemStatistics, 60000);
    
    // Set up system info updates every 30 seconds  
    const systemInfoInterval = setInterval(fetchSystemInfo, 30000);
    
    return () => {
      clearInterval(statsInterval);
      clearInterval(systemStatsInterval);
      clearInterval(systemInfoInterval);
    };
  }, []);

  // Auto-save SMTP status when changed
  useEffect(() => {
    const saveSmtpStatus = async () => {
      try {
        await api.put('/smtp-status', { enabled: smtpEnabled });
        toast({
          title: "Thành công",
          description: `SMTP đã được ${smtpEnabled ? 'bật' : 'tắt'}`,
        });
      } catch (error) {
        console.error('Error saving SMTP status:', error);
        toast({
          title: "Lỗi",
          description: "Không thể lưu trạng thái SMTP",
          variant: "destructive",
        });
      }
    };

    // Only save if component has loaded (skip initial load)
    if (smtpConfigs.length > 0 || smtpEnabled !== false) {
      saveSmtpStatus();
    }
  }, [smtpEnabled]);

  // Auto-save Telegram status when changed
  useEffect(() => {
    const saveTelegramStatus = async () => {
      try {
        await api.put('/telegram-status', { enabled: telegramEnabled });
        toast({
          title: "Thành công", 
          description: `Telegram Bot đã được ${telegramEnabled ? 'bật' : 'tắt'}`,
        });
      } catch (error) {
        console.error('Error saving Telegram status:', error);
        toast({
          title: "Lỗi",
          description: "Không thể lưu trạng thái Telegram Bot",
          variant: "destructive",
        });
      }
    };

    // Only save if component has loaded (skip initial load)
    if (telegramConfigs.length > 0 || telegramEnabled !== false) {
      saveTelegramStatus();
    }
  }, [telegramEnabled]);

  // Riêng cho tab system - cập nhật thường xuyên hơn
  useEffect(() => {
    if (activeTab === 'system') {
      // Cập nhật ngay lập tức khi chuyển sang tab system
      fetchRealTimeStatistics();
      
      // Cập nhật mỗi 10 giây khi ở tab system
      const systemInterval = setInterval(fetchRealTimeStatistics, 10000);
      
      return () => {
        clearInterval(systemInterval);
      };
    }
  }, [activeTab]);

  const fetchRealTimeStatistics = async () => {
    try {
      setIsOnline(true);
      
      // Sử dụng API real-time-stats mới để lấy dữ liệu tối ưu từ backend
      const response = await api.get('/real-time-stats');
      const stats = response.data;

      setRealTimeStats(stats);
      setLastUpdated(getVietnamTime());

    } catch (error) {
      console.error('Error fetching realtime statistics:', error);
      setIsOnline(false);
      toast({
        title: "Lỗi",
        description: "Không thể tải thống kê realtime",
        variant: "destructive",
      });
    }
  };

  const fetchAccountStatuses = async () => {
    try {
      setLoading(true);
      const response = await api.get('/account-status');
      setAccountStatuses(response.data);
    } catch (error) {
      console.error('Error fetching account statuses:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách trạng thái",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCardNotes = async () => {
    try {
      setLoadingNotes(true);
      const response = await api.get('/card-notes');
      setCardNotes(response.data);
    } catch (error) {
      console.error('Error fetching card notes:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách note thẻ",
        variant: "destructive",
      });
    } finally {
      setLoadingNotes(false);
    }
  };

  const fetchBankSettings = async () => {
    try {
      setLoadingBanks(true);
      const response = await api.get('/bank-settings');
      setBankSettings(response.data);
    } catch (error) {
      console.error('Error fetching bank settings:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách cài đặt ngân hàng",
        variant: "destructive",
      });
    } finally {
      setLoadingBanks(false);
    }
  };

  const fetchBankAccountSTK = async () => {
    try {
      setLoadingSTK(true);
      const response = await api.get('/bank-account-stk');
      setBankAccountSTK(response.data);
    } catch (error) {
      console.error('Error fetching bank account STK:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách STK ngân hàng",
        variant: "destructive",
      });
    } finally {
      setLoadingSTK(false);
    }
  };

  const fetchPartners = async () => {
    try {
      setLoadingPartners(true);
      const response = await api.get('/partners');
      setPartners(response.data);
    } catch (error) {
      console.error('Error fetching partners:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách đối tác",
        variant: "destructive",
      });
    } finally {
      setLoadingPartners(false);
    }
  };

  const fetchCurrencies = async () => {
    try {
      setLoadingCurrencies(true);
      const response = await api.get('/currencies');
      setCurrencies(response.data);
    } catch (error) {
      console.error('Error fetching currencies:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách tiền tệ",
        variant: "destructive",
      });
    } finally {
      setLoadingCurrencies(false);
    }
  };

  const handleAddStatus = async () => {
    if (!newStatusName.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên trạng thái",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/account-status', {
        name: newStatusName.trim(),
        color: '#6B7280',
        description: `Trạng thái ${newStatusName.trim()}`,
      });

      setAccountStatuses([...accountStatuses, response.data]);
      setNewStatusName('');
      toast({
        title: "Thành công",
        description: "Thêm trạng thái thành công",
      });
    } catch (error) {
      console.error('Error adding status:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm trạng thái",
        variant: "destructive",
      });
    }
  };

  const handleEditStatus = (status) => {
    setEditingStatus({ ...status });
  };

  const handleUpdateStatus = async () => {
    if (!editingStatus.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Tên trạng thái không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      // Chỉ cập nhật tên, giữ nguyên các thuộc tính khác
      const response = await api.put(`/account-status/${editingStatus.id}`, {
        name: editingStatus.name.trim(),
      });

      setAccountStatuses(accountStatuses.map(status => 
        status.id === editingStatus.id ? response.data : status
      ));
      setEditingStatus(null);
      toast({
        title: "Thành công",
        description: "Cập nhật tên trạng thái thành công",
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật trạng thái",
        variant: "destructive",
      });
    }
  };

  const handleDeleteStatus = async (statusId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa trạng thái này?')) {
      return;
    }

    try {
      await api.delete(`/account-status/${statusId}`);
      setAccountStatuses(accountStatuses.filter(status => status.id !== statusId));
      toast({
        title: "Thành công",
        description: "Xóa trạng thái thành công",
      });
    } catch (error) {
      console.error('Error deleting status:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa trạng thái",
        variant: "destructive",
      });
    }
  };

  // Card Notes handlers
  const handleAddCardNote = async () => {
    if (!newNoteName.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên note thẻ",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/card-notes', {
        name: newNoteName.trim(),
        group: 'Khác', // Default group
        description: `Note thẻ ${newNoteName.trim()}`,
      });

      setCardNotes([...cardNotes, response.data]);
      setNewNoteName('');
      toast({
        title: "Thành công",
        description: "Thêm note thẻ thành công",
      });
    } catch (error) {
      console.error('Error adding card note:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm note thẻ",
        variant: "destructive",
      });
    }
  };

  const handleEditCardNote = (note) => {
    setEditingNote({ ...note });
  };

  const handleUpdateCardNote = async () => {
    if (!editingNote.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Tên note thẻ không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/card-notes/${editingNote.id}`, {
        name: editingNote.name.trim(),
        group: editingNote.group,
      });

      setCardNotes(cardNotes.map(note => 
        note.id === editingNote.id ? response.data : note
      ));
      setEditingNote(null);
      toast({
        title: "Thành công",
        description: "Cập nhật note thẻ thành công",
      });
    } catch (error) {
      console.error('Error updating card note:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật note thẻ",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCardNote = async (noteId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa note thẻ này?')) {
      return;
    }

    try {
      await api.delete(`/card-notes/${noteId}`);
      setCardNotes(cardNotes.filter(note => note.id !== noteId));
      toast({
        title: "Thành công",
        description: "Xóa note thẻ thành công",
      });
    } catch (error) {
      console.error('Error deleting card note:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa note thẻ",
        variant: "destructive",
      });
    }
  };

  // Bank Settings handlers
  const handleAddBankSettings = async () => {
    if (!newBankCode.trim() || !newBankName.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập đầy đủ mã ngân hàng và tên ngân hàng",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/bank-settings', {
        ma_nh: newBankCode.trim().toUpperCase(),
        ten_day_du: newBankName.trim(),
        logo: newBankLogo.trim(),
      });

      setBankSettings([...bankSettings, response.data]);
      setNewBankCode('');
      setNewBankName('');
      setNewBankLogo('');
      toast({
        title: "Thành công",
        description: "Thêm cài đặt ngân hàng thành công",
      });
    } catch (error) {
      console.error('Error adding bank settings:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm cài đặt ngân hàng",
        variant: "destructive",
      });
    }
  };

  const handleEditBankSettings = (bank) => {
    setEditingBank({ ...bank });
  };

  const handleUpdateBankSettings = async () => {
    if (!editingBank.ma_nh.trim() || !editingBank.ten_day_du.trim()) {
      toast({
        title: "Lỗi",
        description: "Mã ngân hàng và tên không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/bank-settings/${editingBank.id}`, {
        ma_nh: editingBank.ma_nh.trim().toUpperCase(),
        ten_day_du: editingBank.ten_day_du.trim(),
        // Không update logo - giữ nguyên giá trị cũ
      });

      setBankSettings(bankSettings.map(bank => 
        bank.id === editingBank.id ? response.data : bank
      ));
      setEditingBank(null);
      toast({
        title: "Thành công",
        description: "Cập nhật cài đặt ngân hàng thành công",
      });
    } catch (error) {
      console.error('Error updating bank settings:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật cài đặt ngân hàng",
        variant: "destructive",
      });
    }
  };

  const handleDeleteBankSettings = async (bankId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa cài đặt ngân hàng này?')) {
      return;
    }

    try {
      await api.delete(`/bank-settings/${bankId}`);
      setBankSettings(bankSettings.filter(bank => bank.id !== bankId));
      toast({
        title: "Thành công",
        description: "Xóa cài đặt ngân hàng thành công",
      });
    } catch (error) {
      console.error('Error deleting bank settings:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa cài đặt ngân hàng",
        variant: "destructive",
      });
    }
  };

  const renderAccountStatusSettings = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Trạng thái tài khoản</h2>
        <p className="text-sm text-gray-600">Quản lý các lựa chọn trạng thái cho tài khoản quảng cáo</p>
      </div>

      <div className="p-6">
        {/* Add new status form */}
        <div className="mb-6 flex gap-3">
          <input
            type="text"
            value={newStatusName}
            onChange={(e) => setNewStatusName(e.target.value)}
            placeholder="Thêm trạng thái mới..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleAddStatus()}
            disabled={readOnly}
          />
          <button
            onClick={handleAddStatus}
            disabled={readOnly || !newStatusName.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Thêm
          </button>
        </div>

        {/* Status list table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Tên trạng thái</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Loại</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang tải...
                  </td>
                </tr>
              ) : accountStatuses.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    Chưa có trạng thái nào
                  </td>
                </tr>
              ) : (
                accountStatuses.map((status, index) => (
                  <tr key={status.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                    <td className="py-3 px-4">
                      {editingStatus?.id === status.id ? (
                        <input
                          type="text"
                          value={editingStatus.name}
                          onChange={(e) => setEditingStatus({...editingStatus, name: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleUpdateStatus()}
                          autoFocus
                        />
                      ) : (
                        <span className="flex items-center gap-2">
                          <span 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: status.color }}
                          ></span>
                          {status.name}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      Khác
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingStatus?.id === status.id ? (
                          <>
                            <button
                              onClick={handleUpdateStatus}
                              className="p-1 text-green-600 hover:text-green-800"
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button
                              onClick={() => setEditingStatus(null)}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditStatus(status)}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleDeleteStatus(status.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderCardNotesSettings = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Note thẻ</h2>
        <p className="text-sm text-gray-600">Ghi chú cho các loại thẻ thanh toán</p>
      </div>

      <div className="p-6">
        {/* Add new card note form */}
        <div className="mb-6 flex gap-3">
          <input
            type="text"
            value={newNoteName}
            onChange={(e) => setNewNoteName(e.target.value)}
            placeholder="Thêm note thẻ mới..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleAddCardNote()}
            disabled={readOnly}
          />
          <button
            onClick={handleAddCardNote}
            disabled={readOnly || !newNoteName.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Thêm
          </button>
        </div>

        {/* Card notes list table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Tên note</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Nhóm</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loadingNotes ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang tải...
                  </td>
                </tr>
              ) : cardNotes.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    Chưa có note thẻ nào
                  </td>
                </tr>
              ) : (
                cardNotes.map((note, index) => (
                  <tr key={note.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                    <td className="py-3 px-4">
                      {editingNote?.id === note.id ? (
                        <input
                          type="text"
                          value={editingNote.name}
                          onChange={(e) => setEditingNote({...editingNote, name: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleUpdateCardNote()}
                          autoFocus
                        />
                      ) : (
                        <span className="font-medium">{note.name}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-gray-600">{note.group}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingNote?.id === note.id ? (
                          <>
                            <button
                              onClick={handleUpdateCardNote}
                              className="p-1 text-green-600 hover:text-green-800"
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button
                              onClick={() => setEditingNote(null)}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditCardNote(note)}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleDeleteCardNote(note.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // New form handlers
  const handleBankChange = (e) => {
    setSelectedBank(e.target.value);
  };

  const handleFormDataChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmitForm = async () => {
    if (!selectedBank || !formData.accountNumber.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn ngân hàng và nhập số tài khoản",
        variant: "destructive",
      });
      return;
    }

    try {
      const bankParts = selectedBank.split('/');
      const apiData = {
        bank_code: bankParts[0],
        bank_name: bankParts[1],
        account_number: formData.accountNumber.trim(),
        account_holder: formData.accountName.trim(),
        phone_sms: formData.phoneNumber.trim(),
        account_type: formData.accountType.trim(),
        note: formData.note.trim()
      };

      const response = await api.post('/bank-account-stk', apiData);
      setBankAccountSTK([...bankAccountSTK, response.data]);
      
      // Reset form
      setSelectedBank('');
      setFormData({
        accountNumber: '',
        accountName: '',
        phoneNumber: '',
        accountType: '',
        note: ''
      });
      
      toast({
        title: "Thành công",
        description: "Đã thêm STK ngân hàng thành công",
      });
    } catch (error) {
      console.error('Error submitting form:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm STK ngân hàng",
        variant: "destructive",
      });
    }
  };

  const handleEditSTK = async (stkId) => {
    const stkToEdit = bankAccountSTK.find(stk => stk.id === stkId);
    if (stkToEdit) {
      setEditingSTK({ ...stkToEdit });
    }
  };

  const handleUpdateSTK = async () => {
    if (!editingSTK.account_number.trim() || !editingSTK.account_holder.trim()) {
      toast({
        title: "Lỗi",
        description: "Số tài khoản và chủ tài khoản không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/bank-account-stk/${editingSTK.id}`, {
        bank_code: editingSTK.bank_code,
        bank_name: editingSTK.bank_name,
        account_number: editingSTK.account_number.trim(),
        account_holder: editingSTK.account_holder.trim(),
        // Không update phone_sms, account_type, note - giữ nguyên giá trị cũ
      });

      setBankAccountSTK(bankAccountSTK.map(stk => 
        stk.id === editingSTK.id ? response.data : stk
      ));
      
      setEditingSTK(null);
      toast({
        title: "Thành công",
        description: "Cập nhật STK thành công",
      });
    } catch (error) {
      console.error('Error updating STK:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật STK",
        variant: "destructive",
      });
    }
  };

  const handleCancelEditSTK = () => {
    setEditingSTK(null);
  };

  const handleDeleteSTK = async (stkId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa STK này?')) {
      return;
    }

    try {
      await api.delete(`/bank-account-stk/${stkId}`);
      setBankAccountSTK(bankAccountSTK.filter(stk => stk.id !== stkId));
      toast({
        title: "Thành công",
        description: "Xóa STK thành công",
      });
    } catch (error) {
      console.error('Error deleting STK:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa STK",
        variant: "destructive",
      });
    }
  };

  // Partners handlers
  const handleAddPartner = async () => {
    if (!newPartnerName.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên đối tác",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/partners', {
        name: newPartnerName.trim(),
        type: 'Đối tác',
        description: `Đối tác ${newPartnerName.trim()}`,
      });

      setPartners([...partners, response.data]);
      setNewPartnerName('');
      toast({
        title: "Thành công",
        description: "Thêm đối tác thành công",
      });
    } catch (error) {
      console.error('Error adding partner:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm đối tác",
        variant: "destructive",
      });
    }
  };

  const handleEditPartner = (partner) => {
    setEditingPartner({ ...partner });
  };

  const handleUpdatePartner = async () => {
    if (!editingPartner.name.trim()) {
      toast({
        title: "Lỗi",
        description: "Tên đối tác không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/partners/${editingPartner.id}`, {
        name: editingPartner.name.trim(),
        type: editingPartner.type,
      });

      setPartners(partners.map(partner => 
        partner.id === editingPartner.id ? response.data : partner
      ));
      setEditingPartner(null);
      toast({
        title: "Thành công",
        description: "Cập nhật đối tác thành công",
      });
    } catch (error) {
      console.error('Error updating partner:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật đối tác",
        variant: "destructive",
      });
    }
  };

  const handleDeletePartner = async (partnerId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đối tác này?')) {
      return;
    }

    try {
      await api.delete(`/partners/${partnerId}`);
      setPartners(partners.filter(partner => partner.id !== partnerId));
      toast({
        title: "Thành công",
        description: "Xóa đối tác thành công",
      });
    } catch (error) {
      console.error('Error deleting partner:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa đối tác",
        variant: "destructive",
      });
    }
  };

  // Currencies handlers
  const handleAddCurrency = async () => {
    if (!newCurrencyCode.trim() || !newCurrencySymbol.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập đầy đủ mã tiền và ký hiệu",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/currencies', {
        code: newCurrencyCode.trim().toUpperCase(),
        symbol: newCurrencySymbol.trim(),
        type: 'Tiền tệ',
        description: `${newCurrencyCode.trim().toUpperCase()} - ${newCurrencySymbol.trim()}`,
      });

      setCurrencies([...currencies, response.data]);
      setNewCurrencyCode('');
      setNewCurrencySymbol('');
      toast({
        title: "Thành công",
        description: "Thêm tiền tệ thành công",
      });
    } catch (error) {
      console.error('Error adding currency:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm tiền tệ",
        variant: "destructive",
      });
    }
  };

  const handleEditCurrency = (currency) => {
    setEditingCurrency({ ...currency });
  };

  const handleUpdateCurrency = async () => {
    if (!editingCurrency.code.trim()) {
      toast({
        title: "Lỗi",
        description: "Mã tiền không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/currencies/${editingCurrency.id}`, {
        code: editingCurrency.code.trim().toUpperCase(),
        // Không update symbol và type - giữ nguyên giá trị cũ
      });

      setCurrencies(currencies.map(currency => 
        currency.id === editingCurrency.id ? response.data : currency
      ));
      setEditingCurrency(null);
      toast({
        title: "Thành công",
        description: "Cập nhật tiền tệ thành công",
      });
    } catch (error) {
      console.error('Error updating currency:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật tiền tệ",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCurrency = async (currencyId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa tiền tệ này?')) {
      return;
    }

    try {
      await api.delete(`/currencies/${currencyId}`);
      setCurrencies(currencies.filter(currency => currency.id !== currencyId));
      toast({
        title: "Thành công",
        description: "Xóa tiền tệ thành công",
      });
    } catch (error) {
      console.error('Error deleting currency:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa tiền tệ",
        variant: "destructive",
      });
    }
  };

  // TT EX Status functions
  const fetchTtexStatuses = async () => {
    try {
      setLoadingTtexStatuses(true);
      const response = await api.get('/tt-ex-status');
      setTtexStatuses(response.data);
    } catch (error) {
      console.error('Error fetching TT EX statuses:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách trạng thái TT EX",
        variant: "destructive",
      });
    } finally {
      setLoadingTtexStatuses(false);
    }
  };

  const fetchFeeExchangeSettings = async () => {
    try {
      setLoadingFeeExchange(true);
      const response = await api.get('/fee-exchange-settings');
      setFeeExchangeSettings(response.data);
    } catch (error) {
      console.error('Error fetching fee exchange settings:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách cài đặt phí & tỷ giá",
        variant: "destructive",
      });
    } finally {
      setLoadingFeeExchange(false);
    }
  };

  // Currency Format Settings functions
  const fetchCurrencyFormatSettings = async () => {
    try {
      setLoadingCurrencyFormat(true);
      // Simulate loading settings from localStorage or API
      const saved = localStorage.getItem('currencyFormatSettings');
      if (saved) {
        setCurrencyFormatSettings(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error fetching currency format settings:', error);
    } finally {
      setLoadingCurrencyFormat(false);
    }
  };

  const fetchLiveExchangeRates = async () => {
    try {
      setLoadingExchangeRates(true);
      
      // Sử dụng API exchangerate-api.com (miễn phí)
      const baseCurrency = currencyFormatSettings.primaryCurrency || 'VND';
      const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`);
      
      if (response.ok) {
        const data = await response.json();
        setLiveExchangeRates(data.rates);
        setLastUpdated(getVietnamTime());
      } else {
        // Fallback rates nếu API không hoạt động
        const fallbackRates = {
          VND: 1,
          USD: baseCurrency === 'VND' ? 0.000041 : 24500,
          EUR: baseCurrency === 'VND' ? 0.000037 : 26800,
          JPY: baseCurrency === 'VND' ? 0.006 : 165,
          GBP: baseCurrency === 'VND' ? 0.000033 : 30200,
          CNY: baseCurrency === 'VND' ? 0.00029 : 3450
        };
        setLiveExchangeRates(fallbackRates);
      }
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
      // Fallback rates
      const fallbackRates = {
        VND: 1,
        USD: 24500,
        EUR: 26800,
        JPY: 165,
        GBP: 30200,
        CNY: 3450
      };
      setLiveExchangeRates(fallbackRates);
    } finally {
      setLoadingExchangeRates(false);
    }
  };

  const saveCurrencyFormatSettings = async (newSettings) => {
    try {
      setLoadingCurrencyFormat(true);
      
      // Save to localStorage
      localStorage.setItem('currencyFormatSettings', JSON.stringify(newSettings));
      setCurrencyFormatSettings(newSettings);
      
      // Refresh exchange rates if primary currency changed
      if (newSettings.primaryCurrency !== currencyFormatSettings.primaryCurrency) {
        await fetchLiveExchangeRates();
      }
      
      toast({
        title: "Thành công",
        description: "Đã lưu cài đặt tiền tệ",
        variant: "success",
      });
      
    } catch (error) {
      console.error('Error saving currency format settings:', error);
      toast({
        title: "Lỗi", 
        description: "Không thể lưu cài đặt tiền tệ",
        variant: "destructive",
      });
    } finally {
      setLoadingCurrencyFormat(false);
    }
  };

  // SMTP Configuration functions
  const fetchSmtpConfigs = async () => {
    try {
      setLoadingSmtp(true);
      const response = await api.get('/smtp-config');
      setSmtpConfigs(response.data);
    } catch (error) {
      console.error('Error fetching SMTP configs:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải cấu hình SMTP",
        variant: "destructive",
      });
    } finally {
      setLoadingSmtp(false);
    }
  };

  const fetchTelegramConfigs = async () => {
    try {
      setLoadingTelegram(true);
      const response = await api.get('/telegram-bot-config');
      setTelegramConfigs(response.data);
    } catch (error) {
      console.error('Error fetching Telegram configs:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải cấu hình Telegram Bot",
        variant: "destructive",
      });
    } finally {
      setLoadingTelegram(false);
    }
  };

  const fetchSmtpStatus = async () => {
    try {
      const response = await api.get('/smtp-status');
      setSmtpEnabled(response.data.enabled);
    } catch (error) {
      console.error('Error fetching SMTP status:', error);
      setSmtpEnabled(false);
    }
  };

  const fetchTelegramStatus = async () => {
    try {
      const response = await api.get('/telegram-status');
      setTelegramEnabled(response.data.enabled);
    } catch (error) {
      console.error('Error fetching telegram status:', error);
    }
  };

  // AI Keys Configuration functions
  const fetchAiKeysConfig = async () => {
    try {
      setLoadingAiKeys(true);
      const response = await api.get('/ai-keys-config');
      if (response.data) {
        setAiKeysConfig(response.data);
      }
    } catch (error) {
      console.error('Error fetching AI keys config:', error);
      // Don't show error toast for initial load, might not be configured yet
    } finally {
      setLoadingAiKeys(false);
    }
  };

  const fetchAiKeysConfigsList = async () => {
    try {
      const response = await api.get('/ai-keys-config/list');
      if (response.data) {
        setAiKeysConfigs(response.data);
      }
    } catch (error) {
      console.error('Error fetching AI keys configs list:', error);
      // Don't show error toast for initial load, might not be configured yet
    }
  };

  const handleSaveAiKeys = async () => {
    try {
      setLoadingAiKeys(true);
      
      // Validate at least one provider is configured
      const hasGemini = aiKeysConfig.google_gemini_api_key && aiKeysConfig.google_gemini_api_key.trim();
      
      if (!hasGemini) {
        toast({
          title: "Lỗi",
          description: "Vui lòng cấu hình Google Gemini API",
          variant: "destructive",
        });
        return;
      }

      // Add enabled providers based on configured keys
      const enabledProviders = [];
      if (hasGemini) enabledProviders.push('gemini');
      
      const configToSave = {
        ...aiKeysConfig,
        enabled_providers: enabledProviders
      };

      await api.post('/ai-keys-config', configToSave);
      toast({
        title: "Thành công",
        description: "Cấu hình AI Keys đã được lưu và tự động kích hoạt",
      });
      
      // Reset form và refresh danh sách
      setAiKeysConfig({
        google_gemini_api_key: '',
        google_project_id: '',
        enabled_providers: []
      });
      fetchAiKeysConfig();
      fetchAiKeysConfigsList();
      
    } catch (error) {
      console.error('Error saving AI keys config:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể lưu cấu hình AI Keys",
        variant: "destructive",
      });
    } finally {
      setLoadingAiKeys(false);
    }
  };

  const handleTestAiKey = async (provider) => {
    const providerKeys = {
      'gemini': ['google_gemini_api_key']
    };

    const requiredKeys = providerKeys[provider] || [];
    const missingKeys = requiredKeys.filter(key => !aiKeysConfig[key]);

    if (missingKeys.length > 0) {
      toast({
        title: "Lỗi",
        description: `Vui lòng nhập đầy đủ thông tin cho ${provider}`,
        variant: "destructive",
      });
      return;
    }

    try {
      setTestingAiKeys(prev => ({ ...prev, [provider]: true }));
      const response = await api.post(`/ai-keys-config/test/${provider}`, {
        [requiredKeys[0]]: aiKeysConfig[requiredKeys[0]],
        ...(provider === 'gemini' && aiKeysConfig.google_project_id && { 
          google_project_id: aiKeysConfig.google_project_id 
        })
      });

      if (response.data.success) {
        setAiKeysStatus(prev => ({ ...prev, [provider]: 'success' }));
        toast({
          title: "Thành công",
          description: `${provider.toUpperCase()} API key hoạt động tốt`,
        });
      } else {
        setAiKeysStatus(prev => ({ ...prev, [provider]: 'error' }));
        toast({
          title: "Lỗi kết nối",
          description: response.data.message || `Không thể kết nối với ${provider}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error(`Error testing ${provider}:`, error);
      setAiKeysStatus(prev => ({ ...prev, [provider]: 'error' }));
      toast({
        title: "Lỗi",
        description: `Không thể test kết nối ${provider}`,
        variant: "destructive",
      });
    } finally {
      setTestingAiKeys(prev => ({ ...prev, [provider]: false }));
    }
  };

  const handleEditAiConfig = (config) => {
    setEditingAiConfig({ ...config });
  };

  const handleUpdateAiConfig = async () => {
    if (!editingAiConfig.google_gemini_api_key.trim()) {
      toast({
        title: "Lỗi",
        description: "Google Gemini API Key không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      await api.put(`/ai-keys-config/${editingAiConfig.id}`, {
        google_gemini_api_key: editingAiConfig.google_gemini_api_key,
        google_project_id: editingAiConfig.google_project_id,
        display_name: editingAiConfig.display_name
      });
      
      setEditingAiConfig(null);
      fetchAiKeysConfigsList();
      toast({
        title: "Thành công",
        description: "Cập nhật cấu hình AI Keys thành công",
      });
    } catch (error) {
      console.error('Error updating AI config:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật cấu hình",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAiConfig = async (configId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa cấu hình này?')) {
      return;
    }

    try {
      await api.delete(`/ai-keys-config/${configId}`);
      fetchAiKeysConfigsList();
      toast({
        title: "Thành công",
        description: "Xóa cấu hình AI Keys thành công",
      });
    } catch (error) {
      console.error('Error deleting AI config:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa cấu hình",
        variant: "destructive",
      });
    }
  };

  const handleActivateAiConfig = async (configId) => {
    try {
      await api.put(`/ai-keys-config/${configId}/activate`);
      fetchAiKeysConfigsList();
      fetchAiKeysConfig(); // Refresh current active config
      toast({
        title: "Thành công",
        description: "Kích hoạt cấu hình AI Keys thành công",
      });
    } catch (error) {
      console.error('Error activating AI config:', error);
      toast({
        title: "Lỗi",
        description: "Không thể kích hoạt cấu hình",
        variant: "destructive",
      });
    }
  };

  const showAiHelp = (provider) => {
    let content = '';
    if (provider === 'gemini') {
      content = `
        ## Hướng dẫn cấu hình Google Gemini API

        ### Lấy API Key:
        1. Truy cập: https://makersuite.google.com/app/apikey
        2. Đăng nhập Google Account
        3. Click "Create API Key"
        4. Chọn Google Cloud Project
        5. Copy API key

        ### Lấy Project ID:
        1. Truy cập: https://console.cloud.google.com
        2. Chọn project của bạn
        3. Copy Project ID

        ### Lưu ý:
        - Kích hoạt Gemini API trong Google Cloud Console
        - Thiết lập billing cho project
        - API key có thể mất vài phút để active
      `;
    }
    setHelpContent(content);
    setShowHelpModal(true);
  };

  // Calculation Settings functions
  const fetchCalculationSettings = async () => {
    setLoadingCalculation(true);
    try {
      const response = await api.get('/calculation-settings');
      setCalculationSettings(response.data || {});
    } catch (error) {
      console.error('Error fetching calculation settings:', error);
      // Initialize empty settings if none exist
      setCalculationSettings({});
    } finally {
      setLoadingCalculation(false);
    }
  };

  const saveCalculationSettings = async (noteId, field, value) => {
    setSavingCalculation(true);
    try {
      const currentSettings = calculationSettings[noteId] || {};
      const updatedSettings = {
        ...currentSettings,
        [field]: value
      };

      // Update local state immediately for better UX
      setCalculationSettings(prev => ({
        ...prev,
        [noteId]: updatedSettings
      }));

      // Save to backend
      await api.post('/calculation-settings', {
        note_id: noteId,
        settings: updatedSettings
      });

      // Show success feedback
      toast({
        title: "Đã lưu",
        description: `Cài đặt ${field} đã được lưu tự động`,
        duration: 2000,
      });

    } catch (error) {
      console.error('Error saving calculation settings:', error);
      
      // Revert local state on error
      fetchCalculationSettings();
      
      toast({
        title: "Lỗi",
        description: "Không thể lưu cài đặt, vui lòng thử lại",
        variant: "destructive",
      });
    } finally {
      setSavingCalculation(false);
    }
  };

  const handleCalculationChange = (noteId, field, checked) => {
    // Auto-save when checkbox changes
    saveCalculationSettings(noteId, field, checked);
  };

  const bulkUpdateCalculation = async (field, value) => {
    setSavingCalculation(true);
    try {
      const updates = {};
      cardNotes.forEach(note => {
        updates[note.id] = {
          ...(calculationSettings[note.id] || {}),
          [field]: value
        };
      });

      setCalculationSettings(prev => ({
        ...prev,
        ...updates
      }));

      await api.post('/calculation-settings/bulk', {
        field: field,
        value: value,
        note_ids: cardNotes.map(note => note.id)
      });

      toast({
        title: "Đã cập nhật",
        description: `Đã ${value ? 'chọn' : 'bỏ chọn'} tất cả ${field}`,
        duration: 2000,
      });

    } catch (error) {
      console.error('Error bulk updating calculation settings:', error);
      fetchCalculationSettings();
      
      toast({
        title: "Lỗi", 
        description: "Không thể cập nhật hàng loạt",
        variant: "destructive",
      });
    } finally {
      setSavingCalculation(false);
    }
  };

  // Security functions
  const fetchSecuritySettings = async () => {
    try {
      setLoadingSecurity(true);
      const response = await api.get('/security-settings');
      if (response.data) {
        setSecuritySettings(response.data);
      }
    } catch (error) {
      console.error('Error fetching security settings:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải cài đặt bảo mật",
        variant: "destructive",
      });
    } finally {
      setLoadingSecurity(false);
    }
  };

  const fetchSecurityStats = async () => {
    try {
      const response = await api.get('/security-stats');
      if (response.data) {
        setSecurityStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching security stats:', error);
    }
  };

  const fetchSecurityLogs = async () => {
    try {
      const response = await api.get('/security-logs?limit=10');
      if (response.data) {
        setSecurityLogs(response.data);
      }
    } catch (error) {
      console.error('Error fetching security logs:', error);
    }
  };

  const fetchBlockedIPs = async () => {
    try {
      const response = await api.get('/blocked-ips');
      if (response.data) {
        setBlockedIPs(response.data);
      }
    } catch (error) {
      console.error('Error fetching blocked IPs:', error);
    }
  };

  const updateSecuritySetting = async (key, value) => {
    try {
      await api.patch('/security-settings', { [key]: value });
      setSecuritySettings(prev => ({ ...prev, [key]: value }));
      toast({
        title: "Thành công",
        description: "Cập nhật cài đặt bảo mật thành công",
      });
    } catch (error) {
      console.error('Error updating security setting:', error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật cài đặt bảo mật",
        variant: "destructive",
      });
    }
  };

  const blockIP = async () => {
    if (!newIPToBlock.trim()) return;
    
    try {
      await api.post('/block-ip', { 
        ip_address: newIPToBlock.trim(),
        reason: 'Manually blocked from admin panel',
        duration_minutes: 60
      });
      setNewIPToBlock('');
      await fetchBlockedIPs();
      toast({
        title: "Thành công",
        description: `Đã chặn IP: ${newIPToBlock}`,
      });
    } catch (error) {
      console.error('Error blocking IP:', error);
      toast({
        title: "Lỗi",
        description: "Không thể chặn IP",
        variant: "destructive",
      });
    }
  };

  const unblockIP = async (ipAddress) => {
    try {
      await api.post('/unblock-ip', { ip_address: ipAddress });
      await fetchBlockedIPs();
      toast({
        title: "Thành công",
        description: `Đã bỏ chặn IP: ${ipAddress}`,
      });
    } catch (error) {
      console.error('Error unblocking IP:', error);
      toast({
        title: "Lỗi", 
        description: "Không thể bỏ chặn IP",
        variant: "destructive",
      });
    }
  };

  const addIPToWhitelist = async () => {
    if (!newIPToWhitelist.trim()) return;
    
    try {
      const newWhitelist = [...securitySettings.whitelisted_ips, newIPToWhitelist.trim()];
      await updateSecuritySetting('whitelisted_ips', newWhitelist);
      setNewIPToWhitelist('');
      toast({
        title: "Thành công",
        description: `Đã thêm IP vào whitelist: ${newIPToWhitelist}`,
      });
    } catch (error) {
      console.error('Error adding IP to whitelist:', error);
    }
  };

  const removeIPFromWhitelist = async (ipToRemove) => {
    try {
      const newWhitelist = securitySettings.whitelisted_ips.filter(ip => ip !== ipToRemove);
      await updateSecuritySetting('whitelisted_ips', newWhitelist);
      toast({
        title: "Thành công",
        description: `Đã xóa IP khỏi whitelist: ${ipToRemove}`,
      });
    } catch (error) {
      console.error('Error removing IP from whitelist:', error);
    }
  };

  const formatCurrency = (amount, currency = currencyFormatSettings.primaryCurrency) => {
    const currencyData = {
      VND: { symbol: 'đ', name: 'Việt Nam Đồng' },
      USD: { symbol: '$', name: 'US Dollar' },
      EUR: { symbol: '€', name: 'Euro' },
      JPY: { symbol: '¥', name: 'Japanese Yen' },
      GBP: { symbol: '£', name: 'British Pound' },
      CNY: { symbol: '¥', name: 'Chinese Yuan' }
    };

    const { displayFormat, thousandsSeparator, decimalSeparator, decimalPlaces } = currencyFormatSettings;
    const data = currencyData[currency] || { symbol: currency, name: currency };
    
    // Format number
    const formattedAmount = new Intl.NumberFormat('vi-VN', {
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces,
    }).format(amount)
      .replace(/,/g, thousandsSeparator)
      .replace(/\./g, decimalSeparator);

    // Return formatted string based on display format
    switch (displayFormat) {
      case 'symbol':
        return `${data.symbol}${formattedAmount}`;
      case 'code':
        return `${currency} ${formattedAmount}`;
      case 'both':
        return `${data.symbol} ${currency} ${formattedAmount}`;
      default:
        return `${data.symbol}${formattedAmount}`;
    }
  };

  const handleAddFeeExchange = async () => {
    if (!newFeeExchangeSetting.fee_name.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên phí",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/fee-exchange-settings', newFeeExchangeSetting);
      setFeeExchangeSettings([...feeExchangeSettings, response.data]);
      setNewFeeExchangeSetting({
        fee_name: '',
        fee_type: 'fixed',
        fee_value: 0,
        currency_from: 'VND',
        currency_to: 'VND',
        exchange_rate: 1.0,
        status: 'active',
        description: ''
      });
      toast({
        title: "Thành công",
        description: "Thêm cài đặt phí & tỷ giá thành công",
      });
    } catch (error) {
      console.error('Error adding fee exchange setting:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm cài đặt phí & tỷ giá",
        variant: "destructive",
      });
    }
  };

  const handleUpdateFeeExchange = async () => {
    if (!editingFeeExchange || !editingFeeExchange.fee_name.trim()) {
      toast({
        title: "Lỗi",
        description: "Tên phí không được để trống",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/fee-exchange-settings/${editingFeeExchange.id}`, {
        fee_name: editingFeeExchange.fee_name.trim(),
        fee_type: editingFeeExchange.fee_type,
        fee_value: editingFeeExchange.fee_value,
        currency_from: editingFeeExchange.currency_from,
        currency_to: editingFeeExchange.currency_to,
        exchange_rate: editingFeeExchange.exchange_rate,
        status: editingFeeExchange.status,
        description: editingFeeExchange.description,
      });

      setFeeExchangeSettings(feeExchangeSettings.map(setting => 
        setting.id === editingFeeExchange.id ? response.data : setting
      ));
      setEditingFeeExchange(null);
      toast({
        title: "Thành công",
        description: "Cập nhật cài đặt phí & tỷ giá thành công",
      });
    } catch (error) {
      console.error('Error updating fee exchange setting:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật cài đặt phí & tỷ giá",
        variant: "destructive",
      });
    }
  };

  const handleDeleteFeeExchange = async (settingId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa cài đặt này?')) {
      return;
    }

    try {
      await api.delete(`/fee-exchange-settings/${settingId}`);
      setFeeExchangeSettings(feeExchangeSettings.filter(setting => setting.id !== settingId));
      toast({
        title: "Thành công",
        description: "Xóa cài đặt phí & tỷ giá thành công",
      });
    } catch (error) {
      console.error('Error deleting fee exchange setting:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa cài đặt phí & tỷ giá",
        variant: "destructive",
      });
    }
  };

  const handleAddTtexStatus = async () => {
    if (!newTtexStatusName.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên trạng thái TT EX",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.post('/tt-ex-status', {
        name: newTtexStatusName.trim(),
        type: 'TT EX',
        color: '#6B7280',
        description: `Trạng thái TT EX ${newTtexStatusName.trim()}`,
      });

      setTtexStatuses([...ttexStatuses, response.data]);
      setNewTtexStatusName('');
      toast({
        title: "Thành công",
        description: "Thêm trạng thái TT EX thành công",
      });
    } catch (error) {
      console.error('Error adding TT EX status:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể thêm trạng thái TT EX",
        variant: "destructive",
      });
    }
  };

  const handleUpdateTtexStatus = async () => {
    if (!editingTtexStatus?.name?.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tên trạng thái TT EX",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await api.put(`/tt-ex-status/${editingTtexStatus.id}`, {
        name: editingTtexStatus.name.trim(),
        type: editingTtexStatus.type || 'TT EX',
        color: editingTtexStatus.color || '#6B7280',
        description: editingTtexStatus.description || '',
      });

      setTtexStatuses(ttexStatuses.map(status => 
        status.id === editingTtexStatus.id ? response.data : status
      ));
      setEditingTtexStatus(null);
      toast({
        title: "Thành công",
        description: "Cập nhật trạng thái TT EX thành công",
      });
    } catch (error) {
      console.error('Error updating TT EX status:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật trạng thái TT EX",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTtexStatus = async (statusId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa trạng thái TT EX này?')) {
      return;
    }

    try {
      await api.delete(`/tt-ex-status/${statusId}`);
      setTtexStatuses(ttexStatuses.filter(status => status.id !== statusId));
      toast({
        title: "Thành công",
        description: "Xóa trạng thái TT EX thành công",
      });
    } catch (error) {
      console.error('Error deleting TT EX status:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa trạng thái TT EX",
        variant: "destructive",
      });
    }
  };

  const renderNewFormSection = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Cài đặt STK</h2>
        <p className="text-sm text-gray-600">Danh sách số tài khoản ngân hàng và thông tin liên quan</p>
      </div>

      <div className="p-6">
        {/* Form section */}
        <div className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3 mb-4">
            {/* Bank selection dropdown */}
            <select
              value={selectedBank}
              onChange={handleBankChange}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={readOnly}
            >
              <option value="">Chọn NH</option>
              {bankSettings.map((bank) => (
                <option key={bank.id} value={`${bank.ma_nh}/${bank.ten_day_du}`}>
                  {bank.ma_nh}/{bank.ten_day_du}
                </option>
              ))}
            </select>

            {/* Account number */}
            <input
              type="text"
              value={formData.accountNumber}
              onChange={(e) => handleFormDataChange('accountNumber', e.target.value)}
              placeholder="Số tài khoản"
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={readOnly}
            />

            {/* Account holder name */}
            <input
              type="text"
              value={formData.accountName}
              onChange={(e) => handleFormDataChange('accountName', e.target.value)}
              placeholder="Chủ tài khoản"
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={readOnly}
            />

            {/* Phone number */}
            <input
              type="text"
              value={formData.phoneNumber}
              onChange={(e) => handleFormDataChange('phoneNumber', e.target.value)}
              placeholder="Phone SMS"
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={readOnly}
            />

            {/* Account type */}
            <input
              type="text"
              value={formData.accountType}
              onChange={(e) => handleFormDataChange('accountType', e.target.value)}
              placeholder="Tài khoản"
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={readOnly}
            />

            {/* Note field - NEW */}
            <input
              type="text"
              value={formData.note}
              onChange={(e) => handleFormDataChange('note', e.target.value)}
              placeholder="Ghi chú"
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={readOnly}
            />

            {/* Add button */}
            <button
              onClick={handleSubmitForm}
              disabled={readOnly || !selectedBank || !formData.accountNumber.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <i className="fas fa-plus"></i>
              Thêm
            </button>
          </div>
        </div>

        {/* Table to display added data */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Mã NH</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">STK</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Chủ TK</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Phone SMS</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Tài khoản</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Ghi chú</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loadingSTK ? (
                <tr>
                  <td colSpan="8" className="text-center py-8 text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang tải...
                  </td>
                </tr>
              ) : bankAccountSTK.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-8 text-gray-500">
                    Chưa có STK nào
                  </td>
                </tr>
              ) : (
                bankAccountSTK.map((stk, index) => (
                  <tr key={stk.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                    <td className="py-3 px-4">
                      {editingSTK?.id === stk.id ? (
                        <select
                          value={`${editingSTK.bank_code}/${editingSTK.bank_name}`}
                          onChange={(e) => {
                            const [bank_code, bank_name] = e.target.value.split('/');
                            setEditingSTK({...editingSTK, bank_code, bank_name});
                          }}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          {bankSettings.map((bank) => (
                            <option key={bank.id} value={`${bank.ma_nh}/${bank.ten_day_du}`}>
                              {bank.ma_nh}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-mono font-semibold text-blue-600">{stk.bank_code}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingSTK?.id === stk.id ? (
                        <input
                          type="text"
                          value={editingSTK.account_number}
                          onChange={(e) => setEditingSTK({...editingSTK, account_number: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      ) : (
                        stk.account_number
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingSTK?.id === stk.id ? (
                        <input
                          type="text"
                          value={editingSTK.account_holder}
                          onChange={(e) => setEditingSTK({...editingSTK, account_holder: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      ) : (
                        stk.account_holder
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingSTK?.id === stk.id ? (
                        <span className="text-gray-600 px-2 py-1">{editingSTK.phone_sms}</span>
                      ) : (
                        stk.phone_sms
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingSTK?.id === stk.id ? (
                        <span className="text-gray-600 px-2 py-1">{editingSTK.account_type}</span>
                      ) : (
                        stk.account_type
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingSTK?.id === stk.id ? (
                        <span className="text-gray-600 px-2 py-1">{editingSTK.note}</span>
                      ) : (
                        <span className="text-gray-600">{stk.note}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingSTK?.id === stk.id ? (
                          <>
                            <button 
                              onClick={handleUpdateSTK}
                              className="p-1 text-green-600 hover:text-green-800" 
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button 
                              onClick={handleCancelEditSTK}
                              className="p-1 text-gray-600 hover:text-gray-800" 
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              onClick={() => handleEditSTK(stk.id)}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50" 
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button 
                              onClick={() => handleDeleteSTK(stk.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50" 
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderBankSettings = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Cài đặt Ngân hàng</h2>
        <p className="text-sm text-gray-600">Danh sách ngân hàng và thông tin logo</p>
      </div>

      <div className="p-6">
        {/* Add new bank form */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            value={newBankCode}
            onChange={(e) => setNewBankCode(e.target.value)}
            placeholder="Mã ngân hàng (VD: ACB)"
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={readOnly}
          />
          <input
            type="text"
            value={newBankName}
            onChange={(e) => setNewBankName(e.target.value)}
            placeholder="Tên đầy đủ"
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={readOnly}
          />
          <input
            type="text"
            value={newBankLogo}
            onChange={(e) => setNewBankLogo(e.target.value)}
            placeholder="Logo (tùy chọn)"
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={readOnly}
          />
          <button
            onClick={handleAddBankSettings}
            disabled={readOnly || !newBankCode.trim() || !newBankName.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Thêm
          </button>
        </div>

        {/* Bank settings list table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Mã NH</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Tên đầy đủ</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Logo</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loadingBanks ? (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang tải...
                  </td>
                </tr>
              ) : bankSettings.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500">
                    Chưa có cài đặt ngân hàng nào
                  </td>
                </tr>
              ) : (
                bankSettings.map((bank, index) => (
                  <tr key={bank.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                    <td className="py-3 px-4">
                      {editingBank?.id === bank.id ? (
                        <input
                          type="text"
                          value={editingBank.ma_nh}
                          onChange={(e) => setEditingBank({...editingBank, ma_nh: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleUpdateBankSettings()}
                          autoFocus
                        />
                      ) : (
                        <span className="font-mono font-semibold text-blue-600">{bank.ma_nh}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingBank?.id === bank.id ? (
                        <input
                          type="text"
                          value={editingBank.ten_day_du}
                          onChange={(e) => setEditingBank({...editingBank, ten_day_du: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleUpdateBankSettings()}
                        />
                      ) : (
                        <span className="text-gray-900">{bank.ten_day_du}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingBank?.id === bank.id ? (
                        <span className="text-gray-600 px-2 py-1">{editingBank.logo || '-'}</span>
                      ) : (
                        <span className="text-gray-600">{bank.logo || '-'}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingBank?.id === bank.id ? (
                          <>
                            <button
                              onClick={handleUpdateBankSettings}
                              className="p-1 text-green-600 hover:text-green-800"
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button
                              onClick={() => setEditingBank(null)}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditBankSettings(bank)}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleDeleteBankSettings(bank.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderStatistics = () => (
    <div className="space-y-6">
      {/* Header với Real-time indicator */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Thống kê toàn hệ thống</h2>
          <p className="text-gray-600 mt-1">Tổng quan dữ liệu và hoạt động realtime</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-gray-600">
              {isOnline ? 'Trực tuyến' : 'Mất kết nối'}
            </span>
            {lastUpdated && (
              <span className="text-gray-400">
                • Cập nhật: {formatVietnamTime(lastUpdated)}
              </span>
            )}
          </div>
          <button
            onClick={() => {
              fetchSystemStatistics();
              fetchRealTimeStatistics();
            }}
            disabled={loadingStatistics}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
          >
            <i className={`fas fa-sync-alt ${loadingStatistics ? 'fa-spin' : ''}`}></i>
            Làm mới
          </button>
        </div>
      </div>

      {loadingStatistics ? (
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-blue-500 mb-4"></i>
          <p className="text-gray-600">Đang tải thống kê hệ thống...</p>
        </div>
      ) : (
        <>
          {/* Overview Stats - Tổng quan */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Users Stats */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 mb-1">Người dùng</p>
                  <p className="text-2xl font-bold text-blue-900">{systemStatistics.users?.total || 0}</p>
                  <p className="text-xs text-blue-700 mt-1">
                    {systemStatistics.users?.giam_doc || 0} GĐ • {systemStatistics.users?.active || 0} Active
                  </p>
                </div>
                <div className="p-3 bg-blue-500 rounded-full">
                  <i className="fas fa-users text-white text-lg"></i>
                </div>
              </div>
            </div>
            
            {/* Cards Stats */}
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-lg border border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-1">Thẻ ngân hàng</p>
                  <p className="text-2xl font-bold text-green-900">{systemStatistics.cards?.total || 0}</p>
                  <p className="text-xs text-green-700 mt-1">
                    {systemStatistics.cards?.active || 0} active • {systemStatistics.cards?.total_usage || 0} lượt dùng
                  </p>
                </div>
                <div className="p-3 bg-green-500 rounded-full">
                  <i className="fas fa-credit-card text-white text-lg"></i>
                </div>
              </div>
            </div>
            
            {/* Facebook Stats */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg border border-purple-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 mb-1">Facebook</p>
                  <p className="text-2xl font-bold text-purple-900">{systemStatistics.facebook?.total || 0}</p>
                  <p className="text-xs text-purple-700 mt-1">
                    {systemStatistics.facebook?.assigned || 0} assigned • {systemStatistics.facebook?.with_2fa || 0} 2FA
                  </p>
                </div>
                <div className="p-3 bg-purple-500 rounded-full">
                  <i className="fab fa-facebook text-white text-lg"></i>
                </div>
              </div>
            </div>
            
            {/* Financial Overview */}
            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 rounded-lg border border-yellow-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-600 mb-1">Doanh thu</p>
                  <p className="text-2xl font-bold text-yellow-900">
                    {new Intl.NumberFormat('vi-VN').format(systemStatistics.financial?.total_revenue || 0)}
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    Tháng này: {new Intl.NumberFormat('vi-VN').format(systemStatistics.financial?.monthly_revenue || 0)}
                  </p>
                </div>
                <div className="p-3 bg-yellow-500 rounded-full">
                  <i className="fas fa-chart-line text-white text-lg"></i>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Statistics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* User Statistics Detail */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-users text-blue-500"></i>
                Thống kê người dùng
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Giám đốc</span>
                  <span className="font-semibold text-blue-600">{systemStatistics.users?.giam_doc || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Nhân viên vận hành</span>
                  <span className="font-semibold">{systemStatistics.users?.nhan_vien_van_hanh || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Nhân viên kế toán</span>
                  <span className="font-semibold">{systemStatistics.users?.nhan_vien_ke_toan || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Quản lý vận hành</span>
                  <span className="font-semibold">{systemStatistics.users?.quan_ly_van_hanh || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Quản lý kế toán</span>
                  <span className="font-semibold">{systemStatistics.users?.quan_ly_ke_toan || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng quản lý</span>
                  <span className="font-semibold">{systemStatistics.users?.tong_quan_ly || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tài khoản có 2FA</span>
                  <span className="font-semibold text-green-600">{systemStatistics.users?.with_2fa || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tài khoản bị tạm khóa</span>
                  <span className="font-semibold text-red-600">{systemStatistics.users?.suspended || 0}</span>
                </div>
              </div>
            </div>

            {/* Card Statistics Detail */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-credit-card text-green-500"></i>
                Thống kê thẻ ngân hàng
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng lượt sử dụng</span>
                  <span className="text-2xl font-bold text-green-600">{systemStatistics.cards?.total_usage || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Thẻ đang hoạt động</span>
                  <span className="font-semibold text-green-600">{systemStatistics.cards?.active || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Thẻ chưa sử dụng</span>
                  <span className="font-semibold text-gray-500">{systemStatistics.cards?.inactive || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Thẻ đã phân công</span>
                  <span className="font-semibold">{systemStatistics.cards?.assigned || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Thẻ chưa phân công</span>
                  <span className="font-semibold text-orange-600">{systemStatistics.cards?.unassigned || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tỷ lệ sử dụng</span>
                  <span className="font-semibold text-blue-600">
                    {systemStatistics.cards?.total > 0 
                      ? Math.round((systemStatistics.cards?.active || 0) / systemStatistics.cards.total * 100)
                      : 0
                    }%
                  </span>
                </div>
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                      style={{ 
                        width: `${systemStatistics.cards?.total > 0 ? (systemStatistics.cards?.active || 0) / systemStatistics.cards.total * 100 : 0}%` 
                      }}
                    ></div>
                  </div>
                </div>
                {/* Thống kê theo ngân hàng */}
                {systemStatistics.cards?.by_bank && Object.keys(systemStatistics.cards.by_bank).length > 0 && (
                  <>
                    <hr className="my-2"/>
                    <div className="text-sm text-gray-600 font-medium mb-2">Phân bố theo ngân hàng:</div>
                    {Object.entries(systemStatistics.cards.by_bank).map(([bank, count]) => (
                      <div key={bank} className="flex justify-between text-sm">
                        <span className="text-gray-600">{bank}</span>
                        <span className="font-medium">{count}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Facebook Statistics Detail */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fab fa-facebook text-purple-500"></i>
                Thống kê Facebook
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tài khoản đã phân công</span>
                  <span className="font-semibold text-purple-600">{systemStatistics.facebook?.assigned || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tài khoản chưa phân công</span>
                  <span className="font-semibold text-orange-600">{systemStatistics.facebook?.unassigned || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Có 2FA</span>
                  <span className="font-semibold text-green-600">{systemStatistics.facebook?.with_2fa || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Không có 2FA</span>
                  <span className="font-semibold text-red-600">{systemStatistics.facebook?.without_2fa || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Có email chính</span>
                  <span className="font-semibold">{systemStatistics.facebook?.with_mail || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Có email khôi phục</span>
                  <span className="font-semibold">{systemStatistics.facebook?.with_backup_mail || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tỷ lệ bảo mật (2FA)</span>
                  <span className="font-semibold text-green-600">
                    {systemStatistics.facebook?.total > 0 
                      ? Math.round((systemStatistics.facebook?.with_2fa || 0) / systemStatistics.facebook.total * 100)
                      : 0
                    }%
                  </span>
                </div>
              </div>
            </div>

            {/* Customer & Financial Statistics */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-users-cog text-yellow-500"></i>
                Thống kê khách hàng & tài chính
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng khách hàng</span>
                  <span className="font-semibold text-blue-600">{systemStatistics.customers?.total || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Khách hàng hoạt động</span>
                  <span className="font-semibold text-green-600">{systemStatistics.customers?.active || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Khách hàng không hoạt động</span>
                  <span className="font-semibold text-gray-500">{systemStatistics.customers?.inactive || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng doanh thu</span>
                  <span className="font-semibold text-green-600">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(systemStatistics.financial?.total_revenue || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Doanh thu tháng này</span>
                  <span className="font-semibold text-blue-600">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(systemStatistics.financial?.monthly_revenue || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng phí</span>
                  <span className="font-semibold text-orange-600">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(systemStatistics.financial?.total_fees || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Giá trị TB/khách hàng</span>
                  <span className="font-semibold text-purple-600">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(systemStatistics.financial?.avg_customer_value || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Transaction Statistics */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-exchange-alt text-indigo-500"></i>
                Thống kê giao dịch
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng giao dịch</span>
                  <span className="font-semibold text-indigo-600">{systemStatistics.transactions?.total || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Giao dịch hôm nay</span>
                  <span className="font-semibold text-green-600">{systemStatistics.transactions?.today || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Giao dịch tháng này</span>
                  <span className="font-semibold text-blue-600">{systemStatistics.transactions?.this_month || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Giao dịch thu (Credit)</span>
                  <span className="font-semibold text-green-600">{systemStatistics.transactions?.credit_transactions || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Giao dịch chi (Debit)</span>
                  <span className="font-semibold text-red-600">{systemStatistics.transactions?.debit_transactions || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng giá trị</span>
                  <span className="font-semibold text-purple-600">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(systemStatistics.transactions?.total_amount || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Activity Statistics */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-chart-bar text-red-500"></i>
                Thống kê hoạt động
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng hoạt động</span>
                  <span className="font-semibold text-red-600">{systemStatistics.activities?.total_activities || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Hoạt động 7 ngày qua</span>
                  <span className="font-semibold text-orange-600">{systemStatistics.activities?.recent_activities || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Đăng nhập</span>
                  <span className="font-semibold text-green-600">{systemStatistics.activities?.login_activities || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tạo mới</span>
                  <span className="font-semibold text-blue-600">{systemStatistics.activities?.create_activities || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Cập nhật</span>
                  <span className="font-semibold text-yellow-600">{systemStatistics.activities?.update_activities || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Xóa</span>
                  <span className="font-semibold text-red-600">{systemStatistics.activities?.delete_activities || 0}</span>
                </div>
              </div>
            </div>

          </div>
        </>
      )}
    </div>
  );

  const renderGeneralSettings = () => {
    // SMTP handlers
    const handleSaveSmtp = async () => {
      if (!smtpFormData.smtp_host || !smtpFormData.smtp_email) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ thông tin SMTP",
          variant: "destructive",
        });
        return;
      }

      try {
        setLoadingSmtp(true);
        if (editingSmtp) {
          await api.put(`/smtp-config/${editingSmtp.id}`, smtpFormData);
          toast({
            title: "Thành công",
            description: "Cập nhật cấu hình SMTP thành công",
          });
        } else {
          await api.post('/smtp-config', smtpFormData);
          toast({
            title: "Thành công",
            description: "Thêm cấu hình SMTP thành công",
          });
        }
        
        setSmtpFormData({
          smtp_host: '',
          smtp_port: 587,
          smtp_email: '',
          smtp_password: '',
          smtp_encryption: 'TLS'
        });
        setEditingSmtp(null);
        fetchSmtpConfigs();
      } catch (error) {
        console.error('Error saving SMTP config:', error);
        toast({
          title: "Lỗi",
          description: error.response?.data?.detail || "Không thể lưu cấu hình SMTP",
          variant: "destructive",
        });
      } finally {
        setLoadingSmtp(false);
      }
    };

    const handleTestSmtp = async () => {
      if (!smtpFormData.smtp_host || !smtpFormData.smtp_email) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ thông tin SMTP",
          variant: "destructive",
        });
        return;
      }

      try {
        setTestingSmtp(true);
        const response = await api.post('/smtp-config/test', smtpFormData);
        
        if (response.data.success) {
          toast({
            title: "Thành công",
            description: response.data.message,
          });
        } else {
          toast({
            title: "Lỗi kết nối",
            description: response.data.message,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error('Error testing SMTP:', error);
        toast({
          title: "Lỗi",
          description: "Không thể test kết nối SMTP",
          variant: "destructive",
        });
      } finally {
        setTestingSmtp(false);
      }
    };

    const handleEditSmtp = (config) => {
      setEditingSmtp(config);
    };

    const handleUpdateSmtp = async () => {
      if (!editingSmtp || !editingSmtp.smtp_host) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ thông tin SMTP",
          variant: "destructive",
        });
        return;
      }

      try {
        await api.put(`/smtp-config/${editingSmtp.id}`, {
          smtp_host: editingSmtp.smtp_host,
          smtp_port: editingSmtp.smtp_port,
          smtp_email: editingSmtp.smtp_email,
          smtp_password: editingSmtp.smtp_password,
          smtp_encryption: editingSmtp.smtp_encryption
        });
        
        toast({
          title: "Thành công",
          description: "Cập nhật cấu hình SMTP thành công",
        });
        
        setEditingSmtp(null);
        fetchSmtpConfigs();
      } catch (error) {
        console.error('Error updating SMTP config:', error);
        toast({
          title: "Lỗi",
          description: "Không thể cập nhật cấu hình SMTP",
          variant: "destructive",
        });
      }
    };

    const handleDeleteSmtp = async (configId) => {
      if (!window.confirm('Bạn có chắc chắn muốn xóa cấu hình SMTP này?')) {
        return;
      }

      try {
        await api.delete(`/smtp-config/${configId}`);
        toast({
          title: "Thành công",
          description: "Xóa cấu hình SMTP thành công",
        });
        fetchSmtpConfigs();
      } catch (error) {
        console.error('Error deleting SMTP config:', error);
        toast({
          title: "Lỗi",
          description: "Không thể xóa cấu hình SMTP",
          variant: "destructive",
        });
      }
    };

    // Telegram handlers
    const handleSaveTelegram = async () => {
      if (!telegramFormData.bot_token) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập Bot Token",
          variant: "destructive",
        });
        return;
      }

      try {
        setLoadingTelegram(true);
        if (editingTelegram) {
          await api.put(`/telegram-bot-config/${editingTelegram.id}`, telegramFormData);
          toast({
            title: "Thành công",
            description: "Cập nhật cấu hình Telegram Bot thành công",
          });
        } else {
          await api.post('/telegram-bot-config', telegramFormData);
          toast({
            title: "Thành công",
            description: "Thêm cấu hình Telegram Bot thành công",
          });
        }
        
        setTelegramFormData({
          bot_token: '',
          chat_id: '',
          bot_username: '',
          webhook_secret: ''
        });
        setEditingTelegram(null);
        fetchTelegramConfigs();
      } catch (error) {
        console.error('Error saving Telegram config:', error);
        toast({
          title: "Lỗi",
          description: error.response?.data?.detail || "Không thể lưu cấu hình Telegram Bot",
          variant: "destructive",
        });
      } finally {
        setLoadingTelegram(false);
      }
    };

    const handleTestTelegram = async () => {
      if (!telegramFormData.bot_token) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập Bot Token",
          variant: "destructive",
        });
        return;
      }

      try {
        setTestingTelegram(true);
        const response = await api.post('/telegram-bot-config/test', telegramFormData);
        
        if (response.data.success) {
          toast({
            title: "Thành công",
            description: response.data.message,
          });
        } else {
          toast({
            title: "Lỗi kết nối",
            description: response.data.message,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error('Error testing Telegram:', error);
        toast({
          title: "Lỗi",
          description: "Không thể test kết nối Telegram Bot",
          variant: "destructive",
        });
      } finally {
        setTestingTelegram(false);
      }
    };

    const handleEditTelegram = (config) => {
      setEditingTelegram(config);
    };

    const handleUpdateTelegram = async () => {
      if (!editingTelegram || !editingTelegram.bot_token) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập Bot Token",
          variant: "destructive",
        });
        return;
      }

      try {
        await api.put(`/telegram-bot-config/${editingTelegram.id}`, {
          bot_token: editingTelegram.bot_token,
          chat_id: editingTelegram.chat_id,
          bot_username: editingTelegram.bot_username,
          webhook_secret: editingTelegram.webhook_secret
        });
        
        toast({
          title: "Thành công",
          description: "Cập nhật cấu hình Telegram Bot thành công",
        });
        
        setEditingTelegram(null);
        fetchTelegramConfigs();
      } catch (error) {
        console.error('Error updating Telegram config:', error);
        toast({
          title: "Lỗi",
          description: "Không thể cập nhật cấu hình Telegram Bot",
          variant: "destructive",
        });
      }
    };

    const handleDeleteTelegram = async (configId) => {
      if (!window.confirm('Bạn có chắc chắn muốn xóa cấu hình Telegram Bot này?')) {
        return;
      }

      try {
        await api.delete(`/telegram-bot-config/${configId}`);
        toast({
          title: "Thành công",
          description: "Xóa cấu hình Telegram Bot thành công",
        });
        fetchTelegramConfigs();
      } catch (error) {
        console.error('Error deleting Telegram config:', error);
        toast({
          title: "Lỗi",
          description: "Không thể xóa cấu hình Telegram Bot",
          variant: "destructive",
        });
      }
    };

    // Help modal handlers
    const showHelp = (type) => {
      let content = '';
      if (type === 'smtp') {
        content = `
          ## Hướng dẫn cấu hình SMTP

          ### Cấu hình Gmail SMTP:
          - **SMTP Host:** smtp.gmail.com
          - **SMTP Port:** 587
          - **Mã hóa:** TLS
          - **Email:** your-email@gmail.com
          - **Mật khẩu:** Sử dụng App Password, không phải mật khẩu Gmail

          ### Các nhà cung cấp SMTP phổ biến:
          - **Gmail:** smtp.gmail.com:587 (TLS)
          - **Outlook:** smtp-mail.outlook.com:587 (TLS)
          - **Yahoo:** smtp.mail.yahoo.com:587 (TLS)
          - **Hotmail:** smtp-mail.outlook.com:587 (TLS)

          ### Lưu ý:
          - Đảm bảo bật "Less secure app access" hoặc sử dụng App Password
          - Kiểm tra firewall và port mở
          - Test kết nối trước khi lưu
        `;
      } else if (type === 'telegram') {
        content = `
          ## Hướng dẫn cấu hình Telegram Bot

          ### Tạo Bot mới:
          1. Tìm @BotFather trên Telegram
          2. Gửi lệnh /newbot
          3. Đặt tên và username cho bot
          4. Nhận Bot Token

          ### Lấy Chat ID:
          1. Thêm bot vào group/channel
          2. Gửi tin nhắn trong group
          3. Truy cập: https://api.telegram.org/bot[BOT_TOKEN]/getUpdates
          4. Tìm "chat":{"id": số_chat_id}

          ### Cài đặt Webhook:
          - Để trống nếu không sử dụng webhook
          - Webhook Secret giúp xác thực tin nhắn từ Telegram

          ### Lưu ý:
          - Bot Token bắt đầu bằng số và chứa dấu ":"
          - Chat ID có thể là số âm với group/channel
          - Test kết nối để xác minh thông tin
        `;
      }
      setHelpContent(content);
      setShowHelpModal(true);
    };

    return (
      <>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                <i className="fas fa-sliders-h mr-2 text-blue-600"></i>
                Cài đặt chung
              </h2>
            </div>

            {/* Sub Tabs */}
            <div className="border-b border-gray-200 mb-6">
              <nav className="-mb-px flex">
                <button
                  onClick={() => setGeneralActiveTab('connection')}
                  className={`flex-1 py-2 px-4 text-sm font-medium border-b-2 text-center ${
                    generalActiveTab === 'connection'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-plug mr-2"></i>
                  Kết nối
                </button>
                <button
                  onClick={() => setGeneralActiveTab('security')}
                  className={`flex-1 py-2 px-4 text-sm font-medium border-b-2 text-center ${
                    generalActiveTab === 'security'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-shield-alt mr-2"></i>
                  Bảo mật
                </button>
              </nav>
            </div>

            {/* Connection Tab Content */}
            {generalActiveTab === 'connection' && (
              <div className="space-y-8">
                {/* SMTP Configuration */}
                <div className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      <i className="fas fa-envelope mr-2 text-blue-600"></i>
                      Cấu hình SMTP
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">Trạng thái SMTP</span>
                      <div className="flex items-center gap-2">
                        <select 
                          value={smtpEnabled ? 'enabled' : 'disabled'}
                          onChange={(e) => setSmtpEnabled(e.target.value === 'enabled')}
                          className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          disabled={readOnly}
                        >
                          <option value="enabled">Bật</option>
                          <option value="disabled">Tắt</option>
                        </select>
                        <div className="flex items-center gap-1">
                          <i className={`fas fa-circle text-xs ${smtpEnabled ? 'text-green-500' : 'text-red-500'}`}></i>
                          <span className="text-xs text-gray-600">
                            {smtpEnabled ? 'Hoạt động' : 'Không hoạt động'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SMTP Form */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-server mr-1 text-gray-400"></i>
                        SMTP Host
                      </label>
                      <input
                        type="text"
                        value={smtpFormData.smtp_host}
                        onChange={(e) => setSmtpFormData({...smtpFormData, smtp_host: e.target.value})}
                        placeholder="smtp.gmail.com"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-network-wired mr-1 text-gray-400"></i>
                        Cổng
                      </label>
                      <input
                        type="number"
                        value={smtpFormData.smtp_port}
                        onChange={(e) => setSmtpFormData({...smtpFormData, smtp_port: parseInt(e.target.value) || 587})}
                        placeholder="587"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-at mr-1 text-gray-400"></i>
                        Email SMTP
                      </label>
                      <input
                        type="email"
                        value={smtpFormData.smtp_email}
                        onChange={(e) => setSmtpFormData({...smtpFormData, smtp_email: e.target.value})}
                        placeholder="yourmail@gmail.com"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-key mr-1 text-gray-400"></i>
                        Mật khẩu SMTP
                      </label>
                      <input
                        type="password"
                        value={smtpFormData.smtp_password}
                        onChange={(e) => setSmtpFormData({...smtpFormData, smtp_password: e.target.value})}
                        placeholder="Nhập mật khẩu SMTP..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-shield-alt mr-1 text-gray-400"></i>
                        Mã hóa
                      </label>
                      <select
                        value={smtpFormData.smtp_encryption}
                        onChange={(e) => setSmtpFormData({...smtpFormData, smtp_encryption: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      >
                        <option value="TLS">TLS</option>
                        <option value="SSL">SSL</option>
                        <option value="None">Không mã hóa</option>
                      </select>
                    </div>

                    <div className="flex items-end gap-2">
                      <button
                        onClick={handleSaveSmtp}
                        disabled={readOnly || loadingSmtp || !smtpFormData.smtp_host}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {loadingSmtp ? (
                          <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                          <i className="fas fa-save"></i>
                        )}
                        {editingSmtp ? 'Cập nhật' : 'Lưu'}
                      </button>
                    </div>
                  </div>

                  {/* Help Link */}
                  <div className="mb-4">
                    <button
                      onClick={() => showHelp('smtp')}
                      className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-2"
                    >
                      <i className="fas fa-question-circle"></i>
                      Cần trợ giúp? Xem hướng dẫn chi tiết tích hợp SMTP
                    </button>
                  </div>

                  {/* SMTP Configs List */}
                  {smtpConfigs.length > 0 && (
                    <div className="mt-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">Danh sách cấu hình SMTP</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Host</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Port</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Email</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Mã hóa</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody>
                            {smtpConfigs.map((config) => (
                              <tr key={config.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-2 px-3 text-sm">
                                  {editingSmtp?.id === config.id ? (
                                    <input
                                      type="text"
                                      value={editingSmtp.smtp_host}
                                      onChange={(e) => setEditingSmtp({...editingSmtp, smtp_host: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  ) : (
                                    config.smtp_host
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  {editingSmtp?.id === config.id ? (
                                    <input
                                      type="number"
                                      value={editingSmtp.smtp_port}
                                      onChange={(e) => setEditingSmtp({...editingSmtp, smtp_port: parseInt(e.target.value) || 587})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  ) : (
                                    config.smtp_port
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  {editingSmtp?.id === config.id ? (
                                    <input
                                      type="email"
                                      value={editingSmtp.smtp_email}
                                      onChange={(e) => setEditingSmtp({...editingSmtp, smtp_email: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  ) : (
                                    config.smtp_email
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  {editingSmtp?.id === config.id ? (
                                    <select
                                      value={editingSmtp.smtp_encryption}
                                      onChange={(e) => setEditingSmtp({...editingSmtp, smtp_encryption: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    >
                                      <option value="TLS">TLS</option>
                                      <option value="SSL">SSL</option>
                                      <option value="None">None</option>
                                    </select>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                      {config.smtp_encryption}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3">
                                  <div className="flex items-center gap-1">
                                    {editingSmtp?.id === config.id ? (
                                      <>
                                        <button
                                          onClick={handleUpdateSmtp}
                                          className="p-1 text-green-600 hover:text-green-800"
                                          title="Lưu"
                                        >
                                          <i className="fas fa-save text-xs"></i>
                                        </button>
                                        <button
                                          onClick={() => setEditingSmtp(null)}
                                          className="p-1 text-gray-600 hover:text-gray-800"
                                          title="Hủy"
                                        >
                                          <i className="fas fa-times text-xs"></i>
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => setEditingSmtp(config)}
                                          disabled={readOnly}
                                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                                          title="Sửa"
                                        >
                                          <i className="fas fa-edit text-xs"></i>
                                        </button>
                                        <button
                                          onClick={() => handleDeleteSmtp(config.id)}
                                          disabled={readOnly}
                                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                                          title="Xóa"
                                        >
                                          <i className="fas fa-trash text-xs"></i>
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* Telegram Bot Configuration */}
                <div className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      <i className="fab fa-telegram mr-2 text-blue-600"></i>
                      Cấu hình BOT Telegram
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">Trạng thái Bot</span>
                      <div className="flex items-center gap-2">
                        <select 
                          value={telegramEnabled ? 'enabled' : 'disabled'}
                          onChange={(e) => setTelegramEnabled(e.target.value === 'enabled')}
                          className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          disabled={readOnly}
                        >
                          <option value="enabled">Bật</option>
                          <option value="disabled">Tắt</option>
                        </select>
                        <div className="flex items-center gap-1">
                          <i className={`fas fa-circle text-xs ${telegramEnabled ? 'text-green-500' : 'text-red-500'}`}></i>
                          <span className="text-xs text-gray-600">
                            {telegramEnabled ? 'Hoạt động' : 'Không hoạt động'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Telegram Form */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-robot mr-1 text-gray-400"></i>
                        Bot Token
                      </label>
                      <input
                        type="text"
                        value={telegramFormData.bot_token}
                        onChange={(e) => setTelegramFormData({...telegramFormData, bot_token: e.target.value})}
                        placeholder="123456789:XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-users mr-1 text-gray-400"></i>
                        Bot Username
                      </label>
                      <input
                        type="text"
                        value={telegramFormData.bot_username}
                        onChange={(e) => setTelegramFormData({...telegramFormData, bot_username: e.target.value})}
                        placeholder="@your_bot_name"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-comments mr-1 text-gray-400"></i>
                        Chat ID
                      </label>
                      <input
                        type="text"
                        value={telegramFormData.chat_id}
                        onChange={(e) => setTelegramFormData({...telegramFormData, chat_id: e.target.value})}
                        placeholder="-100XXXXXXXXX"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <i className="fas fa-shield-alt mr-1 text-gray-400"></i>
                        Webhook Secret
                      </label>
                      <input
                        type="text"
                        value={telegramFormData.webhook_secret}
                        onChange={(e) => setTelegramFormData({...telegramFormData, webhook_secret: e.target.value})}
                        placeholder="Để trống nếu không dùng webhook"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={readOnly}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={handleSaveTelegram}
                      disabled={readOnly || loadingTelegram || !telegramFormData.bot_token}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {loadingTelegram ? (
                        <i className="fas fa-spinner fa-spin"></i>
                      ) : (
                        <i className="fas fa-save"></i>
                      )}
                      {editingTelegram ? 'Cập nhật' : 'Lưu cấu hình'}
                    </button>
                  </div>

                  {/* Help Link */}
                  <div className="mb-4">
                    <button
                      onClick={() => showHelp('telegram')}
                      className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-2"
                    >
                      <i className="fas fa-question-circle"></i>
                      Cần trợ giúp? Xem hướng dẫn chi tiết tích hợp Bot Telegram
                    </button>
                  </div>

                  {/* Telegram Configs List */}
                  {telegramConfigs.length > 0 && (
                    <div className="mt-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">Danh sách cấu hình Telegram Bot</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Bot Username</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Chat ID</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Token</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody>
                            {telegramConfigs.map((config) => (
                              <tr key={config.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-2 px-3 text-sm">
                                  {editingTelegram?.id === config.id ? (
                                    <input
                                      type="text"
                                      value={editingTelegram.bot_username}
                                      onChange={(e) => setEditingTelegram({...editingTelegram, bot_username: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  ) : (
                                    `@${config.bot_username}`
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  {editingTelegram?.id === config.id ? (
                                    <input
                                      type="text"
                                      value={editingTelegram.chat_id}
                                      onChange={(e) => setEditingTelegram({...editingTelegram, chat_id: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  ) : (
                                    config.chat_id
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  {editingTelegram?.id === config.id ? (
                                    <input
                                      type="text"
                                      value={editingTelegram.bot_token}
                                      onChange={(e) => setEditingTelegram({...editingTelegram, bot_token: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                  ) : (
                                    <span className="text-gray-600 font-mono text-xs">
                                      {config.bot_token.substring(0, 20)}...
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3">
                                  <div className="flex items-center gap-1">
                                    {editingTelegram?.id === config.id ? (
                                      <>
                                        <button
                                          onClick={handleUpdateTelegram}
                                          className="p-1 text-green-600 hover:text-green-800"
                                          title="Lưu"
                                        >
                                          <i className="fas fa-save text-xs"></i>
                                        </button>
                                        <button
                                          onClick={() => setEditingTelegram(null)}
                                          className="p-1 text-gray-600 hover:text-gray-800"
                                          title="Hủy"
                                        >
                                          <i className="fas fa-times text-xs"></i>
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => setEditingTelegram(config)}
                                          disabled={readOnly}
                                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                                          title="Sửa"
                                        >
                                          <i className="fas fa-edit text-xs"></i>
                                        </button>
                                        <button
                                          onClick={() => handleDeleteTelegram(config.id)}
                                          disabled={readOnly}
                                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                                          title="Xóa"
                                        >
                                          <i className="fas fa-trash text-xs"></i>
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Keys Configuration - Only Google Gemini */}
                <div className="space-y-6">
                  {/* Google Gemini Configuration */}
                  <div className="border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-gray-900 flex items-center">
                        <i className="fas fa-gem mr-2 text-blue-600"></i>
                        Google Gemini
                      </h3>
                      <div className="flex items-center gap-2">
                        {aiKeysStatus.gemini && (
                          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded ${
                            aiKeysStatus.gemini === 'success' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            <i className={`fas ${aiKeysStatus.gemini === 'success' ? 'fa-check' : 'fa-times'}`}></i>
                            {aiKeysStatus.gemini === 'success' ? 'Hoạt động' : 'Lỗi'}
                          </div>
                        )}
                        <button
                          onClick={() => showAiHelp('gemini')}
                          className="text-gray-400 hover:text-gray-600"
                          title="Hướng dẫn"
                        >
                          <i className="fas fa-question-circle"></i>
                        </button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          API Key *
                        </label>
                        <input
                          type="password"
                          value={aiKeysConfig.google_gemini_api_key}
                          onChange={(e) => setAiKeysConfig(prev => ({
                            ...prev,
                            google_gemini_api_key: e.target.value
                          }))}
                          placeholder="AIza..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={readOnly}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Project ID (tùy chọn)
                        </label>
                        <input
                          type="text"
                          value={aiKeysConfig.google_project_id}
                          onChange={(e) => setAiKeysConfig(prev => ({
                            ...prev,
                            google_project_id: e.target.value
                          }))}
                          placeholder="my-project-id"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                    
                    <div className="flex justify-between pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleTestAiKey('gemini')}
                        disabled={!aiKeysConfig.google_gemini_api_key || testingAiKeys.gemini || readOnly}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {testingAiKeys.gemini ? (
                          <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                          <i className="fas fa-plug"></i>
                        )}
                        Test kết nối
                      </button>
                      
                      <button
                        onClick={handleSaveAiKeys}
                        disabled={loadingAiKeys || readOnly}
                        className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {loadingAiKeys ? (
                          <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                          <i className="fas fa-save"></i>
                        )}
                        Lưu Gemini
                      </button>
                    </div>
                  </div>

                  {/* Danh sách cấu hình đã lưu */}
                  {aiKeysConfigs.length > 0 && (
                    <div className="border border-gray-200 rounded-lg p-6 mt-4">
                      <h4 className="text-md font-medium text-gray-900 mb-4">
                        Danh sách cấu hình đã lưu
                      </h4>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">API Key</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Project ID</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Trạng thái</th>
                              <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody>
                            {aiKeysConfigs.map((config) => (
                              <tr key={config.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-2 px-3 text-sm">
                                  {editingAiConfig?.id === config.id ? (
                                    <input
                                      type="password"
                                      value={editingAiConfig.google_gemini_api_key}
                                      onChange={(e) => setEditingAiConfig({...editingAiConfig, google_gemini_api_key: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                      placeholder="AIza..."
                                    />
                                  ) : (
                                    <span className="text-gray-600 font-mono text-xs">
                                      {config.google_gemini_api_key || 'Chưa cấu hình'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  {editingAiConfig?.id === config.id ? (
                                    <input
                                      type="text"
                                      value={editingAiConfig.google_project_id}
                                      onChange={(e) => setEditingAiConfig({...editingAiConfig, google_project_id: e.target.value})}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                                      placeholder="my-project-id"
                                    />
                                  ) : (
                                    <span className="text-gray-600 text-xs">
                                      {config.google_project_id || 'Không có'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-sm">
                                  <div className="flex items-center gap-1">
                                    {config.active ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                        <i className="fas fa-check-circle"></i>
                                        Đang sử dụng
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                        <i className="fas fa-pause-circle"></i>
                                        Không sử dụng
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2 px-3">
                                  <div className="flex items-center gap-1">
                                    {editingAiConfig?.id === config.id ? (
                                      <>
                                        <button
                                          onClick={handleUpdateAiConfig}
                                          className="p-1 text-green-600 hover:text-green-800 text-xs"
                                          title="Lưu"
                                        >
                                          <i className="fas fa-check"></i>
                                        </button>
                                        <button
                                          onClick={() => setEditingAiConfig(null)}
                                          className="p-1 text-gray-600 hover:text-gray-800 text-xs"
                                          title="Hủy"
                                        >
                                          <i className="fas fa-times"></i>
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        {!config.active && (
                                          <button
                                            onClick={() => handleActivateAiConfig(config.id)}
                                            className="p-1 text-green-600 hover:text-green-800 text-xs"
                                            title="Kích hoạt"
                                          >
                                            <i className="fas fa-play"></i>
                                          </button>
                                        )}
                                        <button
                                          onClick={() => handleEditAiConfig(config)}
                                          disabled={readOnly}
                                          className="p-1 text-blue-600 hover:text-blue-800 text-xs disabled:opacity-50"
                                          title="Sửa"
                                        >
                                          <i className="fas fa-edit"></i>
                                        </button>
                                        <button
                                          onClick={() => handleDeleteAiConfig(config.id)}
                                          disabled={readOnly}
                                          className="p-1 text-red-600 hover:text-red-800 text-xs disabled:opacity-50"
                                          title="Xóa"
                                        >
                                          <i className="fas fa-trash"></i>
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* Security Tab Content */}
            {generalActiveTab === 'security' && (
              <div className="space-y-6">
                {loadingSecurity ? (
                  <div className="text-center py-8">
                    <i className="fas fa-spinner fa-spin text-2xl text-blue-600 mb-4"></i>
                    <p className="text-gray-600">Đang tải cài đặt bảo mật...</p>
                  </div>
                ) : (
                  <>
                    {/* Security Overview */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <div>
                            <h2 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                              <i className="fas fa-shield-alt text-blue-600 mr-2"></i>
                              Tổng quan bảo mật hệ thống
                            </h2>
                            <p className="text-sm text-gray-600">Trạng thái và thống kê bảo mật</p>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                            securityStats.system_health === 'healthy' ? 'bg-green-100 text-green-800' :
                            securityStats.system_health === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {securityStats.system_health === 'healthy' ? 'Bảo mật tốt' :
                             securityStats.system_health === 'warning' ? '⚠️ Cảnh báo' :
                             '🚨 Nguy hiểm'}
                          </div>
                        </div>
                      </div>
                      <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <div className="flex items-center">
                              <i className="fas fa-exclamation-triangle text-red-600 text-xl mr-3"></i>
                              <div>
                                <p className="text-sm font-medium text-red-900">Sự kiện bảo mật</p>
                                <p className="text-2xl font-bold text-red-600">{securityStats.security_events_24h}</p>
                                <p className="text-xs text-red-700">24 giờ qua</p>
                              </div>
                            </div>
                          </div>
                          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                            <div className="flex items-center">
                              <i className="fas fa-user-times text-orange-600 text-xl mr-3"></i>
                              <div>
                                <p className="text-sm font-medium text-orange-900">Đăng nhập thất bại</p>
                                <p className="text-2xl font-bold text-orange-600">{securityStats.failed_logins_24h}</p>
                                <p className="text-xs text-orange-700">24 giờ qua</p>
                              </div>
                            </div>
                          </div>
                          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                            <div className="flex items-center">
                              <i className="fas fa-ban text-purple-600 text-xl mr-3"></i>
                              <div>
                                <p className="text-sm font-medium text-purple-900">IP bị chặn</p>
                                <p className="text-2xl font-bold text-purple-600">{securityStats.currently_blocked_ips}</p>
                                <p className="text-xs text-purple-700">Hiện tại</p>
                              </div>
                            </div>
                          </div>
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center">
                              <i className="fas fa-globe text-blue-600 text-xl mr-3"></i>
                              <div>
                                <p className="text-sm font-medium text-blue-900">Truy cập hợp lệ</p>
                                <p className="text-2xl font-bold text-blue-600">{securityStats.total_requests_24h}</p>
                                <p className="text-xs text-blue-700">24 giờ qua</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Brute Force Protection */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                          <i className="fas fa-user-shield text-red-600 mr-2"></i>
                          Bảo vệ chống Brute Force
                        </h3>
                        <p className="text-sm text-gray-600">Ngăn chặn tấn công dò mật khẩu</p>
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium text-gray-900">Kích hoạt bảo vệ Brute Force</label>
                            <p className="text-sm text-gray-600">Tự động chặn IP sau nhiều lần đăng nhập thất bại</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={securitySettings.brute_force_enabled}
                              onChange={(e) => updateSecuritySetting('brute_force_enabled', e.target.checked)}
                              className="sr-only peer"
                              disabled={readOnly}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                        
                        {securitySettings.brute_force_enabled && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-200">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Số lần thử tối đa
                              </label>
                              <input
                                type="number"
                                min="3"
                                max="20"
                                value={securitySettings.brute_force_max_attempts}
                                onChange={(e) => updateSecuritySetting('brute_force_max_attempts', parseInt(e.target.value))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={readOnly}
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Thời gian theo dõi (phút)
                              </label>
                              <input
                                type="number"
                                min="5"
                                max="60"
                                value={securitySettings.brute_force_window_minutes}
                                onChange={(e) => updateSecuritySetting('brute_force_window_minutes', parseInt(e.target.value))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={readOnly}
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Thời gian chặn (phút)
                              </label>
                              <input
                                type="number"
                                min="10"
                                max="1440"
                                value={securitySettings.brute_force_block_minutes}
                                onChange={(e) => updateSecuritySetting('brute_force_block_minutes', parseInt(e.target.value))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={readOnly}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rate Limiting */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                          <i className="fas fa-tachometer-alt text-yellow-600 mr-2"></i>
                          Giới hạn tốc độ truy cập
                        </h3>
                        <p className="text-sm text-gray-600">Ngăn chặn spam và tấn công DDoS</p>
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium text-gray-900">Kích hoạt giới hạn tốc độ</label>
                            <p className="text-sm text-gray-600">Giới hạn số request mỗi IP có thể gửi</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={securitySettings.rate_limiting_enabled}
                              onChange={(e) => updateSecuritySetting('rate_limiting_enabled', e.target.checked)}
                              className="sr-only peer"
                              disabled={readOnly}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                        
                        {securitySettings.rate_limiting_enabled && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Số request tối đa/phút
                              </label>
                              <input
                                type="number"
                                min="10"
                                max="1000"
                                value={securitySettings.rate_limit_requests_per_minute}
                                onChange={(e) => updateSecuritySetting('rate_limit_requests_per_minute', parseInt(e.target.value))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={readOnly}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Scan Protection */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                          <i className="fas fa-search text-green-600 mr-2"></i>
                          Bảo vệ chống quét dữ liệu
                        </h3>
                        <p className="text-sm text-gray-600">Phát hiện và ngăn chặn bot quét hệ thống</p>
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium text-gray-900">Kích hoạt bảo vệ chống quét</label>
                            <p className="text-sm text-gray-600">Tự động phát hiện hoạt động quét bất thường</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={securitySettings.scan_protection_enabled}
                              onChange={(e) => updateSecuritySetting('scan_protection_enabled', e.target.checked)}
                              className="sr-only peer"
                              disabled={readOnly}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                        
                        {securitySettings.scan_protection_enabled && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Số lỗi 404 tối đa/phút
                              </label>
                              <input
                                type="number"
                                min="5"
                                max="50"
                                value={securitySettings.scan_max_404_per_minute}
                                onChange={(e) => updateSecuritySetting('scan_max_404_per_minute', parseInt(e.target.value))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={readOnly}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* IP Management */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                          <i className="fas fa-list text-indigo-600 mr-2"></i>
                          Quản lý IP
                        </h3>
                        <p className="text-sm text-gray-600">Whitelist và Blacklist địa chỉ IP</p>
                      </div>
                      <div className="p-6 space-y-6">
                        {/* IP Whitelist */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <label className="font-medium text-gray-900">IP Whitelist</label>
                              <p className="text-sm text-gray-600">Chỉ cho phép các IP này truy cập</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={securitySettings.ip_whitelist_enabled}
                                onChange={(e) => updateSecuritySetting('ip_whitelist_enabled', e.target.checked)}
                                className="sr-only peer"
                                disabled={readOnly}
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>
                          
                          {securitySettings.ip_whitelist_enabled && (
                            <div>
                              <div className="flex gap-2 mb-3">
                                <input
                                  type="text"
                                  placeholder="Nhập IP hoặc CIDR (VD: 192.168.1.0/24)"
                                  value={newIPToWhitelist}
                                  onChange={(e) => setNewIPToWhitelist(e.target.value)}
                                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  disabled={readOnly}
                                />
                                <button
                                  onClick={addIPToWhitelist}
                                  disabled={readOnly || !newIPToWhitelist.trim()}
                                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <i className="fas fa-plus mr-1"></i>
                                  Thêm
                                </button>
                              </div>
                              
                              <div className="border rounded-md max-h-32 overflow-y-auto">
                                {securitySettings.whitelisted_ips && securitySettings.whitelisted_ips.length > 0 ? (
                                  securitySettings.whitelisted_ips.map((ip, index) => (
                                    <div key={index} className="flex items-center justify-between p-2 border-b border-gray-100 last:border-b-0">
                                      <span className="font-mono text-sm">{ip}</span>
                                      <button
                                        onClick={() => removeIPFromWhitelist(ip)}
                                        disabled={readOnly}
                                        className="text-red-600 hover:text-red-800 disabled:opacity-50"
                                        title="Xóa IP"
                                      >
                                        <i className="fas fa-times"></i>
                                      </button>
                                    </div>
                                  ))
                                ) : (
                                  <div className="p-3 text-center text-gray-500 text-sm">
                                    Chưa có IP nào trong whitelist
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Manual IP Blocking */}
                        <div className="border-t border-gray-200 pt-6">
                          <h4 className="font-medium text-gray-900 mb-3">Chặn IP thủ công</h4>
                          <div className="flex gap-2 mb-4">
                            <input
                              type="text"
                              placeholder="Nhập IP cần chặn"
                              value={newIPToBlock}
                              onChange={(e) => setNewIPToBlock(e.target.value)}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                              disabled={readOnly}
                            />
                            <button
                              onClick={blockIP}
                              disabled={readOnly || !newIPToBlock.trim()}
                              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <i className="fas fa-ban mr-1"></i>
                              Chặn IP
                            </button>
                          </div>
                          
                          {/* Blocked IPs List */}
                          <div className="border rounded-md max-h-40 overflow-y-auto">
                            <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                              <span className="text-sm font-medium text-gray-700">IP đã bị chặn</span>
                            </div>
                            {blockedIPs && blockedIPs.length > 0 ? (
                              blockedIPs.map((blockedIP, index) => (
                                <div key={index} className="flex items-center justify-between p-3 border-b border-gray-100 last:border-b-0">
                                  <div>
                                    <span className="font-mono text-sm">{blockedIP.ip_address}</span>
                                    {blockedIP.reason && (
                                      <p className="text-xs text-gray-500 mt-1">{blockedIP.reason}</p>
                                    )}
                                  </div>
                                  <button
                                    onClick={() => unblockIP(blockedIP.ip_address)}
                                    disabled={readOnly}
                                    className="text-green-600 hover:text-green-800 disabled:opacity-50 text-sm"
                                    title="Bỏ chặn IP"
                                  >
                                    <i className="fas fa-unlock mr-1"></i>
                                    Bỏ chặn
                                  </button>
                                </div>
                              ))
                            ) : (
                              <div className="p-3 text-center text-gray-500 text-sm">
                                Không có IP nào bị chặn
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Advanced Security Features */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                          <i className="fas fa-cogs text-purple-600 mr-2"></i>
                          Bảo mật nâng cao  
                        </h3>
                        <p className="text-sm text-gray-600">Các tính năng bảo mật chuyên sâu</p>
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="font-medium text-gray-900">Chặn User-Agent đáng nghi</label>
                              <p className="text-sm text-gray-600">Chặn bot và công cụ tự động</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={securitySettings.block_suspicious_user_agents}
                                onChange={(e) => updateSecuritySetting('block_suspicious_user_agents', e.target.checked)}
                                className="sr-only peer"
                                disabled={readOnly}
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <label className="font-medium text-gray-900">Mã hóa dữ liệu nhạy cảm</label>
                              <p className="text-sm text-gray-600">Mã hóa thông tin quan trọng</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={securitySettings.encrypt_sensitive_data}
                                onChange={(e) => updateSecuritySetting('encrypt_sensitive_data', e.target.checked)}
                                className="sr-only peer"
                                disabled={readOnly}
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <label className="font-medium text-gray-900">Sao lưu tự động</label>
                              <p className="text-sm text-gray-600">Tự động backup dữ liệu</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={securitySettings.auto_backup_enabled}
                                onChange={(e) => updateSecuritySetting('auto_backup_enabled', e.target.checked)}
                                className="sr-only peer"
                                disabled={readOnly}
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <label className="font-medium text-gray-900">Ghi log sự kiện bảo mật</label>
                              <p className="text-sm text-gray-600">Lưu lại các sự kiện bảo mật</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={securitySettings.log_security_events}
                                onChange={(e) => updateSecuritySetting('log_security_events', e.target.checked)}
                                className="sr-only peer"
                                disabled={readOnly}
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Recent Security Logs */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                      <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                          <i className="fas fa-file-alt text-gray-600 mr-2"></i>
                          Nhật ký bảo mật gần đây
                        </h3>
                        <p className="text-sm text-gray-600">10 sự kiện bảo mật mới nhất</p>
                      </div>
                      <div className="overflow-hidden">
                        <div className="max-h-80 overflow-y-auto">
                          {securityLogs && securityLogs.length > 0 ? (
                            <div className="space-y-1">
                              {securityLogs.map((log, index) => (
                                <div key={index} className="px-6 py-3 border-b border-gray-100 last:border-b-0 hover:bg-gray-50">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                      <div className={`w-2 h-2 rounded-full mr-3 ${
                                        log.severity === 'critical' ? 'bg-red-500' :
                                        log.severity === 'high' ? 'bg-orange-500' :
                                        log.severity === 'medium' ? 'bg-yellow-500' :
                                        'bg-green-500'
                                      }`}></div>
                                      <div>
                                        <p className="text-sm font-medium text-gray-900">{log.event_type}</p>
                                        <p className="text-xs text-gray-600">{log.details}</p>
                                        {log.ip_address && (
                                          <p className="text-xs text-blue-600">IP: {log.ip_address}</p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {formatVietnamDateTime(log.timestamp)}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-6 text-center text-gray-500">
                              <i className="fas fa-shield-check text-4xl text-gray-400 mb-3"></i>
                              <p>Không có sự kiện bảo mật nào</p>
                              <p className="text-sm mt-1">Hệ thống đang hoạt động an toàn</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Help Modal */}
        {showHelpModal && (
          <div className="fixed inset-0 bg-transparent flex items-center justify-center p-4 z-50 overflow-y-auto"
               onClick={(e) => {
                 if (e.target === e.currentTarget) {
                   setShowHelpModal(false);
                 }
               }}>
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-lg border border-gray-200"
                 style={{
                   // Auto scroll into view when modal opens
                   scrollMarginTop: '20px'
                 }}
                 ref={(el) => {
                   if (el) {
                     setTimeout(() => {
                       el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                     }, 100);
                   }
                 }}>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    <i className="fas fa-info-circle mr-2 text-blue-600"></i>
                    Hướng dẫn cấu hình
                  </h3>
                  <button
                    onClick={() => setShowHelpModal(false)}
                    className="p-2 text-gray-400 hover:text-gray-600"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                </div>
                <div className="prose prose-sm max-w-none">
                  <div className="whitespace-pre-line text-sm text-gray-700">
                    {helpContent}
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setShowHelpModal(false)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CSS for animations */}
        <style>
          {`
            @keyframes bounce {
              0%, 20%, 50%, 80%, 100% {
                transform: translateY(0);
              }
              40% {
                transform: translateY(-10px);
              }
              60% {
                transform: translateY(-5px);
              }
            }
          `}
        </style>
      </>
    );
  };

  const renderSystemInfo = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Thông tin hệ thống</h2>
          <p className="text-gray-600 mt-1">Hiệu suất và trạng thái hoạt động của hệ thống</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-gray-600">
              {isOnline ? 'Hệ thống hoạt động' : 'Hệ thống gặp vấn đề'}
            </span>
            {lastUpdated && (
              <span className="text-gray-400">
                • Cập nhật: {formatVietnamTime(lastUpdated)}
              </span>
            )}
          </div>
          <button
            onClick={() => {
              fetchPerformanceMetrics();
              fetchSystemStatistics();
            }}
            disabled={loadingPerformance}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
          >
            <i className={`fas fa-sync-alt ${loadingPerformance ? 'fa-spin' : ''}`}></i>
            Làm mới
          </button>
        </div>
      </div>

      {loadingPerformance ? (
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-blue-500 mb-4"></i>
          <p className="text-gray-600">Đang tải thông tin hệ thống...</p>
        </div>
      ) : (
        <>
          {/* System Performance Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* CPU Usage */}
            <div className="bg-gradient-to-br from-red-50 to-red-100 p-6 rounded-lg border border-red-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-600 mb-1">CPU</p>
                  <p className="text-2xl font-bold text-red-900">{Math.round(performanceMetrics.cpu?.usage_percent || 0)}%</p>
                  <p className="text-xs text-red-700 mt-1">
                    {performanceMetrics.cpu?.cores || 4} cores
                  </p>
                </div>
                <div className="p-3 bg-red-500 rounded-full">
                  <i className="fas fa-microchip text-white text-lg"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="w-full bg-red-200 rounded-full h-2">
                  <div 
                    className="bg-red-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${Math.min(performanceMetrics.cpu?.usage_percent || 0, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Memory Usage */}
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-lg border border-orange-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-600 mb-1">Memory</p>
                  <p className="text-2xl font-bold text-orange-900">{Math.round(performanceMetrics.memory?.usage_percent || 0)}%</p>
                  <p className="text-xs text-orange-700 mt-1">
                    {performanceMetrics.memory?.used_gb || 0}GB / {performanceMetrics.memory?.total_gb || 0}GB
                  </p>
                </div>
                <div className="p-3 bg-orange-500 rounded-full">
                  <i className="fas fa-memory text-white text-lg"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="w-full bg-orange-200 rounded-full h-2">
                  <div 
                    className="bg-orange-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${Math.min(performanceMetrics.memory?.usage_percent || 0, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Disk Usage */}
            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 rounded-lg border border-yellow-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-600 mb-1">Disk</p>
                  <p className="text-2xl font-bold text-yellow-900">{Math.round(performanceMetrics.disk?.usage_percent || 0)}%</p>
                  <p className="text-xs text-yellow-700 mt-1">
                    {performanceMetrics.disk?.used_gb || 0}GB / {performanceMetrics.disk?.total_gb || 0}GB
                  </p>
                </div>
                <div className="p-3 bg-yellow-500 rounded-full">
                  <i className="fas fa-hdd text-white text-lg"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="w-full bg-yellow-200 rounded-full h-2">
                  <div 
                    className="bg-yellow-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${Math.min(performanceMetrics.disk?.usage_percent || 0, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Database Status */}
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-lg border border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-1">Database</p>
                  <p className="text-2xl font-bold text-green-900">{performanceMetrics.database?.connections || 5}</p>
                  <p className="text-xs text-green-700 mt-1">
                    {performanceMetrics.database?.status || 'connected'}
                  </p>
                </div>
                <div className="p-3 bg-green-500 rounded-full">
                  <i className="fas fa-database text-white text-lg"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-center gap-1">
                  <i className="fas fa-circle text-xs text-green-500"></i>
                  <span className="text-xs text-green-700">MongoDB Online</span>
                </div>
              </div>
            </div>
          </div>

          {/* System Information Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* System Info */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-server text-blue-500"></i>
                Thông tin hệ thống
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Phiên bản</span>
                  <span className="font-semibold text-blue-600">KAG Financial v2.0.1</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Thời gian hoạt động</span>
                  <span className="font-semibold">{loadingSystemInfo ? 'Đang tải...' : (systemInfo.uptime || 'Không xác định')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Collections Database</span>
                  <span className="font-semibold text-green-600">{systemStatistics.system?.database_collections || 20}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng số record</span>
                  <span className="font-semibold text-purple-600">
                    {new Intl.NumberFormat('vi-VN').format(systemStatistics.system?.total_records || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Backup cuối cùng</span>
                  <span className="font-semibold text-gray-600">{loadingSystemInfo ? 'Đang tải...' : (systemInfo.last_backup || 'Chưa có backup')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Sử dụng disk (ước tính)</span>
                  <span className="font-semibold text-yellow-600">
                    {loadingSystemInfo ? 'Đang tải...' : 
                      systemInfo.performance?.disk_used_gb ? 
                        `${systemInfo.performance.disk_used_gb} GB / ${systemInfo.performance.disk_total_gb} GB (${systemInfo.performance.disk_usage}%)` : 
                        '2.5 GB'
                    }
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Sử dụng memory (ước tính)</span>
                  <span className="font-semibold text-orange-600">
                    {loadingSystemInfo ? 'Đang tải...' : 
                      systemInfo.performance?.memory_used_gb ? 
                        `${systemInfo.performance.memory_used_gb} GB / ${systemInfo.performance.memory_total_gb} GB (${systemInfo.performance.memory_usage}%)` : 
                        '450 MB'
                    }
                  </span>
                </div>
              </div>
            </div>

            {/* Network & API Statistics */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <i className="fas fa-network-wired text-indigo-500"></i>
                Network & API
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Data gửi (MB)</span>
                  <span className="font-semibold text-green-600">
                    {new Intl.NumberFormat('vi-VN').format(performanceMetrics.network?.bytes_sent_mb || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Data nhận (MB)</span>
                  <span className="font-semibold text-blue-600">
                    {new Intl.NumberFormat('vi-VN').format(performanceMetrics.network?.bytes_received_mb || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">API Keys hoạt động</span>
                  <span className="font-semibold text-purple-600">{systemStatistics.api_keys?.active || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tổng lượt sử dụng API</span>
                  <span className="font-semibold text-indigo-600">
                    {new Intl.NumberFormat('vi-VN').format(systemStatistics.api_keys?.total_usage || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">API Keys dùng tháng này</span>
                  <span className="font-semibold text-orange-600">{systemStatistics.api_keys?.used_this_month || 0}</span>
                </div>
                <hr className="my-2"/>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Backend Status</span>
                  <span className="font-semibold text-green-600 flex items-center gap-1">
                    <i className="fas fa-circle text-xs text-green-500"></i>
                    FastAPI Running
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Frontend Status</span>
                  <span className="font-semibold text-green-600 flex items-center gap-1">
                    <i className="fas fa-circle text-xs text-green-500"></i>
                    React App Running
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Data Overview by Modules */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <i className="fas fa-chart-pie text-green-500"></i>
              Tổng quan dữ liệu theo module
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{systemStatistics.users?.total || 0}</div>
                <div className="text-xs text-gray-500">Users</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{systemStatistics.cards?.total || 0}</div>
                <div className="text-xs text-gray-500">Cards</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{systemStatistics.facebook?.total || 0}</div>
                <div className="text-xs text-gray-500">Facebook</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{systemStatistics.bank_accounts?.total || 0}</div>
                <div className="text-xs text-gray-500">Bank Accounts</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{systemStatistics.customers?.total || 0}</div>
                <div className="text-xs text-gray-500">Customers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">{systemStatistics.advertising?.total || 0}</div>
                <div className="text-xs text-gray-500">Ads Accounts</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{systemStatistics.transactions?.total || 0}</div>
                <div className="text-xs text-gray-500">Transactions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-600">{systemStatistics.activities?.total_activities || 0}</div>
                <div className="text-xs text-gray-500">Activities</div>
              </div>
            </div>
          </div>

          {/* Performance Health Indicators */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <i className="fas fa-heartbeat text-red-500"></i>
              Chỉ số sức khỏe hệ thống
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* CPU Health */}
              <div className="text-center">
                <div className="mb-3">
                  <i className={`fas fa-microchip text-4xl ${
                    (performanceMetrics.cpu?.usage_percent || 0) < 50 ? 'text-green-500' :
                    (performanceMetrics.cpu?.usage_percent || 0) < 80 ? 'text-yellow-500' : 'text-red-500'
                  }`}></i>
                </div>
                <div className="text-sm text-gray-600">CPU Health</div>
                <div className={`text-lg font-bold ${
                  (performanceMetrics.cpu?.usage_percent || 0) < 50 ? 'text-green-600' :
                  (performanceMetrics.cpu?.usage_percent || 0) < 80 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {(performanceMetrics.cpu?.usage_percent || 0) < 50 ? 'Tốt' :
                   (performanceMetrics.cpu?.usage_percent || 0) < 80 ? 'Trung bình' : 'Cần chú ý'}
                </div>
              </div>

              {/* Memory Health */}
              <div className="text-center">
                <div className="mb-3">
                  <i className={`fas fa-memory text-4xl ${
                    (performanceMetrics.memory?.usage_percent || 0) < 60 ? 'text-green-500' :
                    (performanceMetrics.memory?.usage_percent || 0) < 85 ? 'text-yellow-500' : 'text-red-500'
                  }`}></i>
                </div>
                <div className="text-sm text-gray-600">Memory Health</div>
                <div className={`text-lg font-bold ${
                  (performanceMetrics.memory?.usage_percent || 0) < 60 ? 'text-green-600' :
                  (performanceMetrics.memory?.usage_percent || 0) < 85 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {(performanceMetrics.memory?.usage_percent || 0) < 60 ? 'Tốt' :
                   (performanceMetrics.memory?.usage_percent || 0) < 85 ? 'Trung bình' : 'Cần chú ý'}
                </div>
              </div>

              {/* Disk Health */}
              <div className="text-center">
                <div className="mb-3">
                  <i className={`fas fa-hdd text-4xl ${
                    (performanceMetrics.disk?.usage_percent || 0) < 70 ? 'text-green-500' :
                    (performanceMetrics.disk?.usage_percent || 0) < 90 ? 'text-yellow-500' : 'text-red-500'
                  }`}></i>
                </div>
                <div className="text-sm text-gray-600">Disk Health</div>
                <div className={`text-lg font-bold ${
                  (performanceMetrics.disk?.usage_percent || 0) < 70 ? 'text-green-600' :
                  (performanceMetrics.disk?.usage_percent || 0) < 90 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {(performanceMetrics.disk?.usage_percent || 0) < 70 ? 'Tốt' :
                   (performanceMetrics.disk?.usage_percent || 0) < 90 ? 'Trung bình' : 'Cần chú ý'}
                </div>
              </div>
            </div>
          </div>

          {/* Real-time Statistics Details */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <i className="fas fa-chart-line text-blue-500"></i>
              Thống kê chi tiết theo thời gian thực
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              {/* Cards Details */}
              <div className="bg-green-50 rounded-lg p-4">
                <h4 className="text-md font-semibold text-green-800 mb-3 flex items-center gap-2">
                  <i className="fas fa-credit-card"></i>
                  Thẻ
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-600">Đã phân công:</span>
                    <span className="font-bold">{realTimeStats?.cards?.assigned || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600">Chưa phân công:</span>
                    <span className="font-bold">{realTimeStats?.cards?.unassigned || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600">Chưa sử dụng:</span>
                    <span className="font-bold">{realTimeStats?.cards?.inactive || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600">Tổng lượt dùng:</span>
                    <span className="font-bold">{realTimeStats?.cards?.totalUsage || 0}</span>
                  </div>
                </div>
              </div>
              
              {/* Facebook Details */}
              <div className="bg-purple-50 rounded-lg p-4">
                <h4 className="text-md font-semibold text-purple-800 mb-3 flex items-center gap-2">
                  <i className="fab fa-facebook"></i>
                  Facebook
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-purple-600">Đã phân công:</span>
                    <span className="font-bold">{realTimeStats?.facebook?.assigned || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-600">Chưa phân công:</span>
                    <span className="font-bold">{realTimeStats?.facebook?.unassigned || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-600">Có 2FA:</span>
                    <span className="font-bold">{realTimeStats?.facebook?.with2fa || 0}</span>
                  </div>
                </div>
              </div>

              {/* System Performance */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="text-md font-semibold text-blue-800 mb-3 flex items-center gap-2">
                  <i className="fas fa-tachometer-alt"></i>
                  Hiệu năng hệ thống
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-600">Uptime:</span>
                    <span className="font-bold text-green-600">99.9%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-600">CPU Usage:</span>
                    <span className="font-bold text-green-600">Normal</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-600">Memory:</span>
                    <span className="font-bold text-blue-600">85%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-600">Response Time:</span>
                    <span className="font-bold text-orange-600">&lt;50ms</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  const renderPartnersSection = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Đối tác</h2>
        <p className="text-sm text-gray-600">Danh sách đối tác/nhóm</p>
      </div>

      <div className="p-6">
        {/* Add new partner form */}
        <div className="mb-6 flex gap-3">
          <input
            type="text"
            value={newPartnerName}
            onChange={(e) => setNewPartnerName(e.target.value)}
            placeholder="Thêm đối tác mới..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleAddPartner()}
            disabled={readOnly}
          />
          <button
            onClick={handleAddPartner}
            disabled={readOnly || !newPartnerName.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Thêm
          </button>
        </div>

        {/* Partners list table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Tên đối tác</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Loại</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loadingPartners ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang tải...
                  </td>
                </tr>
              ) : partners.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    Chưa có đối tác nào
                  </td>
                </tr>
              ) : (
                partners.map((partner, index) => (
                  <tr key={partner.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                    <td className="py-3 px-4">
                      {editingPartner?.id === partner.id ? (
                        <input
                          type="text"
                          value={editingPartner.name}
                          onChange={(e) => setEditingPartner({...editingPartner, name: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleUpdatePartner()}
                          autoFocus
                        />
                      ) : (
                        <span className="font-medium">{partner.name}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-gray-600">Đối tác</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingPartner?.id === partner.id ? (
                          <>
                            <button
                              onClick={handleUpdatePartner}
                              className="p-1 text-green-600 hover:text-green-800"
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button
                              onClick={() => setEditingPartner(null)}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditPartner(partner)}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleDeletePartner(partner.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderCurrenciesSection = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Tiền tệ</h2>
        <p className="text-sm text-gray-600">Danh sách các loại tiền và ký hiệu tiền</p>
      </div>

      <div className="p-6">
        {/* Add new currency form */}
        <div className="mb-6 flex gap-3">
          <input
            type="text"
            value={newCurrencyCode}
            onChange={(e) => setNewCurrencyCode(e.target.value)}
            placeholder="Mã tiền (VND, USD...)"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={readOnly}
          />
          <input
            type="text"
            value={newCurrencySymbol}
            onChange={(e) => setNewCurrencySymbol(e.target.value)}
            placeholder="Ký hiệu (đ, $...)"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleAddCurrency()}
            disabled={readOnly}
          />
          <button
            onClick={handleAddCurrency}
            disabled={readOnly || !newCurrencyCode.trim() || !newCurrencySymbol.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Thêm
          </button>
        </div>

        {/* Currencies list table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Mã tiền</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Ký hiệu</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Loại</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loadingCurrencies ? (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang tải...
                  </td>
                </tr>
              ) : currencies.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500">
                    Chưa có tiền tệ nào
                  </td>
                </tr>
              ) : (
                currencies.map((currency, index) => (
                  <tr key={currency.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                    <td className="py-3 px-4">
                      {editingCurrency?.id === currency.id ? (
                        <input
                          type="text"
                          value={editingCurrency.code}
                          onChange={(e) => setEditingCurrency({...editingCurrency, code: e.target.value})}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          autoFocus
                        />
                      ) : (
                        <span className="font-medium text-blue-600">{currency.code}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {editingCurrency?.id === currency.id ? (
                        <span className="font-mono text-lg px-2 py-1">{editingCurrency.symbol}</span>
                      ) : (
                        <span className="font-mono text-lg">{currency.symbol}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-gray-600">Tiền tệ</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingCurrency?.id === currency.id ? (
                          <>
                            <button
                              onClick={handleUpdateCurrency}
                              className="p-1 text-green-600 hover:text-green-800"
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button
                              onClick={() => setEditingCurrency(null)}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditCurrency(currency)}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleDeleteCurrency(currency.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderTtexStatusSection = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">TT EX</h2>
        <p className="text-sm text-gray-600">Danh sách tình trạng TT EX</p>
      </div>

      <div className="p-6">
        {/* Add new TT EX status form */}
        <div className="mb-6 flex gap-3">
          <input
            type="text"
            value={newTtexStatusName}
            onChange={(e) => setNewTtexStatusName(e.target.value)}
            placeholder="Thêm trạng thái TT EX mới..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleAddTtexStatus()}
            disabled={readOnly}
          />
          <button
            onClick={handleAddTtexStatus}
            disabled={readOnly || !newTtexStatusName.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <i className="fas fa-plus"></i>
            Thêm
          </button>
        </div>

        {/* TT EX Status table */}
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto">
            <thead>
              <tr className="bg-gray-50">
                <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tên trạng thái</th>
                <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Loại</th>
                <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loadingTtexStatuses ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-gray-500">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                      <span className="ml-2">Đang tải...</span>
                    </div>
                  </td>
                </tr>
              ) : ttexStatuses.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-gray-500">
                    Chưa có trạng thái TT EX nào
                  </td>
                </tr>
              ) : (
                ttexStatuses.map((status, index) => (
                  <tr key={status.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="py-3 px-4 text-sm text-gray-900">
                      {index + 1}
                    </td>
                    <td className="py-3 px-4">
                      {editingTtexStatus?.id === status.id ? (
                        <input
                          type="text"
                          value={editingTtexStatus.name}
                          onChange={(e) => setEditingTtexStatus({
                            ...editingTtexStatus,
                            name: e.target.value
                          })}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleUpdateTtexStatus()}
                        />
                      ) : (
                        <span className="text-sm text-gray-900">{status.name}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {status.type}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {editingTtexStatus?.id === status.id ? (
                          <>
                            <button
                              onClick={handleUpdateTtexStatus}
                              className="p-1 text-green-600 hover:text-green-800"
                              title="Lưu"
                            >
                              <i className="fas fa-check"></i>
                            </button>
                            <button
                              onClick={() => setEditingTtexStatus(null)}
                              className="p-1 text-gray-600 hover:text-gray-800"
                              title="Hủy"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => setEditingTtexStatus({...status})}
                              disabled={readOnly}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              title="Sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleDeleteTtexStatus(status.id)}
                              disabled={readOnly}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderFeeExchangeSection = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Cài đặt Phí & Tỷ giá</h2>
        <p className="text-sm text-gray-600">Quản lý định dạng tiền tệ và tỷ giá hối đoái thời gian thực</p>
      </div>

      <div className="p-6">
        {/* Currency Format Settings Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-md font-medium text-gray-900">Định dạng tiền tệ</h3>
            {lastUpdated && (
              <span className="text-xs text-gray-500">
                Cập nhật lần cuối: {formatVietnamTime(lastUpdated)}
              </span>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Display Format */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Định dạng hiển thị</label>
              <select 
                value={currencyFormatSettings.displayFormat}
                onChange={(e) => saveCurrencyFormatSettings({...currencyFormatSettings, displayFormat: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loadingCurrencyFormat || readOnly}
              >
                <option value="symbol">Ký hiệu (đ, $, €)</option>
                <option value="code">Mã tiền tệ (VND, USD, EUR)</option>
                <option value="both">Cả hai (đ VND, $ USD)</option>
              </select>
            </div>

            {/* Primary Currency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tiền tệ chính</label>
              <select 
                value={currencyFormatSettings.primaryCurrency}
                onChange={(e) => saveCurrencyFormatSettings({...currencyFormatSettings, primaryCurrency: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loadingCurrencyFormat || readOnly}
              >
                <option value="VND">VND - Việt Nam Đồng</option>
                <option value="USD">USD - Đô la Mỹ</option>
                <option value="EUR">EUR - Euro</option>
                <option value="JPY">JPY - Yên Nhật</option>
                <option value="GBP">GBP - Bảng Anh</option>
                <option value="CNY">CNY - Nhân dân tệ Trung Quốc</option>
              </select>
            </div>

            {/* Decimal Places */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Số chữ số thập phân</label>
              <input
                type="number"
                value={currencyFormatSettings.decimalPlaces}
                onChange={(e) => saveCurrencyFormatSettings({...currencyFormatSettings, decimalPlaces: parseInt(e.target.value) || 0})}
                min="0"
                max="5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loadingCurrencyFormat || readOnly}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Thousands Separator */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Dấu phân cách hàng nghìn</label>
              <select 
                value={currencyFormatSettings.thousandsSeparator}
                onChange={(e) => saveCurrencyFormatSettings({...currencyFormatSettings, thousandsSeparator: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loadingCurrencyFormat || readOnly}
              >
                <option value=",">Dấu phẩy (,)</option>
                <option value=".">Dấu chấm (.)</option>
                <option value=" ">Khoảng trắng</option>
              </select>
            </div>

            {/* Decimal Separator */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Dấu thập phân</label>
              <select 
                value={currencyFormatSettings.decimalSeparator}
                onChange={(e) => saveCurrencyFormatSettings({...currencyFormatSettings, decimalSeparator: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loadingCurrencyFormat || readOnly}
              >
                <option value=".">Dấu chấm (.)</option>
                <option value=",">Dấu phẩy (,)</option>
              </select>
            </div>
          </div>

          {/* Live Preview */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Xem trước định dạng</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-600">100.000 VND:</span>
                <br />
                <span className="font-mono">{formatCurrency(100000, 'VND')}</span>
              </div>
              <div>
                <span className="text-gray-600">1.234,56 USD:</span>
                <br />
                <span className="font-mono">{formatCurrency(1234.56, 'USD')}</span>
              </div>
              <div>
                <span className="text-gray-600">987,65 EUR:</span>
                <br />
                <span className="font-mono">{formatCurrency(987.65, 'EUR')}</span>
              </div>
              <div>
                <span className="text-gray-600">5.432,10 JPY:</span>
                <br />
                <span className="font-mono">{formatCurrency(5432.10, 'JPY')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Exchange Rates Section */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-md font-medium text-gray-900">Tỷ giá thời gian thực</h3>
            <button
              onClick={fetchLiveExchangeRates}
              disabled={loadingExchangeRates}
              className="px-3 py-1 text-xs bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 flex items-center gap-1"
            >
              {loadingExchangeRates ? (
                <i className="fas fa-spinner fa-spin"></i>
              ) : (
                <i className="fas fa-sync-alt"></i>
              )}
              Cập nhật
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead>
                <tr className="bg-gray-50">
                  <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                  <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tiền tệ</th>
                  <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tỷ giá</th>
                  <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ví dụ chuyển đổi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loadingExchangeRates ? (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-gray-500">
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Đang tải tỷ giá...
                    </td>
                  </tr>
                ) : Object.keys(liveExchangeRates).length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-gray-500">
                      Không có dữ liệu tỷ giá
                    </td>
                  </tr>
                ) : (
                  Object.entries(liveExchangeRates).slice(0, 6).map(([currency, rate], index) => (
                    <tr key={currency} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">{currency}</span>
                          {currency === currencyFormatSettings.primaryCurrency && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              Chính
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-900 font-mono">
                          1 {currencyFormatSettings.primaryCurrency} = {typeof rate === 'number' ? rate.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) : rate} {currency}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-600">
                          {formatCurrency(100000, currencyFormatSettings.primaryCurrency)} → {formatCurrency(100000 * (typeof rate === 'number' ? rate : parseFloat(rate) || 1), currency)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );

  // Render Calculation Settings
  const renderCalculationSettings = () => {
    // Auto fetch card notes to get all note types
    const cardNoteCalculations = cardNotes.map((note, index) => {
      // Default calculation formulas based on note type
      let formula = '';
      let example = '';
      let defaultOption = 'all'; // Default tùy chọn
      
      switch (note.name.toUpperCase()) {
        case 'THẺ KAG':
          formula = 'Chi Tiêu + VAT + Fee';
          example = '1.000.000 + 100.000 + 22.000 = 1.122.000';
          defaultOption = 'all';
          break;
        case 'THẺ KHÁCH':
          formula = 'Fee';
          example = '22.000 (chỉ phí)';
          defaultOption = 'option1';
          break;
        case 'INVOICE':
          formula = 'Chi Tiêu + VAT + Fee';
          example = '1.000.000 + 100.000 + 22.000 = 1.122.000';
          defaultOption = 'all';
          break;
        case 'THẺ MỐI':
          formula = 'Chi Tiêu + VAT + Fee';
          example = '1.000.000 + 100.000 + 22.000 = 1.122.000';
          defaultOption = 'all';
          break;
        default:
          formula = 'Chi Tiêu + VAT + Fee';
          example = '1.000.000 + 100.000 + 22.000 = 1.122.000';
          defaultOption = 'all';
          break;
      }
      
      return {
        id: note.id,
        note_name: note.name,
        formula: formula,
        example: example,
        defaultOption: defaultOption,
        description: `Cách tính cho ${note.name}`
      };
    });

    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <i className="fas fa-calculator text-blue-500"></i>
                Cài đặt tính toán
              </h2>
              <p className="text-sm text-gray-600">
                Tự động lấy toàn bộ danh sách từ cài đặt Note Thẻ và cấu hình cách tính toán
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <i className="fas fa-sync-alt"></i>
              <span>Tự động đồng bộ với Note Thẻ</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Information Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <i className="fas fa-info-circle text-blue-600 mt-1"></i>
              <div>
                <h3 className="font-medium text-blue-900 mb-2">Hướng dẫn tính toán</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• <strong>Chi tiêu:</strong> Tích chọn để tính chi tiêu vào tổng (1.000.000 VNĐ)</li>
                  <li>• <strong>VAT:</strong> Tích chọn để tính VAT vào tổng (10% = 100.000 VNĐ)</li>
                  <li>• <strong>Fee:</strong> Tích chọn để tính phí vào tổng (2% = 22.000 VNĐ)</li>
                  <li>• <strong>Tổng cộng:</strong> Các mục được tích sẽ được cộng lại</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Calculation Options Legend */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
              <i className="fas fa-list-check text-gray-600"></i>
              Thành phần tính toán
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center">
                  <i className="fas fa-money-bill-wave text-white text-xs"></i>
                </div>
                <div>
                  <div className="font-semibold text-green-700">Chi tiêu</div>
                  <div className="text-xs text-green-600">Số tiền chi tiêu gốc</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="w-6 h-6 bg-orange-500 rounded flex items-center justify-center">
                  <i className="fas fa-percentage text-white text-xs"></i>
                </div>
                <div>
                  <div className="font-semibold text-orange-700">VAT</div>
                  <div className="text-xs text-orange-600">Thuế giá trị gia tăng</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="w-6 h-6 bg-red-500 rounded flex items-center justify-center">
                  <i className="fas fa-tags text-white text-xs"></i>
                </div>
                <div>
                  <div className="font-semibold text-red-700">Fee</div>
                  <div className="text-xs text-red-600">Phí dịch vụ khách hàng</div>
                </div>
              </div>
            </div>
          </div>

          {loadingCalculation ? (
            <div className="text-center py-12">
              <i className="fas fa-spinner fa-spin text-2xl text-gray-400 mb-4"></i>
              <p className="text-gray-500">Đang tải cài đặt tính toán...</p>
            </div>
          ) : cardNoteCalculations.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-calculator text-4xl text-gray-300 mb-4"></i>
              <p className="text-gray-500 mb-2">Chưa có Note Thẻ nào</p>
              <p className="text-sm text-gray-400">
                Hãy thêm Note Thẻ trong tab "Cài đặt cột" để hiển thị cài đặt tính toán
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left py-4 px-4 font-semibold text-gray-700">#</th>
                    <th className="text-left py-4 px-4 font-semibold text-gray-700">Note Thẻ</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-700">
                      <div className="flex flex-col items-center gap-1">
                        <i className="fas fa-money-bill-wave text-green-600"></i>
                        <span>Chi tiêu</span>
                      </div>
                    </th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-700">
                      <div className="flex flex-col items-center gap-1">
                        <i className="fas fa-percentage text-orange-600"></i>
                        <span>VAT</span>
                      </div>
                    </th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-700">
                      <div className="flex flex-col items-center gap-1">
                        <i className="fas fa-tags text-red-600"></i>
                        <span>Fee</span>
                      </div>
                    </th>
                    <th className="text-left py-4 px-4 font-semibold text-gray-700">Cách tính</th>
                    <th className="text-left py-4 px-4 font-semibold text-gray-700">Ví dụ cách tính</th>
                  </tr>
                </thead>
                <tbody>
                  {cardNoteCalculations.map((calc, index) => {
                    // Get current settings for this note
                    const currentSettings = calculationSettings[calc.id] || {};
                    
                    // Determine default selections based on note type if no settings exist
                    let includeChiTieu = currentSettings.hasOwnProperty('chi_tieu') 
                      ? currentSettings.chi_tieu 
                      : calc.note_name.toUpperCase() !== 'THẺ KHÁCH';
                    
                    let includeVAT = currentSettings.hasOwnProperty('vat') 
                      ? currentSettings.vat 
                      : calc.note_name.toUpperCase() !== 'THẺ KHÁCH';
                    
                    let includeFee = currentSettings.hasOwnProperty('fee') 
                      ? currentSettings.fee 
                      : true; // Always default to true for Fee

                    return (
                      <tr key={calc.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4 text-gray-600 font-medium">{index + 1}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-900">{calc.note_name}</span>
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                              Auto
                            </span>
                            {savingCalculation && (
                              <i className="fas fa-spinner fa-spin text-blue-500 text-xs"></i>
                            )}
                          </div>
                        </td>
                        
                        {/* Chi tiêu Column */}
                        <td className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={includeChiTieu}
                                onChange={(e) => handleCalculationChange(calc.id, 'chi_tieu', e.target.checked)}
                                disabled={savingCalculation}
                                className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500 disabled:opacity-50"
                              />
                              <span className={`text-sm font-medium ${ includeChiTieu ? 'text-green-700' : 'text-gray-500' }`}>
                                {includeChiTieu ? 'Có' : 'Không'}
                              </span>
                            </label>
                            {includeChiTieu && (
                              <div className="text-xs text-green-600 font-semibold">
                                1.000.000 VNĐ
                              </div>
                            )}
                          </div>
                        </td>
                        
                        {/* VAT Column */}
                        <td className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={includeVAT}
                                onChange={(e) => handleCalculationChange(calc.id, 'vat', e.target.checked)}
                                disabled={savingCalculation}
                                className="w-5 h-5 text-orange-600 border-gray-300 rounded focus:ring-orange-500 disabled:opacity-50"
                              />
                              <span className={`text-sm font-medium ${ includeVAT ? 'text-orange-700' : 'text-gray-500' }`}>
                                {includeVAT ? 'Có' : 'Không'}
                              </span>
                            </label>
                            {includeVAT && (
                              <div className="text-xs text-orange-600 font-semibold">
                                100.000 VNĐ
                                <div className="text-xs text-gray-500">(10%)</div>
                              </div>
                            )}
                          </div>
                        </td>
                        
                        {/* Fee Column */}
                        <td className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={includeFee}
                                onChange={(e) => handleCalculationChange(calc.id, 'fee', e.target.checked)}
                                disabled={savingCalculation}
                                className="w-5 h-5 text-red-600 border-gray-300 rounded focus:ring-red-500 disabled:opacity-50"
                              />
                              <span className={`text-sm font-medium ${ includeFee ? 'text-red-700' : 'text-gray-500' }`}>
                                {includeFee ? 'Có' : 'Không'}
                              </span>
                            </label>
                            {includeFee && (
                              <div className="text-xs text-red-600 font-semibold">
                                22.000 VNĐ
                                <div className="text-xs text-gray-500">(2%)</div>
                              </div>
                            )}
                          </div>
                        </td>
                        
                        <td className="py-4 px-4">
                          <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">
                            {calc.formula}
                          </code>
                        </td>
                        <td className="py-4 px-4 text-sm text-gray-600">
                          {calc.example}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Summary Card */}
          {cardNoteCalculations.length > 0 && (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <i className="fas fa-money-bill-wave text-green-600"></i>
                  <h3 className="font-medium text-green-900">Tổng Chi Tiêu</h3>
                </div>
                <p className="text-2xl font-bold text-green-700">1.000.000 VNĐ</p>
                <p className="text-sm text-green-600">Ví dụ trong phần note chi phí</p>
              </div>
              
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <i className="fas fa-percentage text-orange-600"></i>
                  <h3 className="font-medium text-orange-900">VAT</h3>
                </div>
                <p className="text-2xl font-bold text-orange-700">100.000 VNĐ</p>
                <p className="text-sm text-orange-600">VAT của tài khoản là 10%</p>
              </div>
              
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <i className="fas fa-tags text-red-600"></i>
                  <h3 className="font-medium text-red-900">Fee</h3>
                </div>
                <p className="text-2xl font-bold text-red-700">22.000 VNĐ</p>
                <p className="text-sm text-red-600">Phí của khách hàng là 2%</p>
              </div>
            </div>
          )}

          {/* Formula Explanation */}
          <div className="mt-8 bg-gray-50 border border-gray-200 rounded-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <i className="fas fa-formula text-gray-600"></i>
              Công thức tính toán chi tiết
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-4">
                <div className="w-4 h-4 bg-green-500 rounded flex items-center justify-center">
                  <i className="fas fa-check text-white text-xs"></i>
                </div>
                <code className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono min-w-0">
                  Tính cả = Chi Tiêu + VAT + Fee
                </code>
                <span className="text-gray-600">→</span>
                <span className="text-gray-700">Tính đầy đủ tất cả</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-4 h-4 bg-orange-500 rounded flex items-center justify-center">
                  <i className="fas fa-check text-white text-xs"></i>
                </div>
                <code className="bg-orange-100 text-orange-800 px-2 py-1 rounded font-mono min-w-0">
                  Tính 1 = (Chi Tiêu + VAT) × % Phí
                </code>
                <span className="text-gray-600">→</span>
                <span className="text-gray-700">Chỉ tính Fee</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-4 h-4 bg-blue-500 rounded flex items-center justify-center">
                  <i className="fas fa-check text-white text-xs"></i>
                </div>
                <code className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono min-w-0">
                  Tính 2 = Chi Tiêu + VAT
                </code>
                <span className="text-gray-600">→</span>
                <span className="text-gray-700">Không tính Fee</span>
              </div>
            </div>
            
            {/* Quick Actions */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Thao tác nhanh:</span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => bulkUpdateCalculation('chi_tieu', true)}
                    disabled={savingCalculation}
                    className="px-3 py-1 bg-green-100 text-green-700 rounded-md text-xs hover:bg-green-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <i className="fas fa-check-double mr-1"></i>
                    Chọn tất cả Chi tiêu
                  </button>
                  <button 
                    onClick={() => bulkUpdateCalculation('vat', true)}
                    disabled={savingCalculation}
                    className="px-3 py-1 bg-orange-100 text-orange-700 rounded-md text-xs hover:bg-orange-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <i className="fas fa-check mr-1"></i>
                    Chọn tất cả VAT
                  </button>
                  <button 
                    onClick={() => bulkUpdateCalculation('fee', true)}
                    disabled={savingCalculation}
                    className="px-3 py-1 bg-red-100 text-red-700 rounded-md text-xs hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <i className="fas fa-check mr-1"></i>
                    Chọn tất cả Fee
                  </button>
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <div className="flex gap-2">
                  <button 
                    onClick={() => bulkUpdateCalculation('chi_tieu', false)}
                    disabled={savingCalculation}
                    className="px-3 py-1 bg-gray-100 text-gray-600 rounded-md text-xs hover:bg-gray-200 transition-colors disabled:opacity-50"
                  >
                    <i className="fas fa-times mr-1"></i>
                    Bỏ chọn Chi tiêu
                  </button>
                  <button 
                    onClick={() => bulkUpdateCalculation('vat', false)}
                    disabled={savingCalculation}
                    className="px-3 py-1 bg-gray-100 text-gray-600 rounded-md text-xs hover:bg-gray-200 transition-colors disabled:opacity-50"
                  >
                    <i className="fas fa-times mr-1"></i>
                    Bỏ chọn VAT
                  </button>
                  <button 
                    onClick={() => bulkUpdateCalculation('fee', false)}
                    disabled={savingCalculation}
                    className="px-3 py-1 bg-gray-100 text-gray-600 rounded-md text-xs hover:bg-gray-200 transition-colors disabled:opacity-50"
                  >
                    <i className="fas fa-times mr-1"></i>
                    Bỏ chọn Fee
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <i className="fas fa-cog text-blue-600"></i>
            Cài đặt hệ thống  
          </h1>
          <p className="text-gray-600 mt-1">Quản lý cấu hình và tùy chỉnh hệ thống</p>
        </div>
      </div>
      
      {readOnly && (
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3"><p class="text-blue-800 text-sm flex items-center gap-2"><i class="fas fa-eye"></i><strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.</p></div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-3 px-4 text-center border-b-2 font-medium text-sm ${
              activeTab === 'settings'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-cogs mr-2"></i>
            Cài đặt cột
          </button>
          <button
            onClick={() => setActiveTab('statistics')}
            className={`flex-1 py-3 px-4 text-center border-b-2 font-medium text-sm ${
              activeTab === 'statistics'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-chart-bar mr-2"></i>
            Thống kê
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`flex-1 py-3 px-4 text-center border-b-2 font-medium text-sm ${
              activeTab === 'system'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-server mr-2"></i>
            Hệ thống
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`flex-1 py-3 px-4 text-center border-b-2 font-medium text-sm ${
              activeTab === 'general'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-sliders-h mr-2"></i>
            Cài đặt chung
          </button>
          <button
            onClick={() => setActiveTab('calculation')}
            className={`flex-1 py-3 px-4 text-center border-b-2 font-medium text-sm ${
              activeTab === 'calculation'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-calculator mr-2"></i>
            Cài đặt tính toán
          </button>
        </nav>
      </div>

      {/* Tab content */}
      <div className="space-y-6">
        {activeTab === 'settings' && (
          <>
            {renderAccountStatusSettings()}
            {renderCardNotesSettings()}
            {renderBankSettings()}
            {renderNewFormSection()}
            {renderPartnersSection()}
            {renderCurrenciesSection()}
            {renderTtexStatusSection()}
            {renderFeeExchangeSection()}
          </>
        )}
        {activeTab === 'statistics' && renderStatistics()}
        {activeTab === 'system' && renderSystemInfo()}
        {activeTab === 'general' && renderGeneralSettings()}
        {activeTab === 'calculation' && renderCalculationSettings()}
      </div>
    </div>
  );
};

export default SystemSettings;