// Auto-generate utility functions for demo data
export const autoGenerate = {
  // Generate random CVV (3-4 digits)
  cvv: () => {
    const isAmex = Math.random() > 0.8; // 20% chance for 4-digit CVV (American Express)
    const length = isAmex ? 4 : 3;
    return Math.floor(Math.random() * Math.pow(10, length)).toString().padStart(length, '0');
  },

  // Generate demo password with various formats
  password: () => {
    const formats = [
      () => `Demo@${Math.floor(Math.random() * 10000)}`,
      () => `Pass${Math.floor(Math.random() * 1000)}#`,
      () => `Fb@${Math.floor(Math.random() * 100000)}`,
      () => `Bank${Math.floor(Math.random() * 9999)}!`,
      () => `Auto${Math.floor(Math.random() * 99999)}$`,
      () => `Gen${Math.floor(Math.random() * 999)}@${Math.floor(Math.random() * 999)}`,
    ];
    return formats[Math.floor(Math.random() * formats.length)]();
  },

  // Generate card number
  cardNumber: () => {
    // Generate fake card number (starting with common prefixes)
    const prefixes = ['4111', '5555', '3782', '6011']; // Visa, MC, Amex, Discover
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    let cardNumber = prefix;
    
    // Add remaining digits (total 16 digits)
    for (let i = 0; i < 12; i++) {
      cardNumber += Math.floor(Math.random() * 10);
    }
    
    return cardNumber;
  },

  // Generate expiry date (future date)
  expiryDate: () => {
    const currentYear = new Date().getFullYear();
    const futureYear = currentYear + Math.floor(Math.random() * 5) + 1; // 1-5 years in future
    const month = Math.floor(Math.random() * 12) + 1;
    return `${month.toString().padStart(2, '0')}/${futureYear.toString().slice(-2)}`;
  },

  // Generate bank account number
  accountNumber: () => {
    const length = Math.floor(Math.random() * 5) + 10; // 10-14 digits
    let number = '';
    for (let i = 0; i < length; i++) {
      number += Math.floor(Math.random() * 10);
    }
    return number;
  },

  // Generate Facebook ID
  facebookId: () => {
    return "100" + Array.from({length: 12}, () => Math.floor(Math.random() * 10)).join('');
  },

  // Generate 2FA code
  twoFACode: () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({length: 16}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  },

  // Generate email
  email: (prefix = 'demo') => {
    const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'hotmail.com', 'example.com'];
    const randomNum = Math.floor(Math.random() * 9999);
    const domain = domains[Math.floor(Math.random() * domains.length)];
    return `${prefix}${randomNum}@${domain}`;
  },

  // Generate reference number
  referenceNumber: () => {
    const prefix = ['TXN', 'REF', 'ID', 'NUM'][Math.floor(Math.random() * 4)];
    const number = Math.floor(Math.random() * 1000000000000); // 12 digits
    return `${prefix}${number.toString().padStart(12, '0')}`;
  },

  // Generate random amount
  amount: (min = 10000, max = 10000000) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
};

// Context menu helper - simplified menu without auto-generation options
export const createAutoGenContextMenu = (baseMenu = {}, autoGenFields = []) => {
  const contextMenu = {
    ...baseMenu,
    items: {
      ...baseMenu.items
      // Removed Auto Generate submenu as requested
    }
  };

  return contextMenu;
};

export default autoGenerate;