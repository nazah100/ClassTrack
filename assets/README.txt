ClassTrack — Expo app icon assets

1) Copy icon.png, android-icon-foreground.png, and android-icon-background.png
   into your project’s assets/ folder.
2) Merge the relevant fields from app-json-config.example.json into your existing app.json.
   Do not replace your whole app.json; preserve your existing name, slug, plugins, etc.
3) For Android adaptive icon, Expo uses foregroundImage + backgroundColor.
   The separate android-icon-background.png is included as a standalone background asset;
   it is not required by the standard Expo app.json adaptiveIcon config.
4) Build a new native app binary for the launcher icon change to appear:
   npx expo prebuild   (only if your workflow needs native folders)
   eas build --platform android
   Or use your existing Android build workflow.
5) Reinstall the newly built APK/AAB. An OTA update alone cannot change the installed launcher icon.

If you use app.config.js/app.config.ts, copy the same values into its exported Expo config.
