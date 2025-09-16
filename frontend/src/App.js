import React, { useState, useEffect } from 'react';
import './App.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'handsontable/dist/handsontable.full.min.css';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import Loading from './components/Loading';
import { Toaster } from './components/ui/toaster';
import { useToast } from './hooks/use-toast';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authKey, setAuthKey] = useState(0); // For forcing Dashboard re-render
  const { toast } = useToast();
  
  // Make toast available globally for context menus
  useEffect(() => {
    window.toast = toast;
    return () => {
      delete window.toast;
    };
  }, [toast]);

  useEffect(() => {
    // Initialize app quickly
    const initializeApp = async () => {
      // Show loading for a brief moment
      const minLoadTime = new Promise(resolve => setTimeout(resolve, 500));
      
      // Check authentication
      const token = localStorage.getItem('adminToken');
      
      await minLoadTime;
      
      if (token) {
        setIsAuthenticated(true);
      }
      setIsLoading(false);
    };

    initializeApp();
  }, []);

  const handleLogin = (token) => {
    localStorage.setItem('adminToken', token);
    setIsAuthenticated(true);
    setAuthKey(prev => prev + 1); // Force Dashboard re-render with fresh data
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('currentUser'); // Clear user info as well
    setIsAuthenticated(false);
  };

  // Show loading screen - fullscreen centered
  if (isLoading) {
    return <Loading text="Đang thiết lập giao diện..." fullscreen={true} />;
  }

  return (
    <div className="App">
      {!isAuthenticated ? (
        <LoginPage onLogin={handleLogin} />
      ) : (
        <Dashboard key={authKey} onLogout={handleLogout} />
      )}
      <Toaster />
    </div>
  );
}

export default App;