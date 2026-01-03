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
        Schema::table('stocks', function (Blueprint $table) {
            // Add category column for A, B, C, N class stocks
            $table->string('category', 10)->nullable()->after('sector');
            $table->string('sub_sector', 100)->nullable()->after('category');

            $table->index('category');
            $table->index('sub_sector');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('stocks', function (Blueprint $table) {
            $table->dropIndex(['category']);
            $table->dropIndex(['sub_sector']);
            $table->dropColumn(['category', 'sub_sector']);
        });
    }
};
