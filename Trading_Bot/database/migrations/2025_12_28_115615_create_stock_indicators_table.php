<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('stock_indicators', function (Blueprint $table) {
            $table->id();
            $table->string('symbol', 20);
            $table->date('date');

            // RSI (Relative Strength Index)
            $table->decimal('rsi_14', 10, 4)->nullable();

            // MACD (Moving Average Convergence Divergence)
            $table->decimal('macd', 15, 6)->nullable();
            $table->decimal('macd_signal', 15, 6)->nullable();
            $table->decimal('macd_histogram', 15, 6)->nullable();

            // Moving Averages
            $table->decimal('sma_20', 15, 2)->nullable();
            $table->decimal('sma_50', 15, 2)->nullable();
            $table->decimal('sma_200', 15, 2)->nullable();
            $table->decimal('ema_12', 15, 2)->nullable();
            $table->decimal('ema_26', 15, 2)->nullable();

            // Bollinger Bands
            $table->decimal('bb_upper', 15, 2)->nullable();
            $table->decimal('bb_middle', 15, 2)->nullable();
            $table->decimal('bb_lower', 15, 2)->nullable();

            // Volume indicators
            $table->decimal('obv', 20, 2)->nullable(); // On-Balance Volume

            // Additional metrics
            $table->decimal('pe_ratio', 10, 2)->nullable();
            $table->decimal('pb_ratio', 10, 2)->nullable();
            $table->decimal('eps', 15, 2)->nullable();
            $table->decimal('dividend_yield', 10, 4)->nullable();

            $table->timestamp('calculated_at')->nullable();
            $table->timestamps();

            // Composite unique index
            $table->unique(['symbol', 'date']);

            // Additional indexes
            $table->index('symbol');
            $table->index('date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stock_indicators');
    }
};
