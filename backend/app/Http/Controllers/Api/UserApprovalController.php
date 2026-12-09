<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserApprovalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if ($deny = $this->ensureAdmin($request)) {
            return $deny;
        }

        $users = User::query()
            ->orderByRaw("CASE approval_status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END")
            ->orderBy('created_at', 'desc')
            ->get(['id', 'name', 'email', 'role', 'approval_status', 'approved_at', 'created_at']);

        return response()->json($users);
    }

    public function updateApproval(Request $request, User $user): JsonResponse
    {
        if ($deny = $this->ensureAdmin($request)) {
            return $deny;
        }

        $validated = $request->validate([
            'approval_status' => ['required', 'in:pending,approved,rejected'],
        ]);

        if ($request->user()->id === $user->id && $validated['approval_status'] !== 'approved') {
            return response()->json([
                'message' => 'You cannot unapprove your own admin account.',
            ], 422);
        }

        $status = $validated['approval_status'];

        $user->update([
            'approval_status' => $status,
            'approved_at' => $status === 'approved' ? now() : null,
        ]);

        if ($status !== 'approved') {
            $user->tokens()->delete();
        }

        return response()->json($user->fresh(['id', 'name', 'email', 'role', 'approval_status', 'approved_at', 'created_at']));
    }

    public function updateRole(Request $request, User $user): JsonResponse
    {
        if ($deny = $this->ensureAdmin($request)) {
            return $deny;
        }

        $validated = $request->validate([
            'role' => ['required', 'in:staff,admin'],
        ]);

        if ($request->user()->id === $user->id && $validated['role'] !== 'admin') {
            return response()->json([
                'message' => 'You cannot remove your own admin role.',
            ], 422);
        }

        $user->update([
            'role' => $validated['role'],
        ]);

        return response()->json($user->fresh(['id', 'name', 'email', 'role', 'approval_status', 'approved_at', 'created_at']));
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($deny = $this->ensureAdmin($request)) {
            return $deny;
        }

        if ($request->user()->id === $user->id) {
            return response()->json([
                'message' => 'You cannot delete your own account.',
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'message' => 'User account removed.',
        ]);
    }

    private function ensureAdmin(Request $request): ?JsonResponse
    {
        if ($request->user()?->role !== 'admin') {
            return response()->json([
                'message' => 'Admin access required.',
            ], 403);
        }

        return null;
    }
}