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
        Schema::create('alerts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('symbol', 10)->index();
            $table->enum('condition_type', ['price_above', 'price_below', 'percent_change_up', 'percent_change_down', 'volume_spike'])->index();
            $table->decimal('target_price', 10, 2)->nullable();
            $table->decimal('percentage', 5, 2)->nullable();
            $table->boolean('active')->default(true)->index();
            $table->timestamp('triggered_at')->nullable();
            $table->string('notification_channel')->default('browser'); // browser, email, telegram
            $table->text('message')->nullable(); // Custom message when triggered
            $table->timestamps();

            // Index for efficient alert checking
            $table->index(['active', 'symbol']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('alerts');
    }
};
