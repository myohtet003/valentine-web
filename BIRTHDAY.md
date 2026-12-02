# Birthday memories

The birthday album is available all year at `/birthday-memories`, after the existing unlock screen. Open it from the Birthday memories card on Today or Memories. It opens directly into the saved photos, wishes, voice message, and gift. There is no birthday box or candle step, and it does not replace the Today dashboard.

`BIRTHDAY_DATE_KEY` is no longer used to control access. The saved date displayed in the album is 23 October 2026. The original candle component remains in the source but is not part of this flow.

## Personalize before publishing

- The current recording is `public/audio/Birthday-wish.mp3`, configured as `/audio/Birthday-wish.mp3` in `src/lib/dashboard/birthday.ts`. Keep the leading slash so the audio loads correctly from the album URL. An empty source shows a coming-soon message instead of a broken player.
- Edit `giftTitle` and `giftMessage` in that same file to describe your actual gift or birthday plan. The initial message is a promise to spend a day together, not a booking.
- Edit the four photos and short Burmese captions in `src/components/birthday/BirthdayExtras.tsx`. No dates are shown because the actual photo dates are not known.

## Check the experience

No date changes are needed to preview the album.

1. Unlock the existing dashboard and open Birthday memories. The album should open immediately on any date, without a candle or birthday box.
2. Tap Music to play the birthday song. Audio must not autoplay on entry.
3. Move through all four memories with arrows and dots, including wrapping from last to first.
4. With a recording configured, play, pause, seek, and finish the voice message. Background music should pause during speech and resume only if music is enabled. Muting music during speech must keep it off afterward.
5. Unwrap the final gift, return to Memories, and reopen the album. Leaving the page should stop birthday audio. A refresh on `/birthday-memories` should also load the album after unlocking.
6. Check on a narrow mobile screen and with reduced motion enabled. New story transitions respect reduced motion.
