"""
Research Portal API Endpoints
Stock screener, technical indicators, and chart data endpoints
"""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import psycopg2
from psycopg2.extras import RealDictCursor
import pandas as pd
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/research", tags=["research"])




def get_db_connection():
    """Get database connection"""
    return psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)


# Pydantic models
class ScreenerFilter(BaseModel):
    # Price filters
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    min_volume: Optional[int] = None
    max_volume: Optional[int] = None
    
    # Technical filters
    min_rsi: Optional[float] = None
    max_rsi: Optional[float] = None
    macd_signal: Optional[str] = None  # 'bullish', 'bearish', 'neutral'
    
    # Moving average filters
    above_sma_20: Optional[bool] = None
    above_sma_50: Optional[bool] = None
    above_sma_200: Optional[bool] = None
    
    # Market cap filters
    min_market_cap: Optional[float] = None
    max_market_cap: Optional[float] = None
    
    # Sector filter
    sector: Optional[str] = None
    
    # Sorting
    sort_by: Optional[str] = "symbol"
    sort_order: Optional[str] = "asc"
    
    # Pagination
    page: int = 1
    per_page: int = 50


class ScreenerResult(BaseModel):
    symbol: str
    name: Optional[str]
    close: float
    change_percent: Optional[float]
    volume: int
    market_cap: Optional[float]
    rsi_14: Optional[float]
    macd: Optional[float]
    macd_signal: Optional[float]
    sma_20: Optional[float]
    sma_50: Optional[float]
    sma_200: Optional[float]
    sector: Optional[str]


class IndicatorData(BaseModel):
    symbol: str
    date: datetime
    rsi_14: Optional[float]
    macd: Optional[float]
    macd_signal: Optional[float]
    macd_histogram: Optional[float]
    sma_20: Optional[float]
    sma_50: Optional[float]
    sma_200: Optional[float]
    ema_12: Optional[float]
    ema_26: Optional[float]
    bb_upper: Optional[float]
    bb_middle: Optional[float]
    bb_lower: Optional[float]
    obv: Optional[float]
    current_price: Optional[float]


class ChartData(BaseModel):
    date: datetime
    open: float
    high: float
    low: float
    close: float
    volume: int
    indicators: Optional[Dict[str, Any]] = None


@router.post("/screener")
async def stock_screener(filters: ScreenerFilter):
    """
    Advanced stock screener with multiple filters
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Build dynamic query
        query = """
            SELECT DISTINCT ON (hp.symbol)
                hp.symbol,
                s.name,
                s.sector,
                hp.close,
                hp.change_percent,
                hp.volume,
                hp.market_cap,
                si.rsi_14,
                si.macd,
                si.macd_signal,
                si.sma_20,
                si.sma_50,
                si.sma_200
            FROM historical_prices hp
            LEFT JOIN stocks s ON hp.symbol = s.symbol
            LEFT JOIN stock_indicators si ON hp.symbol = si.symbol AND hp.date = si.date
            WHERE 1=1
        """
        
        params = []
        
        # Apply filters
        if filters.min_price is not None:
            query += " AND hp.close >= %s"
            params.append(filters.min_price)
        
        if filters.max_price is not None:
            query += " AND hp.close <= %s"
            params.append(filters.max_price)
        
        if filters.min_volume is not None:
            query += " AND hp.volume >= %s"
            params.append(filters.min_volume)
        
        if filters.max_volume is not None:
            query += " AND hp.volume <= %s"
            params.append(filters.max_volume)
        
        if filters.min_rsi is not None:
            query += " AND si.rsi_14 >= %s"
            params.append(filters.min_rsi)
        
        if filters.max_rsi is not None:
            query += " AND si.rsi_14 <= %s"
            params.append(filters.max_rsi)
        
        if filters.macd_signal == 'bullish':
            query += " AND si.macd > si.macd_signal"
        elif filters.macd_signal == 'bearish':
            query += " AND si.macd < si.macd_signal"
        
        if filters.above_sma_20:
            query += " AND hp.close > si.sma_20"
        
        if filters.above_sma_50:
            query += " AND hp.close > si.sma_50"
        
        if filters.above_sma_200:
            query += " AND hp.close > si.sma_200"
        
        if filters.min_market_cap is not None:
            query += " AND hp.market_cap >= %s"
            params.append(filters.min_market_cap)
        
        if filters.max_market_cap is not None:
            query += " AND hp.market_cap <= %s"
            params.append(filters.max_market_cap)
        
        if filters.sector:
            query += " AND s.sector = %s"
            params.append(filters.sector)
        
        # Add sorting
        valid_sort_fields = ['symbol', 'close', 'change_percent', 'volume', 'market_cap', 'rsi_14']
        sort_field = filters.sort_by if filters.sort_by in valid_sort_fields else 'symbol'
        sort_order = 'DESC' if filters.sort_order.lower() == 'desc' else 'ASC'
        
        query += f" ORDER BY hp.symbol, hp.date DESC"
        
        # Execute query
        cursor.execute(query, params)
        results = cursor.fetchall()
        
        # Apply pagination
        start = (filters.page - 1) * filters.per_page
        end = start + filters.per_page
        paginated_results = results[start:end]
        
        # Format response
        screener_results = []
        for row in paginated_results:
            screener_results.append({
                'symbol': row['symbol'],
                'name': row['name'],
                'close': float(row['close']) if row['close'] else 0,
                'change_percent': float(row['change_percent']) if row['change_percent'] else 0,
                'volume': int(row['volume']) if row['volume'] else 0,
                'market_cap': float(row['market_cap']) if row['market_cap'] else 0,
                'rsi_14': float(row['rsi_14']) if row['rsi_14'] else None,
                'macd': float(row['macd']) if row['macd'] else None,
                'macd_signal': float(row['macd_signal']) if row['macd_signal'] else None,
                'sma_20': float(row['sma_20']) if row['sma_20'] else None,
                'sma_50': float(row['sma_50']) if row['sma_50'] else None,
                'sma_200': float(row['sma_200']) if row['sma_200'] else None,
                'sector': row['sector'],
            })
        
        return {
            'data': screener_results,
            'pagination': {
                'page': filters.page,
                'per_page': filters.per_page,
                'total': len(results),
                'total_pages': (len(results) + filters.per_page - 1) // filters.per_page
            }
        }
        
    except Exception as e:
        logger.error(f"Screener error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()
        conn.close()


@router.get("/indicators/{symbol}")
async def get_indicators(
    symbol: str,
    days: int = Query(default=30, ge=1, le=365)
):
    """
    Get technical indicators for a specific symbol
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = """
            SELECT 
                symbol, date, rsi_14, macd, macd_signal, macd_histogram,
                sma_20, sma_50, sma_200, ema_12, ema_26,
                bb_upper, bb_middle, bb_lower, obv
            FROM stock_indicators
            WHERE symbol = %s
            AND date >= CURRENT_DATE - INTERVAL '%s days'
            ORDER BY date DESC
        """
        
        cursor.execute(query, (symbol.upper(), days))
        results = cursor.fetchall()
        
        if not results:
            raise HTTPException(status_code=404, detail=f"No indicators found for {symbol}")
        
        # Get current price
        cursor.execute("""
            SELECT close 
            FROM historical_prices 
            WHERE symbol = %s 
            ORDER BY date DESC 
            LIMIT 1
        """, (symbol.upper(),))
        
        price_result = cursor.fetchone()
        current_price = float(price_result['close']) if price_result else None
        
        # Format indicators
        indicators_list = []
        for row in results:
            indicators_list.append({
                'date': row['date'].isoformat(),
                'rsi_14': float(row['rsi_14']) if row['rsi_14'] else None,
                'macd': float(row['macd']) if row['macd'] else None,
                'macd_signal': float(row['macd_signal']) if row['macd_signal'] else None,
                'macd_histogram': float(row['macd_histogram']) if row['macd_histogram'] else None,
                'sma_20': float(row['sma_20']) if row['sma_20'] else None,
                'sma_50': float(row['sma_50']) if row['sma_50'] else None,
                'sma_200': float(row['sma_200']) if row['sma_200'] else None,
                'ema_12': float(row['ema_12']) if row['ema_12'] else None,
                'ema_26': float(row['ema_26']) if row['ema_26'] else None,
                'bb_upper': float(row['bb_upper']) if row['bb_upper'] else None,
                'bb_middle': float(row['bb_middle']) if row['bb_middle'] else None,
                'bb_lower': float(row['bb_lower']) if row['bb_lower'] else None,
                'obv': float(row['obv']) if row['obv'] else None,
            })
        
        return {
            'symbol': symbol.upper(),
            'current_price': current_price,
            'indicators': indicators_list,
            'latest': indicators_list[0] if indicators_list else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching indicators for {symbol}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()
        conn.close()


@router.get("/chart/{symbol}")
async def get_chart_data(
    symbol: str,
    days: int = Query(default=90, ge=1, le=365),
    include_indicators: bool = Query(default=True)
):
    """
    Get historical price data with optional indicators for charting
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Fetch historical prices
        query = """
            SELECT date, open, high, low, close, volume
            FROM historical_prices
            WHERE symbol = %s
            AND date >= CURRENT_DATE - INTERVAL '%s days'
            ORDER BY date ASC
        """
        
        cursor.execute(query, (symbol.upper(), days))
        price_results = cursor.fetchall()
        
        if not price_results:
            raise HTTPException(status_code=404, detail=f"No chart data found for {symbol}")
        
        chart_data = []
        
        for row in price_results:
            data_point = {
                'date': row['date'].isoformat(),
                'open': float(row['open']),
                'high': float(row['high']),
                'low': float(row['low']),
                'close': float(row['close']),
                'volume': int(row['volume']),
            }
            
            # Optionally include indicators for this date
            if include_indicators:
                cursor.execute("""
                    SELECT rsi_14, macd, macd_signal, macd_histogram, sma_20, sma_50, sma_200,
                           bb_upper, bb_middle, bb_lower
                    FROM stock_indicators
                    WHERE symbol = %s AND date = %s
                """, (symbol.upper(), row['date']))
                
                indicator_row = cursor.fetchone()
                if indicator_row:
                    data_point['indicators'] = {
                        'rsi': float(indicator_row['rsi_14']) if indicator_row['rsi_14'] else None,
                        'macd': float(indicator_row['macd']) if indicator_row['macd'] else None,
                        'macd_signal': float(indicator_row['macd_signal']) if indicator_row['macd_signal'] else None,
                        'macd_hist': float(indicator_row['macd_histogram']) if indicator_row['macd_histogram'] else None,
                        'sma_20': float(indicator_row['sma_20']) if indicator_row['sma_20'] else None,
                        'sma_50': float(indicator_row['sma_50']) if indicator_row['sma_50'] else None,
                        'sma_200': float(indicator_row['sma_200']) if indicator_row['sma_200'] else None,
                        'bb_upper': float(indicator_row['bb_upper']) if indicator_row['bb_upper'] else None,
                        'bb_middle': float(indicator_row['bb_middle']) if indicator_row['bb_middle'] else None,
                        'bb_lower': float(indicator_row['bb_lower']) if indicator_row['bb_lower'] else None,
                    }
            
            chart_data.append(data_point)
        
        return {
            'symbol': symbol.upper(),
            'period': f'{days} days',
            'data': chart_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching chart data for {symbol}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()
        conn.close()


@router.get("/sectors")
async def get_sectors():
    """
    Get list of all sectors
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT DISTINCT sector, COUNT(*) as count
            FROM stocks
            WHERE sector IS NOT NULL
            GROUP BY sector
            ORDER BY sector
        """)
        
        results = cursor.fetchall()
        
        sectors = [
            {
                'name': row['sector'],
                'count': row['count']
            }
            for row in results
        ]
        
        return {'sectors': sectors}
        
    except Exception as e:
        logger.error(f"Error fetching sectors: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()
        conn.close()


@router.get("/top-movers")
async def get_top_movers(limit: int = Query(default=10, ge=1, le=50)):
    """
    Get top gainers and losers
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get latest date
        cursor.execute("SELECT MAX(date) as latest_date FROM historical_prices")
        latest_date = cursor.fetchone()['latest_date']
        
        # Top gainers
        cursor.execute("""
            SELECT symbol, close, change_percent, volume
            FROM historical_prices
            WHERE date = %s
            AND change_percent IS NOT NULL
            ORDER BY change_percent DESC
            LIMIT %s
        """, (latest_date, limit))
        
        gainers = [dict(row) for row in cursor.fetchall()]
        
        # Top losers
        cursor.execute("""
            SELECT symbol, close, change_percent, volume
            FROM historical_prices
            WHERE date = %s
            AND change_percent IS NOT NULL
            ORDER BY change_percent ASC
            LIMIT %s
        """, (latest_date, limit))
        
        losers = [dict(row) for row in cursor.fetchall()]
        
        return {
            'date': latest_date.isoformat(),
            'gainers': gainers,
            'losers': losers
        }
        
    except Exception as e:
        logger.error(f"Error fetching top movers: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()
        conn.close()
