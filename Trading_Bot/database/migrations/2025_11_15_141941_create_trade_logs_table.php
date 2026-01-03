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
        Schema::create('trade_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('position_id')->nullable()->constrained()->onDelete('set null');
            $table->foreignId('bot_session_id')->nullable()->constrained()->onDelete('set null');
            $table->string('symbol', 10)->index();
            $table->enum('action', ['buy', 'sell'])->index();
            $table->enum('type', ['open', 'close', 'add', 'reduce'])->default('open');
            $table->integer('quantity');
            $table->decimal('price', 10, 2);
            $table->decimal('total_value', 12, 2);
            $table->decimal('fees', 10, 2)->default(0);
            $table->decimal('realized_pnl', 12, 2)->nullable();
            $table->decimal('realized_pnl_percent', 8, 2)->nullable();
            $table->text('notes')->nullable();
            $table->json('tags')->nullable();
            $table->string('order_id')->nullable();
            $table->enum('status', ['executed', 'pending', 'failed', 'cancelled'])->default('executed')->index();
            $table->string('execution_method')->nullable(); // manual, bot, strategy
            $table->json('metadata')->nullable(); // Additional data (stop_loss, take_profit, etc)
            $table->timestamp('executed_at')->nullable()->index();
            $table->timestamps();

            // Indexes for performance
            $table->index(['user_id', 'executed_at']);
            $table->index(['user_id', 'symbol']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('trade_logs');
    }
};
