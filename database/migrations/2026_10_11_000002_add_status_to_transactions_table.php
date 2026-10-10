<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const OLD_VALUES = "'in_store', 'takeaway', 'delivery'";

    private const NEW_VALUES = "'in_store', 'takeaway', 'delivery', 'online'";

    public function up(): void
    {
        // Add status column for online order fulfillment
        Schema::table('transactions', function (Blueprint $table) {
            $table->enum('status', ['pending', 'processing', 'shipped', 'completed', 'cancelled'])
                ->default('pending')
                ->after('order_type');
        });

        $this->restateOrderType(self::NEW_VALUES);
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn('status');
        });

        $this->restateOrderType(self::OLD_VALUES);
    }

    /**
     * Laravel renders enum() as a CHECK/ENUM constraint everywhere. MySQL gets a
     * native MODIFY, Postgres gets its CHECK constraint rebuilt, and — contrary
     * to a common assumption — SQLite *does* enforce the CHECK that the schema
     * builder emits, so the only safe path there is dropping and re-adding the
     * column (the builder rebuilds the table behind the scenes).
     */
    private function restateOrderType(string $values): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'mysql') {
            DB::statement("ALTER TABLE transactions MODIFY COLUMN order_type ENUM({$values}) NULL");

            return;
        }

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_order_type_check');
            DB::statement("ALTER TABLE transactions ADD CONSTRAINT transactions_order_type_check CHECK (order_type::text IN ({$values}))");

            return;
        }

        // SQLite (tests): the column must be rebuilt to swap its CHECK list.
        if ($driver === 'sqlite') {
            $allows = array_map('trim', explode(',', str_replace("'", '', $values)));

            if (! Schema::hasColumn('transactions', 'order_type')) {
                Schema::table('transactions', function (Blueprint $table) use ($allows) {
                    $table->enum('order_type', $allows)
                        ->nullable()
                        ->after('qr_string');
                });

                return;
            }

            Schema::table('transactions', function (Blueprint $table) {
                $table->dropColumn('order_type');
            });
            Schema::table('transactions', function (Blueprint $table) use ($allows) {
                $table->enum('order_type', $allows)
                    ->nullable()
                    ->after('qr_string');
            });
        }
    }
};
