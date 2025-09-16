import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const EmailManagement = ({ readOnly = false }) => {
  const [activeTab, setActiveTab] = useState('inbox');
  const [emails, setEmails] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmails, setSelectedEmails] = useState([]);
  const [showCompose, setShowCompose] = useState(false);
  const [composeData, setComposeData] = useState({
    account_id: '',
    to: '',
    cc: '',
    bcc: '',
    subject: '',
    body: '',
    priority: 'normal'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  const { toast } = useToast();

  // Mock data
  const mockAccounts = [
    {
      id: '1',
      email: 'admin@k-loading.com',
      provider: 'gmail',
      status: 'connected',
      unread_count: 12,
      total_emails: 1250,
      quota_used: 65.5,
      quota_total: 100,
      last_sync: '2024-01-15T08:30:00Z'
    },
    {
      id: '2',
      email: 'support@k-loading.com',
      provider: 'outlook',
      status: 'connected',
      unread_count: 5,
      total_emails: 856,
      quota_used: 45.2,
      quota_total: 100,
      last_sync: '2024-01-15T08:25:00Z'
    },
    {
      id: '3',
      email: 'marketing@k-loading.com',
      provider: 'custom',
      status: 'error',
      unread_count: 0,
      total_emails: 0,
      quota_used: 0,
      quota_total: 100,
      last_sync: null,
      error_message: 'Authentication failed'
    }
  ];

  const mockEmails = [
    {
      id: '1',
      account_id: '1',
      from_email: 'customer@example.com',
      to_email: 'admin@k-loading.com',
      subject: 'Yêu cầu hỗ trợ về tính năng mới',
      snippet: 'Xin chào, tôi cần hỗ trợ về tính năng AI Chat Assistant mới được ra mắt...',
      date: '2024-01-15T10:30:00Z',
      is_read: false,
      is_important: true,
      folder: 'INBOX',
      labels: ['support', 'priority'],
      attachments: []
    },
    {
      id: '2',
      account_id: '1',
      from_email: 'partner@business.com',
      to_email: 'admin@k-loading.com',
      subject: 'Đề xuất hợp tác kinh doanh',
      snippet: 'Chúng tôi rất quan tâm đến việc hợp tác với K-Loading trong lĩnh vực...',
      date: '2024-01-15T09:15:00Z',
      is_read: false,
      is_important: false,
      folder: 'INBOX',
      labels: ['business'],
      attachments: [
        { name: 'proposal.pdf', size: '2.5MB' }
      ]
    },
    {
      id: '3',
      account_id: '2',
      from_email: 'user@client.com',
      to_email: 'support@k-loading.com',
      subject: 'Báo cáo lỗi đăng nhập',
      snippet: 'Tôi không thể đăng nhập vào hệ thống từ sáng nay. Vui lòng kiểm tra...',
      date: '2024-01-15T08:45:00Z',
      is_read: true,
      is_important: false,
      folder: 'INBOX',
      labels: ['bug', 'login'],
      attachments: []
    },
    {
      id: '4',
      account_id: '1',
      from_email: 'noreply@newsletter.com',
      to_email: 'admin@k-loading.com',
      subject: 'Weekly Tech Newsletter #245',
      snippet: 'This week in tech: AI advances, new frameworks, and industry news...',
      date: '2024-01-14T18:00:00Z',
      is_read: true,
      is_important: false,
      folder: 'INBOX',
      labels: ['newsletter'],
      attachments: []
    }
  ];

  useEffect(() => {
    loadAccounts();
    loadEmails();
  }, []);

  const loadAccounts = async () => {
    try {
      // TODO: Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 500));
      setAccounts(mockAccounts);
    } catch (error) {
      console.error('Error loading accounts:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách tài khoản email",
        variant: "destructive"
      });
    }
  };

  const loadEmails = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setEmails(mockEmails);
    } catch (error) {
      console.error('Error loading emails:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách email",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompose = async () => {
    try {
      if (!composeData.account_id || !composeData.to || !composeData.subject) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ thông tin email",
          variant: "destructive"
        });
        return;
      }

      // TODO: Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast({
        title: "Thành công",
        description: "Email đã được gửi thành công"
      });

      setShowCompose(false);
      resetComposeForm();
    } catch (error) {
      console.error('Error sending email:', error);
      toast({
        title: "Lỗi",
        description: "Không thể gửi email",
        variant: "destructive"
      });
    }
  };

  const handleMarkAs = async (action) => {
    if (selectedEmails.length === 0) {
      toast({
        title: "Thông báo",
        description: "Vui lòng chọn ít nhất một email",
        variant: "destructive"
      });
      return;
    }

    try {
      // Update local state
      const updatedEmails = emails.map(email => 
        selectedEmails.includes(email.id) 
          ? { ...email, is_read: action === 'read' }
          : email
      );
      setEmails(updatedEmails);
      setSelectedEmails([]);

      toast({
        title: "Thành công",
        description: `Đã ${action === 'read' ? 'đánh dấu đã đọc' : 'đánh dấu chưa đọc'} ${selectedEmails.length} email`
      });
    } catch (error) {
      console.error('Error marking emails:', error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật trạng thái email",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async () => {
    if (selectedEmails.length === 0) {
      toast({
        title: "Thông báo",
        description: "Vui lòng chọn ít nhất một email",
        variant: "destructive"
      });
      return;
    }

    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedEmails.length} email đã chọn?`)) {
      return;
    }

    try {
      // Update local state
      const updatedEmails = emails.filter(email => !selectedEmails.includes(email.id));
      setEmails(updatedEmails);
      setSelectedEmails([]);

      toast({
        title: "Thành công",
        description: `Đã xóa ${selectedEmails.length} email`
      });
    } catch (error) {
      console.error('Error deleting emails:', error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa email",
        variant: "destructive"
      });
    }
  };

  const handleSync = async (accountId) => {
    try {
      // TODO: Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      toast({
        title: "Thành công",
        description: "Đã đồng bộ email thành công"
      });

      loadEmails();
    } catch (error) {
      console.error('Error syncing emails:', error);
      toast({
        title: "Lỗi", 
        description: "Không thể đồng bộ email",
        variant: "destructive"
      });
    }
  };

  const resetComposeForm = () => {
    setComposeData({
      account_id: '',
      to: '',
      cc: '',
      bcc: '',
      subject: '',
      body: '',
      priority: 'normal'
    });
  };

  const toggleEmailSelection = (emailId) => {
    setSelectedEmails(prev => 
      prev.includes(emailId) 
        ? prev.filter(id => id !== emailId)
        : [...prev, emailId]
    );
  };

  const selectAllVisible = () => {
    const visibleEmailIds = currentEmails.map(email => email.id);
    setSelectedEmails(visibleEmailIds);
  };

  const filteredEmails = emails.filter(email => {
    const matchesSearch = 
      email.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.from_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.snippet.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFolder = folderFilter === 'all' || email.folder.toLowerCase() === folderFilter.toLowerCase();
    const matchesAccount = accountFilter === 'all' || email.account_id === accountFilter;

    return matchesSearch && matchesFolder && matchesAccount;
  });

  // Pagination
  const totalPages = Math.ceil(filteredEmails.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEmails = filteredEmails.slice(startIndex, endIndex);

  const getAccountInfo = (accountId) => {
    return accounts.find(acc => acc.id === accountId);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Hôm qua';
    } else if (diffDays < 7) {
      return `${diffDays} ngày trước`;
    } else {
      return date.toLocaleDateString('vi-VN');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <i className="fas fa-envelope-square text-2xl text-blue-600"></i>
          </div>
          <p className="text-gray-600">Đang tải email...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <i className="fas fa-envelope-square text-blue-600"></i>
            Email Management
          </h1>
          <p className="text-gray-600 mt-1">Quản lý và theo dõi email từ nhiều tài khoản</p>
          {readOnly && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
              <p className="text-blue-800 text-sm flex items-center gap-2">
                <i className="fas fa-eye"></i>
                <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
              </p>
            </div>
          )}
        </div>
        
        {!readOnly && (
          <div className="flex gap-3">
            <button
              onClick={() => loadEmails()}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
            >
              <i className="fas fa-sync-alt text-sm"></i>
              Làm mới
            </button>
            <button
              onClick={() => {
                resetComposeForm();
                setShowCompose(true);
              }}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
            >
              <i className="fas fa-plus text-sm"></i>
              Soạn email
            </button>
          </div>
        )}
      </div>

      {/* Account Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {accounts.map((account) => (
          <div key={account.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  account.status === 'connected' ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{account.email}</h3>
                  <p className="text-xs text-gray-500 capitalize">{account.provider}</p>
                </div>
              </div>
              {!readOnly && (
                <button
                  onClick={() => handleSync(account.id)}
                  className="p-2 text-gray-600 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                  title="Đồng bộ"
                >
                  <i className="fas fa-sync-alt text-sm"></i>
                </button>
              )}
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Chưa đọc:</span>
                <span className="font-medium text-blue-600">{account.unread_count}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Tổng email:</span>
                <span className="font-medium">{account.total_emails}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Dung lượng:</span>
                <span className="font-medium">{account.quota_used}%</span>
              </div>
            </div>

            {account.status === 'error' && (
              <div className="mt-3 p-2 bg-red-50 rounded text-xs text-red-600">
                {account.error_message}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {['inbox', 'sent', 'draft', 'spam', 'trash'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-1 border-b-2 font-medium text-sm capitalize ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab === 'inbox' && 'Hộp thư đến'}
              {tab === 'sent' && 'Đã gửi'}
              {tab === 'draft' && 'Nháp'}
              {tab === 'spam' && 'Thư rác'}
              {tab === 'trash' && 'Thùng rác'}
            </button>
          ))}
        </nav>
      </div>

      {/* Filters and Actions */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
              <input
                type="text"
                placeholder="Tìm kiếm email..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex gap-3">
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
            >
              <option value="all">Tất cả tài khoản</option>
              {accounts.map(account => (
                <option key={account.id} value={account.id}>
                  {account.email}
                </option>
              ))}
            </select>
            
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
            >
              <option value="all">Tất cả thư mục</option>
              <option value="inbox">Hộp thư đến</option>
              <option value="sent">Đã gửi</option>
              <option value="draft">Nháp</option>
              <option value="spam">Thư rác</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedEmails.length > 0 && !readOnly && (
          <div className="mt-4 flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
            <span className="text-sm text-blue-700 font-medium">
              Đã chọn {selectedEmails.length} email
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => handleMarkAs('read')}
                className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Đánh dấu đã đọc
              </button>
              <button
                onClick={() => handleMarkAs('unread')}
                className="px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
              >
                Đánh dấu chưa đọc
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
              >
                Xóa
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Email List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={selectedEmails.length === currentEmails.length && currentEmails.length > 0}
                onChange={selectAllVisible}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">Chọn tất cả</span>
            </label>
          </div>
          <div className="text-sm text-gray-500">
            {filteredEmails.length} email
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {currentEmails.length === 0 ? (
            <div className="p-8 text-center">
              <i className="fas fa-envelope text-4xl text-gray-300 mb-3"></i>
              <p className="text-gray-500">
                {searchTerm || accountFilter !== 'all' || folderFilter !== 'all' 
                  ? 'Không tìm thấy email nào phù hợp' 
                  : 'Chưa có email nào'
                }
              </p>
            </div>
          ) : (
            currentEmails.map((email) => {
              const account = getAccountInfo(email.account_id);
              
              return (
                <div
                  key={email.id}
                  className={`p-4 hover:bg-gray-50 transition-colors ${
                    !email.is_read ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedEmails.includes(email.id)}
                        onChange={() => toggleEmailSelection(email.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </label>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm truncate max-w-xs ${
                            !email.is_read ? 'font-semibold text-gray-900' : 'text-gray-700'
                          }`}>
                            {email.from_email}
                          </span>
                          {email.is_important && (
                            <i className="fas fa-star text-yellow-400 text-xs"></i>
                          )}
                          {email.attachments.length > 0 && (
                            <i className="fas fa-paperclip text-gray-400 text-xs"></i>
                          )}
                          {account && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                              {account.email}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">
                          {formatDate(email.date)}
                        </span>
                      </div>

                      <div className="mb-1">
                        <span className={`text-sm truncate ${
                          !email.is_read ? 'font-semibold text-gray-900' : 'text-gray-700'
                        }`}>
                          {email.subject}
                        </span>
                      </div>

                      <div className="text-sm text-gray-500 truncate">
                        {email.snippet}
                      </div>

                      {email.labels.length > 0 && (
                        <div className="mt-2 flex gap-1">
                          {email.labels.map((label, index) => (
                            <span
                              key={index}
                              className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded"
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Hiển thị <span className="font-medium">{startIndex + 1}</span> đến{' '}
                <span className="font-medium">{Math.min(endIndex, filteredEmails.length)}</span> trong tổng số{' '}
                <span className="font-medium">{filteredEmails.length}</span> email
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentPage === 1
                      ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <i className="fas fa-chevron-left mr-1"></i>
                  Trước
                </button>

                <div className="flex items-center gap-1">
                  <span className="text-sm text-gray-700">
                    Trang {currentPage} / {totalPages}
                  </span>
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    currentPage === totalPages
                      ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Sau
                  <i className="fas fa-chevron-right ml-1"></i>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compose Modal */}
      {showCompose && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-300">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-envelope text-blue-600"></i>
                Soạn email mới
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gửi từ <span className="text-red-500">*</span>
                </label>
                <select
                  value={composeData.account_id}
                  onChange={(e) => setComposeData(prev => ({ ...prev, account_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Chọn tài khoản</option>
                  {accounts.filter(acc => acc.status === 'connected').map(account => (
                    <option key={account.id} value={account.id}>
                      {account.email}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Đến <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={composeData.to}
                  onChange={(e) => setComposeData(prev => ({ ...prev, to: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="recipient@example.com"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CC
                  </label>
                  <input
                    type="email"
                    value={composeData.cc}
                    onChange={(e) => setComposeData(prev => ({ ...prev, cc: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="cc@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    BCC
                  </label>
                  <input
                    type="email"
                    value={composeData.bcc}
                    onChange={(e) => setComposeData(prev => ({ ...prev, bcc: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="bcc@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tiêu đề <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={composeData.subject}
                  onChange={(e) => setComposeData(prev => ({ ...prev, subject: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nhập tiêu đề email"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nội dung
                </label>
                <textarea
                  value={composeData.body}
                  onChange={(e) => setComposeData(prev => ({ ...prev, body: e.target.value }))}
                  rows={12}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nhập nội dung email..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Độ ưu tiên
                </label>
                <select
                  value={composeData.priority}
                  onChange={(e) => setComposeData(prev => ({ ...prev, priority: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="low">Thấp</option>
                  <option value="normal">Bình thường</option>
                  <option value="high">Cao</option>
                </select>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowCompose(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleCompose}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Gửi email
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailManagement;