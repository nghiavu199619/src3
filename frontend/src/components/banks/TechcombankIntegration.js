import React from 'react';
import { useToast } from '../../hooks/use-toast';

const TechcombankIntegration = ({ account, onTransactionsFetch }) => {
  const { toast } = useToast();

  const handleViewTransactions = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Show error notification
    toast({
      title: "Lỗi kết nối",
      description: "Api/Captcha lỗi không thể hoạt động",
      variant: "destructive",
    });
  };

  return (
    <button
      onClick={handleViewTransactions}
      className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-lg transition-colors"
      title="Xem lịch sử giao dịch"
      type="button"
    >
      <i className="fas fa-eye"></i>
    </button>
  );
};

export default TechcombankIntegration;