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
        Schema::create('stocks', function (Blueprint $table) {
            $table->id();
            $table->string('symbol')->unique(); // NABIL, ADBL, etc.
            $table->string('name'); // Full company name
            $table->string('sector')->nullable(); // Banking, Insurance, etc.
            $table->string('exchange')->default('NEPSE'); // Exchange name
            $table->decimal('market_cap', 15, 2)->nullable();
            $table->integer('shares_outstanding')->nullable();
            $table->boolean('is_active')->default(true);
            $table->json('metadata')->nullable(); // Additional company info
            $table->timestamps();

            $table->index(['symbol', 'is_active']);
            $table->index('sector');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stocks');
    }
};
