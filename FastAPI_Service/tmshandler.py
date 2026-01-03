from selenium import webdriver
from selenium.webdriver.common.by import By
import time
from bs4 import BeautifulSoup
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import gemini
# Configuration
WEBSITE_URL = "https://tms40.nepsetms.com.np/login"
USERNAME_FIELD_ID = "identifierId"
PASSWORD_FIELD_ID = "password"
LOGIN_BUTTON_ID = "login-button"
#Functions
class TMSHANDLER:
    def __init__(self,uname,password):
        self.uname=uname
        self.password=password
        self.options = webdriver.ChromeOptions()
        self.driver=driver = webdriver.Chrome(options=self.options)

    def login_to_website(self):
        USERNAME = self.uname
        PASSWORD = self.password
        try:
            #print("Opening browser window...")
            self.driver.get(WEBSITE_URL)
            #print(f"Navigated to: {WEBSITE_URL}")
            soup = BeautifulSoup(self.driver.page_source, 'html.parser')   
            # Wait for and highlight username field
            input_element = self.driver.find_element(By.XPATH, "//input[@placeholder='Client Code/ User Name']")
            #print("Entering username...")
            input_element.send_keys(USERNAME)
            time.sleep(2)
            password_element = self.driver.find_element(By.XPATH, "//input[@placeholder='Password']")
            password_element.send_keys(PASSWORD)
            #print("Browser will remain open for 30 seconds...")
            captcha = self.driver.find_element(By.CSS_SELECTOR, ".form-control.captcha-image-dimension.col-10")
            captcha.screenshot("captcha.png")
            # Now extract text from the saved captcha image
            CAPTCHA=str(gemini.solve_captcha())
            time.sleep(5)
            captcha_element=self.driver.find_element(By.XPATH,"//input[@placeholder='Enter Captcha']")
            captcha_element.send_keys(CAPTCHA)
            time.sleep(1)
            loginbutton=self.driver.find_element(By.XPATH,"//input[@type='submit']")
            loginbutton.click()
            # Wait a moment for login to process
            time.sleep(3)
            print(f"Login completed for user {self.uname}. Browser will remain open for session.")
            return "Successfully logged in"
        except Exception as e:
            self.driver.save_screenshot("login_error.png")
            return("Couldnt log in see login_error.png")
    def BuyorSell(self,action,quantity=0,symbol=''):
        action=action.upper()
        quantity=int(quantity)
        symbol=symbol.upper()
        print(f"🔄 BuyorSell function started - Action: {action}, Quantity: {quantity}, Symbol: {symbol}")
        if self.is_logged_in():
            try:
                """ Ordermgmt= self.driver.find_element(By.XPATH, "//a[.//span[text()='Order Management']]")
                Ordermgmt.click()
                time.sleep(2)
                buysell=self.driver.find_element(By.XPATH, "//a[span[text()='Buy/Sell ']]")
                buysell.click() """
                self.driver.get("https://tms40.nepsetms.com.np/tms/me/memberclientorderentry")
                time.sleep(3)  # Wait for page to load
            except Exception as e:
                print(f"Couldnt Navigate to buy sell: {e}")
                return False
        else:
            self.login_to_website()
            return self.BuyorSell(action=action, quantity=quantity, symbol=symbol)

        try:
            toggle_labels = self.driver.find_elements(By.CSS_SELECTOR, ".xtoggler-btn-wrapper")
            
            def select_toggle(index):
                if 0 <= index < len(toggle_labels):
                    print(f"🎯 Clicking toggle at array index {index} - Total toggles available: {len(toggle_labels)}")
                    toggle_labels[index].click()
                    print(f"✅ Successfully clicked toggle at index {index}")
                    time.sleep(1)  # Small delay to observe the change
                else:
                    print(f"❌ Invalid toggle index {index} - Available: 0-{len(toggle_labels)-1}")
            
            if(action=="BUY"):
                print(f"💰 BUY function running - Selecting toggle 2 for BUY")
                select_toggle(2)  # Select Buy
                time.sleep(2)
                print(f"📝 Filling BUY form - Symbol: {symbol}, Quantity: {quantity}")
                symbol_field = self.driver.find_element(By.XPATH, "//input[@formcontrolname='symbol']")
                symbol_field.clear()
                symbol_field.send_keys(symbol)
                quantity_field=self.driver.find_element(By.XPATH,"//input[@formcontrolname='quantity']")
                quantity_field.clear()
                quantity_field.send_keys(str(quantity))
                
                # Submit the order
                print(f"🚀 Submitting BUY order for {quantity} shares of {symbol}")
                submit_button = self.driver.find_element(By.XPATH, "//button[@type='submit']")
                submit_button.click()
                time.sleep(3)  # Wait for TMS response
                
                # Check for error messages or success confirmation
                page_source = self.driver.page_source.lower()
                if "market is closed" in page_source or "trading closed" in page_source:
                    error_msg = "Error: Market is currently closed"
                    print(f"❌ {error_msg}")
                    return error_msg
                elif "error" in page_source or "failed" in page_source:
                    error_msg = "Error: Order rejected by TMS - check page for details"
                    print(f"❌ {error_msg}")
                    self.driver.save_screenshot("buy_error.png")
                    return error_msg
                
                print(f"✅ BUY order submitted: {quantity} shares of {symbol}")
                return f"BUY order submitted: {quantity} shares of {symbol}"

            elif(action=="SELL"):
                print(f"💸 SELL function running - Selecting toggle 0 for SELL")
                select_toggle(0)  # Select Sell 
                time.sleep(2)
                print(f"📝 Filling SELL form - Symbol: {symbol}, Quantity: {quantity}")
                symbol_field = self.driver.find_element(By.XPATH, "//input[@formcontrolname='symbol']")
                symbol_field.clear()
                symbol_field.send_keys(symbol)
                quantity_field=self.driver.find_element(By.XPATH,"//input[@formcontrolname='quantity']")
                quantity_field.clear()
                quantity_field.send_keys(str(quantity))
                
                # Submit the order
                print(f"🚀 Submitting SELL order for {quantity} shares of {symbol}")
                submit_button = self.driver.find_element(By.XPATH, "//button[@type='submit']")
                submit_button.click()
                time.sleep(3)  # Wait for TMS response
                
                # Check for error messages or success confirmation
                page_source = self.driver.page_source.lower()
                if "market is closed" in page_source or "trading closed" in page_source:
                    error_msg = "Error: Market is currently closed"
                    print(f"❌ {error_msg}")
                    return error_msg
                elif "error" in page_source or "failed" in page_source:
                    error_msg = "Error: Order rejected by TMS - check page for details"
                    print(f"❌ {error_msg}")
                    self.driver.save_screenshot("sell_error.png")
                    return error_msg
                
                print(f"✅ SELL order submitted: {quantity} shares of {symbol}")
                return f"SELL order submitted: {quantity} shares of {symbol}"
            else:
                print(f"❌ Invalid action: {action} - Expected BUY or SELL")
                return f"Error: Invalid action {action}"
                
        except Exception as e:
            print(f"🚨 Error during buy/sell operation: {e}")
            self.driver.save_screenshot("buysell_error.png")
            return f"Error during {action} operation: {str(e)}"
 
    def is_logged_in(self):
        try:
            # Wait for a specific element that only appears after login
            # Example: check for a dashboard element or user profile
            time.sleep(2)
            page_source = self.driver.page_source
            if "Logout" in page_source or "Dashboard" in page_source:
                return True
            # Alternatively, check for a specific element by selector
            # self.driver.find_element(By.ID, "dashboard-element-id")
            return False
        except Exception:
            return False
    #def getCookie(self):
     #   with open("cookies.pkl", "wb") as file:
      #  pickle.dump(driver.get_cookies(), file)

#print("Cookies saved.")
    def close(self):
        if self.is_logged_in():
            self.driver.quit()
            return("Closed")
        else:
            return("Closed")
    
        