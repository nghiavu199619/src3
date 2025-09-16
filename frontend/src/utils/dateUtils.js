/**
 * Utilities để xử lý thời gian theo múi giờ Việt Nam
 */

// Múi giờ Việt Nam (UTC+7)
export const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Lấy thời gian hiện tại theo múi giờ Việt Nam
 * @returns {Date} Date object với múi giờ Việt Nam
 */
export const getVietnamTime = () => {
  return new Date(new Date().toLocaleString("en-US", {timeZone: VIETNAM_TIMEZONE}));
};

/**
 * Format thời gian theo múi giờ Việt Nam
 * @param {Date|string} date - Date object hoặc string date
 * @returns {string} Thời gian formatted theo Việt Nam
 */
export const formatVietnamDateTime = (date) => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  return dateObj.toLocaleString('vi-VN', {
    timeZone: VIETNAM_TIMEZONE,
    year: 'numeric',
    month: '2-digit', 
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
};

/**
 * Format chỉ thời gian theo múi giờ Việt Nam
 * @param {Date|string} date - Date object hoặc string date
 * @returns {string} Thời gian formatted (chỉ giờ:phút:giây)
 */
export const formatVietnamTime = (date) => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  return dateObj.toLocaleTimeString('vi-VN', {
    timeZone: VIETNAM_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit', 
    second: '2-digit',
    hour12: false
  });
};

/**
 * Format ngày theo múi giờ Việt Nam
 * @param {Date|string} date - Date object hoặc string date
 * @returns {string} Ngày formatted
 */
export const formatVietnamDate = (date) => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  return dateObj.toLocaleDateString('vi-VN', {
    timeZone: VIETNAM_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

/**
 * Lấy thời gian từ backend response và convert về Việt Nam time
 * @param {string} backendTime - ISO string từ backend
 * @returns {Date} Date object đã convert
 */
export const parseBackendTime = (backendTime) => {
  if (!backendTime) return new Date();
  
  // Backend trả về ISO string, convert về Việt Nam time
  const utcDate = new Date(backendTime);
  return new Date(utcDate.toLocaleString("en-US", {timeZone: VIETNAM_TIMEZONE}));
};

/**
 * Format relative time (vừa xong, 2 phút trước, etc.)
 * @param {Date|string} date - Date object hoặc string date  
 * @returns {string} Relative time string
 */
export const formatRelativeTime = (date) => {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = getVietnamTime();
  const diffMs = now - dateObj;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffSeconds < 10) return 'vừa xong';
  if (diffSeconds < 60) return `${diffSeconds} giây trước`;
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;
  if (diffHours < 24) return `${diffHours} giờ trước`;
  if (diffDays < 30) return `${diffDays} ngày trước`;
  
  return formatVietnamDate(dateObj);
};