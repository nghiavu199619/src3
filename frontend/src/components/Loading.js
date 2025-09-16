import React from 'react';
import './Loading.css';

const Loading = ({ 
  text = "Đang thiết lập giao diện...", 
  showBrand = true, 
  size = "normal",
  fullscreen = false 
}) => {
  // If fullscreen, use overlay class
  const containerClass = fullscreen ? 'initial-loading-overlay' : 
                        (size === 'table' ? 'table-loading' : 'loading-container');

  return (
    <div className={containerClass}>
      {showBrand && (
        <div className="loading-brand">
          <i className="fas fa-chart-line"></i>
          <h1>K-Loading</h1>
        </div>
      )}
      
      <div className="loading-spinner"></div>
      
      <div className="loading-text">{text}</div>
      
      {showBrand && (
        <div className="loading-progress">
          <div className="loading-progress-bar"></div>
        </div>
      )}
    </div>
  );
};

export default Loading;