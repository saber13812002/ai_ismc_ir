<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class DailyPick extends Model
{
    protected $fillable = ['content_id', 'pick_date'];

    protected $casts = ['pick_date' => 'date'];

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    /**
     * Set the daily pick for a given date (defaults to today).
     * Deletes any existing pick for that date first.
     */
    public static function setDailyPick(int $contentId, ?string $date = null): DailyPick
    {
        $date = $date ? Carbon::parse($date) : Carbon::today();

        // Delete any existing pick for this date
        static::where('pick_date', $date)->delete();

        return static::create([
            'content_id' => $contentId,
            'pick_date' => $date,
        ]);
    }

    /**
     * Get the daily pick for a given date (defaults to today).
     */
    public static function getDailyPick(?string $date = null): ?DailyPick
    {
        $date = $date ? Carbon::parse($date) : Carbon::today();
        return static::with('content')->where('pick_date', $date)->first();
    }
}