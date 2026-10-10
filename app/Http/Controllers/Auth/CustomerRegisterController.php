<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\User;
use App\Support\BotGuard;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Spatie\Permission\Models\Role;

class CustomerRegisterController extends Controller
{
    /**
     * Storefront registration — separate from the staff /register flow. Creates
     * the user, the linked Customer record, and (optionally) the buyer's own
     * bank account for their transfer proofs.
     */
    public function create(): InertiaResponse|Response
    {
        abort_unless(config('security.auth.public_registration'), 404);

        return Inertia::render('Auth/CustomerRegister', [
            'botGuard' => BotGuard::payload(),
        ]);
    }

    /**
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        abort_unless(config('security.auth.public_registration'), 404);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:'.User::class,
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'no_telp' => 'required|string|max:20',
            'address' => 'required|string|max:500',
            'province_name' => 'nullable|string|max:100',
            'regency_name' => 'nullable|string|max:100',
            'district_name' => 'nullable|string|max:100',
            'village_name' => 'nullable|string|max:100',
            'avatar' => 'nullable|image|mimes:jpeg,jpg,png,webp|max:1024',
        ]);

        $user = DB::transaction(function () use ($request, $validated) {
            $avatar = $request->file('avatar');
            $avatarName = null;
            if ($avatar) {
                $avatarName = 'avatars/'.Str::random(32).'.'.$avatar->getClientOriginalExtension();
                Storage::disk('public')->put($avatarName, file_get_contents($avatar->getRealPath()));
            }

            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'avatar' => $avatarName,
            ]);

            // The store experience requires a Customer record immediately so the
            // checkout can bind orders; loyalty fields stay untouched (admin-only).
            Customer::create([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'no_telp' => $validated['no_telp'],
                'address' => $validated['address'],
                'province_name' => $validated['province_name'] ?? null,
                'regency_name' => $validated['regency_name'] ?? null,
                'district_name' => $validated['district_name'] ?? null,
                'village_name' => $validated['village_name'] ?? null,
            ]);

            if ($role = Role::where('name', 'customer')->first()) {
                $user->assignRole($role);
            }

            // The store flow (cart → checkout) requires a verified account, and a
            // buyer who just registered has no mailbox roundtrip to wait for.
            $user->markEmailAsVerified();

            event(new Registered($user));

            return $user;
        });

        Auth::login($user);

        return redirect()->route('store.index')->with('success', 'Registrasi berhasil. Selamat berbelanja!');
    }
}
