import React from 'react';

/**
 * Creates a masked field renderer that shows *** by default with lock icon for 2FA
 * @param {string} fieldType - Type of field (CVV, Password, etc.)
 * @param {function} onSecureFieldClick - Callback when lock icon is clicked
 * @param {object} options - Options for masking
 * @returns {function} Renderer function for Handsontable
 */
export const createMaskedFieldRenderer = (fieldType = 'Password', onSecureFieldClick = null, options = {}) => {
  const {
    maskChar = '•',
    minMaskLength = 3,
    maxMaskLength = 8,
    showMaskOnEmpty = true
  } = options;

  return (instance, td, row, col, prop, value, cellProperties) => {
    // Get actual value
    const actualValue = value || '';
    
    // Create mask based on actual value length or default
    let maskLength = actualValue.length || minMaskLength;
    if (maskLength < minMaskLength) maskLength = minMaskLength;
    if (maskLength > maxMaskLength) maskLength = maxMaskLength;
    
    const mask = maskChar.repeat(maskLength);
    
    // Default styling
    td.style.cursor = 'default';
    td.style.textAlign = 'center';
    td.style.fontFamily = 'monospace';
    td.style.fontSize = '14px';
    td.style.padding = '8px';
    td.style.position = 'relative';
    
    if (cellProperties.readOnly) {
      // Read-only mode - just show mask
      td.style.backgroundColor = '#f8f9fa';
      td.style.color = '#666';
      td.title = `${fieldType} (Chỉ xem)`;
      td.innerHTML = `<span style="font-weight: bold; color: #666;">${mask}</span>`;
    } else {
      // Editable mode with both edit capability and lock icon for 2FA
      td.style.backgroundColor = '#fff';
      td.style.color = '#333';
      td.style.border = '1px solid #ddd';
      td.style.cursor = 'text'; // Show that it's editable
      
      if (onSecureFieldClick) {
        // Show mask with lock icon for 2FA modal
        td.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; position: relative;">
            <span style="font-weight: bold; color: #666; flex: 1; text-align: center;">${mask}</span>
            <i class="fas fa-lock secure-field-icon" 
               style="font-size: 11px; color: #dc3545; cursor: pointer; opacity: 0.8; transition: all 0.2s; position: absolute; right: 2px; top: 50%; transform: translateY(-50%);" 
               title="Click để xem/chỉnh sửa ${fieldType} (cần xác thực 2FA)"></i>
          </div>
        `;
        
        // Add click handler for lock icon
        const lockIcon = td.querySelector('.secure-field-icon');
        if (lockIcon) {
          lockIcon.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // Get row data for 2FA modal
            const rowData = instance.getSourceDataAtRow(row);
            const fieldData = {
              fieldId: `${fieldType.toLowerCase()}_${row}_${col}`,
              fieldType: fieldType,
              fieldValue: actualValue,
              row: row,
              col: col,
              prop: prop,
              rowData: rowData
            };
            
            if (onSecureFieldClick) {
              onSecureFieldClick(fieldData);
            }
          });
          
          // Add hover effects
          lockIcon.addEventListener('mouseenter', () => {
            lockIcon.style.opacity = '1';
            lockIcon.style.transform = 'translateY(-50%) scale(1.1)';
            lockIcon.style.color = '#dc3545';
          });
          
          lockIcon.addEventListener('mouseleave', () => {
            lockIcon.style.opacity = '0.8';
            lockIcon.style.transform = 'translateY(-50%) scale(1)';
            lockIcon.style.color = '#dc3545';
          });
        }
        
        td.title = `${fieldType}: Double-click để edit trực tiếp, hoặc click ổ khóa để xem qua 2FA`;
      } else {
        // Fallback - just show mask without icon but still editable
        td.innerHTML = `<span style="font-weight: bold; color: #666;">${mask}</span>`;
        td.title = `${fieldType}: Double-click để chỉnh sửa`;
      }
      
      // Add hover effect for the entire cell
      td.addEventListener('mouseenter', () => {
        if (!td.classList.contains('editing')) {
          td.style.backgroundColor = '#f8f9fa';
          td.style.borderColor = '#007bff';
        }
      });
      
      td.addEventListener('mouseleave', () => {
        if (!td.classList.contains('editing')) {
          td.style.backgroundColor = '#fff';
          td.style.borderColor = '#ddd';
        }
      });
    }
    
    return td;
  };
};

export default createMaskedFieldRenderer;