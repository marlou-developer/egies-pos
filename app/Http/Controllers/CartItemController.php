<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CartItemController extends Controller
{
    public function destroy($id)
    {
        DB::transaction(function () use ($id) {
            $cart_item = CartItem::where('id', $id)->lockForUpdate()->first();

            if ($cart_item) {
                $cart_id = $cart_item->cart_id;

                // Restore product quantity before deleting the cart item
                $product = Product::where('id', $cart_item->product_id)->lockForUpdate()->first();
                if ($product) {
                    $product->update([
                        'quantity' => $product->quantity + $cart_item->quantity
                    ]);
                }

                $removed_total = $cart_item->total;

                // Delete the cart item
                $cart_item->delete();

                // Recalculate cart totals
                $cart = Cart::where('cart_id', $cart_id)->lockForUpdate()->first();
                if ($cart) {
                    $remaining_items = CartItem::where('cart_id', $cart_id)->get();

                    // Calculate new subtotal from remaining items
                    $sub_total = $remaining_items->sum(function ($item) {
                        return $item->price * $item->quantity;
                    });

                    // Calculate total item discounts
                    $total_item_discount = $remaining_items->sum('discount') + $remaining_items->sum('customer_discount');

                    // Deduct only the removed item's current total so shipping and customer discounts are preserved
                    $total_price = $cart->total_price - $removed_total;

                    // Update cart with new totals
                    $cart->update([
                        'sub_total' => $sub_total,
                        'discount_per_item' => $total_item_discount,
                        'total_price' => $total_price,
                    ]);
                    $cart->syncBalance();
                }
            }
        });

        return response()->json(['message' => 'Item deleted successfully']);
    }
}
