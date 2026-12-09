<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $month = $request->query('month', now()->format('Y-m'));

        try {
            $startOfMonth = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
        } catch (\Throwable) {
            $month = now()->format('Y-m');
            $startOfMonth = now()->startOfMonth();
        }

        $endOfMonth = $startOfMonth->copy()->endOfMonth();

        $orders = Order::with([
            'items',
            'customer' => function ($query) use ($userId) {
                $query->withCount([
                    'orders as orders_count' => fn ($q) => $q
                        ->where('user_id', $userId)
                        ->where('status', '!=', 'Cancelled'),
                ]);
            },
        ])
            ->where('user_id', $userId)
            ->whereBetween('order_date', [
                $startOfMonth->toDateString(),
                $endOfMonth->toDateString(),
            ])
            ->orderBy('order_date', 'asc')
            ->orderBy('delivery_time', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $activeOrders = $orders->where('status', '!=', 'Cancelled');

        $totalDiscounts = $activeOrders->sum(function (Order $order) {
            $orderDiscount = (float) $order->discount_amount;
            $itemDiscounts = $order->items->sum(function ($item) {
                $diff = (float) $item->base_unit_price - (float) $item->custom_unit_price;
                return max(0, $diff * (int) $item->quantity);
            });

            return $orderDiscount + $itemDiscounts;
        });

        $totalDownpayment = $activeOrders->sum(function (Order $order) {
            return (float) $order->downpayment;
        });

        $repeatOrders = $activeOrders->filter(function (Order $order) {
            return $order->customer && (int) $order->customer->orders_count > 1;
        })->count();

        return response()->json([
            'month' => $month,
            'orders' => $orders->values(),
            'summary' => [
                'total_orders' => $activeOrders->count(),
                'gross_sales' => round((float) $activeOrders->sum('grand_total'), 2),
                'total_discounts' => round((float) $totalDiscounts, 2),
                'total_downpayment' => round((float) $totalDownpayment, 2),
                'repeat_orders' => $repeatOrders,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateOrder($request);
        $order = $this->persistOrder($validated, (int) $request->user()->id);

        return response()->json($order, 201);
    }

    public function update(Request $request, Order $order): JsonResponse
    {
        if ($deny = $this->ensureOwner($request, $order)) {
            return $deny;
        }

        $validated = $this->validateOrder($request);
        $updatedOrder = $this->persistOrder($validated, (int) $request->user()->id, $order);

        return response()->json($updatedOrder);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        if ($deny = $this->ensureOwner($request, $order)) {
            return $deny;
        }

        $userId = (int) $request->user()->id;

        $validated = $request->validate([
            'status' => ['required', 'in:Reserved,Preparing,Completed,Cancelled'],
        ]);

        $order->update(['status' => $validated['status']]);

        $order->load([
            'items',
            'customer' => function ($query) use ($userId) {
                $query->withCount([
                    'orders as orders_count' => fn ($q) => $q
                        ->where('user_id', $userId)
                        ->where('status', '!=', 'Cancelled'),
                ]);
            },
        ]);

        return response()->json($order);
    }

    public function destroy(Request $request, Order $order): JsonResponse
    {
        if ($deny = $this->ensureOwner($request, $order)) {
            return $deny;
        }

        $order->delete();

        return response()->json(['message' => 'Order deleted.']);
    }

    private function ensureOwner(Request $request, Order $order): ?JsonResponse
    {
        if ((int) $order->user_id !== (int) $request->user()->id) {
            return response()->json([
                'message' => 'You do not have permission to access this order.',
            ], 403);
        }

        return null;
    }

    private function validateOrder(Request $request): array
    {
        return $request->validate([
            'customer_name' => ['required', 'string', 'max:255'],
            'cp_no' => ['required', 'string', 'max:30'],
            'location' => ['required', 'string', 'max:255'],
            'order_date' => ['required', 'date'],
            'delivery_time' => ['nullable', 'string', 'max:50'],
            'delivery_fee' => ['nullable', 'numeric', 'min:0'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'downpayment' => ['nullable', 'numeric', 'min:0'],
            'status' => ['nullable', 'in:Reserved,Preparing,Completed,Cancelled'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => ['nullable', 'exists:menu_items,id'],
            'items.*.item_name' => ['required', 'string', 'max:255'],
            'items.*.variant' => ['nullable', 'string', 'max:255'],
            'items.*.customized_dishes' => ['nullable', 'array'],
            'items.*.selected_addons' => ['nullable', 'array'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.base_unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.custom_unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
        ]);
    }

    private function persistOrder(array $validated, int $userId, ?Order $existingOrder = null): Order
    {
        return DB::transaction(function () use ($validated, $userId, $existingOrder) {
            $name = trim($validated['customer_name']);
            $cpNo = trim($validated['cp_no']);
            $location = trim($validated['location']);

            $customer = Customer::where('cp_no', $cpNo)->first()
                ?? Customer::whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();

            if ($customer) {
                $customer->update([
                    'name' => $name,
                    'cp_no' => $cpNo,
                    'default_location' => $location,
                ]);
            } else {
                $customer = Customer::create([
                    'name' => $name,
                    'cp_no' => $cpNo,
                    'default_location' => $location,
                ]);
            }

            $preparedItems = [];
            $subtotal = 0.0;

            foreach ($validated['items'] as $item) {
                $qty = (int) $item['quantity'];
                $baseUnit = round((float) $item['base_unit_price'], 2);
                $customUnit = round((float) $item['custom_unit_price'], 2);
                $lineTotal = round($customUnit * $qty, 2);
                $subtotal += $lineTotal;

                $preparedItems[] = [
                    'menu_item_id' => $item['menu_item_id'] ?? null,
                    'item_name' => $item['item_name'],
                    'variant' => $item['variant'] ?? null,
                    'customized_dishes' => $item['customized_dishes'] ?? [],
                    'selected_addons' => $item['selected_addons'] ?? [],
                    'quantity' => $qty,
                    'base_unit_price' => $baseUnit,
                    'custom_unit_price' => $customUnit,
                    'line_total' => $lineTotal,
                    'notes' => $item['notes'] ?? null,
                ];
            }

            $subtotal = round($subtotal, 2);
            $deliveryFee = round((float) ($validated['delivery_fee'] ?? 0), 2);
            $discountAmount = round((float) ($validated['discount_amount'] ?? 0), 2);
            $grandTotal = max(0, round($subtotal + $deliveryFee - $discountAmount, 2));
            $downpayment = min($grandTotal, max(0, round((float) ($validated['downpayment'] ?? 0), 2)));

            $orderPayload = [
                'user_id' => $existingOrder?->user_id ?? $userId,
                'customer_id' => $customer->id,
                'customer_name' => $name,
                'location' => $location,
                'cp_no' => $cpNo,
                'order_date' => $validated['order_date'],
                'delivery_time' => $validated['delivery_time'] ?? null,
                'delivery_fee' => $deliveryFee,
                'discount_amount' => $discountAmount,
                'downpayment' => $downpayment,
                'subtotal' => $subtotal,
                'grand_total' => $grandTotal,
                'status' => $validated['status'] ?? ($existingOrder?->status ?? 'Reserved'),
                'notes' => $validated['notes'] ?? null,
            ];

            if ($existingOrder) {
                $existingOrder->update($orderPayload);
                $existingOrder->items()->delete();
                $order = $existingOrder;
            } else {
                $order = Order::create($orderPayload);
            }

            foreach ($preparedItems as $itemData) {
                $order->items()->create($itemData);
            }

            return $order->load([
                'items',
                'customer' => function ($query) use ($userId) {
                    $query->withCount([
                        'orders as orders_count' => fn ($q) => $q
                            ->where('user_id', $userId)
                            ->where('status', '!=', 'Cancelled'),
                    ]);
                },
            ]);
        });
    }
}