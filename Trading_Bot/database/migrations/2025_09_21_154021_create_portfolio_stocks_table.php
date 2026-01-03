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
        Schema::create('portfolio_stocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('portfolio_id')->constrained()->onDelete('cascade');
            $table->foreignId('stock_id')->constrained()->onDelete('cascade');
            $table->decimal('target_price', 10, 2)->nullable(); // User's target price
            $table->decimal('stop_loss_price', 10, 2)->nullable(); // Watchlist stop loss
            $table->text('notes')->nullable(); // User notes about this stock
            $table->boolean('alerts_enabled')->default(true);
            $table->json('alert_settings')->nullable(); // Price alerts, volume alerts, etc.
            $table->timestamps();

            $table->unique(['portfolio_id', 'stock_id']); // One stock per portfolio
            $table->index(['portfolio_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('portfolio_stocks');
    }
};
