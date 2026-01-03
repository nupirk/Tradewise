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
            $table->decimal('target_buy_price', 10, 2)->nullable()->after('target_price');
            $table->decimal('target_sell_price', 10, 2)->nullable()->after('target_buy_price');
            $table->boolean('watch_for_buy')->default(false)->after('target_sell_price');
            $table->boolean('watch_for_sell')->default(false)->after('watch_for_buy');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('portfolio_stocks', function (Blueprint $table) {
            $table->dropColumn(['target_buy_price', 'target_sell_price', 'watch_for_buy', 'watch_for_sell']);
        });
    }
};
