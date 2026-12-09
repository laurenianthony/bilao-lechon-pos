<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Store Admin',
                'password' => Hash::make('admin123'),
            ]
        );

        if (class_exists(MenuSeeder::class)) {
            $this->call(MenuSeeder::class);
        }
    }
}