<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * DISABLED: Trading accounts table removed in favor of client-side credential storage.
     * TMS credentials are now encrypted and stored in the user's browser only.
     * See: CREDENTIAL_MIGRATION_PROGRESS.md for details.
     */
    public function up(): void
    {
        // Table creation disabled - using client-side credential storage
        // Schema::create('trading_accounts', function (Blueprint $table) {
        //     $table->id();
        //     $table->foreignId('user_id')->constrained()->onDelete('cascade');
        //     $table->string('tms_username');
        //     $table->string('tms_password_encrypted');
        //     $table->string('account_name')->nullable();
        //     $table->boolean('is_active')->default(true);
        //     $table->boolean('is_verified')->default(false);
        //     $table->timestamp('last_login_attempt')->nullable();
        //     $table->timestamp('last_successful_login')->nullable();
        //     $table->json('settings')->nullable();
        //     $table->timestamps();
        //
        //     $table->unique(['user_id', 'tms_username']);
        // });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Schema::dropIfExists('trading_accounts');
    }
};
