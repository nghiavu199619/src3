import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const EmailCampaigns = ({ readOnly = false }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    template: '',
    recipients: 'all',
    recipientList: [],
    scheduled: false,
    scheduledAt: '',
    status: 'draft'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { toast } = useToast();

  // Mock data
  const mockCampaigns = [
    {
      id: '1',
      name: 'Chúc mừng năm mới 2024',
      subject: '🎉 Chúc mừng năm mới - Ưu đãi đặc biệt 50%',
      template: 'New Year Template',
      recipients: 'all',
      recipientList: [],
      totalRecipients: 1250,
      status: 'sent',
      scheduled: false,
      sentAt: '2024-01-01T00:00:00Z',
      deliveredCount: 1198,
      openedCount: 856,
      clickedCount: 234,
      bounceCount: 52,
      unsubscribeCount: 8,
      created_at: '2023-12-25T10:00:00Z'
    },
    {
      id: '2',
      name: 'Newsletter tháng 1',
      subject: 'Tin tức và cập nhật mới nhất từ K-Loading',
      template: 'Newsletter Template',
      recipients: 'subscribers',
      recipientList: [],
      totalRecipients: 890,
      status: 'sent',
      scheduled: false,
      sentAt: '2024-01-15T09:00:00Z',
      deliveredCount: 875,
      openedCount: 456,
      clickedCount: 123,
      bounceCount: 15,
      unsubscribeCount: 3,
      created_at: '2024-01-10T14:00:00Z'
    },
    {
      id: '3',
      name: 'Khuyến mãi Valentine',
      subject: '💝 Ưu đãi Valentine - Giảm giá 30% tất cả dịch vụ',
      template: 'Valentine Promo Template',
      recipients: 'active_users',
      recipientList: [],
      totalRecipients: 650,
      status: 'scheduled',
      scheduled: true,
      scheduledAt: '2024-02-14T08:00:00Z',
      deliveredCount: 0,
      openedCount: 0,
      clickedCount: 0,
      bounceCount: 0,
      unsubscribeCount: 0,
      created_at: '2024-01-20T16:30:00Z'
    },
    {
      id: '4',
      name: 'Cập nhật tính năng mới',
      subject: '🚀 Khám phá các tính năng mới của K-Loading',
      template: 'Feature Update Template',
      recipients: 'all',
      recipientList: [],
      totalRecipients: 1450,
      status: 'draft',
      scheduled: false,
      deliveredCount: 0,
      openedCount: 0,
      clickedCount: 0,
      bounceCount: 0,
      unsubscribeCount: 0,
      created_at: '2024-01-25T11:15:00Z'
    }
  ];

  const templates = [
    { id: '1', name: 'Welcome Template' },
    { id: '2', name: 'Newsletter Template' },
    { id: '3', name: 'Promotion Template' },
    { id: '4', name: 'Feature Update Template' },
    { id: '5', name: 'Valentine Promo Template' }
  ];

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setCampaigns(mockCampaigns);
    } catch (error) {
      console.error('Error loading campaigns:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách campaign",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!formData.name.trim() || !formData.subject.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ tên và subject campaign",
          variant: "destructive"
        });
        return;
      }

      if (editingCampaign) {
        const updatedCampaigns = campaigns.map(c => 
          c.id === editingCampaign.id ? { ...c, ...formData } : c
        );
        setCampaigns(updatedCampaigns);
        toast({
          title: "Thành công",
          description: "Cập nhật campaign thành công"
        });
      } else {
        const newCampaign = {
          id: Date.now().toString(),
          ...formData,
          totalRecipients: formData.recipients === 'all' ? 1500 : 500,
          deliveredCount: 0,
          openedCount: 0,
          clickedCount: 0,
          bounceCount: 0,
          unsubscribeCount: 0,
          created_at: new Date().toISOString()
        };
        setCampaigns([...campaigns, newCampaign]);
        toast({
          title: "Thành công",
          description: "Tạo campaign thành công"
        });
      }

      setShowModal(false);
      setEditingCampaign(null);
      resetForm();
    } catch (error) {
      console.error('Error saving campaign:', error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu campaign",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (campaign) => {
    if (readOnly) return;
    setEditingCampaign(campaign);
    setFormData({
      name: campaign.name,
      subject: campaign.subject,
      template: campaign.template,
      recipients: campaign.recipients,
      recipientList: campaign.recipientList || [],
      scheduled: campaign.scheduled || false,
      scheduledAt: campaign.scheduledAt || '',
      status: campaign.status
    });
    setShowModal(true);
  };

  const handleDelete = async (campaignId, campaignName) => {
    if (readOnly) return;
    
    if (window.confirm(`Bạn có chắc chắn muốn xóa campaign "${campaignName}"?`)) {
      try {
        const updatedCampaigns = campaigns.filter(c => c.id !== campaignId);
        setCampaigns(updatedCampaigns);
        toast({
          title: "Thành công",
          description: `Đã xóa campaign "${campaignName}"`
        });
      } catch (error) {
        console.error('Error deleting campaign:', error);
        toast({
          title: "Lỗi",
          description: "Không thể xóa campaign",
          variant: "destructive"
        });
      }
    }
  };

  const handleSendNow = async (campaignId) => {
    if (readOnly) return;
    
    try {
      const updatedCampaigns = campaigns.map(c => 
        c.id === campaignId 
          ? { 
              ...c, 
              status: 'sending',
              sentAt: new Date().toISOString()
            }
          : c
      );
      setCampaigns(updatedCampaigns);
      
      // Simulate sending process
      setTimeout(() => {
        setCampaigns(prev => prev.map(c => 
          c.id === campaignId 
            ? { 
                ...c, 
                status: 'sent',
                deliveredCount: Math.floor(c.totalRecipients * 0.96),
                openedCount: Math.floor(c.totalRecipients * 0.45),
                clickedCount: Math.floor(c.totalRecipients * 0.12),
                bounceCount: Math.floor(c.totalRecipients * 0.04),
                unsubscribeCount: Math.floor(c.totalRecipients * 0.01)
              }
            : c
        ));
      }, 3000);
      
      toast({
        title: "Thành công",
        description: "Đã bắt đầu gửi campaign"
      });
    } catch (error) {
      console.error('Error sending campaign:', error);
      toast({
        title: "Lỗi",
        description: "Không thể gửi campaign",
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      subject: '',
      template: '',
      recipients: 'all',
      recipientList: [],
      scheduled: false,
      scheduledAt: '',
      status: 'draft'
    });
  };

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = 
      campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      campaign.subject.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredCampaigns.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentCampaigns = filteredCampaigns.slice(startIndex, endIndex);

  const getStatusBadge = (status) => {
    const badges = {
      'draft': { text: 'Nháp', color: 'bg-gray-100 text-gray-800 border-gray-200' },
      'scheduled': { text: 'Đã lên lịch', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      'sending': { text: 'Đang gửi', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
      'sent': { text: 'Đã gửi', color: 'bg-green-100 text-green-800 border-green-200' },
      'failed': { text: 'Thất bại', color: 'bg-red-100 text-red-800 border-red-200' }
    };
    return badges[status] || badges['draft'];
  };

  const calculateOpenRate = (opened, delivered) => {
    if (delivered === 0) return 0;
    return ((opened / delivered) * 100).toFixed(1);
  };

  const calculateClickRate = (clicked, delivered) => {
    if (delivered === 0) return 0;
    return ((clicked / delivered) * 100).toFixed(1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <i className="fas fa-paper-plane text-2xl text-blue-600"></i>
          </div>
          <p className="text-gray-600">Đang tải danh sách campaign...</p>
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
            <i className="fas fa-paper-plane text-blue-600"></i>
            Email Campaigns
          </h1>
          <p className="text-gray-600 mt-1">Quản lý và theo dõi các chiến dịch email marketing</p>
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
          <button
            onClick={() => {
              resetForm();
              setEditingCampaign(null);
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <i className="fas fa-plus text-sm"></i>
            Tạo Campaign
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tổng Campaigns</p>
              <p className="text-2xl font-bold text-gray-900">{campaigns.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-paper-plane text-xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Đã gửi</p>
              <p className="text-2xl font-bold text-green-600">
                {campaigns.filter(c => c.status === 'sent').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-check-circle text-xl text-green-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tỷ lệ mở TB</p>
                <p className="text-2xl font-bold text-purple-600">
                {campaigns.filter(c => c.status === 'sent').length > 0 
                  ? (campaigns
                      .filter(c => c.status === 'sent')
                      .reduce((sum, c) => sum + (c.deliveredCount > 0 ? (c.openedCount / c.deliveredCount) * 100 : 0), 0) / 
                    campaigns.filter(c => c.status === 'sent').length).toFixed(1)
                  : '0.0'
                }%
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-envelope-open text-xl text-purple-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tỷ lệ click TB</p>
              <p className="text-2xl font-bold text-orange-600">
                {campaigns.filter(c => c.status === 'sent').length > 0 
                  ? (campaigns
                      .filter(c => c.status === 'sent')
                      .reduce((sum, c) => sum + (c.deliveredCount > 0 ? (c.clickedCount / c.deliveredCount) * 100 : 0), 0) / 
                    campaigns.filter(c => c.status === 'sent').length).toFixed(1)
                  : '0.0'
                }%
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-mouse-pointer text-xl text-orange-600"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
              <input
                type="text"
                placeholder="Tìm kiếm theo tên, subject..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex gap-3">
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="draft">Nháp</option>
              <option value="scheduled">Đã lên lịch</option>
              <option value="sending">Đang gửi</option>
              <option value="sent">Đã gửi</option>
              <option value="failed">Thất bại</option>
            </select>
          </div>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Campaign
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Người nhận
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thống kê
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ngày tạo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentCampaigns.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <i className="fas fa-paper-plane text-4xl text-gray-300 mb-3"></i>
                      <p>Không tìm thấy campaign nào</p>
                      <p className="text-sm text-gray-400 mt-1">
                        {searchTerm || statusFilter !== 'all' ? 'Thử thay đổi bộ lọc tìm kiếm' : 'Nhấn "Tạo Campaign" để bắt đầu'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentCampaigns.map((campaign) => {
                  const statusBadge = getStatusBadge(campaign.status);
                  
                  return (
                    <tr key={campaign.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900 mb-1">
                            {campaign.name}
                          </div>
                          <div className="text-sm text-gray-500 line-clamp-1">
                            {campaign.subject}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            Template: {campaign.template || 'Không có'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${statusBadge.color}`}>
                          {statusBadge.text}
                        </span>
                        {campaign.sentAt && (
                          <div className="text-xs text-gray-500 mt-1">
                            {new Date(campaign.sentAt).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {campaign.recipients === 'all' ? 'Tất cả' : 'Đã chọn'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {campaign.totalRecipients?.toLocaleString()} người
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {campaign.status === 'sent' ? (
                          <div className="text-sm space-y-1">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Delivered:</span>
                              <span className="font-medium">{campaign.deliveredCount?.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Opened:</span>
                              <span className="font-medium">
                                {campaign.openedCount?.toLocaleString()} ({calculateOpenRate(campaign.openedCount, campaign.deliveredCount)}%)
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Clicked:</span>
                              <span className="font-medium">
                                {campaign.clickedCount?.toLocaleString()} ({calculateClickRate(campaign.clickedCount, campaign.deliveredCount)}%)
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-sm text-gray-500">
                            Chưa gửi
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {campaign.created_at ? (
                          <div className="flex items-center gap-2">
                            <i className="fas fa-calendar text-gray-400 text-xs"></i>
                            {new Date(campaign.created_at).toLocaleDateString('vi-VN')}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEdit(campaign)}
                            className={`p-1 transition-colors ${
                              readOnly
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-blue-600 hover:text-blue-900 cursor-pointer'
                            }`}
                            title={readOnly ? 'Chỉ xem' : 'Chỉnh sửa'}
                            disabled={readOnly}
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          
                          {!readOnly && (
                            <>
                              {(campaign.status === 'draft' || campaign.status === 'scheduled') && (
                                <button
                                  onClick={() => handleSendNow(campaign.id)}
                                  className="p-1 text-green-600 hover:text-green-900 transition-colors"
                                  title="Gửi ngay"
                                >
                                  <i className="fas fa-paper-plane"></i>
                                </button>
                              )}
                              
                              <button
                                onClick={() => handleDelete(campaign.id, campaign.name)}
                                className="p-1 text-red-600 hover:text-red-900 transition-colors"
                                title="Xóa"
                              >
                                <i className="fas fa-trash"></i>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Hiển thị <span className="font-medium">{startIndex + 1}</span> đến{' '}
                <span className="font-medium">{Math.min(endIndex, filteredCampaigns.length)}</span> trong tổng số{' '}
                <span className="font-medium">{filteredCampaigns.length}</span> campaigns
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

                <div className="flex space-x-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, index) => {
                    let pageNumber;
                    if (totalPages <= 5) {
                      pageNumber = index + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = index + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + index;
                    } else {
                      pageNumber = currentPage - 2 + index;
                    }

                    if (pageNumber < 1 || pageNumber > totalPages) return null;

                    return (
                      <button
                        key={pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          currentPage === pageNumber
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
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

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-300">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-paper-plane text-blue-600"></i>
                {editingCampaign ? 'Cập nhật Campaign' : 'Tạo Campaign mới'}
              </h2>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tên campaign <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Nhập tên campaign"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template
                  </label>
                  <select
                    value={formData.template}
                    onChange={(e) => setFormData(prev => ({ ...prev, template: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Chọn template</option>
                    {templates.map(template => (
                      <option key={template.id} value={template.name}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nhập subject email"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Người nhận
                  </label>
                  <select
                    value={formData.recipients}
                    onChange={(e) => setFormData(prev => ({ ...prev, recipients: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">Tất cả người dùng</option>
                    <option value="subscribers">Người đăng ký</option>
                    <option value="active_users">Người dùng hoạt động</option>
                    <option value="selected">Danh sách được chọn</option>
                  </select>
                </div>

                <div>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.scheduled}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduled: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Lên lịch gửi</span>
                  </label>
                  {formData.scheduled && (
                    <input
                      type="datetime-local"
                      value={formData.scheduledAt}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduledAt: e.target.value }))}
                      className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingCampaign(null);
                  resetForm();
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingCampaign ? 'Cập nhật' : 'Tạo Campaign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailCampaigns;