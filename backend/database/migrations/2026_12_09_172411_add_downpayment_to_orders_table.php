<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('orders', 'downpayment')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->decimal('downpayment', 10, 2)->default(0)->after('discount_amount');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('orders', 'downpayment')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropColumn('downpayment');
            });
        }
    }
};