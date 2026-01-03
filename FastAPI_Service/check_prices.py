import pandas as pd
from datetime import datetime

dates = pd.date_range(start='2025-01-01', end='2025-01-05', freq='D')
base_price = 400
prices = []

for i in range(len(dates)):
    trend = i * 0.5
    noise = (hash(str(dates[i])) % 20) - 10
    price = base_price + trend + noise
    prices.append(price)

print("First 5 days of data:")
for i, (date, price) in enumerate(zip(dates, prices)):
    print(f"Day {i}: {date.date()} - Close: Rs. {price:.2f}")
