<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Jobs\UpdatePortfolioPrices;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('portfolio:update-prices', function () {
    $this->info('Dispatching portfolio price update job...');
    UpdatePortfolioPrices::dispatch(true);
    $this->info('Portfolio price update job dispatched!');
})->purpose('Update prices for all stocks in active portfolios');
