<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class LanguageController extends Controller
{
    public function switch(Request $request): RedirectResponse|JsonResponse
    {
        $request->validate([
            'locale' => ['required', 'string', 'in:id,en'],
        ]);

        $locale = $request->input('locale', 'id');

        app()->setLocale($locale);

        $request->session()->put('locale', $locale);

        if ($request->user()) {
            $request->user()->update(['locale' => $locale]);
        }

        cookie()->queue('locale', $locale, 60 * 24 * 365);

        // The dashboard switcher applies the new language on the client and then
        // POSTs here in the background to persist it. It must not be handed a
        // redirect: there is no page to come back to, and following one would
        // re-fetch the document this switch deliberately avoids reloading.
        if ($request->expectsJson()) {
            return response()->json(['locale' => $locale]);
        }

        return redirect()->back()->with('success', __('messages.language.changed'));
    }
}
