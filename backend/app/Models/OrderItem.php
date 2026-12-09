<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'menu_item_id',
        'item_name',
        'variant',
        'customized_dishes',
        'selected_addons',
        'quantity',
        'base_unit_price',
        'custom_unit_price',
        'line_total',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'customized_dishes' => 'array',
            'selected_addons' => 'array',
            'quantity' => 'integer',
            'base_unit_price' => 'decimal:2',
            'custom_unit_price' => 'decimal:2',
            'line_total' => 'decimal:2',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function menuItem(): BelongsTo
    {
        return $this->belongsTo(MenuItem::class);
    }
}
