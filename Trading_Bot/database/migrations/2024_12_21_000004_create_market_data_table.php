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
        Schema::create('market_data', function (Blueprint $table) {
            $table->id();
            $table->string('symbol');
            $table->decimal('price', 10, 2);
            $table->decimal('open_price', 10, 2)->nullable();
            $table->decimal('high_price', 10, 2)->nullable();
            $table->decimal('low_price', 10, 2)->nullable();
            $table->decimal('close_price', 10, 2)->nullable();
            $table->decimal('change_percent', 5, 2)->nullable();
            $table->bigInteger('volume')->nullable();
            $table->decimal('turnover', 15, 2)->nullable();
            $table->integer('total_trades')->nullable();
            $table->string('source')->default('scraper'); // Source of data
            $table->timestamp('market_date');
            $table->timestamps();

            $table->unique(['symbol', 'market_date', 'source']);
            $table->index(['symbol', 'market_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('market_data');
    }
};
