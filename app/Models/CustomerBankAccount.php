<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CustomerBankAccount extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'bank_name',
        'account_number',
        'account_name',
        'is_default',
        'sort_order',
    ];

    protected $casts = [
        'customer_id' => 'integer',
        'is_default' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * The account a buyer confirms as their transfer source.
     */
    public function scopeDefault($query)
    {
        return $query->where('is_default', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('id');
    }
}
