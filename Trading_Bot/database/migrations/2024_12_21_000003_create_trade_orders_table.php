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
        Schema::create('trade_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('bot_session_id')->constrained()->onDelete('cascade');
            $table->string('symbol');
            $table->enum('action', ['buy', 'sell']);
            $table->integer('quantity');
            $table->decimal('price', 10, 2)->nullable();
            $table->enum('status', ['pending', 'executed', 'failed', 'cancelled']);
            $table->string('order_type')->default('market'); // market, limit, etc.
            $table->json('tms_response')->nullable(); // Store TMS response
            $table->timestamp('executed_at')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('trade_orders');
    }
};
