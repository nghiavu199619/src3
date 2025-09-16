"""
ACB Banking Service Integration - Updated with Real API
Real ACB API integration for banking operations using actual credentials
"""

import requests
import json
import uuid
import time
import os
from typing import Dict, List, Optional
import logging
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

class ACBService:
    def __init__(self):
        self.client_id = "iuSuHYVufIUuNIREV0FB9EoLn9kHsDbm"
        self.urls = {
            "LOGIN": "https://apiapp.acb.com.vn/mb/v2/auth/tokens",
            "GET_BALANCE": "https://apiapp.acb.com.vn/mb/legacy/ss/cs/bankservice/transfers/list/account-payment", 
            "GET_TRANSACTIONS": "https://apiapp.acb.com.vn/mb/legacy/ss/cs/bankservice/saving/tx-history"
        }
        
        # Proxy configuration từ PHP code - thử không dùng proxy trước
        self.proxy_config = {
            'http': None,  # có thể cần: 'http://sun53694:1whmx@103.162.31.109:3694'
            'https': None, # có thể cần: 'https://sun53694:1whmx@103.162.31.109:3694'
        }
        
        # Token storage file
        self.token_file = '/tmp/acb_token_real.txt'
        
    def save_token(self, token: str):
        """Save token to file for reuse"""
        try:
            with open(self.token_file, 'w') as f:
                f.write(token)
            logger.info("Token saved successfully")
        except Exception as e:
            logger.error(f"Error saving token: {e}")
    
    def load_token(self) -> Optional[str]:
        """Load saved token from file"""
        try:
            if os.path.exists(self.token_file):
                with open(self.token_file, 'r') as f:
                    token = f.read().strip()
                    if token:
                        logger.info("Token loaded from file")
                        return token
        except Exception as e:
            logger.error(f"Error loading token: {e}")
        return None
    
    def login(self, username: str, password: str) -> Dict:
        """Login to ACB and get access token"""
        try:
            headers = {
                'Content-Type': 'application/json; charset=utf-8',
                'Host': 'apiapp.acb.com.vn',
                'accept': 'application/json',
                'User-Agent': 'ACB-MBA/5 CFNetwork/1333.0.4 Darwin/21.5.0',
                'Accept-Language': 'vi'
            }
            
            data = {
                "clientId": self.client_id,
                "username": username,
                "password": password
            }
            
            logger.info(f"Attempting ACB login for user: {username}")
            
            # Try without proxy first
            response = requests.post(
                self.urls["LOGIN"], 
                headers=headers,
                json=data,
                timeout=30,
                proxies=self.proxy_config
            )
            
            logger.info(f"ACB login response status: {response.status_code}")
            logger.info(f"ACB login response: {response.text[:200]}...")
            
            if response.status_code == 200:
                result = response.json()
                
                if "errorCode" in result:
                    return {
                        "error": True, 
                        "message": f"ACB login failed: {result.get('message', 'Invalid credentials')}", 
                        "details": result
                    }
                elif "accessToken" in result:
                    # Save token for reuse
                    self.save_token(result["accessToken"])
                    return {
                        "error": False, 
                        "token": result["accessToken"], 
                        "data": result
                    }
                else:
                    return {
                        "error": True, 
                        "message": "Unexpected response format from ACB", 
                        "details": result
                    }
            else:
                return {
                    "error": True, 
                    "message": f"HTTP {response.status_code} from ACB API", 
                    "details": response.text
                }
                
        except requests.exceptions.Timeout:
            return {"error": True, "message": "Request timeout to ACB API"}
        except requests.exceptions.RequestException as e:
            logger.error(f"ACB login request error: {e}")
            return {"error": True, "message": f"Request failed: {str(e)}"}
        except Exception as e:
            logger.error(f"ACB login unexpected error: {e}")
            return {"error": True, "message": f"Unexpected error: {str(e)}"}
    
    def get_transactions(self, account_number: str, max_rows: int = 20, token: str = None) -> Dict:
        """Get transaction history from ACB"""
        try:
            if not token:
                return {"error": True, "message": "Token required for ACB API"}
            
            headers = {
                'Content-Type': 'application/json;',
                'Host': 'apiapp.acb.com.vn',
                'Authorization': f'bearer {token}',
                'User-Agent': 'ACB-MBA/5 CFNetwork/1333.0.4 Darwin/21.5.0',
                'Accept-Language': 'vi',
                'x-app-version': '3.7.0'
            }
            
            url = f"{self.urls['GET_TRANSACTIONS']}?maxRows={max_rows}&account={account_number}"
            
            logger.info(f"Getting ACB transactions for account: {account_number}")
            logger.info(f"Request URL: {url}")
            
            response = requests.get(
                url, 
                headers=headers, 
                timeout=30,
                proxies=self.proxy_config
            )
            
            logger.info(f"ACB transaction response status: {response.status_code}")
            logger.info(f"ACB transaction response: {response.text[:300]}...")
            
            if response.status_code == 200:
                result = response.json()
                
                if result.get('messageStatus') == 'success':
                    # Transform data to match our database format
                    transactions = result.get('data', [])
                    transformed_transactions = []
                    
                    # Sort transactions by activeDatetime in descending order (newest first)
                    transactions.sort(key=lambda x: x.get('activeDatetime', 0), reverse=True)
                    
                    for trans in transactions:
                        # Parse date correctly from ACB transaction data
                        transaction_date = self._parse_acb_date(trans)
                        
                        # Determine transaction type based on ACB 'type' field
                        acb_type = trans.get('type', '')
                        amount = float(trans.get('amount', 0))
                        
                        # ACB logic: 'IN' = money coming in (+), 'OUT' = money going out (-)
                        if acb_type == 'IN':
                            transaction_type = "credit"
                            display_amount = amount  # positive
                        else:  # 'OUT' or other
                            transaction_type = "debit" 
                            display_amount = -amount  # negative for display
                        
                        # Get balance - ACB doesn't provide running balance, so we use 0
                        balance = 0.0  # ACB doesn't provide balance per transaction
                        
                        # Get receiver/sender info based on transaction type
                        receiver_name = trans.get('receiverName', '')
                        account_owner = trans.get('accountOwner', '')
                        bank_name = trans.get('bankName', '')
                        description = trans.get('description', '')
                        
                        # Determine the person's name to display - IMPROVED LOGIC FOR REAL ACB DATA
                        person_name = ""
                        if acb_type == 'IN':  # Thu nhập - tiền vào
                            # For credit transactions, prioritize accountOwner first
                            if account_owner and account_owner.strip():
                                person_name = account_owner.strip()
                            else:
                                # Try to extract name from description
                                person_name = self._extract_sender_name_from_description(description)
                                if not person_name and receiver_name:
                                    person_name = receiver_name
                            person_name = person_name or 'Không xác định'
                        else:  # OUT - Chi tiêu - tiền ra  
                            # For debit transactions, use receiverName (người nhận tiền)
                            if receiver_name and receiver_name.strip():
                                person_name = receiver_name.strip()
                            else:
                                person_name = 'Không xác định'
                        
                        transformed_trans = {
                            "id": str(uuid.uuid4()),
                            "bank_account_id": "acb_real_account",
                            "transaction_date": transaction_date,
                            "description": trans.get('description', ''),
                            "amount": display_amount,  # + for IN, - for OUT
                            "balance": 0,  # Không sử dụng balance nữa
                            "transaction_type": transaction_type,
                            "reference_number": str(trans.get('transactionNumber', '')),
                            "created_at": datetime.utcnow(),
                            # Additional ACB-specific fields
                            "channel": "ACB Mobile Banking",
                            "transaction_code": trans.get('transactionNumber', ''),
                            "beneficiary": receiver_name if acb_type == 'OUT' else account_owner,
                            "person_name": person_name,  # Tên người gửi/nhận
                            "bank_name": bank_name,
                            "currency": trans.get('currency', 'VND'),
                            "is_online": trans.get('isOnline', False),
                            "acb_type": acb_type,  # 'IN' or 'OUT'
                            "raw_data": trans  # Keep original data for debugging
                        }
                        transformed_transactions.append(transformed_trans)
                    
                    logger.info(f"Successfully parsed {len(transformed_transactions)} ACB transactions")
                    
                    return {
                        "error": False, 
                        "data": transformed_transactions,
                        "raw_response": result,
                        "total_records": len(transformed_transactions),
                        "account_number": account_number
                    }
                else:
                    return {
                        "error": True, 
                        "message": f"ACB API returned error: {result.get('messageStatus', 'Unknown error')}", 
                        "details": result
                    }
            else:
                return {
                    "error": True, 
                    "message": f"HTTP {response.status_code} from ACB transaction API", 
                    "details": response.text
                }
                
        except Exception as e:
            logger.error(f"Get ACB transactions error: {e}")
            return {"error": True, "message": f"Error getting ACB transactions: {str(e)}"}
    
    def _extract_sender_name_from_description(self, description: str) -> str:
        """Extract sender name from ACB transaction description"""
        try:
            import re
            if not description:
                return ''
            
            # Common patterns in ACB descriptions for credit transactions
            patterns = [
                # Pattern: "CT tu 1059325794 NGUYEN VIET DOAN toi 16798381"
                r'CT tu \d+ ([A-Z\s]+) toi \d+',
                # Pattern: "NGUYEN VIET DOAN chuyen tien"  
                r'^([A-Z\s]+) chuyen tien',
                # Pattern: "Trieu Van Quang chuyen tien tu"
                r'^([A-Za-z\s]+) chuyen tien tu',
                # Pattern: "MBVCB...NGUYEN VIET DOAN toi"
                r'MBVCB\.[^.]+\.[^.]+\.[^.]+\.CT tu \d+ ([A-Z\s]+) toi',
                # Pattern: Any name before "chuyen" or "transfer"
                r'^([A-Za-z\s]+)\s+(?:chuyen|transfer)',
                # Extract name between CT tu and toi
                r'CT tu [^\s]+ ([A-Z\s]+) toi'
            ]
            
            for pattern in patterns:
                match = re.search(pattern, description, re.IGNORECASE)
                if match:
                    name = match.group(1).strip()
                    # Clean up the name (remove extra spaces, convert to title case)
                    name = ' '.join(name.split())
                    if len(name) > 2:  # Valid name should be longer than 2 chars
                        return name.title()
            
            # If no pattern matches, return empty
            return ''
            
        except Exception as e:
            logger.error(f"Error extracting sender name from description: {e}")
            return ''
    
    def _parse_acb_date(self, trans_data: dict) -> datetime:
        """Parse ACB date from transaction data - Use activeDatetime"""
        try:
            # Primary method: Use activeDatetime (timestamp in milliseconds)
            active_datetime = trans_data.get('activeDatetime')
            if active_datetime:
                # Convert from milliseconds to seconds
                timestamp_seconds = active_datetime / 1000
                parsed_date = datetime.fromtimestamp(timestamp_seconds)
                logger.debug(f"Parsed ACB timestamp {active_datetime} to {parsed_date}")
                return parsed_date
            
            # Fallback: try posting date
            posting_date = trans_data.get('postingDate')
            if posting_date:
                timestamp_seconds = posting_date / 1000
                parsed_date = datetime.fromtimestamp(timestamp_seconds)
                logger.debug(f"Parsed ACB posting date {posting_date} to {parsed_date}")
                return parsed_date
                        
            # If no valid date found, return current time
            logger.warning(f"No valid timestamp in ACB transaction data: {trans_data}")
            return datetime.utcnow()
            
        except Exception as e:
            logger.error(f"Error parsing ACB date: {e}")
            # Return current time as fallback
            return datetime.utcnow()
    
    def login_and_get_transactions(self, username: str, password: str, account_number: str, max_rows: int = 20) -> Dict:
        """Complete flow: login and get transactions from ACB"""
        try:
            # Try to use existing token first
            token = self.load_token()
            
            if token:
                logger.info("Trying with existing token...")
                # Try with existing token
                result = self.get_transactions(account_number, max_rows, token)
                if not result.get("error"):
                    logger.info("Successfully used existing token")
                    return result
                else:
                    logger.info("Existing token failed, will re-login")
                
            # If no token or token expired, login again
            logger.info("Performing fresh login...")
            login_result = self.login(username, password)
            
            if login_result.get("error"):
                return login_result
            
            token = login_result.get("token")
            if not token:
                return {"error": True, "message": "No token received from ACB login"}
            
            # Get transactions with new token
            logger.info("Getting transactions with fresh token...")
            return self.get_transactions(account_number, max_rows, token)
            
        except Exception as e:
            logger.error(f"ACB complete flow error: {e}")
            return {"error": True, "message": f"Error in ACB flow: {str(e)}"}

# Global ACB service instance
acb_service = ACBService()