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
        Schema::create('bot_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            // trading_account_id removed - TMS sessions now managed client-side
            // $table->foreignId('trading_account_id')->constrained()->onDelete('cascade');
            $table->string('session_id')->unique();
            $table->string('fastapi_session_id')->nullable();
            $table->string('tms_username')->nullable(); // Store username for reference only
            $table->enum('status', ['created', 'starting', 'active', 'stopping', 'stopped', 'error']);
            $table->boolean('is_logged_in')->default(false);
            $table->string('current_symbol')->nullable();
            $table->json('session_data')->nullable(); // Store session metadata
            $table->timestamp('started_at')->nullable();
            $table->timestamp('stopped_at')->nullable();
            $table->timestamp('last_activity')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bot_sessions');
    }
};
