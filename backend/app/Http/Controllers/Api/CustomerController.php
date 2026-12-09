<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->id;
        $search = trim((string) $request->query('search', ''));

        $customers = Customer::query()
            ->whereHas('orders', fn (Builder $query) => $query->where('user_id', $userId))
            ->withCount([
                'orders as orders_count' => fn (Builder $query) => $query
                    ->where('user_id', $userId)
                    ->where('status', '!=', 'Cancelled'),
            ])
            ->withSum([
                'orders as total_spent' => fn (Builder $query) => $query
                    ->where('user_id', $userId)
                    ->where('status', '!=', 'Cancelled'),
            ], 'grand_total')
            ->when($search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $query) use ($search) {
                    $query->whereRaw('LOWER(name) LIKE ?', ['%' . mb_strtolower($search) . '%'])
                        ->orWhereRaw('LOWER(cp_no) LIKE ?', ['%' . mb_strtolower($search) . '%']);
                });
            })
            ->orderByDesc('orders_count')
            ->orderBy('name')
            ->get();

        return response()->json($customers);
    }

    public function show(Request $request, Customer $customer): JsonResponse
    {
        $userId = (int) $request->user()->id;

        $hasUserOrder = $customer->orders()->where('user_id', $userId)->exists();
        if (! $hasUserOrder) {
            return response()->json([
                'message' => 'Customer not found for your account.',
            ], 404);
        }

        $customer->loadCount([
            'orders as orders_count' => fn (Builder $query) => $query
                ->where('user_id', $userId)
                ->where('status', '!=', 'Cancelled'),
        ]);
        $customer->loadSum([
            'orders as total_spent' => fn (Builder $query) => $query
                ->where('user_id', $userId)
                ->where('status', '!=', 'Cancelled'),
        ], 'grand_total');
        $customer->load([
            'orders' => fn (Builder $query) => $query
                ->where('user_id', $userId)
                ->with('items')
                ->orderByDesc('order_date')
                ->orderByDesc('id'),
        ]);

        return response()->json($customer);
    }
}