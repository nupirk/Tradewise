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
        Schema::create('historical_prices', function (Blueprint $table) {
            $table->id();
            $table->string('symbol', 20);
            $table->date('date');
            $table->decimal('open', 15, 2);
            $table->decimal('high', 15, 2);
            $table->decimal('low', 15, 2);
            $table->decimal('close', 15, 2);
            $table->bigInteger('volume');
            $table->decimal('turnover', 20, 2)->nullable();
            $table->integer('transactions')->nullable();
            $table->decimal('market_cap', 20, 2)->nullable();
            $table->decimal('prev_close', 15, 2)->nullable();
            $table->decimal('change', 15, 2)->nullable();
            $table->decimal('change_percent', 10, 4)->nullable();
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
        Schema::dropIfExists('historical_prices');
    }
};
