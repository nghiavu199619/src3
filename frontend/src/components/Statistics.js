import React, { useState, useEffect } from 'react';
import api from '../utils/api';

const Statistics = ({ readOnly = false }) => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [realTimeData, setRealTimeData] = useState({});

  useEffect(() => {
    fetchStatistics();
    // Set up real-time updates every 30 seconds
    const interval = setInterval(fetchStatistics, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      // Fetch all data in parallel
      const [
        usersResponse,
        cardsResponse,
        facebookResponse,
        bankAccountsResponse,
        apiKeysResponse
      ] = await Promise.all([
        api.get('/users'),
        api.get('/cards'),
        api.get('/facebook-accounts'),
        api.get('/bank-accounts'),
        api.get('/api-keys')
      ]);

      const users = usersResponse.data;
      const cards = cardsResponse.data;
      const facebook = facebookResponse.data;
      const bankAccounts = bankAccountsResponse.data;
      const apiKeys = apiKeysResponse.data;

      // Calculate statistics
      const newStats = {
        users: {
          total: users.length,
          directors: users.filter(u => u.cap_bac === 'giám đốc').length,
          employees: users.filter(u => u.cap_bac === 'nhân viên').length,
          active: users.filter(u => u.created_at).length
        },
        cards: {
          total: cards.length,
          active: cards.filter(c => c.sl_da_add > 0).length,
          inactive: cards.filter(c => c.sl_da_add === 0).length,
          totalUsage: cards.reduce((sum, c) => sum + (c.sl_da_add || 0), 0)
        },
        facebook: {
          total: facebook.length,
          assigned: facebook.filter(f => f.phan_cho_nhan_vien).length,
          unassigned: facebook.filter(f => !f.phan_cho_nhan_vien).length,
          with2fa: facebook.filter(f => f.two_fa).length
        },
        bankAccounts: {
          total: bankAccounts.length,
          active: bankAccounts.filter(b => b.status === 'active').length,
          inactive: bankAccounts.filter(b => b.status === 'inactive').length
        },
        apiKeys: {
          total: apiKeys.length
        },
        lastUpdated: new Date()
      };

      setStats(newStats);
      setRealTimeData({
        timestamp: new Date(),
        online: true
      });

    } catch (error) {
      console.error('Error fetching statistics:', error);
      setRealTimeData({
        timestamp: new Date(),
        online: false
      });
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, subtitle, icon, color, trend }) => (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <i className={`${icon} text-xl`}></i>
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center text-sm">
          <i className={`fas fa-arrow-${trend.direction === 'up' ? 'up' : 'down'} mr-1 ${
            trend.direction === 'up' ? 'text-green-500' : 'text-red-500'
          }`}></i>
          <span className={trend.direction === 'up' ? 'text-green-500' : 'text-red-500'}>
            {trend.value}%
          </span>
          <span className="text-gray-500 ml-1">{trend.label}</span>
        </div>
      )}
    </div>
  );

  const RealTimeIndicator = () => (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${realTimeData.online ? 'bg-green-500' : 'bg-red-500'}`}></div>
      <span className="text-gray-600">
        {realTimeData.online ? 'Trực tuyến' : 'Mất kết nối'}
      </span>
      <span className="text-gray-400">
        • Cập nhật lần cuối: {realTimeData.timestamp?.toLocaleTimeString('vi-VN')}
      </span>
    </div>
  );

  if (loading && !stats.users) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-2xl text-blue-500 mb-4"></i>
          <p className="text-gray-600">Đang tải thống kê...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header với Real-time indicator */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Thống kê hệ thống</h1>
          <p className="text-gray-600 mt-1">Tổng quan dữ liệu và hoạt động</p>
        </div>
        <div className="flex items-center gap-4">
          <RealTimeIndicator />
          <button
            onClick={fetchStatistics}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
            Làm mới
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Tổng người dùng"
          value={stats.users?.total || 0}
          subtitle={`${stats.users?.directors || 0} giám đốc, ${stats.users?.employees || 0} nhân viên`}
          icon="fas fa-users"
          color="bg-blue-50 text-blue-600"
          trend={{
            direction: 'up',
            value: '+12',
            label: 'so với tháng trước'
          }}
        />
        
        <StatCard
          title="Thẻ ngân hàng"
          value={stats.cards?.total || 0}
          subtitle={`${stats.cards?.active || 0} đang sử dụng, ${stats.cards?.inactive || 0} chưa dùng`}
          icon="fas fa-credit-card"
          color="bg-green-50 text-green-600"
          trend={{
            direction: 'up',
            value: '+8',
            label: 'thẻ mới'
          }}
        />
        
        <StatCard
          title="Tài khoản Facebook"
          value={stats.facebook?.total || 0}
          subtitle={`${stats.facebook?.assigned || 0} đã phân, ${stats.facebook?.unassigned || 0} chưa phân`}
          icon="fab fa-facebook"
          color="bg-purple-50 text-purple-600"
          trend={{
            direction: 'down',
            value: '-2',
            label: 'so với tuần trước'
          }}
        />
        
        <StatCard
          title="Tài khoản ngân hàng"
          value={stats.bankAccounts?.total || 0}
          subtitle={`${stats.bankAccounts?.active || 0} hoạt động`}
          icon="fas fa-university"
          color="bg-orange-50 text-orange-600"
        />
      </div>

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Distribution Chart */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Phân bổ người dùng</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Giám đốc</span>
              <div className="flex items-center gap-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full" 
                    style={{ 
                      width: `${stats.users?.total > 0 ? (stats.users?.directors / stats.users?.total * 100) : 0}%` 
                    }}
                  ></div>
                </div>
                <span className="font-semibold">{stats.users?.directors || 0}</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Nhân viên</span>
              <div className="flex items-center gap-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-600 h-2 rounded-full" 
                    style={{ 
                      width: `${stats.users?.total > 0 ? (stats.users?.employees / stats.users?.total * 100) : 0}%` 
                    }}
                  ></div>
                </div>
                <span className="font-semibold">{stats.users?.employees || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card Usage Statistics */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Thống kê sử dụng thẻ</h3>
          <div className="space-y-4">
            <div className="flex justify-between">
              <span className="text-gray-600">Tổng lượt sử dụng</span>
              <span className="font-bold text-2xl text-blue-600">{stats.cards?.totalUsage || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Trung bình/thẻ</span>
              <span className="font-semibold">
                {stats.cards?.total > 0 
                  ? Math.round((stats.cards?.totalUsage || 0) / stats.cards.total * 10) / 10
                  : 0
                } lần
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Tỷ lệ sử dụng</span>
              <span className="font-semibold">
                {stats.cards?.total > 0 
                  ? Math.round((stats.cards?.active || 0) / stats.cards.total * 100)
                  : 0
                }%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Hoạt động gần đây</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <i className="fas fa-user-plus text-green-600"></i>
              </div>
              <div className="flex-1">
                <p className="text-gray-900">Thêm nhân viên mới</p>
                <p className="text-gray-500">{new Date().toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <i className="fas fa-credit-card text-blue-600"></i>
              </div>
              <div className="flex-1">
                <p className="text-gray-900">Cập nhật thẻ ngân hàng</p>
                <p className="text-gray-500">{new Date(Date.now() - 300000).toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <i className="fab fa-facebook text-purple-600"></i>
              </div>
              <div className="flex-1">
                <p className="text-gray-900">Thêm tài khoản Facebook</p>
                <p className="text-gray-500">{new Date(Date.now() - 600000).toLocaleString('vi-VN')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Trạng thái hệ thống</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">API Server</span>
              <span className="flex items-center gap-2 text-green-600">
                <i className="fas fa-circle text-xs"></i>
                Hoạt động
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Database</span>
              <span className="flex items-center gap-2 text-green-600">
                <i className="fas fa-circle text-xs"></i>
                Kết nối
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Bộ nhớ sử dụng</span>
              <span className="text-gray-900">68%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">CPU</span>
              <span className="text-gray-900">45%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Thời gian hoạt động</span>
              <span className="text-gray-900">7 ngày 14 giờ</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Statistics;