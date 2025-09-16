import React from 'react';

const DevelopmentInProgress = ({ title, icon, description }) => {
  return (
    <div style={{
      padding: '2rem',
      background: 'rgba(255, 255, 255, 0.9)',
      borderRadius: '12px',
      boxShadow: '0 3px 16px rgba(25, 118, 210, 0.1)',
      textAlign: 'center',
      margin: '1rem'
    }}>
      {/* Header với icon */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{
          width: '80px',
          height: '80px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem auto',
          boxShadow: '0 8px 32px rgba(102, 126, 234, 0.3)'
        }}>
          <i className={icon} style={{ 
            fontSize: '2rem', 
            color: 'white'
          }}></i>
        </div>
        <h2 style={{ 
          color: '#2D3748', 
          fontSize: '1.8rem', 
          fontWeight: '600',
          marginBottom: '0.5rem'
        }}>
          {title}
        </h2>
      </div>

      {/* Construction Icon Animation */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{
          display: 'inline-block',
          animation: 'bounce 2s infinite',
          fontSize: '4rem',
          color: '#F59E0B'
        }}>
          🚧
        </div>
      </div>

      {/* Main Message */}
      <div style={{
        padding: '1.5rem',
        background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
        borderRadius: '8px',
        border: '2px solid #F59E0B',
        marginBottom: '1.5rem'
      }}>
        <h3 style={{ 
          color: '#92400E', 
          fontSize: '1.3rem', 
          fontWeight: '600',
          marginBottom: '0.5rem'
        }}>
          ⚡ Chức năng đang phát triển
        </h3>
        <p style={{ 
          color: '#78350F', 
          fontSize: '1rem',
          lineHeight: '1.5',
          margin: 0
        }}>
          {description || 'Tính năng này đang được phát triển và sẽ có mặt trong phiên bản tiếp theo'}
        </p>
      </div>

      {/* Features Coming Soon */}
      <div style={{
        background: '#F8FAFC',
        padding: '1.5rem',
        borderRadius: '8px',
        border: '1px solid #E2E8F0'
      }}>
        <h4 style={{ 
          color: '#4A5568', 
          fontSize: '1.1rem', 
          fontWeight: '600',
          marginBottom: '1rem'
        }}>
          🔮 Sắp có trong phiên bản tiếp theo:
        </h4>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '0.8rem',
          fontSize: '0.9rem'
        }}>
          <div style={{ color: '#22C55E', fontWeight: '500' }}>
            ✅ Giao diện người dùng hiện đại
          </div>
          <div style={{ color: '#22C55E', fontWeight: '500' }}>
            ✅ Tích hợp API hoàn chỉnh
          </div>
          <div style={{ color: '#22C55E', fontWeight: '500' }}>
            ✅ Báo cáo và thống kê chi tiết
          </div>
          <div style={{ color: '#22C55E', fontWeight: '500' }}>
            ✅ Tự động hóa quy trình
          </div>
        </div>
      </div>

      {/* Contact Info */}
      <div style={{
        marginTop: '1.5rem',
        padding: '1rem',
        fontSize: '0.9rem',
        color: '#6B7280'
      }}>
        💡 <strong>Có ý tưởng hoặc góp ý?</strong> Liên hệ với đội phát triển để được hỗ trợ tốt nhất!
      </div>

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
    </div>
  );
};

export default DevelopmentInProgress;