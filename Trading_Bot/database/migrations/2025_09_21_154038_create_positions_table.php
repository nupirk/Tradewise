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
        Schema::create('positions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('portfolio_id')->nullable()->constrained()->onDelete('set null');
            $table->foreignId('stock_id')->constrained();
            $table->foreignId('bot_session_id')->nullable()->constrained()->onDelete('set null');

            // Position details
            $table->enum('type', ['long', 'short'])->default('long');
            $table->integer('quantity');
            $table->decimal('entry_price', 10, 2);
            $table->decimal('current_price', 10, 2)->nullable();
            $table->decimal('exit_price', 10, 2)->nullable();

            // Risk management
            $table->decimal('stop_loss_price', 10, 2)->nullable();
            $table->enum('stop_loss_type', ['fixed', 'trailing', 'percentage'])->nullable();
            $table->decimal('stop_loss_percentage', 5, 2)->nullable();
            $table->decimal('trailing_stop_peak', 10, 2)->nullable();
            $table->decimal('take_profit_price', 10, 2)->nullable();

            // Status and tracking
            $table->enum('status', ['active', 'closed', 'partially_closed'])->default('active');
            $table->enum('exit_reason', ['manual', 'stop_loss', 'take_profit', 'market_close'])->nullable();
            $table->decimal('realized_pnl', 10, 2)->nullable();
            $table->decimal('unrealized_pnl', 10, 2)->nullable();

            // Trade execution details
            $table->string('entry_order_id')->nullable();
            $table->string('exit_order_id')->nullable();
            $table->timestamp('entry_time');
            $table->timestamp('exit_time')->nullable();
            $table->json('metadata')->nullable(); // Additional trade info

            $table->timestamps();

            // Indexes for performance
            $table->index(['user_id', 'status']);
            $table->index(['stock_id', 'status']);
            $table->index(['status', 'stop_loss_price']);
            $table->index('entry_time');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('positions');
    }
};
