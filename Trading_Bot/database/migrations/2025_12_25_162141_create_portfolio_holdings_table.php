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
        Schema::create('portfolio_holdings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('portfolio_id')->constrained()->onDelete('cascade');
            $table->foreignId('stock_id')->constrained()->onDelete('cascade');
            $table->decimal('quantity', 15, 4); // Number of shares owned
            $table->decimal('entry_price', 15, 4); // Price at which purchased
            $table->timestamp('purchased_at')->nullable(); // When purchased
            $table->text('notes')->nullable(); // Optional notes
            // cost_basis can be calculated in application as quantity * entry_price
            $table->timestamps();

            // Prevent duplicate holdings for same stock in same portfolio
            $table->unique(['portfolio_id', 'stock_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('portfolio_holdings');
    }
};
