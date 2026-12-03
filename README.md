# DeskBuddy

Turns an old Android phone into a desk clock, focus timer, pet aquarium, fishing game and PC controller.

## What's inside

| Tab | What it does |
|---|---|
| **Clock** | Flip clock (tap it to switch 12h/24h), date, week strip, quote of the day, battery level, nearest countdown. Theme turns dark after 6:30 pm. **Night mode** dims the screen and turns the clock dim red for bedside use. Tap to wake. |
| **Focus** | Pomodoro timer with a progress ring (adjustable lengths, long break every 4th session), to-do list, countdowns to exams and trips. |
| **Tank** | Four habitats: Ocean, Space, Terrarium and Cat room. Tap to drop food and pets swim or walk to it. Pets get hungry over 12 hours, look sad and say "hungry!" when you forget them, and grow as they age and eat. Tap a pet to see it, then rename or release it. Shop sells 14 pets and 13 decorations. "Move decor" lets you drag decorations around. Day and night lighting follows the real clock. |
| **Fishing** | 60-second game. Hold to drop the hook, release to reel in. Golden fish pay 50, jellyfish cost you 5 seconds. Half your score becomes coins. |
| **Controller** | Game pad for Roblox (joystick = WASD, drag pad = camera, Jump, Shift, E/F/R/Q, click, 1-4, zoom, chat, plus an optional **Tilt** mode for driving). Also a trackpad and keyboard, media keys, a slide clicker with a talk timer, and editable macro buttons. |

Coins: you start with 100. You earn more from focus sessions (+20), ticked to-dos (+2) and fishing.

---

## 1. Get the APK (no Android Studio needed)

1. Create a new **empty** repository on GitHub (it can be private).
2. Upload the contents of this folder. The easiest way is git:
   ```
   cd DeskBuddy
   git init && git add . && git commit -m "DeskBuddy"
   git branch -M main
   git remote add origin https://github.com/<you>/deskbuddy.git
   git push -u origin main
   ```
   If you use the web "upload files" page, check that the `.github/workflows/build-apk.yml` file made it, since hidden folders are sometimes skipped. If it's missing, go to **Actions → set up a workflow yourself** and paste that file's contents in.
3. Open the **Actions** tab. The "Build APK" run takes about 3–5 minutes.
4. When it shows green, open the run and download **DeskBuddy-apk** at the bottom. Unzip it to get `app-debug.apk`.
5. Copy the APK to the old phone and open it. Allow "install unknown apps" when asked.

**Or with Android Studio:** File → Open → this folder → press ▶ Run with the phone plugged in (USB debugging on).

Works on Android 5.0 and newer. If the app looks blank on a very old phone, update **Android System WebView** from the Play Store.

## 2. Use the phone as a Roblox controller

1. Install Python 3 on your PC (python.org; tick "Add to PATH").
2. Double-click **`pc-helper/Start DeskBuddy helper.bat`** (or run `python deskbuddy_helper.py`).
   On Windows nothing else needs installing. If Windows Firewall asks, allow it on **Private networks**.
3. The window shows an **Address** and a 4-digit **PIN**. Type both into the Controller tab and press Connect. The dot turns green.
4. Click into the Roblox window on the PC so it has focus, then play from the phone.

Controls in the Game tab:
- **Left stick**: walk (W A S D)
- **Drag pad** (right): turns the camera (holds right mouse button and moves the mouse). Set the speed with "Look speed".
- **Jump** = Space, **Shift** = shift lock or sprint, **Click** = left mouse, **E/F/R/Q**, **1–4** = tools, **Zoom ±** = I/O, **Chat** = /
- **Tilt**: steer by tilting the phone. Whatever angle you hold it at when you turn Tilt on counts as center.

Troubleshooting
- *Won't connect:* make sure both devices are on the same Wi-Fi (not guest or hotspot isolation) and the address matches the helper window. Also check the firewall prompt was allowed.
- *Connected, but Roblox doesn't react:* click the Roblox window first. If it still ignores input, close the helper and run it again as administrator.
- On macOS or Linux, run `pip install pynput` first.

## Files
```
app/src/main/assets/     the whole app (HTML/CSS/JS). Open index.html in a desktop browser to preview it
app/src/main/java/...    Android wrapper: fullscreen, keeps screen on, saves data, vibration, battery, brightness
pc-helper/               PC side of the controller (Python, no dependencies on Windows)
.github/workflows/       cloud build that produces the APK
```
