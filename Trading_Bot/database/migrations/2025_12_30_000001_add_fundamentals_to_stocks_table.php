<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stocks', function (Blueprint $table) {
            // Price metrics
            $table->decimal('market_price', 10, 2)->nullable()->after('market_cap');
            $table->decimal('week_52_high', 10, 2)->nullable();
            $table->decimal('week_52_low', 10, 2)->nullable();

            // Valuation metrics
            $table->decimal('eps', 10, 2)->nullable(); // Earnings Per Share
            $table->string('eps_fy')->nullable(); // Fiscal Year for EPS
            $table->decimal('pe_ratio', 10, 2)->nullable(); // Price to Earnings
            $table->decimal('book_value', 10, 2)->nullable();
            $table->decimal('pbv', 10, 2)->nullable(); // Price to Book Value

            // Dividend info
            $table->decimal('dividend_percent', 10, 2)->nullable();
            $table->string('dividend_fy')->nullable();
            $table->decimal('bonus_percent', 10, 2)->nullable();
            $table->decimal('right_share', 10, 2)->nullable();

            // Averages
            $table->decimal('day_120_average', 10, 2)->nullable();
            $table->decimal('day_180_average', 10, 2)->nullable();
            $table->decimal('day_30_avg_volume', 15, 2)->nullable();
            $table->decimal('year_1_yield', 10, 2)->nullable();

            // Add indexes for common filters
            $table->index('pe_ratio');
            $table->index('pbv');
            $table->index('eps');
        });
    }

    public function down(): void
    {
        Schema::table('stocks', function (Blueprint $table) {
            $table->dropColumn([
                'market_price',
                'week_52_high',
                'week_52_low',
                'eps',
                'eps_fy',
                'pe_ratio',
                'book_value',
                'pbv',
                'dividend_percent',
                'dividend_fy',
                'bonus_percent',
                'right_share',
                'day_120_average',
                'day_180_average',
                'day_30_avg_volume',
                'year_1_yield'
            ]);
        });
    }
};
