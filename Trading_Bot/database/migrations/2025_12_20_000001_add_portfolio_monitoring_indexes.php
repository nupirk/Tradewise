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
        Schema::table('portfolio_stocks', function (Blueprint $table) {
            // Index for target sell monitoring
            $table->index(['watch_for_sell', 'target_sell_price'], 'idx_watch_sell');

            // Index for target buy monitoring
            $table->index(['watch_for_buy', 'target_buy_price'], 'idx_watch_buy');

            // Composite index for faster joins
            $table->index(['portfolio_id', 'stock_id'], 'idx_portfolio_stock');
        });

        Schema::table('bot_sessions', function (Blueprint $table) {
            // Index for finding active sessions
            $table->index(['user_id', 'status'], 'idx_user_active_sessions');
        });

        Schema::table('positions', function (Blueprint $table) {
            // Index for finding active positions by user
            $table->index(['user_id', 'status', 'stock_id'], 'idx_user_active_positions');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('portfolio_stocks', function (Blueprint $table) {
            $table->dropIndex('idx_watch_sell');
            $table->dropIndex('idx_watch_buy');
            $table->dropIndex('idx_portfolio_stock');
        });

        Schema::table('bot_sessions', function (Blueprint $table) {
            $table->dropIndex('idx_user_active_sessions');
        });

        Schema::table('positions', function (Blueprint $table) {
            $table->dropIndex('idx_user_active_positions');
        });
    }
};
