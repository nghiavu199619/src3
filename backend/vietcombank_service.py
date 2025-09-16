"""
Vietcombank Banking Service Integration - Converted from PHP to Python
Real Vietcombank API integration for banking operations using actual credentials
"""

import requests
import json
import uuid
import hashlib
import os
import random
import string
import base64
from typing import Dict, List, Optional
import logging
from datetime import datetime, timedelta
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.backends import default_backend
try:
    from Cryptodome.Cipher import AES
except ImportError:
    try:
        from Crypto.Cipher import AES
    except ImportError:
        from cryptography.fernet import Fernet
        AES = None  # Fallback when no AES available
import secrets

logger = logging.getLogger(__name__)

class VietcombankService:
    def __init__(self):
        # API URLs từ PHP code
        self.urls = {
            "getCaptcha": "https://digiapp.vietcombank.com.vn/utility-service/v1/captcha/",
            "login": "https://digiapp.vietcombank.com.vn/authen-service/v1/login",
            "authen-service": "https://digiapp.vietcombank.com.vn/authen-service/v1/api-",
            "getHistories": "https://digiapp.vietcombank.com.vn/bank-service/v1/transaction-history",
            "getAccountDetail": "https://digiapp.vietcombank.com.vn/bank-service/v1/get-account-detail",
            "getlistAccount": "https://digiapp.vietcombank.com.vn/bank-service/v1/get-list-account-via-cif",
        }
        
        # RSA Keys từ PHP code
        self.default_public_key = """-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAikqQrIzZJkUvHisjfu5ZCN+TLy//43CIc5hJE709TIK3HbcC9vuc2+PPEtI6peSUGqOnFoYOwl3i8rRdSaK17G2RZN01MIqRIJ/6ac9H4L11dtfQtR7KHqF7KD0fj6vU4kb5+0cwR3RumBvDeMlBOaYEpKwuEY9EGqy9bcb5EhNGbxxNfbUaogutVwG5C1eKYItzaYd6tao3gq7swNH7p6UdltrCpxSwFEvc7douE2sKrPDp807ZG2dFslKxxmR4WHDHWfH0OpzrB5KKWQNyzXxTBXelqrWZECLRypNq7P+1CyfgTSdQ35fdO7M1MniSBT1V33LdhXo73/9qD5e5VQIDAQAB
-----END PUBLIC KEY-----"""

        self.client_public_key = "MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCg+aN5HEhfrHXCI/pLcv2Mg01gNzuAlqNhL8ojO8KwzrnEIEuqmrobjMFFPkrMXUnmY5cWsm0jxaflAtoqTf9dy1+LL5ddqNOvaPsNhSEMmIUsrppvh1ZbUZGGW6OUNeXBEDXhEF8tAjl3KuBiQFLEECUmCDiusnFoZ2w/1iOZJwIDAQAB"
        
        self.client_private_key = """-----BEGIN RSA PRIVATE KEY-----
MIICXQIBAAKBgQCg+aN5HEhfrHXCI/pLcv2Mg01gNzuAlqNhL8ojO8KwzrnEIEuq
mrobjMFFPkrMXUnmY5cWsm0jxaflAtoqTf9dy1+LL5ddqNOvaPsNhSEMmIUsrppv
h1ZbUZGGW6OUNeXBEDXhEF8tAjl3KuBiQFLEECUmCDiusnFoZ2w/1iOZJwIDAQAB
AoGAEGDV7SCfjHxzjskyUjLk8UL6wGteNnsdLGo8WtFdwbeG1xmiGT2c6eisUWtB
GQH03ugLG1gUGqulpXtgzyUYcj0spHPiUiPDAPY24DleR7lGZHMfsnu20dyu6Llp
Xup07OZdlqDGUm9u2uC0/I8RET0XWCbtOSr4VgdHFpMN+MECQQDbN5JOAIr+px7w
uhBqOnWJbnL+VZjcq39XQ6zJQK01MWkbz0f9IKfMepMiYrldaOwYwVxoeb67uz/4
fau4aCR5AkEAu/xLydU/dyUqTKV7owVDEtjFTTYIwLs7DmRe247207b6nJ3/kZhj
gsm0mNnoAFYZJoNgCONUY/7CBHcvI4wCnwJBAIADmLViTcjd0QykqzdNghvKWu65
D7Y1k/xiscEour0oaIfr6M8hxbt8DPX0jujEf7MJH6yHA+HfPEEhKila74kCQE/9
oIZG3pWlU+V/eSe6QntPkE01k+3m/c82+II2yGL4dpWUSb67eISbreRovOb/u/3+
YywFB9DxA8AAsydOGYMCQQDYDDLAlytyG7EefQtDPRlGbFOOJrNRyQG+2KMEl/ti
Yr4ZPChxNrik1CFLxfkesoReXN8kU/8918D0GLNeVt/C
-----END RSA PRIVATE KEY-----"""
        
        # Session data
        self.username = None
        self.password = None
        self.account_number = None
        self.session_id = None
        self.mobile_id = None
        self.client_id = None
        self.cif = None
        self.browser_token = ""
        self.browser_id = ""
        self.tran_id = ""
        self.captcha_token = None
        self.captcha_value = None
        
        # Device info
        self.DT = "Windows"
        self.OV = "10"
        self.PM = "Chrome 111.0.0.0"
        self.lang = "vi"
        self._timeout = 60
        
        # Token storage file location
        self.token_file = '/tmp/vcb_token_real.txt'
        
    def _generate_random_string(self, length: int) -> str:
        """Generate random string"""
        return ''.join(random.choices(string.ascii_letters + string.digits, k=length))
    
    def _get_E(self) -> str:
        """Generate device identifier"""
        random_string = hashlib.md5(str(random.random()).encode()).hexdigest()
        parts = [random_string[i:i+4] for i in range(0, len(random_string), 4)]
        imei = f"{parts[0]}{parts[1]}-{parts[2]}-{parts[3]}-{parts[4]}-{parts[5]}{parts[6]}{parts[7]}"
        return imei.upper()
    
    def save_token(self, session_data: dict):
        """Save session data to file for reuse"""
        try:
            with open(self.token_file, 'w') as f:
                json.dump(session_data, f)
            logger.info("Session data saved successfully")
        except Exception as e:
            logger.error(f"Error saving session data: {e}")
    
    def load_token(self) -> Optional[dict]:
        """Load saved session data from file"""
        try:
            if os.path.exists(self.token_file):
                with open(self.token_file, 'r') as f:
                    session_data = json.load(f)
                    logger.info("Session data loaded from file")
                    return session_data
        except Exception as e:
            logger.error(f"Error loading session data: {e}")
        return None
    
    def _get_headers(self, username: str) -> dict:
        """Generate request headers"""
        key = f"{username}6q93-@u9"
        xlim = hashlib.sha256(key.encode()).hexdigest()
        
        return {
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip, deflate, br',
            'Accept-Language': 'vi',
            'Connection': 'keep-alive',
            'Content-Type': 'application/json',
            'Host': 'digiapp.vietcombank.com.vn',
            'Origin': 'https://vcbdigibank.vietcombank.com.vn',
            'Referer': 'https://vcbdigibank.vietcombank.com.vn/',
            'sec-ch-ua-mobile': '?0',
            'Sec-Fetch-Dest': 'empty',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Site': 'same-site',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36',
            'X-Channel': 'Web',
            'X-Lim-ID': xlim
        }
    
    def _encrypt_data(self, data: dict) -> dict:
        """Encrypt data using RSA + AES encryption"""
        try:
            data["clientPubKey"] = self.client_public_key
            
            # Generate random key and IV
            key = secrets.token_bytes(32)  # 256-bit key
            iv = secrets.token_bytes(16)   # 128-bit IV
            
            # Load RSA public key
            public_key = serialization.load_pem_public_key(
                self.default_public_key.encode(),
                backend=default_backend()
            )
            
            # Encrypt AES key with RSA
            encrypted_key = public_key.encrypt(
                base64.b64encode(key),
                padding.PKCS1v15()
            )
            
            # Encrypt data with AES
            cipher = AES.new(key, AES.MODE_CTR, nonce=iv[:8])
            encrypted_data = cipher.encrypt(json.dumps(data).encode())
            
            # Combine IV + encrypted data and encode
            body = base64.b64encode(iv + encrypted_data).decode()
            header = base64.b64encode(encrypted_key).decode()
            
            return {
                'd': body,
                'k': header
            }
            
        except Exception as e:
            logger.error(f"Encryption error: {e}")
            raise
    
    def _decrypt_data(self, cipher_data: dict) -> dict:
        """Decrypt response data"""
        try:
            header = cipher_data.get('k', '')
            body = base64.b64decode(cipher_data.get('d', ''))
            
            # Load RSA private key
            private_key = serialization.load_pem_private_key(
                self.client_private_key.encode(),
                password=None,
                backend=default_backend()
            )
            
            # Decrypt AES key
            decrypted_key_b64 = private_key.decrypt(
                base64.b64decode(header),
                padding.PKCS1v15()
            )
            key = base64.b64decode(decrypted_key_b64)
            
            # Extract IV and ciphertext
            iv = body[:16]
            ciphertext = body[16:]
            
            # Decrypt data with AES
            cipher = AES.new(key, AES.MODE_CTR, nonce=iv[:8])
            decrypted_data = cipher.decrypt(ciphertext)
            
            return json.loads(decrypted_data.decode())
            
        except Exception as e:
            logger.error(f"Decryption error: {e}")
            return {"error": f"Decryption failed: {str(e)}"}
    
    def _make_request(self, url: str, data: dict, username: str) -> dict:
        """Make encrypted API request"""
        try:
            headers = self._get_headers(username)
            encrypted_data = self._encrypt_data(data)
            
            response = requests.post(
                url,
                json=encrypted_data,
                headers=headers,
                timeout=self._timeout
            )
            
            if response.status_code == 200:
                response_data = response.json()
                return self._decrypt_data(response_data)
            else:
                return {
                    "error": True,
                    "message": f"HTTP {response.status_code}",
                    "details": response.text
                }
                
        except Exception as e:
            logger.error(f"Request error: {e}")
            return {"error": True, "message": f"Request failed: {str(e)}"}
    
    def get_captcha(self) -> str:
        """Get captcha image"""
        try:
            self.captcha_token = self._generate_random_string(30)
            url = f"{self.urls['getCaptcha']}{self.captcha_token}"
            
            response = requests.get(url, timeout=self._timeout)
            if response.status_code == 200:
                return base64.b64encode(response.content).decode()
            else:
                return None
                
        except Exception as e:
            logger.error(f"Get captcha error: {e}")
            return None
    
    def solve_captcha(self) -> dict:
        """Solve captcha using external service"""
        try:
            captcha_image = self.get_captcha()
            if not captcha_image:
                return {"status": False, "msg": "Failed to get captcha"}
            
            # Call captcha solving service
            payload = {"base64": captcha_image}
            response = requests.post(
                'http://103.153.64.187:8888/api/captcha/vcb',
                json=payload,
                headers={'Content-Type': 'application/json'},
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get('status') == 'success':
                    self.captcha_value = result.get('captcha')
                    return {
                        "status": True,
                        "key": self.captcha_token,
                        "captcha": self.captcha_value
                    }
                else:
                    return {"status": False, "msg": "Captcha solving failed"}
            else:
                return {"status": False, "msg": "Captcha service error"}
                
        except Exception as e:
            logger.error(f"Solve captcha error: {e}")
            return {"status": False, "msg": f"Captcha error: {str(e)}"}
    
    def login(self, username: str, password: str) -> dict:
        """Login to Vietcombank"""
        try:
            self.username = username
            self.password = password
            self.browser_id = hashlib.md5(username.encode()).hexdigest()
            
            # Solve captcha first
            captcha_result = self.solve_captcha()
            if not captcha_result.get("status"):
                return {
                    "error": True,
                    "message": "Captcha solving failed",
                    "details": captcha_result
                }
            
            # Prepare login data
            login_data = {
                "DT": self.DT,
                "OV": self.OV,
                "PM": self.PM,
                "E": self._get_E(),
                "browserId": self.browser_id,
                "captchaToken": self.captcha_token,
                "captchaValue": self.captcha_value,
                "checkAcctPkg": "1",
                "lang": self.lang,
                "mid": 6,
                "password": password,
                "user": username
            }
            
            logger.info(f"Attempting Vietcombank login for user: {username}")
            
            result = self._make_request(self.urls['login'], login_data, username)
            
            if result.get('code') == 0:  # Success code
                self.session_id = result.get('sessionId')
                self.mobile_id = result.get('userInfo', {}).get('mobileId')
                self.client_id = result.get('userInfo', {}).get('clientId')
                self.cif = result.get('userInfo', {}).get('cif')
                
                # Save session data
                session_data = {
                    'username': username,
                    'sessionId': self.session_id,
                    'mobileId': self.mobile_id,
                    'clientId': self.client_id,
                    'cif': self.cif,
                    'browserId': self.browser_id
                }
                self.save_token(session_data)
                
                return {
                    "error": False,
                    "message": "Login successful",
                    "session": session_data,
                    "data": result
                }
            elif result.get('code') == 20231:  # Need OTP
                self.browser_token = result.get('browserToken')
                return {
                    "error": True,
                    "message": "OTP required - not implemented yet",
                    "code": 20231,
                    "browserToken": self.browser_token
                }
            else:
                return {
                    "error": True,
                    "message": result.get('des', 'Login failed'),
                    "details": result
                }
                
        except Exception as e:
            logger.error(f"Login error: {e}")
            return {"error": True, "message": f"Login error: {str(e)}"}
    
    def get_transaction_history(self, account_number: str, date: str, username: str, 
                              session_data: dict, page: int = 0) -> dict:
        """Get transaction history for a specific date"""
        try:
            # Use session data
            self.session_id = session_data.get('sessionId')
            self.mobile_id = session_data.get('mobileId')
            self.client_id = session_data.get('clientId')
            self.cif = session_data.get('cif')
            self.browser_id = session_data.get('browserId')
            
            # Prepare request data
            history_data = {
                "DT": self.DT,
                "OV": self.OV,
                "PM": self.PM,
                "E": self._get_E(),
                "browserId": self.browser_id,
                "accountNo": account_number,
                "accountType": "D",
                "fromDate": date,
                "toDate": date,
                "lang": self.lang,
                "pageIndex": page,
                "lengthInPage": 20,
                "stmtDate": "",
                "stmtType": "",
                "mid": 14,
                "cif": self.cif,
                "user": username,
                "mobileId": self.mobile_id,
                "clientId": self.client_id,
                "sessionId": self.session_id
            }
            
            logger.info(f"Getting Vietcombank transaction history for account: {account_number}, date: {date}")
            
            result = self._make_request(self.urls['getHistories'], history_data, username)
            
            if result.get('code') == 0:  # Success
                transactions = result.get('transactions', [])
                transformed_transactions = []
                
                for trans in transactions:
                    # Transform to match our database format
                    amount = float(trans.get('creditAmount', 0) or trans.get('debitAmount', 0) or 0)
                    transaction_type = "credit" if trans.get('creditAmount') else "debit"
                    
                    # Parse transaction date
                    trans_date_str = trans.get('transactionDate', '')
                    try:
                        trans_date = datetime.strptime(trans_date_str, '%d/%m/%Y')
                    except:
                        trans_date = datetime.now()
                    
                    transformed_trans = {
                        "id": str(uuid.uuid4()),
                        "bank_account_id": "vcb_real_account",
                        "transaction_date": trans_date,
                        "description": trans.get('description', ''),
                        "amount": amount if transaction_type == "credit" else -amount,
                        "balance": float(trans.get('availableBalance', 0)),
                        "transaction_type": transaction_type,
                        "reference_number": trans.get('referenceNumber', ''),
                        "created_at": datetime.utcnow(),
                        # Additional VCB-specific fields
                        "channel": "Vietcombank Digital Banking",
                        "person_name": trans.get('description', '').split(' ')[0] if trans.get('description') else 'Không xác định',
                        "bank_name": "Vietcombank",
                        "currency": "VND",
                        "vcb_type": transaction_type.upper(),
                        "raw_data": trans
                    }
                    transformed_transactions.append(transformed_trans)
                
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
                    "message": result.get('des', 'Failed to get transaction history'),
                    "details": result
                }
                
        except Exception as e:
            logger.error(f"Get transaction history error: {e}")
            return {"error": True, "message": f"Transaction history error: {str(e)}"}
    
    def login_and_get_transactions(self, username: str, password: str, account_number: str, 
                                 date: str, max_rows: int = 20) -> dict:
        """Complete flow: login and get transactions"""
        try:
            # Try to use existing session first
            session_data = self.load_token()
            
            if session_data and session_data.get('username') == username:
                logger.info("Trying with existing session...")
                # Try with existing session
                result = self.get_transaction_history(account_number, date, username, session_data)
                if not result.get("error"):
                    logger.info("Successfully used existing session")
                    return result
                else:
                    logger.info("Existing session failed, will re-login")
            
            # If no session or session expired, login again
            logger.info("Performing fresh login...")
            login_result = self.login(username, password)
            
            if login_result.get("error"):
                return login_result
            
            session_data = login_result.get("session")
            if not session_data:
                return {"error": True, "message": "No session data received from login"}
            
            # Get transactions with new session
            logger.info("Getting transactions with fresh session...")
            return self.get_transaction_history(account_number, date, username, session_data)
            
        except Exception as e:
            logger.error(f"Vietcombank complete flow error: {e}")
            return {"error": True, "message": f"Error in Vietcombank flow: {str(e)}"}

# Global Vietcombank service instance
vietcombank_service = VietcombankService()