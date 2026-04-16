# Expo Go Android Run Commands

Use these commands when the app shows **"An error happened, retry"** in Expo Go.

## 1) Verify phone is connected (USB debugging enabled)

```bash
adb devices
```

You should see your device listed as `device`.

## 2) Create USB reverse ports (avoid Wi-Fi/LAN issues)

```bash
adb reverse tcp:8081 tcp:8081
adb reverse tcp:19000 tcp:19000
adb reverse tcp:19001 tcp:19001
adb reverse --list
```

Expected in list:

- `tcp:8081`
- `tcp:19000`
- `tcp:19001`

## 3) Start Expo in localhost mode

From project folder:

```bash
npx expo start --localhost --clear
```

Then in Expo terminal press:

- `a` to open Android
- `r` to reload app (if needed)

## 4) If Expo Go still fails

1. Force close Expo Go on phone.
2. Run `a` again from Expo terminal.
3. If needed, rerun step 2 (`adb reverse ...`) and restart Expo.

## Optional checks

- Run diagnostics:

```bash
npx expo-doctor
```

- Keep Expo Go updated to the SDK-recommended version.

