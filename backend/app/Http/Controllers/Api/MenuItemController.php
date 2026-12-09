<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MenuItemController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            MenuItem::query()
                ->where('is_active', true)
                ->orderBy('category')
                ->orderBy('base_price')
                ->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $menuItem = MenuItem::create($request->validate($this->rules()));

        return response()->json($menuItem, 201);
    }

    public function update(Request $request, MenuItem $menuItem): JsonResponse
    {
        $menuItem->update($request->validate($this->rules($menuItem)));

        return response()->json($menuItem->refresh());
    }

    public function destroy(MenuItem $menuItem): JsonResponse
    {
        $menuItem->update(['is_active' => false]);

        return response()->json(['message' => 'Menu item archived.']);
    }

    private function rules(?MenuItem $menuItem = null): array
    {
        $required = $menuItem === null ? 'required' : 'sometimes|required';
        $optional = $menuItem === null ? 'nullable' : 'sometimes|nullable';

        return [
            'name' => [$required, 'string', 'max:255'],
            'category' => [$required, 'string', 'max:255'],
            'pax_info' => [$optional, 'string', 'max:255'],
            'base_price' => [$required, 'numeric', 'min:0'],
            'included_dishes' => [$optional, 'array'],
            'included_dishes.*' => ['string'],
            'swap_options' => [$optional, 'array'],
            'swap_options.*' => ['array:name,price_delta'],
            'swap_options.*.name' => ['required_with:swap_options', 'string'],
            'swap_options.*.price_delta' => ['required_with:swap_options', 'numeric'],
            'variants' => [$optional, 'array'],
            'variants.*' => ['array:name,price_delta'],
            'variants.*.name' => ['required_with:variants', 'string'],
            'variants.*.price_delta' => ['required_with:variants', 'numeric'],
            'available_addons' => [$optional, 'array'],
            'available_addons.*' => ['array:name,price'],
            'available_addons.*.name' => ['required_with:available_addons', 'string'],
            'available_addons.*.price' => ['required_with:available_addons', 'numeric', 'min:0'],
            'freebies' => [$optional, 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
