import React, { useState, useEffect, useRef } from 'react';
import { useToast } from '../hooks/use-toast';
import axios from 'axios';
import { HotTable } from '@handsontable/react';
import 'handsontable/dist/handsontable.full.css';
import AutoScrollModal from './AutoScrollModal';

const TimeAttendance = ({ readOnly = false }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [salarySubTab, setSalarySubTab] = useState('tong_hop'); // Sub tab for salary section
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const { toast } = useToast();
  
  // Handsontable refs
  const hotTableRef = useRef(null);
  
  // Month/Year selection for sheet data - Initialize with current date, will update in useEffect
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Leave request states
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    loai_nghi: '',
    tu_ngay: '',
    den_ngay: '',
    ly_do: ''
  });
  
  // Modal states for leave request management
  const [approvalModal, setApprovalModal] = useState({
    isOpen: false,
    requestId: null,
    action: '', // 'approve' or 'reject'
    note: ''
  });
  
  const [viewModal, setViewModal] = useState({
    isOpen: false,
    request: null
  });
  
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    requestId: null
  });

  // Salary calculation states
  const [salaryData, setSalaryData] = useState([]);
  const [bonusData, setBonusData] = useState([]);
  const [agcData, setAgcData] = useState([]);
  
  // Employee data from API
  const [employees, setEmployees] = useState([]);
  
  // Attendance data state
  const [attendanceData, setAttendanceData] = useState([]);

  // Add refs for interaction tracking similar to CardManagement
  const lastInteractionRef = useRef(Date.now());
  const isContextMenuOpenRef = useRef(false);
  const isEditingRef = useRef(false);
  const isMountedRef = useRef(false);

  // Get current Vietnam time - Fixed timezone calculation
  const getVietnamTime = () => {
    // Create date with proper Vietnam timezone (UTC+7)
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const vietnamTime = new Date(utc + (7 * 3600000)); // UTC+7 hours
    return vietnamTime;
  };

  // Get Vietnam weekday name
  const getVietnamWeekday = (dayOfWeek) => {
    const vietnamDayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return vietnamDayNames[dayOfWeek];
  };

  // Component mount tracking
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Initialize selectedMonth and selectedYear with Vietnam time once component mounts  
  useEffect(() => {
    const vietnamTime = getVietnamTime();
    setSelectedMonth(vietnamTime.getMonth() + 1);
    setSelectedYear(vietnamTime.getFullYear());
  }, []);

  // Update time every second with Vietnam timezone
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(getVietnamTime());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Auto save function for salary data
  const handleSalaryAfterChange = async (changes, source) => {
    if (readOnly || source === 'loadData' || !changes || !isMountedRef.current) return;

    const hotInstance = hotTableRef.current?.hotInstance;
    if (!hotInstance || hotInstance.isDestroyed) return;

    // Track interaction
    lastInteractionRef.current = Date.now();

    // Auto-save logic similar to CardManagement
    try {
      for (let i = 0; i < changes.length; i++) {
        const [row, prop, oldVal, newVal] = changes[i];
        
        // Prevent editing of readOnly columns (name and position from API)  
        if (prop === 0 || prop === 1) { // Họ và tên, Chức vụ
          // Revert changes to readOnly columns
          hotInstance.setDataAtCell(row, prop, oldVal, 'revert');
          continue;
        }
        
        if (oldVal !== newVal) {
          const rowData = hotInstance.getSourceDataAtRow(row);
          
          // Update local state
          const updatedData = [...salaryData];
          updatedData[row] = [...rowData];
          setSalaryData(updatedData);
          
          // Show success message for auto-save
          toast({
            title: "Đã lưu tự động",
            description: `Cập nhật lương cho ${rowData[0] || 'nhân viên'}`,
            variant: "default"
          });
        }
      }
    } catch (error) {
      console.error('Error in handleSalaryAfterChange:', error);
      toast({
        title: "Lỗi",
        description: "Có lỗi xảy ra khi lưu dữ liệu lương",
        variant: "destructive"
      });
    }
  };

  // Enhanced user interaction detection for HTML table
  const checkUserInteraction = () => {
    if (!isMountedRef.current) return { isInteracting: false, reason: '' };

    try {
      // Check if user is currently editing any input field
      const activeElement = document.activeElement;
      if (activeElement && activeElement.tagName === 'INPUT') {
        isEditingRef.current = true;
        return { isInteracting: true, reason: 'Đang chỉnh sửa cell' };
      } else {
        isEditingRef.current = false;
      }

      // Check recent interaction (extended grace period)
      const timeSinceLastInteraction = Date.now() - lastInteractionRef.current;
      if (timeSinceLastInteraction < 3000) { // 3 seconds grace period
        return { isInteracting: true, reason: 'Vừa có tương tác' };
      }

      return { isInteracting: false, reason: '' };
    } catch (error) {
      console.warn('Error checking user interaction:', error);
      return { isInteracting: false, reason: '' };
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('vi-VN', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('vi-VN');
  };

  // API functions với backend mới
  const fetchEmployees = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEmployees(response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nhân viên",
        variant: "destructive"
      });
      return [];
    }
  };

  const handleCheckinModalClose = () => {
    setShowCheckinModal(false);
  };

  const handleCheckinOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      handleCheckinModalClose();
    }
  };

  // Modal states for check-in
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [checkinType, setCheckinType] = useState(''); // 'online' or 'offline'

  // Chấm công vào/ra - Updated with modal and realtime table update
  const handleCheckin = async (workType = "offline", location = "", notes = "") => {
    try {
      const token = localStorage.getItem('adminToken');
      const vietnamTime = getVietnamTime();
      
      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/checkin`, {
        location: workType === 'online' ? 'Online' : location || 'Văn phòng',
        notes: notes || `Chấm công ${workType === 'online' ? 'làm online' : 'làm offline'}`
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Update realtime table
      updateAttendanceTableRealtime(workType, vietnamTime);
      
      toast({
        title: "Thành công ✅",
        description: `${response.data.message} - ${workType === 'online' ? 'Làm online' : 'Làm offline'}`,
        variant: "default"
      });
      
      // Refresh trạng thái
      fetchTodayStatus();
      setShowCheckinModal(false);
      
    } catch (error) {
      console.error('Error checking in:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể chấm công vào",
        variant: "destructive"
      });
      setShowCheckinModal(false);
    }
  };

  // Update attendance table in realtime
  const updateAttendanceTableRealtime = (workType, checkTime) => {
    try {
      const vietnamTime = getVietnamTime();
      const currentDay = vietnamTime.getDate();
      const columnIndex = currentDay + 1; // Offset for name and department columns
      
      // Status based on work type
      const status = workType === 'online' ? 'ONL' : 'OFF';
      
      // Update the table data for today for the current user
      if (attendanceData.length > 0) {
        // Find current user row (for demo, we'll update first row)
        // In real app, you would find the user by their ID
        const updatedData = [...attendanceData];
        if (updatedData[0]) {
          updatedData[0][columnIndex] = status;
          setAttendanceData(updatedData);
        }
        
        const vietnamWeekday = getVietnamWeekday(vietnamTime.getDay());
        toast({
          title: "Cập nhật bảng thành công",
          description: `Đã cập nhật trạng thái chấm công ${vietnamWeekday} ngày ${currentDay} - ${status}`,
          variant: "default"
        });
      }
    } catch (error) {
      console.error('Error updating attendance table:', error);
    }
  };

  const handleCheckout = async (notes = "") => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/checkout`, {
        notes
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast({
        title: "Thành công", 
        description: response.data.message,
        variant: "default"
      });
      
      // Refresh trạng thái
      fetchTodayStatus();
      
    } catch (error) {
      console.error('Error checking out:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể chấm công ra",
        variant: "destructive"
      });
    }
  };

  // Lấy trạng thái chấm công hôm nay
  const [todayStatus, setTodayStatus] = useState({
    checked_in: false,
    checked_out: false,
    checkin_time: null,
    checkout_time: null,
    total_hours: 0,
    status: "not_checked_in"
  });

  const fetchTodayStatus = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/today-status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTodayStatus(response.data);
    } catch (error) {
      console.error('Error fetching today status:', error);
    }
  };

  // Fetch overview statistics
  const fetchOverviewStats = async () => {
    try {
      setOverviewLoading(true);
      const token = localStorage.getItem('adminToken');
      const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/overview-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOverviewStats(response.data);
    } catch (error) {
      console.error('Error fetching overview stats:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải thống kê tổng quan",
        variant: "destructive"
      });
    } finally {
      setOverviewLoading(false);
    }
  };

  // Fetch recent activities - Only team activities
  const fetchRecentActivities = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      
      // Add team filter to only get activities from current user's team
      const params = new URLSearchParams({
        limit: '10',
        team_only: 'true' // Filter to only show team activities
      });
      
      const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/recent-activities?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRecentActivities(response.data);
    } catch (error) {
      console.error('Error fetching recent activities:', error);
    }
  };

  // Lưu dữ liệu chấm công
  const saveAttendanceData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/bulk-save`, 
        attendanceData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast({
        title: "Thành công",
        description: response.data.message,
        variant: "default"
      });
      
    } catch (error) {
      console.error('Error saving attendance:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể lưu dữ liệu chấm công",
        variant: "destructive"
      });
    }
  };

  // Lưu dữ liệu lương
  const saveSalaryData = async (salaryType = 'tong_hop') => {
    try {
      const token = localStorage.getItem('adminToken');
      let dataToSave = [];
      
      if (salaryType === 'tong_hop') {
        dataToSave = salaryData;
      } else if (salaryType === 'thuong_dt') {
        dataToSave = bonusData;
      } else if (salaryType === 'luong_dv_agc') {
        dataToSave = agcData;
      }
      
      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/salary/bulk-save`, 
        dataToSave, {
        headers: { Authorization: `Bearer ${token}` },
        params: { salary_type: salaryType }
      });
      
      toast({
        title: "Thành công",
        description: response.data.message,
        variant: "default"
      });
      
    } catch (error) {
      console.error('Error saving salary:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể lưu dữ liệu lương",
        variant: "destructive"
      });
    }
  };

  // Tính lương tự động
  const calculateSalary = async (month = 8, year = 2025) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/salary/calculate`, {
        month,
        year
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast({
        title: "Thành công",
        description: response.data.message,
        variant: "default"
      });
      
      // Refresh salary data
      fetchEmployees().then(employeeData => {
        initializeSalaryData(employeeData);
      });
      
    } catch (error) {
      console.error('Error calculating salary:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể tính lương tự động",
        variant: "destructive"
      });
    }
  };

  const fetchLeaveRequests = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/leave-requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLeaveRequests(response.data);
    } catch (error) {
      console.error('Error fetching leave requests:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách đơn xin nghỉ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const submitLeaveRequest = async (e) => {
    e.preventDefault();
    
    if (!formData.loai_nghi || !formData.tu_ngay || !formData.den_ngay || !formData.ly_do) {
      toast({
        title: "Lỗi",
        description: "Vui lòng điền đầy đủ thông tin",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const requestData = {
        loai_nghi: formData.loai_nghi,
        tu_ngay: new Date(formData.tu_ngay).toISOString(),
        den_ngay: new Date(formData.den_ngay).toISOString(),
        ly_do: formData.ly_do
      };

      await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/leave-requests`, requestData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({
        title: "Thành công",
        description: "Đơn xin nghỉ đã được gửi thành công",
        variant: "default"
      });

      // Reset form
      setFormData({
        loai_nghi: '',
        tu_ngay: '',
        den_ngay: '',
        ly_do: ''
      });

      // Refresh list
      fetchLeaveRequests();
    } catch (error) {
      console.error('Error submitting leave request:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể gửi đơn xin nghỉ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Open approval modal
  const openApprovalModal = (requestId, action) => {
    setApprovalModal({
      isOpen: true,
      requestId,
      action,
      note: ''
    });
  };

  // Close approval modal
  const closeApprovalModal = () => {
    setApprovalModal({
      isOpen: false,
      requestId: null,
      action: '',
      note: ''
    });
  };

  // Handle approval/rejection
  const handleApprovalSubmit = async () => {
    if (!approvalModal.note.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập nội dung duyệt/từ chối",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const status = approvalModal.action === 'approve' ? 'Đã duyệt' : 'Từ chối';
      
      // Find the leave request to get details for auto-filling attendance
      const leaveRequest = leaveRequests.find(req => req.id === approvalModal.requestId);
      
      await axios.patch(`${process.env.REACT_APP_BACKEND_URL}/api/leave-requests/${approvalModal.requestId}/approve`, {
        trang_thai: status,
        ghi_chu_duyet: approvalModal.note
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({
        title: "Thành công",
        description: `Đã ${status === 'Đã duyệt' ? 'duyệt' : 'từ chối'} đơn xin nghỉ`,
        variant: "default"
      });

      // Auto-fill attendance data if approved
      if (status === 'Đã duyệt' && leaveRequest) {
        await fillAttendanceForApprovedLeave(leaveRequest);
        // Force refresh attendance data from backend after auto-fill
        setTimeout(async () => {
          await fetchAttendanceData(selectedMonth, selectedYear);
          toast({
            title: "🔄 Đã cập nhật bảng công",
            description: "Dữ liệu chấm công đã được cập nhật từ hệ thống",
            variant: "default"
          });
        }, 1000); // Wait 1 second for backend to process
      }

      closeApprovalModal();
      fetchLeaveRequests();
    } catch (error) {
      console.error('Error approving leave request:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật trạng thái đơn xin nghỉ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const approveLeaveRequest = async (leaveId, status, note = '') => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      // Find the leave request to get details for auto-filling attendance
      const leaveRequest = leaveRequests.find(req => req.id === leaveId);
      
      await axios.patch(`${process.env.REACT_APP_BACKEND_URL}/api/leave-requests/${leaveId}/approve`, {
        trang_thai: status,
        ghi_chu_duyet: note
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({
        title: "Thành công",
        description: `Đã ${status === 'Đã duyệt' ? 'duyệt' : 'từ chối'} đơn xin nghỉ`,
        variant: "default"
      });

      // Auto-fill attendance data if approved
      if (status === 'Đã duyệt' && leaveRequest) {
        await fillAttendanceForApprovedLeave(leaveRequest);
        // Force refresh attendance data from backend after auto-fill
        setTimeout(async () => {
          await fetchAttendanceData(selectedMonth, selectedYear);
          toast({
            title: "🔄 Đã cập nhật bảng công",
            description: "Dữ liệu chấm công đã được cập nhật từ hệ thống",
            variant: "default"
          });
        }, 1000); // Wait 1 second for backend to process
      }

      fetchLeaveRequests();
    } catch (error) {
      console.error('Error approving leave request:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể cập nhật trạng thái đơn xin nghỉ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to automatically fill attendance data when leave request is approved
  const fillAttendanceForApprovedLeave = async (leaveRequest) => {
    try {
      console.log('🔄 Processing approved leave request:', leaveRequest);
      
      // Determine attendance code based on leave type
      const loaiNghi = leaveRequest.loai_nghi?.toLowerCase() || '';
      const attendanceCode = loaiNghi.includes('phép') || loaiNghi.includes('nghỉ phép') ? 'P' : 'VR';
      
      console.log(`📝 Leave type: ${loaiNghi} -> Attendance code: ${attendanceCode}`);
      
      // Get date range
      const startDate = new Date(leaveRequest.tu_ngay);
      const endDate = new Date(leaveRequest.den_ngay);
      
      console.log(`📅 Date range: ${startDate.toDateString()} to ${endDate.toDateString()}`);
      
      // ALWAYS use the new API endpoint for better reliability
      const token = localStorage.getItem('adminToken');
      
      console.log('🔗 Calling new API endpoint: /api/attendance/fill-approved-leave');
      
      // Call backend API to handle the attendance filling
      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/fill-approved-leave`, {
        employee_id: leaveRequest.nhan_vien_id,
        employee_name: leaveRequest.nhan_vien_ten,
        leave_type: leaveRequest.loai_nghi,
        start_date: leaveRequest.tu_ngay,
        end_date: leaveRequest.den_ngay,
        attendance_code: attendanceCode,
        leave_request_id: leaveRequest.id
      }, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📦 API Response:', response.data);
      
      if (response.data.success) {
        console.log('✅ Backend successfully filled attendance data');
        // Removed auto-fill notification as requested
      } else {
        throw new Error(response.data.message || 'Backend response not successful');
      }
      
    } catch (error) {
      console.error('❌ Error filling attendance for approved leave:', error);
      
      // Show detailed error
      const errorMessage = error.response?.data?.detail || error.message || "Lỗi không xác định";
      console.error('❌ Detailed error:', errorMessage);
      
      toast({
        title: "Cảnh báo",
        description: `Đã duyệt đơn nhưng không thể tự động điền: ${errorMessage}. Vui lòng điền thủ công.`,
        variant: "destructive"
      });
      
      // Fallback: try the old method if backend API fails
      try {
        console.log('🔄 Trying fallback method...');
        await fillAttendanceForApprovedLeaveFallback(leaveRequest);
      } catch (fallbackError) {
        console.error('❌ Fallback method also failed:', fallbackError);
      }
    }
  };

  // Fallback method using frontend state manipulation (original method)
  const fillAttendanceForApprovedLeaveFallback = async (leaveRequest) => {
    try {
      // Determine attendance code based on leave type
      const loaiNghi = leaveRequest.loai_nghi?.toLowerCase() || '';
      const attendanceCode = loaiNghi.includes('phép') || loaiNghi.includes('nghỉ phép') ? 'P' : 'VR';
      
      // Get date range
      const startDate = new Date(leaveRequest.tu_ngay);
      const endDate = new Date(leaveRequest.den_ngay);
      
      // Find employee in attendanceData
      const employeeIndex = attendanceData.findIndex(row => {
        const employeeName = row[0]; // First column is employee name
        return employeeName === leaveRequest.nhan_vien_ten;
      });
      
      if (employeeIndex === -1) {
        console.warn('Employee not found in attendance data:', leaveRequest.nhan_vien_ten);
        return;
      }
      
      // Calculate days to fill
      const updatedAttendanceData = [...attendanceData];
      const currentDate = new Date(startDate);
      
      while (currentDate <= endDate) {
        const dayOfMonth = currentDate.getDate();
        const month = currentDate.getMonth() + 1;
        const year = currentDate.getFullYear();
        
        // Only fill if it's the same month/year as selected
        if (month === selectedMonth && year === selectedYear) {
          // Column index: 0=Name, 1=Department, then days 1-31 start from index 2
          const dayColumnIndex = dayOfMonth + 1; // +1 because day 1 is at index 2
          
          if (dayColumnIndex < updatedAttendanceData[employeeIndex].length) {
            updatedAttendanceData[employeeIndex][dayColumnIndex] = attendanceCode;
          }
        }
        
        // Move to next day
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // Update state
      setAttendanceData(updatedAttendanceData);
      
      // Auto-save the attendance data
      const token = localStorage.getItem('adminToken');
      await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/save`, {
        month: selectedMonth,
        year: selectedYear,
        attendanceData: updatedAttendanceData
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast({
        title: "Thành công (Fallback)",
        description: `Đã tự động điền ký hiệu ${attendanceCode} vào bảng công (phương án dự phòng)`,
        variant: "default"
      });
      
    } catch (error) {
      console.error('Error in fallback attendance filling:', error);
      throw error;
    }
  };

  // Open delete modal
  const openDeleteModal = (requestId) => {
    setDeleteModal({
      isOpen: true,
      requestId
    });
  };

  // Close delete modal
  const closeDeleteModal = () => {
    setDeleteModal({
      isOpen: false,
      requestId: null
    });
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      await axios.delete(`${process.env.REACT_APP_BACKEND_URL}/api/leave-requests/${deleteModal.requestId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({
        title: "Thành công",
        description: "Đã xóa đơn xin nghỉ",
        variant: "default"
      });

      closeDeleteModal();
      fetchLeaveRequests();
    } catch (error) {
      console.error('Error deleting leave request:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể xóa đơn xin nghỉ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteLeaveRequest = async (leaveId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đơn xin nghỉ này?')) {
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      await axios.delete(`${process.env.REACT_APP_BACKEND_URL}/api/leave-requests/${leaveId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({
        title: "Thành công",
        description: "Đã xóa đơn xin nghỉ",
        variant: "default"
      });

      fetchLeaveRequests();
    } catch (error) {
      console.error('Error deleting leave request:', error);
      toast({
        title: "Lỗi",
        description: error.response?.data?.detail || "Không thể xóa đơn xin nghỉ",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Open view modal
  const openViewModal = (request) => {
    setViewModal({
      isOpen: true,
      request
    });
  };

  // Close view modal
  const closeViewModal = () => {
    setViewModal({
      isOpen: false,
      request: null
    });
  };

  const calculateDays = (fromDate, toDate) => {
    if (!fromDate || !toDate) return 0;
    const from = new Date(fromDate);
    const to = new Date(toDate);
    const diffTime = Math.abs(to - from);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  // Auto-calculate days when dates change
  useEffect(() => {
    if (formData.tu_ngay && formData.den_ngay) {
      const days = calculateDays(formData.tu_ngay, formData.den_ngay);
      // Update display or store days count if needed
    }
  }, [formData.tu_ngay, formData.den_ngay]);

  // Load data khi component mount và tab change
  useEffect(() => {
    fetchTodayStatus(); // Lấy trạng thái chấm công ngay khi load
    
    if (activeTab === 'overview') {
      fetchOverviewStats();
      // Không cần fetchRecentActivities nữa vì data đã có trong overviewStats
    } else if (activeTab === 'leave') {
      fetchLeaveRequests();
    } else if (activeTab === 'salary') {
      // Fetch employees và khởi tạo salary data
      fetchEmployees().then(employeeData => {
        initializeSalaryData(employeeData);
      });
    } else if (activeTab === 'checkin') {
      // Fetch employees trước, sau đó fetch attendance data thật từ backend
      fetchEmployees().then(employeeData => {
        if (employeeData && employeeData.length > 0) {
          // Load attendance data thật từ database thay vì tạo random
          fetchAttendanceData();
        } else {
          initializeEmptyAttendanceData();
        }
      });
    }
  }, [activeTab]);
  
  // Refresh data when selected month/year changes for sheet tabs
  useEffect(() => {
    if ((activeTab === 'checkin' || activeTab === 'salary') && employees.length > 0) {
      if (activeTab === 'checkin') {
        fetchAttendanceData();
      } else if (activeTab === 'salary') {
        initializeSalaryData(employees);
      }
    }
  }, [selectedMonth, selectedYear, activeTab, employees.length]);
  
  // Manual refresh only - removed auto 30s refresh as requested
  
  // Show employee sync status
  const [lastSyncTime, setLastSyncTime] = useState(null);
  
  // Overview stats state
  const [overviewStats, setOverviewStats] = useState({
    total_employees: 0,
    checked_in_today: 0,
    working_now: 0,
    pending_leaves: 0,
    total_salary_this_month: 0,
    recent_attendance: [],
    week_stats: [],
    team_info: {
      team_size: 0,
      director_id: null,
      is_admin: false
    },
    last_updated: null
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [overviewLoading, setOverviewLoading] = useState(false);
  
  const handleManualRefresh = () => {
    if (activeTab === 'checkin') {
      // Refresh attendance data từ database
      fetchAttendanceData();
    } else {
      // Original refresh for salary data
      fetchEmployees().then(employeeData => {
        if (employeeData && employeeData.length > 0) {
          initializeSalaryData(employeeData);
          setLastSyncTime(new Date());
        }
      });
    }
  };

  // Initialize salary data
  const initializeSalaryData = (employeeData = null) => {
    const employeeList = employeeData || employees;
    
    // Create salary data from employee list
    const dynamicSalaryData = employeeList.map((employee, index) => [
      employee.ho_ten, // Họ và tên từ API
      employee.cap_bac, // Chức vụ từ API
      25, // Ngày công - default
      employee.cap_bac === 'giám đốc' ? 15000000 : 4500000, // Lương cơ bản based on position
      employee.cap_bac === 'giám đốc' ? 15000000 : 4500000, // Lương sản xuất
      0, // Thưởng ĐT
      0, // Thưởng DV
      0, // Phụ cấp
      0, // Phạt
      employee.cap_bac === 'giám đốc' ? 2000000 : 0, // Tạm ứng
      employee.cap_bac === 'giám đốc' ? 28000000 : 9000000, // Tổng lương
      employee.cap_bac === 'giám đốc' ? 6435000 : 4500000, // Thưởng QL
      employee.cap_bac === 'giám đốc' ? 9300000 : 4500000 // Thực nhận
    ]);
    setSalaryData(dynamicSalaryData);

    // Create bonus data from employee list
    const dynamicBonusData = employeeList.map((employee, index) => [
      employee.ho_ten, // Họ và tên từ API
      employee.cap_bac, // Chức vụ từ API
      'KAG', // Nhóm - default
      employee.cap_bac === 'giám đốc' ? 500000 : 200000, // Target DT
      employee.cap_bac === 'giám đốc' ? 450000 : 180000, // Thực hiện
      employee.cap_bac === 'giám đốc' ? 50000 : 20000, // Thưởng DT
      employee.cap_bac === 'giám đốc' ? 30 : 20 // Tỷ lệ (%)
    ]);
    setBonusData(dynamicBonusData);

    // Create AGC data from employee list
    const dynamicAgcData = employeeList.map((employee, index) => [
      employee.ho_ten, // Họ và tên từ API
      employee.cap_bac, // Chức vụ từ API
      'DV1', // Dịch vụ - default
      employee.cap_bac === 'giám đốc' ? 800000 : 400000, // Lương DV
      employee.cap_bac === 'giám đốc' ? 750000 : 380000, // Thực nhận
      employee.cap_bac === 'giám đốc' ? 50000 : 20000, // AGC Fee
      employee.cap_bac === 'giám đốc' ? 35 : 28 // Hiệu suất (%)
    ]);
    setAgcData(dynamicAgcData);
  };
  
  // Update salary data when employees change
  const updateSalaryDataWithEmployees = (employeeData) => {
    if (!employeeData || employeeData.length === 0) return;
    
    // Update existing data with new employee information
    const currentLength = salaryData.length;
    const newLength = employeeData.length;
    
    // Check if number of employees changed
    if (currentLength !== newLength) {
      // Reinitialize all data with new employee list
      initializeSalaryData(employeeData);
    } else {
      // Update names and positions only if employee info changed
      const updatedSalaryData = salaryData.map((row, index) => {
        if (index < employeeData.length) {
          const employee = employeeData[index];
          return [
            employee.ho_ten, // Updated name
            employee.cap_bac, // Updated position
            ...row.slice(2) // Keep other data
          ];
        }
        return row;
      });
      setSalaryData(updatedSalaryData);
      
      // Update bonus data names and positions
      const updatedBonusData = bonusData.map((row, index) => {
        if (index < employeeData.length) {
          const employee = employeeData[index];
          return [
            employee.ho_ten, // Updated name
            employee.cap_bac, // Updated position
            ...row.slice(2) // Keep other data
          ];
        }
        return row;
      });
      setBonusData(updatedBonusData);
      
      // Update AGC data names and positions
      const updatedAgcData = agcData.map((row, index) => {
        if (index < employeeData.length) {
          const employee = employeeData[index];
          return [
            employee.ho_ten, // Updated name
            employee.cap_bac, // Updated position
            ...row.slice(2) // Keep other data
          ];
        }
        return row;
      });
      setAgcData(updatedAgcData);
    }
  };
  
  // Update attendance data when employees change
  const updateAttendanceDataWithEmployees = (employeeData) => {
    if (!employeeData || employeeData.length === 0) return;
    
    // Update existing data with new employee information
    const currentLength = attendanceData.length;
    const newLength = employeeData.length;
    
    // Check if number of employees changed
    if (currentLength !== newLength) {
      // Reinitialize all data with new employee list
      initializeAttendanceData(employeeData);
    } else {
      // Update names and departments only if employee info changed
      const updatedAttendanceData = attendanceData.map((row, index) => {
        if (index < employeeData.length) {
          const employee = employeeData[index];
          return [
            employee.ho_ten, // Updated name
            employee.cap_bac, // Updated department
            ...row.slice(2) // Keep attendance data
          ];
        }
        return row;
      });
      setAttendanceData(updatedAttendanceData);
    }
  };

  // Fetch attendance data từ backend thay vì tạo random
  const fetchAttendanceData = async (month = null, year = null) => {
    try {
      const token = localStorage.getItem('adminToken');
      const currentMonth = month !== null ? month : selectedMonth;
      const currentYear = year !== null ? year : selectedYear;
      
      const response = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/month-data`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { 
          month: currentMonth,
          year: currentYear
        }
      });
      
      if (response.data.success) {
        setAttendanceData(response.data.data);
      } else {
        throw new Error('API response không thành công');
      }
      
    } catch (error) {
      console.error('Error fetching attendance data:', error);
      toast({
        title: "❌ Lỗi tải dữ liệu",
        description: error.response?.data?.detail || "Không thể tải dữ liệu chấm công từ server",
        variant: "destructive"
      });
      
      // Fallback: Initialize with empty data structure if fetch fails
      initializeEmptyAttendanceData();
    }
  };

  // Initialize empty attendance data structure (fallback)
  const initializeEmptyAttendanceData = () => {
    const vietnamTime = getVietnamTime();
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const currentDay = vietnamTime.getDate();
    const isCurrentMonth = (selectedMonth === vietnamTime.getMonth() + 1) && (selectedYear === vietnamTime.getFullYear());
    
    // Create empty structure if no employees or data
    if (!employees || employees.length === 0) {
      setAttendanceData([]);
      return;
    }
    
    const emptyAttendanceData = employees.map((employee) => {
      const row = [
        employee.ho_ten, // Họ và tên từ API
        employee.cap_bac // Bộ phận (sử dụng cap_bac)
      ];
      
      // Add N/A for all days (will be populated from database if exists)
      for (let day = 1; day <= daysInMonth; day++) {
        if (isCurrentMonth && day > currentDay) {
          row.push('N/A'); // Future dates in current month
        } else {
          const date = new Date(selectedYear, selectedMonth - 1, day);
          const dayOfWeek = date.getDay();
          // Loại bỏ việc tự động điền CN và T7, để tất cả ô trống
          row.push(''); // Empty - will show actual data from DB or remain empty
        }
      }
      
      return row;
    });
    
    setAttendanceData(emptyAttendanceData);
  };

  // Legacy function - replaced by fetchAttendanceData
  const initializeAttendanceData = (employeeData = null) => {
    console.warn('initializeAttendanceData is deprecated, using fetchAttendanceData instead');
    fetchAttendanceData();
  };

  // Legacy handleAttendanceAfterChange - no longer needed with HTML table
  // Cell changes are now handled by handleCellChange function

  // Helper function để render cell value với màu sắc phù hợp
  const renderAttendanceCell = (cellValue, dayOfWeek) => {
    const value = cellValue || '';
    let color = '#333';
    let bgColor = '';
    
    // Color based on attendance status
    if (value === 'OFF') {
      color = '#059669'; // green-600 - Đi làm tại văn phòng
    } else if (value === 'ONL') {
      color = '#2563EB'; // blue-600 - Làm online từ xa
    } else if (value === 'V') {
      color = '#DC2626'; // red-600 - Vắng mặt
    } else if (value === 'P') {
      color = '#7C3AED'; // purple-600 - Nghỉ phép
    } else if (value === 'T7') {
      color = '#D97706'; // yellow-600 - Nghỉ thứ 7
    } else if (value === 'CN') {
      color = '#6B7280'; // gray-600 - Nghỉ chủ nhật
    } else if (value === 'VR') {
      color = '#EA580C'; // orange-600 - Nghỉ việc riêng
    } else if (value === 'N/A') {
      color = '#9CA3AF'; // gray-400 - Chưa chấm công
    } else if (value && value.trim()) {
      color = '#333'; // Màu đen bình thường cho giá trị tùy chỉnh
    }
    
    // Weekend background
    if (dayOfWeek === 0) bgColor = 'rgba(239, 68, 68, 0.1)'; // red-50
    else if (dayOfWeek === 6) bgColor = 'rgba(245, 158, 11, 0.1)'; // yellow-50
    
    return { color, bgColor, value };
  };

  // Handle cell value change
  const handleCellChange = async (rowIndex, dayIndex, newValue) => {
    if (readOnly) return;

    const row = attendanceData[rowIndex];
    if (!row) return;

    const employeeName = row[0];
    const employeeDepartment = row[1];
    const oldValue = row[dayIndex + 2]; // +2 để skip name và department columns

    if (oldValue === newValue) return;

    // Update local state
    const updatedData = [...attendanceData];
    updatedData[rowIndex] = [...row];
    updatedData[rowIndex][dayIndex + 2] = newValue;
    setAttendanceData(updatedData);

    // Save to backend
    try {
      const token = localStorage.getItem('adminToken');
      const attendanceRecord = {
        employee_name: employeeName,
        employee_department: employeeDepartment,
        date: `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-${(dayIndex + 1).toString().padStart(2, '0')}`,
        status: newValue ? newValue.toUpperCase().trim() : '',
        month: selectedMonth,
        year: selectedYear,
        day: dayIndex + 1
      };

      const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/api/attendance/save-single`, 
        attendanceRecord, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const date = new Date(selectedYear, selectedMonth - 1, dayIndex + 1);
      const dayOfWeek = date.getDay();
      const dayName = dayOfWeek === 0 ? 'CN' : (dayOfWeek === 6 ? 'T7' : `T${dayOfWeek + 1}`);
      
      toast({
        title: "✅ Đã lưu tự động",
        description: `Cập nhật chấm công ${employeeName} - ${dayName} ngày ${dayIndex + 1}/${selectedMonth}: ${newValue || 'Trống'}`,
        variant: "default"
      });
      
    } catch (error) {
      console.error('Error saving to backend:', error);
      
      // Revert change nếu không save được
      const revertedData = [...attendanceData];
      revertedData[rowIndex] = [...row];
      revertedData[rowIndex][dayIndex + 2] = oldValue;
      setAttendanceData(revertedData);
      
      toast({
        title: "❌ Lỗi lưu dữ liệu",
        description: error.response?.data?.detail || error.message || "Không thể lưu vào database. Đã hoàn tác thay đổi.",
        variant: "destructive"
      });
    }
  };

  const renderCheckinTab = () => {
    // Generate columns for attendance table - Use selected month and year
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate(); // Days in selected month
    const vietnamTime = getVietnamTime(); // Add vietnamTime variable

    return (
      <div className="space-y-6">
        {/* Header với thời gian */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <i className="fas fa-clock text-blue-600"></i>
              Hệ thống Chấm công & Tính lương
            </h1>
            <p className="text-gray-600 mt-1">Quản lý thời gian làm việc và tính toán lương tự động</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Tháng/Năm:</div>
              <div className="flex space-x-2">
                <select 
                  value={selectedMonth} 
                  onChange={(e) => {
                    const newMonth = parseInt(e.target.value);
                    setSelectedMonth(newMonth);
                  }}
                  className="border rounded px-2 py-1 text-sm"
                >
                  {Array.from({length: 12}, (_, i) => (
                    <option key={i+1} value={i+1}>Tháng {i+1}</option>
                  ))}
                </select>
                <select 
                  value={selectedYear}
                  onChange={(e) => {
                    const newYear = parseInt(e.target.value);
                    setSelectedYear(newYear);
                  }}
                  className="border rounded px-2 py-1 text-sm"
                >
                  {Array.from({length: 10}, (_, i) => {
                    const year = new Date().getFullYear() - 2 + i;
                    return <option key={year} value={year}>{year}</option>
                  })}
                </select>
              </div>
            </div>
            
            <div className="text-center bg-gray-100 rounded-lg px-4 py-2">
              <div className="text-lg font-bold text-gray-800">{formatTime(currentDateTime)}</div>
              <div className="text-sm text-gray-600">{formatDate(currentDateTime)}</div>
            </div>
            
            {/* Nút chấm công bị ẩn ở tab Công NV theo yêu cầu */}
            {/* <button 
              onClick={() => {
                if (!todayStatus.checked_in) {
                  setShowCheckinModal(true); // Show modal instead of direct checkin
                } else if (!todayStatus.checked_out) {
                  handleCheckout("Hoàn thành ca làm");
                } else {
                  toast({
                    title: "Thông báo",
                    description: "Bạn đã hoàn thành chấm công hôm nay",
                    variant: "default"
                  });
                }
              }}
              className={`px-4 py-2 rounded-lg font-medium ${
                !todayStatus.checked_in 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : !todayStatus.checked_out
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
              disabled={todayStatus.checked_out}
            >
              <i className={`fas ${!todayStatus.checked_in ? 'fa-fingerprint' : 'fa-sign-out-alt'} mr-2`}></i>
              {!todayStatus.checked_in ? 'Chấm công vào' : !todayStatus.checked_out ? 'Chấm công ra' : 'Đã hoàn thành'}
            </button> */}
          </div>
        </div>

        {/* ReadOnly Notice for Công NV tab */}
        {readOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <p className="text-blue-800 text-sm flex items-center gap-2">
              <i className="fas fa-eye"></i>
              <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
            </p>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="flex justify-evenly space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-chart-pie mr-2"></i>
              Tổng quan
            </button>
            
            <button
              onClick={() => setActiveTab('checkin')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'checkin'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-clock mr-2"></i>
              Công NV
            </button>
            
            <button
              onClick={() => setActiveTab('salary')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'salary'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-dollar-sign mr-2"></i>
              Tính lương
            </button>
            
            <button
              onClick={() => setActiveTab('leave')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'leave'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-calendar-times mr-2"></i>
              Xin nghỉ
            </button>
          </nav>
        </div>

        {/* Attendance Table Content */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-800">
              <i className="fas fa-calendar-check mr-2 text-blue-600"></i>
              Bảng chấm công tháng {selectedMonth}/{selectedYear}
            </h3>
            <div className="text-sm text-gray-500">
              Dữ liệu chấm công tháng {selectedMonth} năm {selectedYear} ({daysInMonth} ngày) - Múi giờ Việt Nam
            </div>
          </div>

          <div className="flex justify-between items-center">
            <div className="flex space-x-2">

            </div>
          </div>

          <div className="bg-white border rounded-lg overflow-auto" style={{ maxHeight: '500px' }}>
            <table className="w-full border-collapse">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-semibold text-gray-700 bg-blue-50" style={{ minWidth: '140px' }}>
                    Họ và tên
                  </th>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-semibold text-gray-700 bg-blue-50" style={{ minWidth: '140px' }}>
                    Bộ phận
                  </th>
                  {/* Generate header for each day with diagonal style */}
                  {Array.from({ length: daysInMonth }, (_, index) => {
                    const day = index + 1;
                    const date = new Date(selectedYear, selectedMonth - 1, day);
                    const dayOfWeek = date.getDay();
                    const dayName = getVietnamWeekday(dayOfWeek);
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                    const dateStr = `${day}/${selectedMonth}`;
                    
                    return (
                      <th 
                        key={day}
                        className={`border border-gray-300 relative p-0 text-xs font-semibold text-gray-700 ${
                          dayOfWeek === 0 ? 'bg-red-50' : (dayOfWeek === 6 ? 'bg-yellow-50' : 'bg-gray-50')
                        }`}
                        style={{ minWidth: '40px', width: '40px', height: '50px' }}
                        title={`${dayName} ngày ${day}/${selectedMonth}/${selectedYear}`}
                      >
                        <div className="relative w-full h-full flex items-center justify-center">
                          {/* Diagonal line */}
                          <div 
                            className="absolute w-full h-0 border-t border-gray-400"
                            style={{
                              transform: 'rotate(-45deg)',
                              transformOrigin: 'center'
                            }}
                          ></div>
                          
                          {/* Day name (top-left) */}
                          <div 
                            className="absolute text-[9px] font-bold"
                            style={{
                              top: '4px',
                              left: '4px',
                              color: dayOfWeek === 0 ? '#DC2626' : (dayOfWeek === 6 ? '#D97706' : '#374151')
                            }}
                          >
                            {dayName}
                          </div>
                          
                          {/* Date (bottom-right) */}
                          <div 
                            className="absolute text-[9px] font-bold"
                            style={{
                              bottom: '4px',
                              right: '4px',
                              color: dayOfWeek === 0 ? '#DC2626' : (dayOfWeek === 6 ? '#D97706' : '#374151')
                            }}
                          >
                            {dateStr}
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {attendanceData.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    {/* Họ và tên */}
                    <td className="border border-gray-300 px-2 py-1 text-xs bg-blue-50 font-medium text-gray-800" 
                        style={{ minWidth: '140px' }} 
                        title={row[0] || ''}>
                      {row[0] || ''}
                    </td>
                    {/* Bộ phận */}
                    <td className="border border-gray-300 px-2 py-1 text-xs bg-blue-50 text-gray-700" 
                        style={{ minWidth: '140px' }} 
                        title={row[1] || ''}>
                      {row[1] || ''}
                    </td>
                    {/* Attendance cells for each day */}
                    {Array.from({ length: daysInMonth }, (_, dayIndex) => {
                      const day = dayIndex + 1;
                      const date = new Date(selectedYear, selectedMonth - 1, day);
                      const dayOfWeek = date.getDay();
                      const cellValue = row[dayIndex + 2] || ''; // +2 để skip name và department
                      const { color, bgColor, value } = renderAttendanceCell(cellValue, dayOfWeek);
                      
                      return (
                        <td 
                          key={dayIndex}
                          className="border border-gray-300 p-0 text-center align-middle"
                          style={{ 
                            backgroundColor: bgColor,
                            minWidth: '40px', 
                            width: '40px',
                            height: '32px'
                          }}
                        >
                          {readOnly ? (
                            <div 
                              className="w-full h-full flex items-center justify-center text-xs font-bold"
                              style={{ 
                                color: color,
                                fontStyle: value === 'N/A' ? 'italic' : 'normal'
                              }}
                              title={value === 'N/A' ? 'Chưa chấm công' : value}
                            >
                              {value}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={cellValue}
                              onChange={(e) => {
                                const newValue = e.target.value;
                                // Update local state immediately for responsive UI
                                const updatedData = [...attendanceData];
                                updatedData[rowIndex] = [...row];
                                updatedData[rowIndex][dayIndex + 2] = newValue;
                                setAttendanceData(updatedData);
                              }}
                              onBlur={(e) => {
                                // Save to backend when user finishes editing
                                handleCellChange(rowIndex, dayIndex, e.target.value);
                              }}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  e.target.blur(); // Trigger onBlur to save
                                }
                              }}
                              className="w-full h-full text-center text-xs font-bold border-none outline-none bg-transparent"
                              style={{ 
                                color: color,
                                fontStyle: value === 'N/A' ? 'italic' : 'normal'
                              }}
                              title={`${getVietnamWeekday(dayOfWeek)} ngày ${day}/${selectedMonth} - Click để chỉnh sửa`}
                              placeholder=""
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            
            {attendanceData.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <i className="fas fa-calendar-times text-4xl mb-4"></i>
                <p>Chưa có dữ liệu chấm công</p>
                <p className="text-sm">Vui lòng thử lại hoặc liên hệ quản trị viên</p>
              </div>
            )}
          </div>

          {/* Legend and Statistics */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Legend */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h4 className="text-md font-semibold text-gray-800 mb-3">
                <i className="fas fa-info-circle mr-2 text-blue-600"></i>
                Chú thích ký hiệu
              </h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-green-100 text-green-800 text-center rounded text-xs font-bold">OFF</span>
                  <span className="text-gray-700">Đi làm tại văn phòng</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-800 text-center rounded text-xs font-bold">ONL</span>
                  <span className="text-gray-700">Làm online từ xa</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-red-100 text-red-800 text-center rounded text-xs font-bold">V</span>
                  <span className="text-gray-700">Vắng mặt</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-purple-100 text-purple-800 text-center rounded text-xs font-bold">P</span>
                  <span className="text-gray-700">Nghỉ phép</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-yellow-100 text-yellow-800 text-center rounded text-xs font-bold">T7</span>
                  <span className="text-gray-700">Nghỉ thứ 7</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-gray-100 text-gray-800 text-center rounded text-xs font-bold">CN</span>
                  <span className="text-gray-700">Nghỉ chủ nhật</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-orange-100 text-orange-800 text-center rounded text-xs font-bold">VR</span>
                  <span className="text-gray-700">Nghỉ việc riêng</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-block w-6 h-6 bg-gray-200 text-gray-600 text-center rounded text-xs italic" title="Not Available">N/A</span>
                  <span className="text-gray-700">Chưa chấm công</span>
                </div>
              </div>
            </div>

            {/* Statistics */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-md font-semibold text-gray-800 mb-3">
                <i className="fas fa-chart-bar mr-2 text-green-600"></i>
                Thống kê chấm công - {getVietnamWeekday(vietnamTime.getDay())} ngày {vietnamTime.getDate()}
              </h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="text-center">
                  <div className="font-semibold text-gray-700">Tổng nhân viên</div>
                  <div className="text-xl font-bold text-blue-600">{attendanceData.length} người</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-gray-700">Đi làm hôm nay</div>
                  <div className="text-xl font-bold text-green-600">
                    {attendanceData.filter(row => row[vietnamTime.getDate() + 1] === 'OFF').length} người
                  </div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-gray-700">Làm online</div>
                  <div className="text-xl font-bold text-orange-600">
                    {attendanceData.filter(row => row[vietnamTime.getDate() + 1] === 'ONL').length} người
                  </div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-gray-700">Chưa chấm công</div>
                  <div className="text-xl font-bold text-purple-600">
                    {attendanceData.filter(row => row[vietnamTime.getDate() + 1] === 'N/A').length} người
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    );
  };

  const renderOverviewTab = () => {
    const vietnamTime = getVietnamTime();
    const currentMonth = vietnamTime.getMonth() + 1;
    const currentYear = vietnamTime.getFullYear();
    
    return (
      <div className="space-y-6">
        {/* Header với thời gian */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <i className="fas fa-clock text-blue-600"></i>
              Hệ thống Chấm công & Tính lương
            </h1>
            <p className="text-gray-600 mt-1">Quản lý thời gian làm việc và tính toán lương tự động</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Tháng/Năm:</div>
              <div className="flex space-x-2">
                <select 
                  value={currentMonth}
                  readOnly
                  className="border rounded px-2 py-1 text-sm"
                >
                  {Array.from({length: 12}, (_, i) => (
                    <option key={i+1} value={i+1}>Tháng {i+1}</option>
                  ))}
                </select>
                <select 
                  value={currentYear}
                  readOnly
                  className="border rounded px-2 py-1 text-sm"
                >
                  {Array.from({length: 5}, (_, i) => (
                    <option key={currentYear - 2 + i} value={currentYear - 2 + i}>
                      {currentYear - 2 + i}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="text-center bg-gray-100 rounded-lg px-4 py-2">
              <div className="text-lg font-bold text-gray-800">{formatTime(currentDateTime)}</div>
              <div className="text-sm text-gray-600">{formatDate(currentDateTime)}</div>
            </div>
            
            <button 
              onClick={() => {
                if (!todayStatus.checked_in) {
                  setShowCheckinModal(true); // Show modal instead of direct checkin
                } else if (!todayStatus.checked_out) {
                  handleCheckout("Hoàn thành ca làm");
                } else {
                  toast({
                    title: "Thông báo",
                    description: "Bạn đã hoàn thành chấm công hôm nay",
                    variant: "default"
                  });
                }
              }}
              className={`px-4 py-2 rounded-lg font-medium ${
                !todayStatus.checked_in 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : !todayStatus.checked_out
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
              disabled={todayStatus.checked_out}
            >
              <i className={`fas ${!todayStatus.checked_in ? 'fa-fingerprint' : 'fa-sign-out-alt'} mr-2`}></i>
              {!todayStatus.checked_in ? 'Chấm công vào' : !todayStatus.checked_out ? 'Chấm công ra' : 'Đã hoàn thành'}
            </button>
          </div>
        </div>

        {/* ReadOnly Notice */}
        {readOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <p className="text-blue-800 text-sm flex items-center gap-2">
              <i className="fas fa-eye"></i>
              <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
            </p>
          </div>
        )}

        {/* Tab Navigation - Moved here and centered */}
        <div className="border-b border-gray-200">
          <nav className="flex justify-evenly space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-chart-pie mr-2"></i>
              Tổng quan
            </button>
            
            <button
              onClick={() => setActiveTab('checkin')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'checkin'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-clock mr-2"></i>
              Công NV
            </button>
            
            <button
              onClick={() => setActiveTab('salary')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'salary'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-dollar-sign mr-2"></i>
              Tính lương
            </button>
            
            <button
              onClick={() => setActiveTab('leave')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'leave'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-calendar-times mr-2"></i>
              Xin nghỉ
            </button>
          </nav>
        </div>

        {/* Statistics Cards - Updated grid for team info card */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {overviewLoading ? (
            // Loading skeleton
            Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className={`bg-white rounded-lg shadow-md p-6 border-l-4 border-gray-200 animate-pulse ${index === 0 ? 'md:col-span-4' : ''}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="h-4 bg-gray-200 rounded mb-2 w-20"></div>
                    <div className="h-8 bg-gray-200 rounded mb-1 w-12"></div>
                    <div className="h-3 bg-gray-200 rounded w-16"></div>
                  </div>
                  <div className="bg-gray-100 p-3 rounded-full">
                    <div className="w-6 h-6 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <>


              {/* Tổng nhân viên */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {overviewStats.team_info?.is_admin ? 'Tổng nhân viên hệ thống' : 'Nhân viên'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">{overviewStats.total_employees}</p>
                    <p className="text-xs text-gray-500">Nhân viên</p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full">
                    <i className="fas fa-users text-blue-600 text-xl"></i>
                  </div>
                </div>
              </div>

              {/* Đang làm việc */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {overviewStats.team_info?.is_admin ? 'Đang làm việc (toàn hệ thống)' : 'Đang làm việc'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">{overviewStats.working_now}</p>
                    <p className="text-xs text-gray-500">Nhân viên</p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <i className="fas fa-check-circle text-green-600 text-xl"></i>
                  </div>
                </div>
              </div>

              {/* Tổng lương tháng */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {overviewStats.team_info?.is_admin ? 'Tổng lương tháng (toàn hệ thống)' : 'Tổng lương tháng'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {(overviewStats.total_salary_this_month / 1000000).toFixed(1)}M
                    </p>
                    <p className="text-xs text-gray-500">VNĐ</p>
                  </div>
                  <div className="bg-yellow-100 p-3 rounded-full">
                    <i className="fas fa-dollar-sign text-yellow-600 text-xl"></i>
                  </div>
                </div>
              </div>

              {/* Đơn xin nghỉ */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {overviewStats.team_info?.is_admin ? 'Đơn xin nghỉ (toàn hệ thống)' : 'Đơn xin nghỉ'}
                    </p>
                    <p className="text-3xl font-bold text-gray-900">{overviewStats.pending_leaves}</p>
                    <p className="text-xs text-gray-500">Chờ duyệt</p>
                  </div>
                  <div className="bg-red-100 p-3 rounded-full">
                    <i className="fas fa-calendar-times text-red-600 text-xl"></i>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Two columns layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chấm công gần đây */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                {overviewStats.team_info?.is_admin ? 'Chấm công gần đây (toàn hệ thống)' : 'Chấm công gần đây'}
              </h3>
              <button 
                onClick={() => {
                  fetchOverviewStats();
                }}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                <i className="fas fa-sync-alt mr-1"></i>
                Làm mới
              </button>
            </div>
            <div className="space-y-3">
              {overviewStats.recent_attendance && overviewStats.recent_attendance.length > 0 ? (
                overviewStats.recent_attendance.slice(0, 5).map((record, index) => {
                  const status = record.status || 'Hoàn thành';
                  const color = record.checkout_time ? 'blue' : 'green';
                  
                  return (
                    <div key={record.id || index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-medium text-sm">
                            {record.employee_name ? record.employee_name.charAt(0).toUpperCase() : 'U'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{record.employee_name || 'Unknown User'}</p>
                          <p className="text-sm text-gray-500">
                            {record.checkin_time ? 
                              `Vào: ${new Date(record.checkin_time).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'})}` : 
                              'Chưa chấm công'
                            }
                            {record.total_hours > 0 && ` (${record.total_hours.toFixed(1)}h)`}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                          color === 'green' ? 'bg-green-100 text-green-800' : 
                          color === 'blue' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {status}
                        </span>
                        {record.checkout_time && (
                          <p className="text-xs text-gray-500 mt-1">
                            Ra: {new Date(record.checkout_time).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'})}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <i className="fas fa-clock text-3xl mb-2"></i>
                  <p>Chưa có hoạt động chấm công nào</p>
                  <p className="text-sm">Dữ liệu sẽ hiển thị khi có nhân viên chấm công</p>
                </div>
              )}
            </div>
          </div>

          {/* Tóm tắt lương tháng */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Tóm tắt lương tháng</h3>
              <span className="text-sm text-gray-500">
                Tháng {currentDateTime.getMonth() + 1}/{currentDateTime.getFullYear()}
              </span>
            </div>
            <div className="space-y-3">
              {overviewStats.recent_attendance && overviewStats.recent_attendance.length > 0 ? (
                // Hiển thị tóm tắt từ dữ liệu thật
                <>
                  <div className="flex items-center justify-between py-2 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <i className="fas fa-users text-green-600 text-sm"></i>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Tổng nhân viên</p>
                        <p className="text-sm text-gray-500">Có lương tháng này</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{overviewStats.total_employees || 0}</p>
                      <p className="text-xs text-gray-500">Người</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between py-2 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <i className="fas fa-clock text-blue-600 text-sm"></i>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Giờ làm trung bình</p>
                        <p className="text-sm text-gray-500">7 ngày qua</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {overviewStats.recent_attendance ? 
                          (overviewStats.recent_attendance.reduce((sum, record) => sum + (record.total_hours || 0), 0) / Math.max(overviewStats.recent_attendance.length, 1)).toFixed(1) 
                          : '0'}h
                      </p>
                      <p className="text-xs text-gray-500">Mỗi ngày</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                        <i className="fas fa-dollar-sign text-yellow-600 text-sm"></i>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Lương trung bình</p>
                        <p className="text-sm text-gray-500">Ước tính/người</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {overviewStats.total_employees > 0 ? 
                          ((overviewStats.total_salary_this_month || 0) / overviewStats.total_employees / 1000000).toFixed(1) + 'M'
                          : '0M'}
                      </p>
                      <p className="text-xs text-gray-500">VNĐ</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <i className="fas fa-dollar-sign text-3xl mb-2"></i>
                  <p>Chưa có thông tin lương</p>
                  <p className="text-sm">Cần có dữ liệu nhân viên để hiển thị</p>
                </div>
              )}
            </div>
            
            {/* Tổng lương */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-900">Tổng lương tháng:</span>
                <span className="font-bold text-lg text-blue-600">
                  {((overviewStats.total_salary_this_month || 0) / 1000000).toFixed(1) + 'M VNĐ'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Weekly Chart or Additional Stats */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Thống kê tuần này</h3>
            <div className="text-sm text-gray-500">
              Múi giờ Việt Nam - {getVietnamWeekday(vietnamTime.getDay())} ngày {vietnamTime.getDate()}/{currentMonth}
            </div>
          </div>
          
          <div className="grid grid-cols-7 gap-4">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day, index) => {
              const isToday = index === (vietnamTime.getDay() === 0 ? 6 : vietnamTime.getDay() - 1);
              const dayStats = overviewStats.week_stats?.[index] || { count: 0 };
              return (
                <div key={day} className={`text-center p-3 rounded-lg ${
                  isToday ? 'bg-blue-100 border-2 border-blue-400' : 'bg-gray-50'
                }`}>
                  <div className={`text-sm font-medium ${isToday ? 'text-blue-800' : 'text-gray-600'}`}>
                    {day}
                  </div>
                  <div className={`text-xl font-bold mt-1 ${isToday ? 'text-blue-600' : 'text-gray-800'}`}>
                    {dayStats.count}
                  </div>
                  <div className={`text-xs ${isToday ? 'text-blue-600' : 'text-gray-500'}`}>
                    {isToday ? 'Hôm nay' : 'Người'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderSalaryTab = () => {
    return (
      <div className="space-y-6">
        {/* Header với thời gian */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <i className="fas fa-clock text-blue-600"></i>
              Hệ thống Chấm công & Tính lương
            </h1>
            <p className="text-gray-600 mt-1">Quản lý thời gian làm việc và tính toán lương tự động</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Tháng/Năm:</div>
              <div className="flex space-x-2">
                <select 
                  value={selectedMonth}
                  onChange={(e) => {
                    const newMonth = parseInt(e.target.value);
                    setSelectedMonth(newMonth);
                  }}
                  className="border rounded px-2 py-1 text-sm"
                >
                  {Array.from({length: 12}, (_, i) => (
                    <option key={i+1} value={i+1}>Tháng {i+1}</option>
                  ))}
                </select>
                <select 
                  value={selectedYear}
                  onChange={(e) => {
                    const newYear = parseInt(e.target.value);
                    setSelectedYear(newYear);
                  }}
                  className="border rounded px-2 py-1 text-sm"
                >
                  {Array.from({length: 10}, (_, i) => {
                    const year = new Date().getFullYear() - 2 + i;
                    return <option key={year} value={year}>{year}</option>
                  })}
                </select>
              </div>
            </div>
            
            <div className="text-center bg-gray-100 rounded-lg px-4 py-2">
              <div className="text-lg font-bold text-gray-800">{formatTime(currentDateTime)}</div>
              <div className="text-sm text-gray-600">{formatDate(currentDateTime)}</div>
            </div>
            
            {/* Nút chấm công bị ẩn ở tab Tính Lương theo yêu cầu */}
            {/* <button 
              onClick={() => {
                if (!todayStatus.checked_in) {
                  setShowCheckinModal(true); // Show modal instead of direct checkin
                } else if (!todayStatus.checked_out) {
                  handleCheckout("Hoàn thành ca làm");
                } else {
                  toast({
                    title: "Thông báo",
                    description: "Bạn đã hoàn thành chấm công hôm nay",
                    variant: "default"
                  });
                }
              }}
              className={`px-4 py-2 rounded-lg font-medium ${
                !todayStatus.checked_in 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : !todayStatus.checked_out
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
              disabled={todayStatus.checked_out}
            >
              <i className={`fas ${!todayStatus.checked_in ? 'fa-fingerprint' : 'fa-sign-out-alt'} mr-2`}></i>
              {!todayStatus.checked_in ? 'Chấm công vào' : !todayStatus.checked_out ? 'Chấm công ra' : 'Đã hoàn thành'}
            </button> */}
          </div>
        </div>

        {/* ReadOnly Notice for Tính lương tab */}
        {readOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <p className="text-blue-800 text-sm flex items-center gap-2">
              <i className="fas fa-eye"></i>
              <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
            </p>
          </div>
        )}

        {/* Main Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="flex justify-evenly space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-chart-pie mr-2"></i>
              Tổng quan
            </button>
            
            <button
              onClick={() => setActiveTab('checkin')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'checkin'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-clock mr-2"></i>
              Công NV
            </button>
            
            <button
              onClick={() => setActiveTab('salary')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'salary'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-dollar-sign mr-2"></i>
              Tính lương
            </button>
            
            <button
              onClick={() => setActiveTab('leave')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'leave'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-calendar-times mr-2"></i>
              Xin nghỉ
            </button>
          </nav>
        </div>

        {/* Salary Sub Tab Navigation */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="border-b border-gray-200">
            <nav className="flex justify-evenly">
              <button
                onClick={() => setSalarySubTab('tong_hop')}
                className={`flex-1 py-4 px-4 border-b-2 font-medium text-sm text-center ${
                  salarySubTab === 'tong_hop'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <i className="fas fa-table mr-2"></i>
                Tổng hợp lương
              </button>
              
              <button
                onClick={() => setSalarySubTab('thuong_dt')}
                className={`flex-1 py-4 px-4 border-b-2 font-medium text-sm text-center ${
                  salarySubTab === 'thuong_dt'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <i className="fas fa-award mr-2"></i>
                Thưởng DT
              </button>
              
              <button
                onClick={() => setSalarySubTab('luong_dv_agc')}
                className={`flex-1 py-4 px-4 border-b-2 font-medium text-sm text-center ${
                  salarySubTab === 'luong_dv_agc'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <i className="fas fa-briefcase mr-2"></i>
                Lương DV AGC
              </button>
            </nav>
          </div>

          {/* Sub Tab Content */}
          <div className="p-6">
            {renderSalarySubTabContent()}
          </div>
        </div>
      </div>
    );
  };

  const renderSalarySubTabContent = () => {
    switch (salarySubTab) {
      case 'tong_hop':
        return renderTongHopLuongTab();
      case 'thuong_dt':
        return renderThuongDTTab();
      case 'luong_dv_agc':
        return renderLuongDVAGCTab();
      default:
        return renderTongHopLuongTab();
    }
  };

  const renderTongHopLuongTab = () => {
    const columns = [
      { data: 0, title: 'Họ và tên', type: 'text', width: 150, readOnly: true, className: 'bg-blue-50' },
      { data: 1, title: 'Chức vụ', type: 'text', width: 120, readOnly: true, className: 'bg-blue-50' },
      { data: 2, title: 'Ngày công', type: 'numeric', width: 80 },
      { data: 3, title: 'Lương cơ bản', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 4, title: 'Lương sản xuất', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 5, title: 'Thưởng ĐT', type: 'numeric', width: 100, numericFormat: { pattern: '0,0' } },
      { data: 6, title: 'Thưởng DV', type: 'numeric', width: 100, numericFormat: { pattern: '0,0' } },
      { data: 7, title: 'Phụ cấp', type: 'numeric', width: 100, numericFormat: { pattern: '0,0' } },
      { data: 8, title: 'Phạt', type: 'numeric', width: 80, numericFormat: { pattern: '0,0' } },
      { data: 9, title: 'Tạm ứng', type: 'numeric', width: 100, numericFormat: { pattern: '0,0' } },
      { data: 10, title: 'Tổng lương', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 11, title: 'Thưởng QL', type: 'numeric', width: 100, numericFormat: { pattern: '0,0' } },
      { data: 12, title: 'Thực nhận', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } }
    ];

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">
            <i className="fas fa-table mr-2 text-green-600"></i>
            Bảng tính lương chi tiết
          </h3>

        </div>

        <div className="bg-white border rounded-lg overflow-hidden">
          <HotTable
            ref={hotTableRef}
            data={salaryData}
            columns={columns}
            stretchH="all"
            width="100%"
            height="500"
            licenseKey="non-commercial-and-evaluation"
            contextMenu={readOnly ? false : {
              items: {
                'row_above': {
                  name: 'Thêm hàng phía trên',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    hotInstance.alter('insert_row_above', selection[0].start.row);
                    // Track interaction to prevent auto-reload
                    lastInteractionRef.current = Date.now();
                  }
                },
                'row_below': {
                  name: 'Thêm hàng phía dưới',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    hotInstance.alter('insert_row_below', selection[0].start.row);
                    // Track interaction to prevent auto-reload
                    lastInteractionRef.current = Date.now();
                  }
                },
                'sep1': '---------',
                'remove_row': {
                  name: 'Xóa hàng',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    // Track interaction to prevent auto-reload
                    lastInteractionRef.current = Date.now();
                    
                    // Remove selected rows
                    selection.forEach(([startRow, , endRow]) => {
                      for (let row = endRow; row >= startRow; row--) {
                        hotInstance.alter('remove_row', row);
                      }
                    });
                    
                    toast({
                      title: "Thành công",
                      description: "Đã xóa các hàng đã chọn",
                      variant: "default"
                    });
                  }
                },
                'sep2': '---------',
                'copy': {
                  name: 'Sao chép'
                },
                'cut': {
                  name: 'Cắt'
                },
                'paste': {
                  name: 'Dán'
                }
              }
            }}
            manualColumnResize={true}
            manualRowResize={true}
            columnSorting={true}
            dropdownMenu={!readOnly}
            filters={true}
            rowHeaders={true}
            colHeaders={true}
            readOnly={readOnly}
            className="custom-handsontable"
            afterChange={handleSalaryAfterChange}
            beforeContextMenuShow={() => {
              // Track interaction when context menu is about to show
              lastInteractionRef.current = Date.now();
              isContextMenuOpenRef.current = true;
            }}
            afterContextMenuHide={() => {
              // Track interaction when context menu is hidden
              lastInteractionRef.current = Date.now();
              isContextMenuOpenRef.current = false;
            }}
            beforeBeginEditing={() => {
              lastInteractionRef.current = Date.now();
              isEditingRef.current = true;
            }}
            afterEndEditing={() => {
              lastInteractionRef.current = Date.now();
              isEditingRef.current = false;
            }}
          />
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng nhân viên</div>
              <div className="text-xl font-bold text-blue-600">{salaryData.length} người</div>
              <div className="text-xs text-gray-500">
                (Từ API: {employees.length} NV)
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng lương cơ bản</div>
              <div className="text-xl font-bold text-green-600">
                {salaryData.reduce((sum, row) => sum + (row[3] || 0), 0).toLocaleString()} đ
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng thưởng</div>
              <div className="text-xl font-bold text-orange-600">
                {salaryData.reduce((sum, row) => sum + (row[5] || 0) + (row[6] || 0), 0).toLocaleString()} đ
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng thực nhận</div>
              <div className="text-xl font-bold text-purple-600">
                {salaryData.reduce((sum, row) => sum + (row[12] || 0), 0).toLocaleString()} đ
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderThuongDTTab = () => {
    const columns = [
      { data: 0, title: 'Họ và tên', type: 'text', width: 150, readOnly: true, className: 'bg-blue-50' },
      { data: 1, title: 'Chức vụ', type: 'text', width: 120, readOnly: true, className: 'bg-blue-50' },
      { data: 2, title: 'Nhóm', type: 'text', width: 80 },
      { data: 3, title: 'Target DT', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 4, title: 'Thực hiện', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 5, title: 'Thưởng DT', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 6, title: 'Tỷ lệ (%)', type: 'numeric', width: 80 }
    ];

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">
            <i className="fas fa-award mr-2 text-green-600"></i>
            Bảng thưởng doanh thu
          </h3>
        </div>

        <div className="bg-white border rounded-lg overflow-hidden">
          <HotTable
            ref={hotTableRef}
            data={bonusData}
            columns={columns}
            stretchH="all"
            width="100%"
            height="500"
            licenseKey="non-commercial-and-evaluation"
            contextMenu={readOnly ? false : {
              items: {
                'row_above': {
                  name: 'Thêm hàng phía trên',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    hotInstance.alter('insert_row_above', selection[0].start.row);
                    lastInteractionRef.current = Date.now();
                  }
                },
                'row_below': {
                  name: 'Thêm hàng phía dưới',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    hotInstance.alter('insert_row_below', selection[0].start.row);
                    lastInteractionRef.current = Date.now();
                  }
                },
                'sep1': '---------',
                'remove_row': {
                  name: 'Xóa hàng',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    lastInteractionRef.current = Date.now();
                    selection.forEach(([startRow, , endRow]) => {
                      for (let row = endRow; row >= startRow; row--) {
                        hotInstance.alter('remove_row', row);
                      }
                    });
                    toast({
                      title: "Thành công",
                      description: "Đã xóa các hàng đã chọn",
                      variant: "default"
                    });
                  }
                },
                'sep2': '---------',
                'copy': {
                  name: 'Sao chép'
                },
                'cut': {
                  name: 'Cắt'
                },
                'paste': {
                  name: 'Dán'
                }
              }
            }}
            manualColumnResize={true}
            manualRowResize={true}
            columnSorting={true}
            dropdownMenu={!readOnly}
            filters={true}
            rowHeaders={true}
            colHeaders={true}
            readOnly={readOnly}
            className="custom-handsontable"
            afterChange={(changes, source) => {
              if (readOnly || source === 'loadData' || !changes || !isMountedRef.current) return;
              // Track interaction and auto-save
              lastInteractionRef.current = Date.now();
              const hotInstance = hotTableRef.current?.hotInstance;
              changes.forEach(([row, prop, oldVal, newVal]) => {
                if (prop === 0 || prop === 1) {
                  if (hotInstance) {
                    hotInstance.setDataAtCell(row, prop, oldVal, 'revert');
                  }
                } else if (oldVal !== newVal) {
                  const rowData = hotInstance.getSourceDataAtRow(row);
                  const updatedData = [...bonusData];
                  updatedData[row] = [...rowData];
                  setBonusData(updatedData);
                  toast({
                    title: "Đã lưu tự động",
                    description: `Cập nhật thưởng DT cho ${rowData[0] || 'nhân viên'}`,
                    variant: "default"
                  });
                }
              });
            }}
            beforeContextMenuShow={() => {
              lastInteractionRef.current = Date.now();
              isContextMenuOpenRef.current = true;
            }}
            afterContextMenuHide={() => {
              lastInteractionRef.current = Date.now();
              isContextMenuOpenRef.current = false;
            }}
            beforeBeginEditing={() => {
              lastInteractionRef.current = Date.now();
              isEditingRef.current = true;
            }}
            afterEndEditing={() => {
              lastInteractionRef.current = Date.now();
              isEditingRef.current = false;
            }}
          />
        </div>

        <div className="bg-blue-50 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng target</div>
              <div className="text-xl font-bold text-blue-600">
                {bonusData.reduce((sum, row) => sum + (row[3] || 0), 0).toLocaleString()} đ
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng thực hiện</div>
              <div className="text-xl font-bold text-green-600">
                {bonusData.reduce((sum, row) => sum + (row[5] || 0), 0).toLocaleString()} đ
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng thưởng DT</div>
              <div className="text-xl font-bold text-orange-600">
                {bonusData.reduce((sum, row) => sum + (row[6] || 0), 0).toLocaleString()} đ
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderLuongDVAGCTab = () => {
    const columns = [
      { data: 0, title: 'Họ và tên', type: 'text', width: 150, readOnly: true, className: 'bg-blue-50' },
      { data: 1, title: 'Chức vụ', type: 'text', width: 120, readOnly: true, className: 'bg-blue-50' },
      { data: 2, title: 'Dịch vụ', type: 'text', width: 100 },
      { data: 3, title: 'Lương DV', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 4, title: 'Thực nhận', type: 'numeric', width: 120, numericFormat: { pattern: '0,0' } },
      { data: 5, title: 'AGC Fee', type: 'numeric', width: 100, numericFormat: { pattern: '0,0' } },
      { data: 6, title: 'Hiệu suất (%)', type: 'numeric', width: 100 }
    ];

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">
            <i className="fas fa-briefcase mr-2 text-green-600"></i>
            Bảng lương dịch vụ AGC
          </h3>
        </div>

        <div className="bg-white border rounded-lg overflow-hidden">
          <HotTable
            ref={hotTableRef}
            data={agcData}
            columns={columns}
            stretchH="all"
            width="100%"
            height="500"
            licenseKey="non-commercial-and-evaluation"
            contextMenu={readOnly ? false : {
              items: {
                'row_above': {
                  name: 'Thêm hàng phía trên',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    hotInstance.alter('insert_row_above', selection[0].start.row);
                    lastInteractionRef.current = Date.now();
                  }
                },
                'row_below': {
                  name: 'Thêm hàng phía dưới',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    hotInstance.alter('insert_row_below', selection[0].start.row);
                    lastInteractionRef.current = Date.now();
                  }
                },
                'sep1': '---------',
                'remove_row': {
                  name: 'Xóa hàng',
                  callback: function(key, selection) {
                    const hotInstance = this;
                    lastInteractionRef.current = Date.now();
                    selection.forEach(([startRow, , endRow]) => {
                      for (let row = endRow; row >= startRow; row--) {
                        hotInstance.alter('remove_row', row);
                      }
                    });
                    toast({
                      title: "Thành công", 
                      description: "Đã xóa các hàng đã chọn",
                      variant: "default"
                    });
                  }
                },
                'sep2': '---------',
                'copy': {
                  name: 'Sao chép'
                },
                'cut': {
                  name: 'Cắt'
                },
                'paste': {
                  name: 'Dán'
                }
              }
            }}
            manualColumnResize={true}
            manualRowResize={true}
            columnSorting={true}
            dropdownMenu={!readOnly}
            filters={true}
            rowHeaders={true}
            colHeaders={true}
            readOnly={readOnly}
            className="custom-handsontable"
            afterChange={(changes, source) => {
              if (readOnly || source === 'loadData' || !changes || !isMountedRef.current) return;
              // Track interaction and auto-save
              lastInteractionRef.current = Date.now();
              const hotInstance = hotTableRef.current?.hotInstance;
              changes.forEach(([row, prop, oldVal, newVal]) => {
                if (prop === 0 || prop === 1) {
                  if (hotInstance) {
                    hotInstance.setDataAtCell(row, prop, oldVal, 'revert');
                  }
                } else if (oldVal !== newVal) {
                  const rowData = hotInstance.getSourceDataAtRow(row);
                  const updatedData = [...agcData];
                  updatedData[row] = [...rowData];
                  setAgcData(updatedData);
                  toast({
                    title: "Đã lưu tự động",
                    description: `Cập nhật lương AGC cho ${rowData[0] || 'nhân viên'}`,
                    variant: "default"
                  });
                }
              });
            }}
            beforeContextMenuShow={() => {
              lastInteractionRef.current = Date.now();
              isContextMenuOpenRef.current = true;
            }}
            afterContextMenuHide={() => {
              lastInteractionRef.current = Date.now();
              isContextMenuOpenRef.current = false;
            }}
            beforeBeginEditing={() => {
              lastInteractionRef.current = Date.now();
              isEditingRef.current = true;
            }}
            afterEndEditing={() => {
              lastInteractionRef.current = Date.now();
              isEditingRef.current = false;
            }}
          />
        </div>

        <div className="bg-purple-50 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng lương DV</div>
              <div className="text-xl font-bold text-blue-600">
                {agcData.reduce((sum, row) => sum + (row[3] || 0), 0).toLocaleString()} đ
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng thực nhận</div>
              <div className="text-xl font-bold text-green-600">
                {agcData.reduce((sum, row) => sum + (row[5] || 0), 0).toLocaleString()} đ
              </div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-700">Tổng AGC Fee</div>
              <div className="text-xl font-bold text-orange-600">
                {agcData.reduce((sum, row) => sum + (row[6] || 0), 0).toLocaleString()} đ
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderLeaveTab = () => {
    return (
      <div className="space-y-6">
        {/* Header với thời gian */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <i className="fas fa-clock text-blue-600"></i>
              Hệ thống Chấm công & Tính lương
            </h1>
            <p className="text-gray-600 mt-1">Quản lý thời gian làm việc và tính toán lương tự động</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Tháng/Năm:</div>
              <div className="flex space-x-2">
                <select className="border rounded px-2 py-1 text-sm">
                  <option value="8">Tháng 8</option>
                  <option value="9">Tháng 9</option>
                  <option value="10">Tháng 10</option>
                </select>
                <select className="border rounded px-2 py-1 text-sm">
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>
              </div>
            </div>
            
            <div className="text-center bg-gray-100 rounded-lg px-4 py-2">
              <div className="text-lg font-bold text-gray-800">{formatTime(currentDateTime)}</div>
              <div className="text-sm text-gray-600">{formatDate(currentDateTime)}</div>
            </div>
            
            {/* Nút chấm công bị ẩn ở tab Xin nghỉ theo yêu cầu */}
            {/* <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium">
              <i className="fas fa-fingerprint mr-2"></i>
              Chấm công vào
            </button> */}
          </div>
        </div>

        {/* ReadOnly Notice */}
        {readOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-blue-800 text-sm flex items-center gap-2">
              <i className="fas fa-eye"></i>
              <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
            </p>
          </div>
        )}

        {/* Tab Navigation - Centered */}
        <div className="border-b border-gray-200">
          <nav className="flex justify-evenly space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-chart-pie mr-2"></i>
              Tổng quan
            </button>
            
            <button
              onClick={() => setActiveTab('checkin')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'checkin'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-clock mr-2"></i>
              Công NV
            </button>
            
            <button
              onClick={() => setActiveTab('salary')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'salary'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-dollar-sign mr-2"></i>
              Tính lương
            </button>
            
            <button
              onClick={() => setActiveTab('leave')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'leave'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-calendar-times mr-2"></i>
              Xin nghỉ
            </button>
          </nav>
        </div>

        {/* Leave Request Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form tạo đơn xin nghỉ */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-6">
              <i className="fas fa-plus-circle mr-2 text-blue-600"></i>
              Tạo đơn xin nghỉ
            </h2>
            <p className="text-gray-600 mb-6">Gửi yêu cầu nghỉ phép</p>

            <form onSubmit={submitLeaveRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Loại nghỉ</label>
                <select 
                  value={formData.loai_nghi}
                  onChange={(e) => setFormData({...formData, loai_nghi: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Chọn loại nghỉ</option>
                  <option value="Nghỉ phép">Nghỉ phép</option>
                  <option value="Nghỉ việc riêng">Nghỉ việc riêng</option>
                  <option value="Nghỉ ốm">Nghỉ ốm</option>
                  <option value="Nghỉ thai sản">Nghỉ thai sản</option>
                  <option value="Nghỉ hiếu hỷ">Nghỉ hiếu hỷ</option>
                  <option value="Nghỉ lễ">Nghỉ lễ</option>
                  <option value="Nghỉ bù">Nghỉ bù</option>
                  <option value="Nghỉ không lương">Nghỉ không lương</option>
                  <option value="Nghỉ đi học">Nghỉ đi học</option>
                  <option value="Nghỉ công tác">Nghỉ công tác</option>
                  <option value="Nghỉ tai nạn lao động">Nghỉ tai nạn lao động</option>
                  <option value="Nghỉ khác">Nghỉ khác</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Số ngày nghỉ</label>
                  <input 
                    type="number"
                    value={calculateDays(formData.tu_ngay, formData.den_ngay)}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                    placeholder="Nhập số ngày"
                  />
                </div>
                <div></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Từ ngày</label>
                  <input 
                    type="date"
                    value={formData.tu_ngay}
                    onChange={(e) => setFormData({...formData, tu_ngay: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Đến ngày</label>
                  <input 
                    type="date"
                    value={formData.den_ngay}
                    onChange={(e) => setFormData({...formData, den_ngay: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Lý do nghỉ</label>
                <textarea 
                  value={formData.ly_do}
                  onChange={(e) => setFormData({...formData, ly_do: e.target.value})}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nhập lý do xin nghỉ..."
                  required
                ></textarea>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md font-medium disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Đang gửi...
                  </>
                ) : (
                  <>
                    <i className="fas fa-paper-plane mr-2"></i>
                    Gửi đơn xin nghỉ
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Danh sách đơn xin nghỉ */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-6">
              <i className="fas fa-list mr-2 text-green-600"></i>
              Danh sách đơn xin nghỉ
            </h3>
            <p className="text-gray-600 mb-6">Quản lý và duyệt đơn xin nghỉ</p>

            {loading && (
              <div className="flex justify-center py-8">
                <i className="fas fa-spinner fa-spin text-2xl text-blue-600"></i>
              </div>
            )}

            {!loading && leaveRequests.length === 0 && (
              <div className="text-center py-8">
                <i className="fas fa-inbox text-4xl text-gray-400 mb-4"></i>
                <p className="text-gray-500">Chưa có đơn xin nghỉ nào</p>
              </div>
            )}

            {!loading && leaveRequests.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Nhân viên</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Bộ phận</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Loại nghỉ</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Thời gian</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Số ngày</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Lý do</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Trạng thái</th>
                      <th className="text-left py-3 px-2 font-medium text-gray-700 text-sm">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaveRequests.map((request, index) => (
                      <tr key={request.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-2 text-sm">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                              <span className="text-blue-600 font-medium text-xs">
                                {request.nhan_vien_ten?.charAt(0) || 'N'}
                              </span>
                            </div>
                            <span className="font-medium">{request.nhan_vien_ten}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-sm text-gray-600">{request.bo_phan}</td>
                        <td className="py-3 px-2 text-sm">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                            {request.loai_nghi}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-sm text-gray-600">
                          {new Date(request.tu_ngay).toLocaleDateString('vi-VN')}
                          <br />
                          đến {new Date(request.den_ngay).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="py-3 px-2 text-sm font-medium">{request.so_ngay} ngày</td>
                        <td className="py-3 px-2 text-sm text-gray-600 max-w-32 truncate" title={request.ly_do}>
                          {request.ly_do}
                        </td>
                        <td className="py-3 px-2 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            request.trang_thai === 'Chờ duyệt' ? 'bg-yellow-100 text-yellow-800' :
                            request.trang_thai === 'Đã duyệt' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {request.trang_thai}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-sm">
                          <div className="flex space-x-1">
                            {request.trang_thai === 'Chờ duyệt' && (
                              <>
                                <button
                                  onClick={readOnly ? undefined : () => openApprovalModal(request.id, 'approve')}
                                  className={`p-1 rounded text-xs transition-colors ${
                                    readOnly 
                                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                                      : 'bg-green-500 hover:bg-green-600 text-white'
                                  }`}
                                  title={readOnly ? 'Không có quyền duyệt (chế độ chỉ xem)' : 'Duyệt'}
                                  disabled={readOnly}
                                >
                                  <i className="fas fa-check"></i>
                                </button>
                                <button
                                  onClick={readOnly ? undefined : () => openApprovalModal(request.id, 'reject')}
                                  className={`p-1 rounded text-xs transition-colors ${
                                    readOnly 
                                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                                      : 'bg-red-500 hover:bg-red-600 text-white'
                                  }`}
                                  title={readOnly ? 'Không có quyền từ chối (chế độ chỉ xem)' : 'Từ chối'}
                                  disabled={readOnly}
                                >
                                  <i className="fas fa-times"></i>
                                </button>
                              </>
                            )}
                            
                            {/* Hiển thị icon con mắt khi đã duyệt hoặc từ chối và có ghi chú */}
                            {(request.trang_thai === 'Đã duyệt' || request.trang_thai === 'Từ chối') && 
                             request.ghi_chu_duyet && (
                              <button
                                onClick={() => openViewModal(request)}
                                className="bg-blue-500 hover:bg-blue-600 text-white p-1 rounded text-xs"
                                title="Xem thông tin duyệt"
                              >
                                <i className="fas fa-eye"></i>
                              </button>
                            )}
                            
                            <button
                              onClick={() => openDeleteModal(request.id)}
                              className="bg-red-500 hover:bg-red-600 text-white p-1 rounded text-xs"
                              title="Xóa"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderEmptyTab = (tabName) => {
    return (
      <div className="space-y-6">
        {/* Header với thời gian */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              <i className="fas fa-clock mr-2 text-blue-600"></i>
              Hệ thống Chấm công & Tính lương
            </h1>
            <p className="text-gray-600">Quản lý thời gian làm việc và tính toán lương tự động</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Tháng/Năm:</div>
              <div className="flex space-x-2">
                <select className="border rounded px-2 py-1 text-sm">
                  <option value="8">Tháng 8</option>
                  <option value="9">Tháng 9</option>
                  <option value="10">Tháng 10</option>
                </select>
                <select className="border rounded px-2 py-1 text-sm">
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>
              </div>
            </div>
            
            <div className="text-center bg-gray-100 rounded-lg px-4 py-2">
              <div className="text-lg font-bold text-gray-800">{formatTime(currentDateTime)}</div>
              <div className="text-sm text-gray-600">{formatDate(currentDateTime)}</div>
            </div>
            
            {/* Nút chấm công bị ẩn ở tab Xin nghỉ theo yêu cầu */}
            {/* <button 
              onClick={() => {
                if (!todayStatus.checked_in) {
                  setShowCheckinModal(true); // Show modal instead of direct checkin
                } else if (!todayStatus.checked_out) {
                  handleCheckout("Hoàn thành ca làm");
                } else {
                  toast({
                    title: "Thông báo",
                    description: "Bạn đã hoàn thành chấm công hôm nay",
                    variant: "default"
                  });
                }
              }}
              className={`px-4 py-2 rounded-lg font-medium ${
                !todayStatus.checked_in 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : !todayStatus.checked_out
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
              disabled={todayStatus.checked_out}
            >
              <i className={`fas ${!todayStatus.checked_in ? 'fa-fingerprint' : 'fa-sign-out-alt'} mr-2`}></i>
              {!todayStatus.checked_in ? 'Chấm công vào' : !todayStatus.checked_out ? 'Chấm công ra' : 'Đã hoàn thành'}
            </button> */}
          </div>
        </div>

        {/* Tab Navigation - Centered */}
        <div className="border-b border-gray-200">
          <nav className="flex justify-evenly space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-chart-pie mr-2"></i>
              Tổng quan
            </button>
            
            <button
              onClick={() => setActiveTab('checkin')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'checkin'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-clock mr-2"></i>
              Công NV
            </button>
            
            <button
              onClick={() => setActiveTab('salary')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'salary'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-dollar-sign mr-2"></i>
              Tính lương
            </button>
            
            <button
              onClick={() => setActiveTab('leave')}
              className={`py-3 px-6 border-b-2 font-medium text-base ${
                activeTab === 'leave'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-calendar-times mr-2"></i>
              Xin nghỉ
            </button>
          </nav>
        </div>

        {/* Empty content */}
        <div className="flex flex-col items-center justify-center py-20">
          <div className="text-gray-400 mb-4">
            <i className="fas fa-construction text-6xl"></i>
          </div>
          <h3 className="text-xl font-semibold text-gray-600 mb-2">Chức năng {tabName} đang phát triển</h3>
          <p className="text-gray-500 text-center max-w-md">
            Chức năng này sẽ được bổ sung trong phiên bản tiếp theo. 
            Vui lòng quay lại sau để trải nghiệm tính năng mới.
          </p>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'checkin':
        return renderCheckinTab();
      case 'salary':
        return renderSalaryTab();
      case 'leave':
        return renderLeaveTab();
      default:
        return renderOverviewTab();
    }
  };

  return (
    <div className="space-y-6">
      {/* Search functionality removed - HTML table doesn't need Handsontable search */}

      {/* Tab Content */}
      {renderTabContent()}

      {/* Check-in Modal */}
      {showCheckinModal && (
        <AutoScrollModal className="modal-overlay" onClick={handleCheckinOverlayClick}>
          <div className="modal medium-modal">
            <div className="modal-header">
              <h3 className="modal-title">
                <i className="fas fa-fingerprint text-green-600"></i>
                Chấm công vào ca
              </h3>
              <button 
                onClick={handleCheckinModalClose}
                className="close-btn"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="modal-form">
              <div className="text-center mb-4">
                <div className="text-lg font-bold text-gray-800">
                  {getVietnamTime().toLocaleTimeString('vi-VN', { 
                    hour: '2-digit', 
                    minute: '2-digit', 
                    second: '2-digit' 
                  })}
                </div>
                <div className="text-sm text-gray-600">
                  {getVietnamTime().toLocaleDateString('vi-VN', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </div>
              </div>
              
              <p className="text-gray-600 text-center mb-4">
                Bạn muốn làm việc như thế nào hôm nay?
              </p>
              
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setCheckinType('offline');
                    handleCheckin('offline', 'Văn phòng', 'Chấm công làm offline tại văn phòng');
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-medium flex items-center justify-center space-x-2 transition-colors"
                >
                  <i className="fas fa-building"></i>
                  <span>Làm offline tại văn phòng</span>
                </button>
                
                <button
                  onClick={() => {
                    setCheckinType('online');
                    handleCheckin('online', 'Online', 'Chấm công làm online từ xa');
                  }}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white px-4 py-3 rounded-lg font-medium flex items-center justify-center space-x-2 transition-colors"
                >
                  <i className="fas fa-laptop-house"></i>
                  <span>Làm online từ xa</span>
                </button>
              </div>
            </div>
            
            <div className="modal-actions">
              <button
                onClick={handleCheckinModalClose}
                className="btn-secondary"
              >
                <i className="fas fa-times"></i>
                Hủy bỏ
              </button>
            </div>
          </div>
        </AutoScrollModal>
      )}

      {/* Approval Modal */}
      {approvalModal.isOpen && (
        <AutoScrollModal className="modal-overlay">
          <div className="modal medium-modal">
            <div className="modal-header">
              <h3 className="modal-title">
                <i className={`fas ${approvalModal.action === 'approve' ? 'fa-check text-green-600' : 'fa-times text-red-600'}`}></i>
                {approvalModal.action === 'approve' ? 'Duyệt đơn xin nghỉ' : 'Từ chối đơn xin nghỉ'}
              </h3>
              <button 
                onClick={closeApprovalModal}
                className="close-btn"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="modal-form">
              <div className="form-group">
                <label className="form-label">
                  <i className="fas fa-comment"></i>
                  Nội dung {approvalModal.action === 'approve' ? 'duyệt' : 'từ chối'} <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={approvalModal.note}
                  onChange={(e) => setApprovalModal(prev => ({...prev, note: e.target.value}))}
                  className="form-input"
                  placeholder={`Nhập lý do ${approvalModal.action === 'approve' ? 'duyệt' : 'từ chối'} đơn xin nghỉ...`}
                  rows="4"
                  required
                />
              </div>
            </div>
            
            <div className="modal-actions">
              <button
                onClick={closeApprovalModal}
                className="btn-secondary"
              >
                <i className="fas fa-times"></i>
                Hủy bỏ
              </button>
              <button
                onClick={handleApprovalSubmit}
                className={`btn-primary ${approvalModal.action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                disabled={loading || !approvalModal.note.trim()}
              >
                <i className={`fas ${approvalModal.action === 'approve' ? 'fa-check' : 'fa-times'}`}></i>
                {approvalModal.action === 'approve' ? 'Duyệt đơn' : 'Từ chối đơn'}
              </button>
            </div>
          </div>
        </AutoScrollModal>
      )}

      {/* View Modal */}
      {viewModal.isOpen && viewModal.request && (
        <AutoScrollModal className="modal-overlay">
          <div className="modal large-modal">
            <div className="modal-header">
              <h3 className="modal-title">
                <i className="fas fa-eye text-blue-600"></i>
                Thông tin duyệt đơn xin nghỉ
              </h3>
              <button 
                onClick={closeViewModal}
                className="close-btn"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="modal-form">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-user"></i>
                    Nhân viên
                  </label>
                  <div className="form-input bg-gray-50">
                    {viewModal.request.nhan_vien_ten}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-briefcase"></i>
                    Bộ phận
                  </label>
                  <div className="form-input bg-gray-50">
                    {viewModal.request.bo_phan}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-calendar"></i>
                    Loại nghỉ
                  </label>
                  <div className="form-input bg-gray-50">
                    {viewModal.request.loai_nghi}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <i className="fas fa-clock"></i>
                    Thời gian nghỉ
                  </label>
                  <div className="form-input bg-gray-50">
                    {new Date(viewModal.request.tu_ngay).toLocaleDateString('vi-VN')} - {new Date(viewModal.request.den_ngay).toLocaleDateString('vi-VN')}
                  </div>
                </div>
              </div>
              
              <div className="form-group mb-6">
                <label className="form-label">
                  <i className="fas fa-comment-alt"></i>
                  Lý do xin nghỉ
                </label>
                <div className="form-input bg-gray-50">
                  {viewModal.request.ly_do}
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-800 mb-4 flex items-center">
                  <i className="fas fa-info-circle text-blue-600 mr-2"></i>
                  Thông tin duyệt
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-flag"></i>
                      Trạng thái
                    </label>
                    <div className="form-input bg-gray-50">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        viewModal.request.trang_thai === 'Đã duyệt' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {viewModal.request.trang_thai}
                      </span>
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">
                      <i className="fas fa-user-tie"></i>
                      Người duyệt
                    </label>
                    <div className="form-input bg-gray-50">
                      {viewModal.request.nguoi_duyet || 'Chưa có thông tin'} 
                      {viewModal.request.nguoi_duyet && (
                        <span className="text-gray-500 text-sm ml-2">
                          ({viewModal.request.cap_bac_nguoi_duyet || 'Chưa xác định'})
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="form-group md:col-span-2">
                    <label className="form-label">
                      <i className="fas fa-calendar-alt"></i>
                      Ngày duyệt
                    </label>
                    <div className="form-input bg-gray-50">
                      {viewModal.request.ngay_duyet ? 
                        new Date(viewModal.request.ngay_duyet).toLocaleString('vi-VN') :
                        'Chưa có thông tin'
                      }
                    </div>
                  </div>
                  
                  <div className="form-group md:col-span-2">
                    <label className="form-label">
                      <i className="fas fa-comment"></i>
                      Nội dung duyệt
                    </label>
                    <div className="form-input bg-gray-50 min-h-[80px]">
                      {viewModal.request.ghi_chu_duyet || 'Không có ghi chú'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-actions">
              <button
                onClick={closeViewModal}
                className="btn-secondary"
              >
                <i className="fas fa-times"></i>
                Đóng
              </button>
            </div>
          </div>
        </AutoScrollModal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <AutoScrollModal className="modal-overlay">
          <div className="modal small-modal">
            <div className="modal-header">
              <h3 className="modal-title">
                <i className="fas fa-trash text-red-600"></i>
                Xác nhận xóa đơn xin nghỉ
              </h3>
              <button 
                onClick={closeDeleteModal}
                className="close-btn"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="modal-form">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                  <i className="fas fa-exclamation-triangle text-red-600 text-xl"></i>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Bạn có chắc chắn muốn xóa đơn xin nghỉ này?
                </h3>
                <p className="text-sm text-gray-500">
                  Hành động này không thể hoàn tác. Đơn xin nghỉ sẽ bị xóa vĩnh viễn khỏi hệ thống.
                </p>
              </div>
            </div>
            
            <div className="modal-actions">
              <button
                onClick={closeDeleteModal}
                className="btn-secondary"
              >
                <i className="fas fa-times"></i>
                Hủy bỏ
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="btn-primary bg-red-600 hover:bg-red-700"
                disabled={loading}
              >
                <i className="fas fa-trash"></i>
                Xác nhận xóa
              </button>
            </div>
          </div>
        </AutoScrollModal>
      )}
    </div>
  );
};

export default TimeAttendance;