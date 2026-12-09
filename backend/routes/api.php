<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\UserApprovalController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::apiResource('menu-items', MenuItemController::class)->except(['show']);
    Route::apiResource('orders', OrderController::class)->except(['show']);
    Route::patch('orders/{order}/status', [OrderController::class, 'updateStatus']);
    Route::apiResource('customers', CustomerController::class)->only(['index', 'show']);

    Route::prefix('users')->group(function () {
        Route::get('/', [UserApprovalController::class, 'index']);
        Route::patch('/{user}/approval', [UserApprovalController::class, 'updateApproval']);
        Route::patch('/{user}/role', [UserApprovalController::class, 'updateRole']);
        Route::delete('/{user}', [UserApprovalController::class, 'destroy']);
    });
});