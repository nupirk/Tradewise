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
        Schema::table('positions', function (Blueprint $table) {
            $table->enum('stop_loss_action', ['auto', 'notify', 'both'])
                ->default('auto')
                ->after('stop_loss_percentage')
                ->comment('Action when stop-loss triggered: auto-execute, notify only, or both');

            $table->enum('take_profit_action', ['auto', 'notify', 'both'])
                ->default('auto')
                ->after('take_profit_price')
                ->comment('Action when take-profit triggered: auto-execute, notify only, or both');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('positions', function (Blueprint $table) {
            $table->dropColumn(['stop_loss_action', 'take_profit_action']);
        });
    }
};
