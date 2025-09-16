import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const TotalManagement = ({ readOnly = false }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAccounts: 0,
    totalCustomers: 0,
    monthlyExpense: 0,
    activeAccounts: 0
  });
  const [platformData, setPlatformData] = useState([]);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [adAccountOverview, setAdAccountOverview] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchStats(),
        fetchPlatformData(),
        fetchRecentExpenses(),
        fetchAdAccountOverview()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Fetch advertising accounts
      const adAccountsResponse = await api.get('/advertising-accounts');
      const adAccounts = adAccountsResponse.data || [];

      // Fetch customers
      const customersResponse = await api.get('/customers');
      const customers = customersResponse.data || [];

      // Fetch payment transactions for monthly expense
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const paymentsResponse = await api.get('/payment-transactions');
      const payments = paymentsResponse.data || [];

      // Calculate monthly expense
      const monthlyExpense = payments
        .filter(payment => {
          const paymentDate = new Date(payment.ngay);
          return paymentDate.getMonth() + 1 === currentMonth && 
                 paymentDate.getFullYear() === currentYear;
        })
        .reduce((sum, payment) => sum + (payment.so_tien || 0), 0);

      // Calculate active accounts
      const activeAccounts = adAccounts.filter(account => 
        account.trang_thai === 'Đang dùng' || account.tt_ex === 'Đang dùng'
      ).length;

      setStats({
        totalAccounts: adAccounts.length,
        totalCustomers: customers.length,
        monthlyExpense: monthlyExpense,
        activeAccounts: activeAccounts
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchPlatformData = async () => {
    try {
      const response = await api.get('/advertising-accounts');
      const accounts = response.data || [];

      // Group by platform/source
      const platformStats = accounts.reduce((acc, account) => {
        const source = account.nguon || 'Khác';
        if (!acc[source]) {
          acc[source] = { count: 0, percentage: 0 };
        }
        acc[source].count++;
        return acc;
      }, {});

      // Calculate percentages
      const total = accounts.length;
      const platformArray = Object.entries(platformStats).map(([platform, data]) => ({
        platform,
        count: data.count,
        percentage: total > 0 ? ((data.count / total) * 100).toFixed(1) : 0
      })).sort((a, b) => b.count - a.count);

      setPlatformData(platformArray);
    } catch (error) {
      console.error('Error fetching platform data:', error);
    }
  };

  const fetchRecentExpenses = async () => {
    try {
      const response = await api.get('/payment-transactions');
      const payments = response.data || [];

      // Get recent 10 transactions
      const recent = payments
        .sort((a, b) => new Date(b.ngay) - new Date(a.ngay))
        .slice(0, 10)
        .map(payment => ({
          id: payment.id,
          date: new Date(payment.ngay).toLocaleDateString('vi-VN'),
          amount: payment.so_tien || 0,
          currency: payment.don_vi_tien_te || 'VND',
          customer: payment.ma_khach || 'N/A',
          note: payment.note || '',
          account: payment.ten_tk || 'N/A'
        }));

      setRecentExpenses(recent);
    } catch (error) {
      console.error('Error fetching recent expenses:', error);
    }
  };

  const fetchAdAccountOverview = async () => {
    try {
      const response = await api.get('/advertising-accounts');
      const accounts = response.data || [];

      // Group by status
      const statusStats = accounts.reduce((acc, account) => {
        const status = account.trang_thai || 'Khác';
        if (!acc[status]) {
          acc[status] = { count: 0, accounts: [] };
        }
        acc[status].count++;
        acc[status].accounts.push({
          id: account.id_tkqc,
          name: account.ten_tk,
          currency: account.tien_te,
          vat: account.vat_percent
        });
        return acc;
      }, {});

      const overviewArray = Object.entries(statusStats).map(([status, data]) => ({
        status,
        count: data.count,
        accounts: data.accounts.slice(0, 5) // Show only first 5 accounts per status
      })).sort((a, b) => b.count - a.count);

      setAdAccountOverview(overviewArray);
    } catch (error) {
      console.error('Error fetching ad account overview:', error);
    }
  };

  const formatCurrency = (amount, currency = 'VND') => {
    if (currency === 'VND') {
      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(amount);
    }
    return `${amount.toLocaleString()} ${currency}`;
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Đang tải dữ liệu...</span>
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
            <i className="fas fa-chart-pie text-blue-600"></i>
            Tổng quản
          </h1>
          <p className="text-gray-600 mt-1">Tổng quan và thống kê tổng thể hệ thống</p>
        </div>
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Accounts Card */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tổng tài khoản</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalAccounts}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <i className="fas fa-bullhorn text-blue-600 text-xl"></i>
            </div>
          </div>
        </div>

        {/* Total Customers Card */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tổng khách hàng</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalCustomers}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <i className="fas fa-user-tie text-green-600 text-xl"></i>
            </div>
          </div>
        </div>

        {/* Monthly Expense Card */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Chi phí tháng này</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(stats.monthlyExpense).replace('₫', 'đ')}
              </p>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <i className="fas fa-money-bill-wave text-red-600 text-xl"></i>
            </div>
          </div>
        </div>

        {/* Active Accounts Card */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">TK Hoạt động</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeAccounts}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <i className="fas fa-play-circle text-yellow-600 text-xl"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Forms/Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            <i className="fas fa-chart-pie mr-2 text-purple-600"></i>
            Phân bố theo nền tảng
          </h3>
          <div className="space-y-3">
            {platformData.map((item, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center">
                  <div 
                    className="w-4 h-4 rounded-full mr-3"
                    style={{ 
                      backgroundColor: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'][index % 5] 
                    }}
                  ></div>
                  <span className="font-medium text-gray-700">{item.platform}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-gray-900">{item.count}</span>
                  <span className="text-xs text-gray-500 ml-1">({item.percentage}%)</span>
                </div>
              </div>
            ))}
            {platformData.length === 0 && (
              <p className="text-gray-500 text-center py-4">Không có dữ liệu</p>
            )}
          </div>
        </div>

        {/* Recent Expenses */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            <i className="fas fa-history mr-2 text-green-600"></i>
            Chi tiêu gần đây
          </h3>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {recentExpenses.map((expense, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{expense.customer}</span>
                    <span className="text-sm font-semibold text-red-600">
                      -{formatCurrency(expense.amount, expense.currency)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    <span>{expense.date}</span>
                    {expense.account && (
                      <span className="ml-2">• {expense.account}</span>
                    )}
                  </div>
                  {expense.note && (
                    <p className="text-xs text-gray-600 mt-1 truncate">{expense.note}</p>
                  )}
                </div>
              </div>
            ))}
            {recentExpenses.length === 0 && (
              <p className="text-gray-500 text-center py-4">Không có giao dịch gần đây</p>
            )}
          </div>
        </div>
      </div>

      {/* Ad Account Overview */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          <i className="fas fa-chart-bar mr-2 text-blue-600"></i>
          Tổng quan tài khoản quảng cáo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {adAccountOverview.map((overview, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900">{overview.status}</h4>
                <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
                  {overview.count}
                </span>
              </div>
              <div className="space-y-2">
                {overview.accounts.map((account, accountIndex) => (
                  <div key={accountIndex} className="flex items-center justify-between text-sm">
                    <div className="flex-1">
                      <div className="font-medium text-gray-700 truncate" title={account.name}>
                        {account.name || account.id}
                      </div>
                      <div className="text-xs text-gray-500">
                        {account.currency} • VAT: {account.vat}%
                      </div>
                    </div>
                  </div>
                ))}
                {overview.count > 5 && (
                  <div className="text-xs text-gray-500 text-center mt-2">
                    ... và {overview.count - 5} tài khoản khác
                  </div>
                )}
              </div>
            </div>
          ))}
          {adAccountOverview.length === 0 && (
            <div className="col-span-full text-gray-500 text-center py-8">
              Không có tài khoản quảng cáo
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TotalManagement;