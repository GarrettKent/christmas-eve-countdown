# Christmas Eve countdown

A present that stays locked until **11:00 AM Central on Christmas Eve, 2026**.

Until then the page shows a countdown, a box you can shake, and a guess box where
Jingles the elf answers every guess without giving anything away. When the clock hits
zero the box can be opened, the present is announced, and the page turns into a new
countdown for the present itself.

This README deliberately does not say what the present is. Neither does anything the
page loads before the unlock time.

## How the secret is kept

- `index.html`, `style.css`, `main.js` and `guesses.js` are the only files a browser
  loads before the unlock time. None of them names the present. `guesses.js` recognises
  a warm guess by comparing scrambled fingerprints of words, not the words themselves.
- `reveal.js`, `reveal.css`, `gift.js`, `gift.css` and everything in `images/` are only
  requested after the countdown is over.
- The page does not trust the device clock. It asks the server what time it is, so
  changing the date on a phone does not open anything.
- This is a static site, so someone who already knows the file names could type them
  into the address bar. It is built to stop peeking, not a determined investigation.

## Previewing it

Add one of these to the address. On the live site each one also needs
`&key=YOUR-PASSPHRASE`; on `localhost` no key is needed.

| Address ending | What you see |
| --- | --- |
| `?santa=rehearsal` | 20 seconds before the unlock, then the whole thing plays out |
| `?santa=minute` | 75 seconds before the unlock |
| `?santa=open` | Time is up, present not opened yet |
| `?santa=opened` | Present already opened |
| `?warp=2026-12-24T10:59:30-06:00` | Any moment you like |

Previews keep their own saved guesses and never mark the real present as opened.

The passphrase is not written anywhere in this repository; only its SHA-256 fingerprint
is, as `previewKeyFingerprint` in `main.js`. To set a new one:

```bash
printf '%s' 'your new passphrase' | sha256sum
```

and paste the result over the old fingerprint.

To run it locally:

```bash
python3 -m http.server 8000
```

then open `http://localhost:8000/?santa=rehearsal`.

## Changing things

- Who it is for: `recipientName` at the top of `main.js`.
- When it unlocks: `unlockTime` at the top of `main.js` (and the two lines of text in
  `index.html` that say the time out loud).
- What Jingles says: the lists in `guesses.js`.

## Hosting

Plain HTML, CSS and JavaScript with no build step. Served with GitHub Pages from the
`main` branch.

Photo credits are listed on the page itself once it is unlocked.
