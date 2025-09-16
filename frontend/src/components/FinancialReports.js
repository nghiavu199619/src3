import React, { useState, useEffect, useRef } from 'react';
import { HotTable } from '@handsontable/react';
import 'handsontable/dist/handsontable.full.min.css';
import HandsontableSearchBar from './HandsontableSearchBar';
import { useHandsontableSearch } from '../hooks/useHandsontableSearch';
import api from '../utils/api';

const FinancialReports = ({ readOnly = false }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({
    tong_khach_hang: 0,
    tong_chay: 0.0,
    tong_phi: 0.0,
    tong_vat: 0.0,
    da_bank: 0.0,
    con_lai: 0.0
  });
  
  // Filters
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  const hotTableRef = useRef(null);

  // Search functionality
  const { showSearch, closeSearch } = useHandsontableSearch(hotTableRef);

  useEffect(() => {
    fetchFinancialReports();
  }, [selectedMonth, selectedYear]);

  const fetchFinancialReports = async () => {
    setLoading(true);
    try {
      // Fetch data
      const [itemsResponse, summaryResponse] = await Promise.all([
        api.get(`/financial-report-items?thang=${selectedMonth}&nam=${selectedYear}`),
        api.get(`/financial-report-summary?thang=${selectedMonth}&nam=${selectedYear}`)
      ]);

      setData(itemsResponse.data || []);
      setSummary(summaryResponse.data || {
        tong_khach_hang: 0,
        tong_chay: 0.0,
        tong_phi: 0.0,
        tong_vat: 0.0,
        da_bank: 0.0,
        con_lai: 0.0
      });

      console.log('Financial reports data:', itemsResponse.data);
      console.log('Financial reports summary:', summaryResponse.data);
    } catch (error) {
      console.error('Error fetching financial reports:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể tải báo cáo tài chính",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    if (!value && value !== 0) return '0';
    return new Intl.NumberFormat('vi-VN').format(value);
  };

  const handleCellChange = async (changes, source) => {
    if (source === 'loadData' || !changes) return;

    for (const [row, prop, oldValue, newValue] of changes) {
      if (oldValue !== newValue) {
        try {
          const rowData = data[row];
          if (!rowData || !rowData.id) continue;

          const updateData = { [prop]: newValue };
          
          await api.put(`/financial-report-items/${rowData.id}`, updateData);
          
          // Update local data
          const updatedData = [...data];
          updatedData[row][prop] = newValue;
          
          // Recalculate computed fields
          if (['tong_chay', 'phi', 'da_bank'].includes(prop)) {
            const tong_chay = parseFloat(updatedData[row].tong_chay || 0);
            const phi = parseFloat(updatedData[row].phi || 0);
            const da_bank = parseFloat(updatedData[row].da_bank || 0);
            
            updatedData[row].tong_chay_phi = tong_chay + phi;
            updatedData[row].con_lai = updatedData[row].tong_chay_phi - da_bank;
          }
          
          setData(updatedData);
          
          // Refresh summary
          setTimeout(fetchFinancialReports, 500);
          
        } catch (error) {
          console.error('Error updating financial report item:', error);
          window.toast?.({
            title: "Lỗi",
            description: "Không thể cập nhật dữ liệu",
            variant: "destructive",
          });
          
          // Revert change
          if (hotTableRef.current) {
            hotTableRef.current.hotInstance.setDataAtCell(row, hotTableRef.current.hotInstance.propToCol(prop), oldValue, 'revert');
          }
        }
      }
    }
  };

  const addNewRow = async () => {
    if (readOnly) return;
    
    try {
      const newItem = {
        link_doi_soat: '',
        ma_kh: `KH${String(data.length + 1).padStart(3, '0')}`,
        so_du_dau_ky: 0,
        tong_chay: 0,
        phi: 0,
        vat: 0,
        da_bank: 0,
        thang: selectedMonth,
        nam: selectedYear
      };

      const response = await api.post('/financial-report-items', newItem);
      
      // Add to local data
      setData(prevData => [...prevData, response.data]);
      
      window.toast?.({
        title: "Thành công",
        description: "Đã thêm báo cáo mới",
      });
      
      // Refresh summary
      setTimeout(fetchFinancialReports, 500);
      
    } catch (error) {
      console.error('Error adding new financial report item:', error);
      window.toast?.({
        title: "Lỗi", 
        description: "Không thể thêm báo cáo mới",
        variant: "destructive",
      });
    }
  };

  const deleteRow = async (rowIndex) => {
    if (readOnly) return;
    
    try {
      const item = data[rowIndex];
      if (!item || !item.id) return;

      await api.delete(`/financial-report-items/${item.id}`);
      
      // Remove from local data
      const updatedData = data.filter((_, index) => index !== rowIndex);
      setData(updatedData);
      
      window.toast?.({
        title: "Thành công",
        description: "Đã xóa báo cáo",
      });
      
      // Refresh summary
      setTimeout(fetchFinancialReports, 500);
      
    } catch (error) {
      console.error('Error deleting financial report item:', error);
      window.toast?.({
        title: "Lỗi",
        description: "Không thể xóa báo cáo",
        variant: "destructive",
      });
    }
  };

  const handleRightClick = (event, coords) => {
    if (readOnly) return;
    
    event.preventDefault();
    
    const contextMenu = document.createElement('div');
    contextMenu.className = 'context-menu';
    contextMenu.style.cssText = `
      position: fixed;
      top: ${event.clientY}px;
      left: ${event.clientX}px;
      background: white;
      border: 1px solid #ddd;
      border-radius: 4px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      z-index: 10000;
      min-width: 150px;
    `;
    
    const deleteOption = document.createElement('div');
    deleteOption.innerHTML = '<i class="fas fa-trash"></i> Xóa dòng';
    deleteOption.style.cssText = `
      padding: 8px 12px;
      cursor: pointer;
      font-size: 14px;
      color: #dc3545;
    `;
    deleteOption.onmouseover = () => deleteOption.style.background = '#f8f9fa';
    deleteOption.onmouseout = () => deleteOption.style.background = 'white';
    deleteOption.onclick = () => {
      deleteRow(coords.row);
      document.body.removeChild(contextMenu);
    };
    
    contextMenu.appendChild(deleteOption);
    document.body.appendChild(contextMenu);
    
    const closeContextMenu = (e) => {
      if (!contextMenu.contains(e.target)) {
        document.body.removeChild(contextMenu);
        document.removeEventListener('click', closeContextMenu);
      }
    };
    
    setTimeout(() => {
      document.addEventListener('click', closeContextMenu);
    }, 100);
  };

  // Handsontable columns configuration
  const columns = [
    {
      data: 'link_doi_soat',
      title: 'Link đối soát',
      width: 150,
      className: 'text-center',
      readOnly: readOnly
    },
    {
      data: 'ma_kh',
      title: 'Mã KH',
      width: 100,
      className: 'text-center',
      readOnly: readOnly
    },
    {
      data: 'so_du_dau_ky',
      title: 'Số dư đầu kỳ',
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: readOnly
    },
    {
      data: 'tong_chay',
      title: 'Tổng chạy',
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: readOnly
    },
    {
      data: 'phi',
      title: 'Phí',
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: readOnly
    },
    {
      data: 'vat',
      title: 'VAT',
      width: 100,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: readOnly
    },
    {
      data: 'tong_chay_phi',
      title: 'Tổng chạy + Phí',
      width: 140,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: true // Always readonly as it's calculated
    },
    {
      data: 'da_bank',
      title: 'Đã bank',
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: readOnly
    },
    {
      data: 'con_lai',
      title: 'Còn lại',
      width: 120,
      type: 'numeric',
      numericFormat: {
        pattern: '0,0'
      },
      className: 'text-right',
      readOnly: true // Always readonly as it's calculated
    }
  ];

  const generateMonthOptions = () => {
    const months = [];
    for (let i = 1; i <= 12; i++) {
      months.push(
        <option key={i} value={i}>
          Tháng {i}
        </option>
      );
    }
    return months;
  };

  const generateYearOptions = () => {
    const years = [];
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 2; i <= currentYear + 2; i++) {
      years.push(
        <option key={i} value={i}>
          {i}
        </option>
      );
    }
    return years;
  };

  return (
    <>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-2">
              <i className="fas fa-file-invoice-dollar text-blue-600"></i>
              Báo cáo tài chính
            </h2>
            <p className="text-gray-600">Quản lý và theo dõi báo cáo tài chính chi tiết</p>
          </div>
        </div>
        
        {readOnly && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
            <p className="text-blue-800 text-sm flex items-center gap-2">
              <i className="fas fa-eye"></i>
              <strong>Chế độ chỉ xem:</strong> Bạn chỉ có thể xem dữ liệu, không thể chỉnh sửa.
            </p>
          </div>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{summary.tong_khach_hang.toLocaleString()}</h3>
              <p className="text-gray-600 text-sm">Tổng Khách Hàng</p>
            </div>
            <div className="text-3xl text-blue-500">
              <i className="fas fa-users"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{formatCurrency(summary.tong_chay)}</h3>
              <p className="text-gray-600 text-sm">Tổng Chạy</p>
            </div>
            <div className="text-3xl text-green-500">
              <i className="fas fa-play"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{formatCurrency(summary.tong_phi)}</h3>
              <p className="text-gray-600 text-sm">Tổng Phí</p>
            </div>
            <div className="text-3xl text-yellow-500">
              <i className="fas fa-coins"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{formatCurrency(summary.tong_vat)}</h3>
              <p className="text-gray-600 text-sm">Tổng VAT</p>
            </div>
            <div className="text-3xl text-purple-500">
              <i className="fas fa-percent"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{formatCurrency(summary.da_bank)}</h3>
              <p className="text-gray-600 text-sm">Đã Bank</p>
            </div>
            <div className="text-3xl text-indigo-500">
              <i className="fas fa-university"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">{formatCurrency(summary.con_lai)}</h3>
              <p className="text-gray-600 text-sm">Còn Lại</p>
            </div>
            <div className="text-3xl text-red-500">
              <i className="fas fa-wallet"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="tab-container">
        <div className="mb-6">
          <div className="flex justify-between items-center bg-gray-100 rounded-lg p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
              <i className="fas fa-table"></i>
              Báo cáo chi tiết tháng {selectedMonth}/{selectedYear}
            </div>
            
            {/* Date Filter */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <i className="fas fa-calendar-alt text-gray-500"></i>
                <span className="text-sm font-medium text-gray-700">Lọc theo:</span>
              </div>
              <select 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {generateMonthOptions()}
              </select>
              <select 
                value={selectedYear} 
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {generateYearOptions()}
              </select>
            </div>
          </div>
        </div>

        <div className="tab-content">
          <div className="tab-panel">
            <div className="table-container">
              <div className="handsontable-container">
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '2rem' }}>
                    <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#1976d2' }}></i>
                    <p style={{ marginTop: '1rem', color: '#666' }}>Đang tải dữ liệu...</p>
                  </div>
                ) : (
                  <HotTable
                    ref={hotTableRef}
                    data={data}
                    columns={columns}
                    stretchH="all"
                    width="100%"
                    height="500"
                    licenseKey="non-commercial-and-evaluation"
                    afterChange={handleCellChange}
                    contextMenu={false}
                    afterOnCellMouseUp={handleRightClick}
                    className="financial-table custom-handsontable"
                    colHeaders={true}
                    rowHeaders={true}
                    manualColumnResize={true}
                    manualRowResize={true}
                    columnSorting={true}
                    sortIndicator={true}
                    autoWrapRow={true}
                    autoWrapCol={true}
                    outsideClickDeselects={false}
                    selectionMode="range"
                    fillHandle={!readOnly}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <HandsontableSearchBar 
        hotTableRef={hotTableRef}
        show={showSearch}
        onClose={closeSearch}
      />
    </>
  );
};

export default FinancialReports;