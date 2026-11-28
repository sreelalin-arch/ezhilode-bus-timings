# Ezhilode Bus Timings

Plain HTML/CSS/JS app (no build step). Everything the app serves lives in `www/`.

- `www/data/buses.json`: the timetable. Edit only this file to update timings.
- `www/styles.css`: all styling/design (change this to restyle).
- `www/app.js`: logic (search, filters, next bus, 5-minute green glow).
- `www/manifest.webmanifest`, `www/sw.js`, `www/icons/`: PWA files (installable, works offline).

## Update the timetable
Edit `www/data/buses.json`. Each bus: `time` (24h, HH:MM), `places` (list), optional `busName`, `operator`,
`direction` (default is `meta.defaultDirection`, "Pilathara"), `status` (`"verified"` once confirmed).
For Kunchimangalam / Payyanur side buses add `"direction": "Kunchimangalam"` or `"Payyanur"`; the direction dropdown updates automatically.

## Option A: install as an app (PWA, quickest)
1. Host the `www` folder on any HTTPS host (Netlify Drop, GitHub Pages, Cloudflare Pages, Firebase Hosting).
2. Open the link in Chrome on Android, then menu > Install app / Add to Home screen.

## Option B: real Android app (APK/AAB) with Capacitor
Needs Node.js and Android Studio.
```
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android      # build APK / AAB from Android Studio
```
After editing anything in `www/`, run `npx cap sync android` again.
App id is in `capacitor.config.json` (`in.ezhilode.bustimings`); change it before publishing.
App icons: the artwork is in `assets/`. After `npx cap add android`, run `npm install -D @capacitor/assets` then `npx capacitor-assets generate --android` to create all Android launcher icons (round and adaptive).

## Option C: wrap the hosted PWA
Use PWABuilder.com or Bubblewrap to produce an Android package from the hosted PWA URL.

## Test locally
`npx serve www` (the data file is loaded with fetch, so opening index.html directly from disk will not work).

Time logic always uses India time (IST), so phone and PC agree.
