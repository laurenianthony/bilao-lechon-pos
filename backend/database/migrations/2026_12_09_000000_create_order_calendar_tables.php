<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('name')->index();
            $table->string('cp_no', 30)->index();
            $table->string('default_location')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('menu_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category')->default('Bilao & Party Packages');
            $table->string('pax_info')->nullable();
            $table->decimal('base_price', 10, 2);
            $table->jsonb('included_dishes')->default('[]');
            $table->jsonb('swap_options')->default('[]');
            $table->jsonb('variants')->default('[]');
            $table->jsonb('available_addons')->default('[]');
            $table->string('freebies')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name');
            $table->string('location');
            $table->string('cp_no', 30);
            $table->date('order_date')->index();
            $table->string('delivery_time')->nullable();
            $table->decimal('delivery_fee', 10, 2)->default(0);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('downpayment', 10, 2)->default(0);
            $table->decimal('subtotal', 10, 2)->default(0);
            $table->decimal('grand_total', 10, 2)->default(0);
            $table->string('status')->default('Reserved');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'order_date']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('menu_item_id')->nullable()->constrained('menu_items')->nullOnDelete();
            $table->string('item_name');
            $table->string('variant')->nullable();
            $table->jsonb('customized_dishes')->default('[]');
            $table->jsonb('selected_addons')->default('[]');
            $table->unsignedInteger('quantity')->default(1);
            $table->decimal('base_unit_price', 10, 2);
            $table->decimal('custom_unit_price', 10, 2);
            $table->decimal('line_total', 10, 2);
            $table->string('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('customers');
    }
};