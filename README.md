# TradeWise - NEPSE Trading Platform 📈

Hey! This is our trading platform project. It's still a work in progress.

## What Does It Do?

Basically, it helps you:
- Track your stock portfolio
- Find good stocks to buy using filters (like RSI, MACD, etc.)
- Keep a watchlist and get alerts
- Journal your trades
- Test trading strategies with old data

## What I Built With

**Frontend:**
- Laravel + React + TypeScript
- Tailwind CSS for styling

**Backend:**
- Python FastAPI
- PostgreSQL database

## How to Run It

You'll need:
- PHP 8.2+
- Node.js 18+
- Python 3.11+
- PostgreSQL

### Quick Setup

1. **Clone this repo**
```bash
git clone https://github.com/nupirk/Tradewise.git
```

2. **Set up the Laravel part**
```bash
cd Trading_Bot
composer install
cp .env.example .env
# Edit .env with your database info
php artisan key:generate
php artisan migrate
npm install
npm run build
```

3. **Set up Python backend**
```bash
cd FastAPI_Service
pip install -r requirements.txt
```

4. **Add your credentials**
Create `credentials.py` in FastAPI_Service folder with your API keys

5. **Start everything**
```bash
# Terminal 1
cd Trading_Bot
php artisan serve

# Terminal 2
cd FastAPI_Service
python simple_main.py
```

Visit `http://localhost:8000` and you should see the app!

## Cool Features

- **Stock Screener**: Filter stocks by technical indicators (RSI, MACD, etc.) and fundamentals (P/E ratio, ROE, etc.)
- **Portfolio Tracker**: See how your investments are doing
- **Watchlist**: Keep track of stocks you're interested in
- **Trade Journal**: Record your trades and learn from them
- **Backtesting**: Test your strategies with historical data

## What's Working vs What's Not

✅ Working:
- Stock screener
- Portfolio tracking
- Watchlist and alerts
- Trade journal
- Basic charts

🚧 Still building:
- Some automation features
- Advanced analytics
- Mobile responsive design improvements

## Important Note ⚠️

This is for **learning purposes only**! Stock trading is risky, and I'm not a financial advisor. Always do your own research before making any investment decisions. This project is just for educational purposes.

## Things I Learned

- How to scrape data from websites
- Building REST APIs with FastAPI
- React and TypeScript
- Database design with PostgreSQL
- Technical analysis indicators

## Want to Help?

Feel free to open issues if you find bugs or have suggestions.

## License

Personal project 

---


_Last updated: January 2026_
