<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use Illuminate\Database\Seeder;

class MenuSeeder extends Seeder
{
    public function run(): void
    {
        $addons = [
            ['name' => 'Extra Bilao Pancit (Med)', 'price' => 450],
            ['name' => 'Extra Bilao Spaghetti (Med)', 'price' => 500],
            ['name' => 'Extra Bilao Palabok (Med)', 'price' => 550],
            ['name' => 'Extra Tray Fried Chicken', 'price' => 650],
            ['name' => 'Extra Tray Cordon Bleu', 'price' => 650],
            ['name' => 'Extra 50pcs Lumpia Shanghai', 'price' => 450],
            ['name' => 'Extra 50pcs Puto Cheese', 'price' => 350],
            ['name' => 'Extra 1.5L Softdrinks', 'price' => 85],
        ];

        $swapOptions = [
            ['name' => 'Pancit Canton/Bihon', 'price_delta' => 0],
            ['name' => 'Palabok', 'price_delta' => 0],
            ['name' => 'Spaghetti', 'price_delta' => 0],
            ['name' => 'Carbonara', 'price_delta' => 50],
            ['name' => 'Fried Chicken', 'price_delta' => 150],
            ['name' => 'Cordon Bleu', 'price_delta' => 150],
            ['name' => 'Lumpia Shanghai', 'price_delta' => 0],
            ['name' => 'Pork Sisig', 'price_delta' => 150],
            ['name' => 'Chicken/Pork Kaldereta', 'price_delta' => 150],
            ['name' => 'Pork BBQ', 'price_delta' => 150],
            ['name' => 'Chop Suey', 'price_delta' => 50],
            ['name' => 'Puto Cheese', 'price_delta' => 0],
        ];

        $lechon = [
            [
                'name' => 'Lechon de Leche', 'base_price' => 10000, 'pax_info' => '10kgs to 12kgs',
                'variants' => [['name' => '10kgs - 12kgs', 'price_delta' => 0]],
            ],
            [
                'name' => 'Lechon Baboy', 'base_price' => 11500, 'pax_info' => '15kgs - 55kgs',
                'variants' => [
                    ['name' => '15kgs', 'price_delta' => 0], ['name' => '20kgs', 'price_delta' => 1000],
                    ['name' => '25kgs', 'price_delta' => 2000], ['name' => '30kgs', 'price_delta' => 4000],
                    ['name' => '35kgs', 'price_delta' => 5000], ['name' => '40kgs', 'price_delta' => 7000],
                    ['name' => '45kgs', 'price_delta' => 9000], ['name' => '50kgs', 'price_delta' => 11000],
                    ['name' => '55kgs', 'price_delta' => 13000],
                ],
            ],
            [
                'name' => 'Lechon Ulo', 'base_price' => 2300, 'pax_info' => '4kgs - 8kgs',
                'variants' => [
                    ['name' => '4kgs', 'price_delta' => 0], ['name' => '5kgs', 'price_delta' => 200],
                    ['name' => '6kgs', 'price_delta' => 500], ['name' => '7kgs', 'price_delta' => 1000],
                    ['name' => '8kgs', 'price_delta' => 1200],
                ],
            ],
            [
                'name' => 'Lechon Belly', 'base_price' => 2000, 'pax_info' => '2kgs - 8kgs',
                'variants' => [
                    ['name' => '2kgs', 'price_delta' => 0], ['name' => '3kgs', 'price_delta' => 1000],
                    ['name' => '4kgs', 'price_delta' => 1400], ['name' => '5kgs', 'price_delta' => 1800],
                    ['name' => '6kgs', 'price_delta' => 2200], ['name' => '7kgs', 'price_delta' => 2600],
                    ['name' => '8kgs', 'price_delta' => 2800],
                ],
            ],
        ];

        foreach ($lechon as $item) {
            $this->saveItem($item + [
                'category' => 'Lechon',
                'included_dishes' => [],
                'swap_options' => [],
                'available_addons' => $addons,
            ]);
        }

        $packages = [
            ['₱1,600 Set A', 1600, 'Good for 15 persons', ['Palabok', 'Pancit', 'Carbonara', 'Spaghetti', 'Lumpia Shanghai', 'Pandan Puto Cheese'], null],
            ['₱1,600 Set C', 1600, 'Good for 15 persons', ['Palabok', 'Spaghetti', 'Glazed Fried Chicken', 'Pancit', 'Puto Cheese', 'Lumpia Shanghai'], null],
            ['₱1,600 Set D', 1600, 'Good for 15 persons', ['Palabok', 'Carbonara', 'Fried Chicken', 'Cordon Bleu', 'Lumpia Shanghai'], 'Dessert Cups'],
            ['₱1,600 Set E', 1600, 'Good for 15 persons', ['Spaghetti', 'Palabok', 'Fried Chicken', 'Puto Cheese', 'Lumpia Shanghai', 'Hotdog & Marshmallow Skewers'], null],
            ['₱1,700 Package', 1700, 'Medium Bilao Set', ['Medium Spaghetti/Carbonara', 'Medium Pancit/Palabok', '20pcs Puto Cheese', '25pcs Lumpia Shanghai'], null],
            ['₱1,700 Set B', 1700, 'Good for 15 persons', ['Palabok', 'Pancit', 'Spaghetti', 'Fried Chicken', 'Lumpia Shanghai', 'Pork BBQ', 'Pandan Puto Cheese'], 'Sauce & Dessert Cups'],
            ['₱2,200 Set A (12")', 2200, '12" Bilao • Good for 20 persons', ['Palabok', 'Pancit', 'Puto Cheese', 'Combo Bilao (Lumpia, Chicken, Carbonara)', 'Chop Suey Tray', 'Pineapple Pork Tray'], 'Dessert Cups'],
            ['₱2,200 Set B (12")', 2200, '12" Bilao • Good for 20 persons', ['Spaghetti', 'Carbonara', 'Palabok', 'Pancit', 'Fried Chicken', 'Lumpia Shanghai', 'Cordon Bleu', 'Puto Cheese'], null],
            ['₱2,200 Set A (14")', 2200, '14" Bilao • Good for 25 persons', ['Spaghetti', 'Pancit', 'Pork Kaldereta', 'Pork Sisig', 'Lumpia Shanghai'], null],
            ['₱2,200 Set B (14")', 2200, '14" Bilao • Good for 25 persons', ['Pancit', 'Spaghetti', 'Palabok', 'Cordon Bleu', '2 Trays Puto Cheese'], 'FREE 1.5L Coke'],
            ['₱2,200 Set C (14")', 2200, '14" Bilao • Good for 25 persons', ['Palabok', 'Pancit', 'Fried Chicken', 'Cordon Bleu', 'Lumpia Shanghai'], null],
            ['₱2,200 Set D (14")', 2200, '14" Bilao', ['Pancit', 'Pork Sisig', 'Lumpia Shanghai', 'Chop Suey Tray', 'Pork Kaldereta Tray'], null],
            ['₱2,600 Package', 2600, '6 Bilao + Drink', ['Palabok', 'Pancit', 'Spaghetti', 'Lumpia Shanghai', 'Fried Chicken', 'Puto Cheese'], 'FREE 1.5L 7-Up'],
            ['₱2,800 Package', 2800, '5-Dish Combo', ['Med Pancit', 'Med Spaghetti', 'Med Tray Chicken Kaldereta', '1kl Pork Sisig', '50pcs Lumpia Shanghai'], null],
            ['₱2,800 Set A', 2800, 'Good for 30 persons', ['Spaghetti', 'Pancit', 'Fried Chicken', 'Lumpia Shanghai', 'Pork Kaldereta', 'Pork Hamonado', 'Pork Sisig'], null],
            ['₱2,800 Set B', 2800, 'Good for 30 persons', ['Palabok', 'Carbonara', 'Spaghetti', 'Pancit', 'Lumpia Shanghai', 'Cordon Bleu', 'Puto Cheese'], null],
            ['₱2,800 Set C', 2800, '7-Dish Party Set', ['Pancit', 'Cordon Bleu', 'Pork Sisig', 'Pork Kaldereta Tray', 'Pork BBQ', 'Lumpia Shanghai', 'Fried Chicken'], null],
            ['₱2,900 Medium (14")', 2900, '14" Medium Bilao', ['14" Spaghetti', '14" Carbonara', '14" Palabok/Spaghetti', '50pcs Lumpia Shanghai', '50pcs Puto Cheese'], 'FREE 1.5L Softdrink'],
            ['₱3,000 Set A Ulam Package', 3000, 'Good for 20 pax', ['Fried Chicken', 'Pork Sisig', 'Cordon Bleu', 'Lumpia Shanghai', 'Pork Kaldereta Tray', 'Carbonara Tray'], '2pcs 1.5L Coke'],
            ['₱3,000 Set B Ulam Package', 3000, 'Good for 20 pax', ['Pork Sisig', 'Cordon Bleu', 'Fried Chicken', '2 Trays Lumpia Shanghai', '2 Trays Spaghetti'], null],
            ['₱3,600 Set A (35 Pax)', 3600, 'Good for 35 persons', ['Pancit', 'Spaghetti', 'Fried Chicken', 'Pork Sisig', 'Lumpia Shanghai', 'Pork Kaldereta', 'Pork Igado/Adobo'], 'Drinks Included'],
            ['₱3,600 Set B', 3600, '8-Bilao Fiesta Set', ['Pancit', 'Spaghetti', 'Carbonara', 'Palabok', 'Puto Cheese', 'Lumpia Shanghai', 'Cordon Bleu', 'Hotdog & Marshmallow Skewers'], null],
            ['₱3,600 Ulam & Bilao Set', 3600, '7-Dish Bilao Spread', ['Spaghetti', 'Pancit', 'Cordon Bleu', 'Fried Chicken', 'Lumpia Shanghai', 'Pork Sisig', 'Pork BBQ'], 'Drinks Included'],
            ['₱3,600 9-Bilao Spread', 3600, '9-Bilao Spread', ['Carbonara', 'Spaghetti', 'Pancit', 'Palabok', 'Fried Chicken', 'Cordon Bleu', 'Pork Sisig', 'Puto Cheese', 'Pork BBQ'], null],
            ['₱4,500 Large Package', 4500, 'Large Bilao Package', ['Large Spaghetti', 'Large Pancit', 'Large Palabok', '100pcs Puto Cheese', '100pcs Lumpia Shanghai', '30pcs Fried Chicken'], 'FREE Small Maja & 1.5L Softdrinks'],
            ['₱4,600 10-Tray Package', 4600, '10 Trays + 2 Dessert Tubs', ['Spaghetti', 'Carbonara', 'Pancit', 'Palabok', 'Fried Chicken', 'Cordon Bleu', 'Lumpia Shanghai', 'Pork Sisig', 'Pork BBQ', 'Puto Cheese'], '2 Tubs Maja/Ube'],
            ['₱4,800 Aluminum Tray Package', 4800, '10 Aluminum Trays', ['Palabok', 'Spaghetti', 'Carbonara', 'Pancit', 'Pork BBQ', 'Puto Cheese', 'Cordon Bleu', 'Fried Chicken', 'Lumpia Shanghai', 'Dessert Cups Tray'], null],
            ['₱5,000 Package (40 Pax)', 5000, 'Good for 40 persons', ['6 Medium Pasta (Spag/Carbo/Pancit/Palabok)', '2 Bilao Puto (50pcs each)', '2 Bilao Lumpia (50pcs each)', '2 Bilao Fried Chicken (14pcs each)', '2 Bilao Cordon Bleu (30 cuts each)'], null],
            ['₱5,500 Large Bilao (w/ Free Drinks)', 5500, '7 Large Bilao', ['Large Puto Cheese', 'Large Fried Chicken', 'Large Pancit', 'Large Lumpia Shanghai', 'Large Spaghetti', 'Large Chicken Wings', 'Large Palabok'], 'FREE 2pcs 1.5L Soft Drinks'],
            ['₱5,500 Large Bilao (60-70 Pax)', 5500, '7 Large Bilao • Good for 60-70 persons', ['2 Large Pancit', '2 Large Palabok', '2 Large Spaghetti', 'Large Lumpia Shanghai', 'Large Puto Cheese'], null],
            ['₱7,000 Grand Bilao & Tray Package', 7000, '14 Trays & Bilao', ['Pancit', 'Spaghetti', 'Palabok', 'Carbonara', 'Lumpia Shanghai', '2 Bilao Puto Cheese', '3 Trays Ulam (Chicken/BBQ/Cordon Bleu)', '4 Rect Trays (Kaldereta/Menudo/Sisig)'], null],
            ['₱15,000 Sulit Fiesta Package', 15000, '20-Tray Mega Fiesta Package', ['Pancit', 'Palabok', 'Spaghetti', 'Carbonara', 'Fried Chicken', '2 Trays Cordon Bleu', 'Lumpia Shanghai', 'Pork BBQ', 'Puto Cheese', '2 Trays Pork Kaldereta', '2 Trays Chop Suey', '2 Trays Sweet & Sour', '2 Trays Crispy Pata', 'Kare-Kare'], null],
        ];

        foreach ($packages as [$name, $basePrice, $paxInfo, $dishes, $freebies]) {
            $this->saveItem([
                'name' => $name,
                'category' => 'Bilao & Party Packages',
                'base_price' => $basePrice,
                'pax_info' => $paxInfo,
                'included_dishes' => $dishes,
                'freebies' => $freebies,
                'swap_options' => $swapOptions,
                'variants' => [],
                'available_addons' => $addons,
            ]);
        }
    }

    private function saveItem(array $attributes): void
    {
        MenuItem::updateOrCreate(
            ['name' => $attributes['name'], 'category' => $attributes['category']],
            $attributes + ['is_active' => true],
        );
    }
}
