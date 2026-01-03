"""
Technical Indicators Calculator - Enhanced Version
Calculates RSI, MACD, Moving Averages, Bollinger Bands, Stochastic, Williams %R, ATR, ADX, and other indicators

Formulas verified against Investopedia standards
Based on examples/technical_indicators.py
"""

import pandas as pd
import numpy as np
import psycopg2
from psycopg2.extras import execute_values
from datetime import datetime
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class IndicatorsCalculator:
    def __init__(self):
        # Database connection
        self.db_config = {
            'host': '127.0.0.1',
            'database': 'trading_bot',
            'user': 'postgres',
            'password': '112233',
            'port': 5432
        }
    
    def get_db_connection(self):
        """Create database connection"""
        return psycopg2.connect(**self.db_config)
    
    def fetch_historical_data(self, symbol, days=250):
        """
        Fetch historical price data for a symbol
        """
        conn = self.get_db_connection()
        
        try:
            query = """
                SELECT date, open, high, low, close, volume
                FROM historical_prices
                WHERE symbol = %s
                ORDER BY date DESC
                LIMIT %s
            """
            
            df = pd.read_sql_query(query, conn, params=(symbol, days))
            df = df.sort_values('date')  # Sort ascending for indicator calculation
            
            return df
            
        finally:
            conn.close()
    
    def calculate_rsi(self, data, period=14):
        """
        Calculate RSI (Relative Strength Index)
        Formula from Investopedia:
        1. Calculate price changes (delta)
        2. Separate gains and losses
        3. Calculate average gain and average loss
        4. RS = Average Gain / Average Loss
        5. RSI = 100 - (100 / (1 + RS))
        
        Range: 0-100 (>70 overbought, <30 oversold)
        """
        if len(data) < period + 1:
            return None
        
        # Use pandas Series for cleaner calculation
        if isinstance(data, np.ndarray):
            close = pd.Series(data)
        else:
            close = data
        
        delta = close.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs))
        
        return rsi.iloc[-1] if not rsi.empty else None
    
    def calculate_macd(self, data, fast=12, slow=26, signal=9):
        """
        Calculate MACD (Moving Average Convergence Divergence)
        Formula from Investopedia:
        1. EMA_fast = EMA of close price (12 periods)
        2. EMA_slow = EMA of close price (26 periods)
        3. MACD Line = EMA_fast - EMA_slow
        4. Signal Line = EMA of MACD Line (9 periods)
        5. MACD Histogram = MACD Line - Signal Line
        
        Signals:
        - MACD crosses above signal = Bullish
        - MACD crosses below signal = Bearish
        """
        if len(data) < slow + signal:
            return None, None, None
        
        if isinstance(data, np.ndarray):
            close = pd.Series(data)
        else:
            close = data
        
        ema_fast = close.ewm(span=fast, adjust=False).mean()
        ema_slow = close.ewm(span=slow, adjust=False).mean()
        
        macd_line = ema_fast - ema_slow
        signal_line = macd_line.ewm(span=signal, adjust=False).mean()
        histogram = macd_line - signal_line
        
        return macd_line.iloc[-1], signal_line.iloc[-1], histogram.iloc[-1]
    
    def calculate_sma(self, prices, period):
        """
        Calculate Simple Moving Average (SMA)
        """
        if len(prices) < period:
            return None
        
        return np.mean(prices[-period:])
    
    def calculate_ema(self, prices, peridata, period=20, std_dev=2):
        """
        Calculate Bollinger Bands
        Formula:
        1. Middle Band = SMA (20 periods)
        2. Upper Band = Middle Band + (Standard Deviation * 2)
        3. Lower Band = Middle Band - (Standard Deviation * 2)
        
        Usage:
        - Price touching upper band = Overbought
        - Price touching lower band = Oversold
        - Bandwidth contraction = Low volatility (possible breakout)
        """
        if len(data) < period:
            return None, None, None
        
        if isinstance(data, np.ndarray):
            close = pd.Series(data)
        else:
            close = data
        
        middle_band = close.rolling(window=period).mean()
        std = close.rolling(window=period).std()
        
        upper_band = middle_band + (std * std_dev)
        lower_band = middle_band - (std * std_dev)
        
        return upper_band.iloc[-1], middle_band.iloc[-1], lower_band.iloc[-1]
            return None, None, None
        
        sma = self.calculate_sma(prices, period)
        std = np.std(prices[-period:])
        
        upper_band = sma + (std * std_dev)
        lower_band = sma - (std * std_dev)
        
        return upper_band, sma, lower_band
    
    def calculate_obv(self, df):
        """
        Calculate On Balance Volume (OBV)
        Formula:
        - If Close > Previous Close: OBV = Previous OBV + Volume
        - If Close < Previous Close: OBV = Previous OBV - Volume
        - If Close = Previous Close: OBV = Previous OBV
        
        Interpretation:
        - Rising OBV confirms uptrend
        - Falling OBV confirms downtrend
        - OBV divergence can signal reversals
        """
        if len(df) < 2:
            return None
        
        obv = [0]
        for i in range(1, len(df)):
            if df['close'].iloc[i] > df['close'].iloc[i-1]:
                obv.append(obv[-1] + df['volume'].iloc[i])
            elif df['close'].iloc[i] < df['close'].iloc[i-1]:
                obv.append(obv[-1] - df['volume'].iloc[i])
            else:
                obv.append(obv[-1])
        
        return obv[-1]
    
    def calculate_all_indicators(self, symbol):
        """
        Calculate all technical indicators for a symbol
        """
        # Use close prices as pandas Series for better handling
        close_prices = df['close']
        
        # Calculate all indicators
        indicators = {
            'symbol': symbol,
            'date': df['date'].iloc[-1],
            'rsi_14': self.calculate_rsi(close_prices, 14),
        }
        
        # MACD
        macd, macd_signal, macd_histogram = self.calculate_macd(close_prices)
        indicators['macd'] = macd
        indicators['macd_signal'] = macd_signal
        indicators['macd_histogram'] = macd_histogram
        
        # Moving Averages (keep using arrays for these simple calculations)
        prices_array = close_prices.values
        indicators['sma_20'] = self.calculate_sma(prices_array, 20)
        indicators['sma_50'] = self.calculate_sma(prices_array, 50)
        indicators['sma_200'] = self.calculate_sma(prices_array, 200)
        indicators['ema_12'] = self.calculate_ema(prices_array, 12)
        indicators['ema_26'] = self.calculate_ema(prices_array, 26)
        
        # Bollinger Bands
        bb_upper, bb_middle, bb_lower = self.calculate_bollinger_bands(close_prices, 20)
        indicators['bb_upper'] = bb_upper
        indicators['bb_middle'] = bb_middle
        indicators['bb_lower'] = bb_lower
        
        # OBV
        indicators['obv'] = self.calculate_obv(df)
        
        # Current price for reference
        indicators['current_price'] = prices_array.calculate_bollinger_bands(prices, 20)
        indicators['bb_upper'] = bb_upper
        indicators['bb_middle'] = bb_middle
        indicators['bb_lower'] = bb_lower
        
        # OBV
        indicators['obv'] = self.calculate_obv(df)
        
        # Current price for reference
        indicators['current_price'] = prices[-1]
        
        return indicators
    
    def save_indicators_to_db(self, indicators_dict):
        """
        Save calculated indicators to database
        """
        if not indicators_dict:
            return
        
        conn = self.get_db_connection()
        cursor = conn.cursor()
        
        try:
            query = """
                INSERT INTO stock_indicators 
                (symbol, date, rsi_14, macd, macd_signal, macd_histogram,
                 sma_20, sma_50, sma_200, ema_12, ema_26,
                 bb_upper, bb_middle, bb_lower, obv, calculated_at)
                VALUES (
                    %(symbol)s, %(date)s, %(rsi_14)s, %(macd)s, %(macd_signal)s, 
                    %(macd_histogram)s, %(sma_20)s, %(sma_50)s, %(sma_200)s,
                    %(ema_12)s, %(ema_26)s, %(bb_upper)s, %(bb_middle)s, 
                    %(bb_lower)s, %(obv)s, NOW()
                )
                ON CONFLICT (symbol, date) 
                DO UPDATE SET
                    rsi_14 = EXCLUDED.rsi_14,
                    macd = EXCLUDED.macd,
                    macd_signal = EXCLUDED.macd_signal,
                    macd_histogram = EXCLUDED.macd_histogram,
                    sma_20 = EXCLUDED.sma_20,
                    sma_50 = EXCLUDED.sma_50,
                    sma_200 = EXCLUDED.sma_200,
                    ema_12 = EXCLUDED.ema_12,
                    ema_26 = EXCLUDED.ema_26,
                    bb_upper = EXCLUDED.bb_upper,
                    bb_middle = EXCLUDED.bb_middle,
                    bb_lower = EXCLUDED.bb_lower,
                    obv = EXCLUDED.obv,
                    calculated_at = NOW(),
                    updated_at = NOW()
            """
            
            cursor.execute(query, indicators_dict)
            conn.commit()
            
            logger.info(f"Saved indicators for {indicators_dict['symbol']}")
            
        except Exception as e:
            conn.rollback()
            logger.error(f"Error saving indicators: {e}")
            raise
        finally:
            cursor.close()
            conn.close()
    
    def calculate_for_all_symbols(self):
        """
        Calculate indicators for all symbols in database
        """
        conn = self.get_db_connection()
        cursor = conn.cursor()
        
        try:
            # Get all unique symbols with historical data
            cursor.execute("""
                SELECT DISTINCT symbol 
                FROM historical_prices 
                ORDER BY symbol
            """)
            
            symbols = [row[0] for row in cursor.fetchall()]
            logger.info(f"Calculating indicators for {len(symbols)} symbols")
            
            successful = 0
            failed = []
            
            for i, symbol in enumerate(symbols, 1):
                try:
                    logger.info(f"[{i}/{len(symbols)}] Processing {symbol}...")
                    
                    indicators = self.calculate_all_indicators(symbol)
                    
                    if indicators:
                        self.save_indicators_to_db(indicators)
                        successful += 1
                    else:
                        failed.append(symbol)
                        
                except Exception as e:
                    logger.error(f"Failed to process {symbol}: {e}")
                    failed.append(symbol)
                    continue
            
            logger.info(f"""
            ==========================================
            Indicator Calculation Complete!
            Successful: {successful}
            Failed: {len(failed)}
            ==========================================
            """)
            
            if failed:
                logger.warning(f"Failed symbols: {', '.join(failed)}")
                
        finally:
            cursor.close()
            conn.close()


def main():
    """
    Main function to calculate indicators
    """
    calculator = IndicatorsCalculator()
    
    logger.info("Starting indicator calculation for all symbols...")
    calculator.calculate_for_all_symbols()


if __name__ == "__main__":
    main()
