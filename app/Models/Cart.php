<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Cart extends Model
{
    //
    protected $fillable = [
        'cart_id',
        'customer_id',
        'user_id',
        'order_id',
        'customer',
        'sub_total',
        'customer_total_discount',
        'discount_per_item',
        'discount_per_order',
        'shipping_fee',
        'total_price',
        'payment_type',
        'tax',
        'customer_amount',
        'change',
        'status',
        'is_credit',
        'shop',
        'shopee_store',
        'balance',
        'due_date',
        'is_read',
        'created_at'
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id', 'id');
    }
    public function cart_items(): HasMany
    {
        return $this->hasMany(CartItem::class, 'cart_id', 'cart_id')->with(['product']);
    }
    public function credit_payments(): HasMany
    {
        return $this->hasMany(CreditPayment::class, 'cart_id', 'cart_id');
    }

    // Balance = current total minus payments already made (credit carts only).
    public function syncBalance(): void
    {
        if ($this->is_credit != 'true') {
            return;
        }

        $total_payments = $this->credit_payments()->sum('amount');
        $balance = max(0, $this->total_price - $total_payments);

        $this->update([
            'balance' => $balance,
            'status' => $balance <= 0 ? 'Paid' : ($total_payments > 0 ? 'Partial' : 'Pending'),
        ]);
    }   
}
