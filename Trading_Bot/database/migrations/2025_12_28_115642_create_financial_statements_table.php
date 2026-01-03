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
        Schema::create('financial_statements', function (Blueprint $table) {
            $table->id();
            $table->string('symbol', 20);
            $table->enum('statement_type', ['quarterly', 'annual']);
            $table->date('period_end_date');
            $table->string('fiscal_year', 10);
            $table->integer('quarter')->nullable();

            // Balance Sheet Items
            $table->decimal('total_assets', 20, 2)->nullable();
            $table->decimal('current_assets', 20, 2)->nullable();
            $table->decimal('non_current_assets', 20, 2)->nullable();
            $table->decimal('total_liabilities', 20, 2)->nullable();
            $table->decimal('current_liabilities', 20, 2)->nullable();
            $table->decimal('non_current_liabilities', 20, 2)->nullable();
            $table->decimal('shareholders_equity', 20, 2)->nullable();

            // Income Statement Items
            $table->decimal('revenue', 20, 2)->nullable();
            $table->decimal('operating_income', 20, 2)->nullable();
            $table->decimal('net_income', 20, 2)->nullable();
            $table->decimal('ebitda', 20, 2)->nullable();
            $table->decimal('eps', 15, 2)->nullable();

            // Cash Flow Items
            $table->decimal('operating_cash_flow', 20, 2)->nullable();
            $table->decimal('investing_cash_flow', 20, 2)->nullable();
            $table->decimal('financing_cash_flow', 20, 2)->nullable();
            $table->decimal('free_cash_flow', 20, 2)->nullable();

            // Key Ratios (calculated)
            $table->decimal('roe', 10, 4)->nullable(); // Return on Equity
            $table->decimal('roa', 10, 4)->nullable(); // Return on Assets
            $table->decimal('debt_to_equity', 10, 4)->nullable();
            $table->decimal('current_ratio', 10, 4)->nullable();
            $table->decimal('quick_ratio', 10, 4)->nullable();
            $table->decimal('profit_margin', 10, 4)->nullable();

            // Metadata
            $table->string('source')->nullable(); // manual, scraped, pdf_parsed
            $table->text('notes')->nullable();

            $table->timestamps();

            // Composite unique index
            $table->unique(['symbol', 'statement_type', 'period_end_date']);

            // Additional indexes
            $table->index('symbol');
            $table->index('period_end_date');
            $table->index('fiscal_year');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('financial_statements');
    }
};
