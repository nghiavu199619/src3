import React, { useState } from 'react';

const AIChatAssistant = ({ readOnly = false }) => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'system',
      content: 'Xin chào! Tôi là AI Chat Assistant của hệ thống KAG Financial. Tôi có thể giúp bạn:',
      timestamp: new Date()
    },
    {
      id: 2,
      type: 'system',
      content: 'Trả lời câu hỏi về hệ thống\nHướng dẫn sử dụng các tính năng\nHỗ trợ kỹ thuật\nPhân tích dữ liệu tài chính\nTư vấn quy trình nghiệp vụ',
      timestamp: new Date()
    }
  ]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    // Add user message
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: newMessage,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsTyping(true);

    // Simulate AI response (placeholder for future implementation)
    setTimeout(() => {
      const aiResponse = {
        id: Date.now() + 1,
        type: 'assistant',
        content: 'Cảm ơn bạn đã liên hệ! Hiện tại tính năng AI Chat Assistant đang được phát triển. Vui lòng chờ các phiên bản cập nhật tiếp theo để trải nghiệm đầy đủ tính năng này.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('vi-VN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div style={{ 
      padding: '1.5rem',
      background: 'rgba(255, 255, 255, 0.9)',
      borderRadius: '12px',
      boxShadow: '0 3px 16px rgba(25, 118, 210, 0.1)',
      height: 'calc(100vh - 120px)',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{
        marginBottom: '1rem',
        borderBottom: '2px solid #e3f2fd',
        paddingBottom: '1rem'
      }}>
        <h2 style={{ 
          margin: 0, 
          color: '#1976d2',
          fontSize: '1.5rem',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <i className="fas fa-robot"></i>
          AI Chat Assistant
        </h2>
        <p style={{ 
          margin: '0.5rem 0 0 0', 
          color: '#666', 
          fontSize: '0.9rem' 
        }}>
          Trợ lý AI thông minh cho hệ thống KAG Financial
        </p>
      </div>

      {/* Chat Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '1rem',
        border: '1px solid #e9ecef'
      }}>
        {messages.map((message) => (
          <div
            key={message.id}
            style={{
              marginBottom: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: message.type === 'user' ? 'flex-end' : 'flex-start'
            }}
          >
            <div
              style={{
                maxWidth: '70%',
                padding: '0.75rem 1rem',
                borderRadius: message.type === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                backgroundColor: 
                  message.type === 'user' ? '#1976d2' : 
                  message.type === 'system' ? '#4caf50' : '#e3f2fd',
                color: 
                  message.type === 'user' ? 'white' : 
                  message.type === 'system' ? 'white' : '#1976d2',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                whiteSpace: 'pre-line'
              }}
            >
              {message.content}
            </div>
            <small style={{ 
              color: '#888', 
              marginTop: '0.25rem', 
              fontSize: '0.75rem' 
            }}>
              {formatTime(message.timestamp)}
            </small>
          </div>
        ))}
        
        {isTyping && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#666',
            fontStyle: 'italic'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              border: '2px solid #1976d2',
              borderTop: '2px solid transparent',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            AI đang soạn tin nhắn...
          </div>
        )}
      </div>

      {/* Input Area */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        padding: '1rem',
        backgroundColor: 'white',
        borderRadius: '8px',
        border: '1px solid #e3f2fd',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        <textarea
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Nhập tin nhắn của bạn... (Nhấn Enter để gửi)"
          disabled={readOnly}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            resize: 'none',
            minHeight: '40px',
            maxHeight: '120px',
            fontFamily: 'inherit',
            fontSize: '0.9rem',
            padding: '0.5rem',
            backgroundColor: readOnly ? '#f5f5f5' : 'transparent'
          }}
          rows={1}
        />
        <button
          onClick={handleSendMessage}
          disabled={readOnly || !newMessage.trim() || isTyping}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: readOnly || !newMessage.trim() ? '#ccc' : '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: readOnly || !newMessage.trim() ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
            minWidth: '80px'
          }}
        >
          <i className="fas fa-paper-plane"></i>
        </button>
      </div>

      {/* Coming Soon Notice */}
      <div style={{
        marginTop: '1rem',
        padding: '0.75rem',
        backgroundColor: '#fff3cd',
        border: '1px solid #ffeaa7',
        borderRadius: '6px',
        fontSize: '0.85rem',
        color: '#856404',
        textAlign: 'center'
      }}>
        <i className="fas fa-info-circle"></i>
        <strong> Tính năng đang phát triển:</strong> AI Chat Assistant hiện đang trong giai đoạn phát triển. 
        Các tính năng AI thông minh sẽ được bổ sung trong các phiên bản tiếp theo.
      </div>

      {/* CSS Animation */}
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default AIChatAssistant;