import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';

const TelegramTemplates = ({ readOnly = false }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    content: '',
    category: 'notification',
    variables: [],
    buttons: []
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const { toast } = useToast();

  // Mock data
  const mockTemplates = [
    {
      id: '1',
      name: 'Welcome Message',
      content: '🎉 Chào mừng {{name}} đến với K-Loading!\n\nCảm ơn bạn đã tham gia cộng đồng của chúng tôi.',
      category: 'welcome',
      variables: ['name'],
      buttons: [
        { text: 'Bắt đầu', url: 'https://example.com/start' },
        { text: 'Hỗ trợ', url: 'https://example.com/support' }
      ],
      created_at: '2024-01-15T08:30:00Z',
      usage_count: 45
    },
    {
      id: '2',
      name: 'Order Alert',
      content: '📦 Đơn hàng mới!\n\nKhách hàng: {{customer_name}}\nMã đơn: #{{order_id}}\nTổng tiền: {{total_amount}}',
      category: 'notification',
      variables: ['customer_name', 'order_id', 'total_amount'],
      buttons: [
        { text: 'Xem chi tiết', url: 'https://example.com/order/{{order_id}}' }
      ],
      created_at: '2024-01-10T10:15:00Z',
      usage_count: 123
    },
    {
      id: '3',
      name: 'System Alert',
      content: '⚠️ Cảnh báo hệ thống\n\nSự cố: {{issue_type}}\nThời gian: {{timestamp}}\nMức độ: {{severity}}',
      category: 'alert',
      variables: ['issue_type', 'timestamp', 'severity'],
      buttons: [
        { text: 'Xử lý ngay', url: 'https://example.com/resolve' }
      ],
      created_at: '2024-01-20T14:20:00Z',
      usage_count: 28
    },
    {
      id: '4',
      name: 'Daily Report',
      content: '📊 Báo cáo ngày {{date}}\n\n• Doanh thu: {{revenue}}\n• Đơn hàng: {{orders}}\n• Khách hàng mới: {{new_customers}}',
      category: 'report',
      variables: ['date', 'revenue', 'orders', 'new_customers'],
      buttons: [
        { text: 'Xem báo cáo đầy đủ', url: 'https://example.com/report/{{date}}' }
      ],
      created_at: '2024-02-01T09:00:00Z',
      usage_count: 87
    }
  ];

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setTemplates(mockTemplates);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách template",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!formData.name.trim() || !formData.content.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập đầy đủ thông tin template",
          variant: "destructive"
        });
        return;
      }

      // Extract variables from content
      const variables = [...formData.content.matchAll(/\{\{(\w+)\}\}/g)].map(match => match[1]);

      if (editingTemplate) {
        const updatedTemplates = templates.map(t => 
          t.id === editingTemplate.id ? { ...t, ...formData, variables } : t
        );
        setTemplates(updatedTemplates);
        toast({
          title: "Thành công",
          description: "Cập nhật template thành công"
        });
      } else {
        const newTemplate = {
          id: Date.now().toString(),
          ...formData,
          variables,
          created_at: new Date().toISOString(),
          usage_count: 0
        };
        setTemplates([...templates, newTemplate]);
        toast({
          title: "Thành công",
          description: "Thêm template thành công"
        });
      }

      setShowModal(false);
      setEditingTemplate(null);
      resetForm();
    } catch (error) {
      console.error('Error saving template:', error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu template",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (template) => {
    if (readOnly) return;
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      content: template.content,
      category: template.category,
      variables: template.variables || [],
      buttons: template.buttons || []
    });
    setShowModal(true);
  };

  const handleDelete = async (templateId, templateName) => {
    if (readOnly) return;
    
    if (window.confirm(`Bạn có chắc chắn muốn xóa template "${templateName}"?`)) {
      try {
        const updatedTemplates = templates.filter(t => t.id !== templateId);
        setTemplates(updatedTemplates);
        toast({
          title: "Thành công",
          description: `Đã xóa template "${templateName}"`
        });
      } catch (error) {
        console.error('Error deleting template:', error);
        toast({
          title: "Lỗi",
          description: "Không thể xóa template",
          variant: "destructive"
        });
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      content: '',
      category: 'notification',
      variables: [],
      buttons: []
    });
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = 
      template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.content.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || template.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  // Pagination
  const totalPages = Math.ceil(filteredTemplates.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTemplates = filteredTemplates.slice(startIndex, endIndex);

  const getCategoryBadge = (category) => {
    const badges = {
      'welcome': { text: 'Chào mừng', color: 'bg-green-100 text-green-800 border-green-200' },
      'alert': { text: 'Cảnh báo', color: 'bg-red-100 text-red-800 border-red-200' },
      'notification': { text: 'Thông báo', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      'report': { text: 'Báo cáo', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
      'marketing': { text: 'Marketing', color: 'bg-purple-100 text-purple-800 border-purple-200' }
    };
    return badges[category] || { text: category, color: 'bg-gray-100 text-gray-800 border-gray-200' };
  };

  const addButton = () => {
    setFormData(prev => ({
      ...prev,
      buttons: [...prev.buttons, { text: '', url: '' }]
    }));
  };

  const updateButton = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      buttons: prev.buttons.map((btn, i) => 
        i === index ? { ...btn, [field]: value } : btn
      )
    }));
  };

  const removeButton = (index) => {
    setFormData(prev => ({
      ...prev,
      buttons: prev.buttons.filter((_, i) => i !== index)
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <i className="fab fa-telegram text-2xl text-blue-600"></i>
          </div>
          <p className="text-gray-600">Đang tải danh sách template...</p>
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
            <i className="fab fa-telegram text-blue-600"></i>
            Telegram Templates
          </h1>
          <p className="text-gray-600 mt-1">Quản lý các mẫu tin nhắn Telegram tự động</p>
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
              setEditingTemplate(null);
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <i className="fas fa-plus text-sm"></i>
            Tạo Template
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tổng Templates</p>
              <p className="text-2xl font-bold text-gray-900">{templates.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="fab fa-telegram text-xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Đã sử dụng</p>
              <p className="text-2xl font-bold text-green-600">
                {templates.filter(t => t.usage_count > 0).length}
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
              <p className="text-sm font-medium text-gray-600">Chưa sử dụng</p>
              <p className="text-2xl font-bold text-yellow-600">
                {templates.filter(t => t.usage_count === 0).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-clock text-xl text-yellow-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tổng lượt dùng</p>
              <p className="text-2xl font-bold text-purple-600">
                {templates.reduce((sum, t) => sum + t.usage_count, 0)}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="fas fa-chart-bar text-xl text-purple-600"></i>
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
                placeholder="Tìm kiếm theo tên, nội dung..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex gap-3">
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Tất cả danh mục</option>
              <option value="welcome">Chào mừng</option>
              <option value="alert">Cảnh báo</option>
              <option value="notification">Thông báo</option>
              <option value="report">Báo cáo</option>
              <option value="marketing">Marketing</option>
            </select>
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {currentTemplates.length === 0 ? (
          <div className="col-span-full flex flex-col items-center py-12">
            <i className="fab fa-telegram text-4xl text-gray-300 mb-3"></i>
            <p>Không tìm thấy template nào</p>
            <p className="text-sm text-gray-400 mt-1">
              {searchTerm || categoryFilter !== 'all' ? 'Thử thay đổi bộ lọc tìm kiếm' : 'Nhấn "Tạo Template" để bắt đầu'}
            </p>
          </div>
        ) : (
          currentTemplates.map((template) => {
            const badge = getCategoryBadge(template.category);
            
            return (
              <div key={template.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 truncate pr-2">
                    {template.name}
                  </h3>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${badge.color}`}>
                    {badge.text}
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Nội dung:</p>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-700 whitespace-pre-line line-clamp-4">
                        {template.content}
                      </p>
                    </div>
                  </div>

                  {template.variables && template.variables.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Variables:</p>
                      <div className="flex flex-wrap gap-1">
                        {template.variables.map((variable, index) => (
                          <code key={index} className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                            {`{{${variable}}}`}
                          </code>
                        ))}
                      </div>
                    </div>
                  )}

                  {template.buttons && template.buttons.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Buttons:</p>
                      <div className="space-y-1">
                        {template.buttons.map((button, index) => (
                          <div key={index} className="bg-blue-50 border border-blue-200 rounded px-2 py-1">
                            <span className="text-xs text-blue-700 font-medium">{button.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                  <div className="text-xs text-gray-500 space-y-1">
                    <div className="flex items-center gap-1">
                      <i className="fas fa-chart-bar"></i>
                      <span>Đã dùng: {template.usage_count} lần</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <i className="fas fa-calendar"></i>
                      <span>{new Date(template.created_at).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEdit(template)}
                      className={`p-2 rounded-lg transition-colors ${
                        readOnly
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-blue-600 hover:bg-blue-50 cursor-pointer'
                      }`}
                      title={readOnly ? 'Chỉ xem' : 'Chỉnh sửa'}
                      disabled={readOnly}
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    
                    {!readOnly && (
                      <button
                        onClick={() => handleDelete(template.id, template.name)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Xóa"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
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
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Hiển thị <span className="font-medium">{startIndex + 1}</span> đến{' '}
            <span className="font-medium">{Math.min(endIndex, filteredTemplates.length)}</span> trong tổng số{' '}
            <span className="font-medium">{filteredTemplates.length}</span> templates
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
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-gray-300">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <i className="fab fa-telegram text-blue-600"></i>
                {editingTemplate ? 'Cập nhật Template' : 'Tạo Template mới'}
              </h2>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tên template <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Nhập tên template"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Danh mục
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="welcome">Chào mừng</option>
                    <option value="alert">Cảnh báo</option>
                    <option value="notification">Thông báo</option>
                    <option value="report">Báo cáo</option>
                    <option value="marketing">Marketing</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nội dung <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                  placeholder="Nhập nội dung tin nhắn. Sử dụng {{variable}} để chèn biến động và emoji cho tin nhắn sinh động!"
                />
                <p className="text-sm text-gray-500 mt-2">
                  <i className="fas fa-info-circle mr-1"></i>
                  Sử dụng <code>{'{{variable}}'}</code> để chèn dữ liệu động. Ví dụ: <code>{'{{name}}'}</code>, <code>{'{{order_id}}'}</code>
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Buttons (tùy chọn)
                  </label>
                  <button
                    type="button"
                    onClick={addButton}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    <i className="fas fa-plus mr-1"></i>
                    Thêm button
                  </button>
                </div>
                
                <div className="space-y-3">
                  {formData.buttons.map((button, index) => (
                    <div key={index} className="flex gap-3 items-center bg-gray-50 p-3 rounded-lg">
                      <div className="flex-1">
                        <input
                          type="text"
                          value={button.text}
                          onChange={(e) => updateButton(index, 'text', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          placeholder="Text button"
                        />
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          value={button.url}
                          onChange={(e) => updateButton(index, 'url', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          placeholder="URL"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeButton(index)}
                        className="text-red-600 hover:text-red-700 p-2"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingTemplate(null);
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
                {editingTemplate ? 'Cập nhật' : 'Tạo Template'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TelegramTemplates;