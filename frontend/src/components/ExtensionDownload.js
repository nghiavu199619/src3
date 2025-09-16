import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from './ui/dialog';

const ExtensionDownload = ({ readOnly = false }) => {
  const [extensions, setExtensions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingExtension, setEditingExtension] = useState(null);
  const [deletingExtension, setDeletingExtension] = useState(null);
  const [uploadForm, setUploadForm] = useState({
    uploadMethod: 'file', // 'file' or 'url'
    name: '',
    version: '',
    description: '',
    file: null,
    url: ''
  });
  const [editForm, setEditForm] = useState({
    name: '',
    version: '',
    description: '',
    is_active: true
  });
  const [uploading, setUploading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const { toast } = useToast();

  useEffect(() => {
    fetchExtensions();
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/me');
      setCurrentUser(response.data);
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  const fetchExtensions = async () => {
    try {
      setLoading(true);
      const response = await api.get('/extensions');
      setExtensions(response.data || []);
    } catch (error) {
      console.error('Error fetching extensions:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách extensions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFormChange = (field, value) => {
    setUploadForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Auto-fill name from filename if not already filled
      if (!uploadForm.name) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
        setUploadForm(prev => ({
          ...prev,
          file: file,
          name: nameWithoutExt
        }));
      } else {
        setUploadForm(prev => ({
          ...prev,
          file: file
        }));
      }
    }
  };

  const handleUrlChange = (e) => {
    const url = e.target.value;
    setUploadForm(prev => ({
      ...prev,
      url: url
    }));

    // Auto-fill name from URL if not already filled and URL looks like a file
    if (url && !uploadForm.name) {
      try {
        const urlPath = new URL(url).pathname;
        const filename = urlPath.split('/').pop();
        if (filename && filename.includes('.')) {
          const nameWithoutExt = filename.replace(/\.[^/.]+$/, "");
          setUploadForm(prev => ({
            ...prev,
            name: nameWithoutExt
          }));
        }
      } catch (e) {
        // Invalid URL, ignore
      }
    }
  };

  const handleUpload = async () => {
    try {
      if (uploadForm.uploadMethod === 'file' && !uploadForm.file) {
        toast({
          title: "Lỗi",
          description: "Vui lòng chọn file để upload",
          variant: "destructive"
        });
        return;
      }

      if (uploadForm.uploadMethod === 'url' && !uploadForm.url.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập URL để download",
          variant: "destructive"
        });
        return;
      }

      if (!uploadForm.name.trim()) {
        toast({
          title: "Lỗi", 
          description: "Vui lòng nhập tên extension",
          variant: "destructive"
        });
        return;
      }

      if (!uploadForm.version.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập phiên bản",
          variant: "destructive"
        });
        return;
      }

      setUploading(true);

      let response;

      if (uploadForm.uploadMethod === 'file') {
        // Upload from file
        const formData = new FormData();
        formData.append('file', uploadForm.file);
        formData.append('name', uploadForm.name.trim());
        formData.append('version', uploadForm.version.trim());
        formData.append('description', uploadForm.description.trim());

        response = await api.post('/extensions/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        // Upload from URL
        const urlParams = new URLSearchParams();
        urlParams.append('url', uploadForm.url.trim());
        urlParams.append('name', uploadForm.name.trim());
        urlParams.append('version', uploadForm.version.trim());
        urlParams.append('description', uploadForm.description.trim());

        response = await api.post('/extensions/upload-from-url', urlParams, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        });
      }

      toast({
        title: "Thành công",
        description: "Extension đã được upload thành công",
      });

      setShowUploadModal(false);
      setUploadForm({
        uploadMethod: 'file',
        name: '',
        version: '',
        description: '',
        file: null,
        url: ''
      });
      
      // Reset file input
      const fileInput = document.querySelector('input[type="file"]');
      if (fileInput) fileInput.value = '';

      fetchExtensions();
    } catch (error) {
      console.error('Error uploading extension:', error);
      
      // Xử lý error message từ response
      let errorMessage = "Không thể upload extension";
      
      if (error.response?.data?.detail) {
        // Nếu detail là string, dùng trực tiếp
        if (typeof error.response.data.detail === 'string') {
          errorMessage = error.response.data.detail;
        } else if (Array.isArray(error.response.data.detail)) {
          // Nếu detail là array (validation errors), lấy message đầu tiên
          errorMessage = error.response.data.detail[0]?.msg || errorMessage;
        } else if (typeof error.response.data.detail === 'object') {
          // Nếu detail là object, chuyển thành string
          errorMessage = JSON.stringify(error.response.data.detail);
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (extension) => {
    setEditingExtension(extension);
    setEditForm({
      name: extension.name,
      version: extension.version,
      description: extension.description || '',
      is_active: extension.is_active
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    try {
      if (!editForm.name.trim()) {
        toast({
          title: "Lỗi",
          description: "Vui lòng nhập tên extension",
          variant: "destructive"
        });
        return;
      }

      const response = await api.put(`/extensions/${editingExtension.id}`, {
        name: editForm.name.trim(),
        version: editForm.version.trim(),
        description: editForm.description.trim(),
        is_active: editForm.is_active
      });

      toast({
        title: "Thành công",
        description: "Extension đã được cập nhật thành công",
      });

      setShowEditModal(false);
      setEditingExtension(null);
      fetchExtensions();
    } catch (error) {
      console.error('Error updating extension:', error);
      
      // Xử lý error message từ response
      let errorMessage = "Không thể cập nhật extension";
      
      if (error.response?.data?.detail) {
        if (typeof error.response.data.detail === 'string') {
          errorMessage = error.response.data.detail;
        } else if (Array.isArray(error.response.data.detail)) {
          errorMessage = error.response.data.detail[0]?.msg || errorMessage;
        } else if (typeof error.response.data.detail === 'object') {
          errorMessage = JSON.stringify(error.response.data.detail);
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleDeleteClick = (extension) => {
    setDeletingExtension(extension);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deletingExtension) return;

    try {
      await api.delete(`/extensions/${deletingExtension.id}`);
      
      toast({
        title: "Thành công",
        description: "Extension đã được xóa thành công",
      });

      setShowDeleteModal(false);
      setDeletingExtension(null);
      fetchExtensions();
    } catch (error) {
      console.error('Error deleting extension:', error);
      
      // Xử lý error message từ response
      let errorMessage = "Không thể xóa extension";
      
      if (error.response?.data?.detail) {
        if (typeof error.response.data.detail === 'string') {
          errorMessage = error.response.data.detail;
        } else if (Array.isArray(error.response.data.detail)) {
          errorMessage = error.response.data.detail[0]?.msg || errorMessage;
        } else if (typeof error.response.data.detail === 'object') {
          errorMessage = JSON.stringify(error.response.data.detail);
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Lỗi",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const handleDownload = async (extension) => {
    try {
      const response = await api.get(`/extensions/${extension.id}/download`, {
        responseType: 'blob',
      });

      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', extension.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Thành công",
        description: `Đã tải xuống ${extension.name}`,
      });

      // Refresh to update download count
      fetchExtensions();
    } catch (error) {
      console.error('Error downloading extension:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải xuống extension",
        variant: "destructive"
      });
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isAdmin = currentUser?.user_type === 'admin';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 bg-purple-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <i className="fas fa-download text-2xl text-purple-600"></i>
          </div>
          <p className="text-gray-600">Đang tải danh sách extensions...</p>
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
            <i className="fas fa-download text-purple-600"></i>
            Extension Download
          </h1>
          <p className="text-gray-600 mt-1">Quản lý và tải xuống các extensions</p>
        </div>
        
        {isAdmin && !readOnly && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <i className="fas fa-upload"></i>
            Upload Extension
          </button>
        )}
      </div>

      {/* ReadOnly Notice */}
      {readOnly && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
          <p className="text-blue-800 text-sm flex items-center gap-2">
            <i className="fas fa-eye"></i>
            <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
          </p>
        </div>
      )}

      {/* Extensions List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Extension
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phiên bản
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kích thước
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tải xuống
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ngày upload
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {extensions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <i className="fas fa-download text-4xl text-gray-300 mb-3"></i>
                      <p>Chưa có extension nào</p>
                      <p className="text-sm text-gray-400 mt-1">
                        {isAdmin ? 'Nhấn "Upload Extension" để thêm extension mới' : 'Chưa có extension nào để tải xuống'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                extensions.map((extension) => (
                  <tr key={extension.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                            <i className={`fas ${
                              extension.file_type === '.crx' ? 'fa-chrome' :
                              extension.file_type === '.xpi' ? 'fa-firefox' :
                              'fa-puzzle-piece'
                            } text-purple-600`}></i>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {extension.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {extension.file_name}
                          </div>
                          {extension.description && (
                            <div className="text-xs text-gray-400 mt-1 max-w-xs truncate" title={extension.description}>
                              {extension.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        v{extension.version}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatFileSize(extension.file_size)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <i className="fas fa-download text-green-500 mr-1"></i>
                        {extension.download_count}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>
                        {formatDate(extension.upload_date)}
                      </div>
                      <div className="text-xs text-gray-400">
                        bởi {extension.uploaded_by}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        extension.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        <i className={`fas ${extension.is_active ? 'fa-check-circle' : 'fa-times-circle'} mr-1`}></i>
                        {extension.is_active ? 'Hoạt động' : 'Tạm dừng'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        {/* Download Button */}
                        <button
                          onClick={() => handleDownload(extension)}
                          className="text-purple-600 hover:text-purple-900 p-1 transition-colors"
                          title="Tải xuống"
                        >
                          <i className="fas fa-download"></i>
                        </button>

                        {/* Admin Actions */}
                        {isAdmin && !readOnly && (
                          <>
                            <button
                              onClick={() => handleEdit(extension)}
                              className="text-blue-600 hover:text-blue-900 p-1 transition-colors"
                              title="Chỉnh sửa"
                            >
                              <i className="fas fa-edit"></i>
                            </button>

                            <button
                              onClick={() => handleDeleteClick(extension)}
                              className="text-red-600 hover:text-red-900 p-1 transition-colors"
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

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <i className="fas fa-upload text-purple-600"></i>
              Upload Extension
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            {/* Upload Method Selection */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Phương thức upload</label>
              <div className="flex gap-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="uploadMethod"
                    value="file"
                    checked={uploadForm.uploadMethod === 'file'}
                    onChange={(e) => handleUploadFormChange('uploadMethod', e.target.value)}
                    className="text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-sm">Upload file</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="uploadMethod"
                    value="url"
                    checked={uploadForm.uploadMethod === 'url'}
                    onChange={(e) => handleUploadFormChange('uploadMethod', e.target.value)}
                    className="text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-sm">Download từ URL</span>
                </label>
              </div>
            </div>

            {/* File Upload */}
            {uploadForm.uploadMethod === 'file' && (
              <div className="grid gap-2">
                <label className="text-sm font-medium">File Extension</label>
                <input
                  type="file"
                  accept=".zip,.crx,.xpi,.nex,.tar.gz,.rar,.7z"
                  onChange={handleFileChange}
                  className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500">Hỗ trợ: .zip, .crx, .xpi, .nex, .tar.gz, .rar, .7z và nhiều định dạng khác</p>
              </div>
            )}

            {/* URL Input */}
            {uploadForm.uploadMethod === 'url' && (
              <div className="grid gap-2">
                <label className="text-sm font-medium">URL Extension</label>
                <input
                  type="url"
                  value={uploadForm.url}
                  onChange={handleUrlChange}
                  className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="https://example.com/extension.zip"
                />
                <p className="text-xs text-gray-500">
                  <i className="fas fa-info-circle mr-1"></i>
                  Nhập bất kỳ URL nào có protocol http:// hoặc https://. Hệ thống sẽ tự động xác định loại file.
                </p>
              </div>
            )}

            <div className="grid gap-2">
              <label className="text-sm font-medium">Tên Extension *</label>
              <input
                type="text"
                value={uploadForm.name}
                onChange={(e) => handleUploadFormChange('name', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Nhập tên extension"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Phiên bản *</label>
              <input
                type="text"
                value={uploadForm.version}
                onChange={(e) => handleUploadFormChange('version', e.target.value)}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Ví dụ: 1.0.0"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Mô tả</label>
              <textarea
                value={uploadForm.description}
                onChange={(e) => handleUploadFormChange('description', e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Mô tả extension (tùy chọn)"
              />
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className="px-4 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  {uploadForm.uploadMethod === 'url' ? 'Đang download...' : 'Đang upload...'}
                </>
              ) : (
                <>
                  <i className={`fas ${uploadForm.uploadMethod === 'url' ? 'fa-download' : 'fa-upload'} mr-2`}></i>
                  {uploadForm.uploadMethod === 'url' ? 'Download' : 'Upload'}
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <i className="fas fa-edit text-blue-600"></i>
              Chỉnh sửa Extension
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Tên Extension *</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Phiên bản *</label>
              <input
                type="text"
                value={editForm.version}
                onChange={(e) => setEditForm({...editForm, version: e.target.value})}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Mô tả</label>
              <textarea
                value={editForm.description}
                onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_active"
                checked={editForm.is_active}
                onChange={(e) => setEditForm({...editForm, is_active: e.target.checked})}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
              />
              <label htmlFor="is_active" className="text-sm font-medium">
                Extension đang hoạt động
              </label>
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleUpdate}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <i className="fas fa-save mr-2"></i>
              Cập nhật
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <i className="fas fa-exclamation-triangle text-red-600"></i>
              Xác nhận xóa Extension
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-shrink-0 h-12 w-12">
                <div className="h-12 w-12 rounded-lg bg-red-100 flex items-center justify-center">
                  <i className={`fas ${
                    deletingExtension?.file_type === '.crx' ? 'fa-chrome' :
                    deletingExtension?.file_type === '.xpi' ? 'fa-firefox' :
                    'fa-puzzle-piece'
                  } text-red-600 text-lg`}></i>
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {deletingExtension?.name}
                </div>
                <div className="text-sm text-gray-500">
                  Phiên bản: {deletingExtension?.version}
                </div>
                <div className="text-xs text-gray-400">
                  {deletingExtension?.file_name}
                </div>
              </div>
            </div>
            
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-800 text-sm">
                <i className="fas fa-exclamation-triangle mr-2"></i>
                <strong>Cảnh báo:</strong> Hành động này không thể hoàn tác. Extension và file sẽ bị xóa vĩnh viễn khỏi hệ thống.
              </p>
            </div>
            
            <p className="text-gray-600 text-sm mt-3">
              Bạn có chắc chắn muốn xóa extension này không?
            </p>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                setShowDeleteModal(false);
                setDeletingExtension(null);
              }}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <i className="fas fa-times mr-2"></i>
              Hủy
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <i className="fas fa-trash mr-2"></i>
              Xóa Extension
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExtensionDownload;