# Trading Platform

A modern trading platform for the Nepal Stock Exchange (NEPSE) with automated trading capabilities, portfolio management, and advanced analytics.

## Features

- 📊 **Real-time Portfolio Tracking** - Monitor your investments and performance
- 📈 **Advanced Stock Screener** - Filter and analyze stocks with technical indicators
- 🤖 **Automated Trading Bots** - Create and manage trading sessions
- 📝 **Trade Journal** - Track and analyze your trading history
- 🔔 **Watchlist & Alerts** - Monitor stocks and get notifications
- 🔍 **Research Portal** - Comprehensive stock research and analysis
- 📉 **Backtesting Engine** - Test trading strategies with historical data

## Tech Stack

### Frontend

- **Laravel 11** - PHP framework
- **Inertia.js** - Modern SPA framework
- **React** - UI components
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS

### Backend

- **FastAPI** - Python API service
- **PostgreSQL** - Database
- **Redis** - Caching (optional)

## Requirements

- PHP 8.2+
- Node.js 18+
- Python 3.11+
- PostgreSQL 14+
- Composer
- npm

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd "Complete Trade Bot"
```

### 2. Setup Laravel Application

```bash
cd Trading_Bot
composer install
cp .env.example .env
# Configure your database in .env
php artisan key:generate
php artisan migrate
npm install
npm run build
```

### 3. Setup Python Service

```bash
cd ../FastAPI_Service
pip install -r requirements.txt
# Note: Some proprietary modules are not included
```

### 4. Configuration

Create `FastAPI_Service/credentials.py` with your API keys and credentials:

```python
GEMINI_API_KEY = "your_key_here"
TMS_USERNAME = "your_username"
TMS_PASSWORD = "your_password"
```

## Usage

### Start Laravel Server

```bash
cd Trading_Bot
php artisan serve
```

### Start Python Service

```bash
cd FastAPI_Service
python simple_main.py
```

Visit `http://localhost:8000` to access the application.

## License

Proprietary - All Rights Reserved

## Note

This repository contains only the frontend application and basic structure. The core trading logic, scraping modules, and integration services are not included.

## Support

For support and inquiries, please contact the repository owner.

- **Technical Filters**: RSI, MACD, Moving Averages, Bollinger Bands, etc.
- **Fundamental Filters**: P/E, P/B, ROE, EPS, Dividend Yield
- **Valuation Analysis**: Intrinsic value calculations, undervalued stocks
- **Performance Tracking**: 52-week high/low, momentum analysis
- **Real-time Data**: Live prices and market updates

### 📈 Portfolio Management

- Real-time portfolio tracking
- Performance analytics
- Sector allocation analysis
- P&L calculation
- Risk metrics

### 🔬 Backtesting Engine

- Historical data backtesting (15 years of data)
- Multiple strategy testing
- Performance metrics and visualization
- Win rate, profit factor, drawdown analysis

### 📰 Market Intelligence

- Corporate action tracking (dividends, bonuses, rights)
- News and announcements
- Sector performance analysis
- Market sentiment indicators

---

## 📁 Project Structure

```
Complete Trade Bot/
│
├── 📂 FastAPI_Service/              Backend API Service
│   ├── tradingbot.py                - Main trading bot
│   ├── research_api.py              - Stock screener API
│   ├── scraper.py                   - Data scraping
│   ├── backtesting_engine.py        - Backtesting system
│   ├── indicators.py                - Technical indicators
│   ├── tmshandler.py                - TMS integration
│   └── requirements.txt             - Python dependencies
│
├── 📂 Trading_Bot/                  Frontend Application
│   ├── client/                      - React frontend
│   └── server/                      - Node.js backend
│
├── 📂 data/                         Data Storage
│   ├── historic/                    - 15 years OHLC data (335 stocks)
│   ├── historic_with_indicators/    - OHLC + technical indicators
│   ├── fundamentals/                - Financial ratios & fundamentals
│   ├── realtime/                    - Live market data
│   └── analysis/                    - Intrinsic values & analysis
│
├── 📂 scripts/                      Utility Scripts
│   ├── setup/                       - Setup & configuration
│   ├── demo/                        - Demo launchers
│   ├── tests/                       - Testing utilities
│   └── cleanup/                     - Project cleanup scripts
│
├── 📂 docs/                         Documentation
│   └── archive/                     - Archived documentation
│
└── 📄 Documentation Files
    ├── README.md                    - This file
    ├── STOCK_SCREENER_DATA_REQUIREMENTS.md
    ├── PROJECT_DATA_INVENTORY_AND_CLEANUP.md
    └── [Other guides...]
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.8+**
- **PostgreSQL 12+**
- **Redis** (for caching)
- **Node.js 16+** (for frontend)
- **TMS Account** (for live trading)

### Installation

#### 1. Clone the Repository

```bash
cd "c:\share\Trade Bot\Complete Trade Bot"
```

#### 2. Set Up Python Environment

```bash
cd FastAPI_Service
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

#### 3. Set Up Database

```bash
# Install PostgreSQL
# Create database
createdb trading_bot

# Run migrations (if available)
python manage.py migrate
```

#### 4. Set Up Redis

```powershell
# Run setup script
.\scripts\setup\setup-redis.ps1
```

#### 5. Configure Environment

Create `.env` file in `FastAPI_Service/`:

```env
# Database
DB_HOST=127.0.0.1
DB_NAME=trading_bot
DB_USER=postgres
DB_PASSWORD=112233
DB_PORT=5432

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# TMS Credentials
TMS_USERNAME=your_username
TMS_PASSWORD=your_password
TMS_DEMAT=your_demat

# API Keys
GEMINI_API_KEY=your_gemini_key
```

#### 6. Import Data to Database

```bash
# Import fundamental data
python import_data.py --fundamentals

# Import technical indicators
python import_data.py --indicators

# Import intrinsic values
python import_data.py --valuations
```

#### 7. Start Services

```bash
# Start FastAPI backend
cd FastAPI_Service
uvicorn tradingbot:app --reload --port 8000

# Start Frontend (in new terminal)
cd Trading_Bot
npm install
npm start
```

---

## 📊 Data Overview

### Available Data

| Data Type                | Coverage   | Records       | Status      |
| ------------------------ | ---------- | ------------- | ----------- |
| **Historic OHLC**        | 335 stocks | 15 years      | ✅ Complete |
| **Technical Indicators** | 336 stocks | 17 indicators | ✅ Complete |
| **Fundamentals**         | 327 stocks | 22 metrics    | ✅ Complete |
| **Intrinsic Values**     | 327 stocks | 6 models      | ✅ Complete |
| **Real-time Prices**     | All active | Live          | ✅ Active   |

### Data Sources

- **NEPSE Official**: Live prices, announcements
- **Merolagani**: Fundamental data, financial ratios
- **Sastoshare**: Technical data, market analysis
- **TMS**: Real-time trading data
- **Internal**: Historical data, calculated indicators

---

## 🛠️ Usage

### Stock Screener

```python
# Example: Find undervalued stocks with strong momentum
POST /research/screener
{
    "filters": {
        "min_rsi": 30,
        "max_rsi": 70,
        "above_sma_200": true,
        "max_pe": 15,
        "min_roe": 15,
        "is_undervalued": true
    },
    "sort_by": "change_percent",
    "sort_order": "desc"
}
```

### Trading Bot

```python
# Start automated trading
python tradingbot.py --mode live --strategy momentum

# Backtest strategy
python backtesting_engine.py --strategy momentum --period 1y
```

### Portfolio Tracking

```bash
# View portfolio
GET /portfolio/summary

# Get performance metrics
GET /portfolio/performance?period=1m
```

---

## 📈 Stock Screener Features

### Technical Filters

- ✅ RSI (Relative Strength Index)
- ✅ MACD (Moving Average Convergence Divergence)
- ✅ Moving Averages (SMA 20/50/200, EMA 12/26)
- ✅ Bollinger Bands
- ✅ Stochastic Oscillator
- ✅ Williams %R
- ✅ ADX (Average Directional Index)
- ✅ ATR (Average True Range)
- ✅ OBV (On-Balance Volume)

### Fundamental Filters

- ✅ P/E Ratio
- ✅ P/B Ratio
- ✅ EPS (Earnings Per Share)
- ✅ ROE (Return on Equity)
- ✅ Book Value
- ✅ Dividend Yield
- ✅ Market Cap
- ✅ 52-Week High/Low

### Valuation Filters

- ✅ Graham Number
- ✅ PE Valuation
- ✅ DDM Valuation
- ✅ Average Intrinsic Value
- ✅ Margin of Safety
- ✅ Undervalued Flag

---

## 🔧 Configuration

### Trading Parameters

Edit `FastAPI_Service/config.py`:

```python
# Risk Management
MAX_POSITION_SIZE = 0.1  # 10% of portfolio
STOP_LOSS_PERCENT = 2.0  # 2% stop loss
TAKE_PROFIT_PERCENT = 5.0  # 5% take profit

# Trading Strategy
DEFAULT_STRATEGY = "momentum"
RSI_OVERSOLD = 30
RSI_OVERBOUGHT = 70
```

### Data Update Schedule

- **Real-time prices**: Every 30 seconds
- **Technical indicators**: Every 5 minutes
- **Fundamentals**: Daily after market close
- **Historic data**: Weekly

---

## 📚 Documentation

- **[Stock Screener Requirements](STOCK_SCREENER_DATA_REQUIREMENTS.md)** - Complete screener specifications
- **[Data Inventory](PROJECT_DATA_INVENTORY_AND_CLEANUP.md)** - Data overview and cleanup guide
- **[Research Portal](RESEARCH_PORTAL_IMPLEMENTATION.md)** - Research portal features
- **[Backtesting Guide](BACKTESTING_IMPLEMENTATION.md)** - Backtesting system usage
- **[Portfolio Management](PORTFOLIO_IMPLEMENTATION_SUMMARY.md)** - Portfolio features
- **[Testing Guide](TESTING_GUIDE.md)** - Testing procedures

---

## 🧹 Project Cleanup

To organize the project structure:

```powershell
# Run complete cleanup
.\scripts\cleanup\run_all_cleanup.ps1

# Or run individual cleanup steps:
.\scripts\cleanup\archive_docs.ps1      # Archive old documentation
.\scripts\cleanup\organize_data.ps1     # Organize data directories
.\scripts\cleanup\organize_scripts.ps1  # Organize script files
```

---

## 🎯 Roadmap

### Phase 1: Foundation ✅ COMPLETE

- [x] Historical data collection (15 years)
- [x] Technical indicator calculation
- [x] Fundamental data scraping
- [x] Database setup
- [x] Basic API endpoints

### Phase 2: Core Features 🔄 IN PROGRESS

- [x] Stock screener (technical + fundamental)
- [x] Portfolio tracking
- [x] Backtesting engine
- [ ] Advanced pattern recognition
- [ ] Real-time alerts

### Phase 3: Trading Automation 📋 PLANNED

- [ ] Automated order execution
- [ ] Multi-strategy support
- [ ] Risk management system
- [ ] Performance tracking
- [ ] Trade journal

### Phase 4: Advanced Features 🚀 FUTURE

- [ ] Machine learning predictions
- [ ] Sentiment analysis
- [ ] Social trading features
- [ ] Mobile app
- [ ] API for third-party integration

---

## 🤝 Contributing

This is a personal trading bot project. Contributions, suggestions, and feedback are welcome!

### Development Setup

```bash
# Install development dependencies
pip install -r requirements-dev.txt

# Run tests
pytest

# Code formatting
black .
flake8 .
```

---

## ⚠️ Disclaimer

**IMPORTANT:** This trading bot is for educational and personal use only.

- ⚠️ Trading in stock markets involves significant risk
- ⚠️ Past performance does not guarantee future results
- ⚠️ Always do your own research before trading
- ⚠️ Use at your own risk - no warranties provided
- ⚠️ Test thoroughly with paper trading before going live

**The developers are not responsible for any financial losses incurred from using this software.**

---

## 📜 License

Private/Personal Use - Not for commercial distribution

---

## 📞 Support & Contact

For questions, issues, or suggestions:

- Create an issue in the repository
- Check documentation in `docs/` folder
- Review implementation guides

---

## 🙏 Acknowledgments

- **NEPSE** - Nepal Stock Exchange for market data
- **Merolagani** - Financial data and analysis
- **Sastoshare** - Technical data and charts
- **TMS** - Trading platform integration
- Open source libraries: pandas, ta-lib, FastAPI, PostgreSQL, Redis

---

## 📊 Project Stats

- **Lines of Code**: ~50,000+
- **Data Points**: 15 years × 335 stocks
- **Technical Indicators**: 17 pre-calculated
- **Stocks Covered**: 335 (NEPSE)
- **Documentation Pages**: 20+
- **API Endpoints**: 30+

---

**Built with ❤️ for the NEPSE trading community**

_Last Updated: December 30, 2025_
