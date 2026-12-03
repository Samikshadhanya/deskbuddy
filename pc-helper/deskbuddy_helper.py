#!/usr/bin/env python3
"""
DeskBuddy PC helper
-------------------
Lets the DeskBuddy phone app control this PC (Roblox and other games,
trackpad, media keys, slides, macros).

Run it:   python deskbuddy_helper.py
Then type the address and PIN it shows into the Controller tab on the phone.
Phone and PC must be on the same Wi-Fi.

No extra installs needed on Windows. On macOS/Linux it uses `pynput`
if installed (pip install pynput), otherwise it only prints what it receives.
"""
import asyncio, base64, hashlib, json, os, platform, random, socket, struct, sys

PORT = int(os.environ.get("DESKBUDDY_PORT", "8765"))
PIN = os.environ.get("DESKBUDDY_PIN") or "%04d" % random.randint(0, 9999)
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
DRY = "--dry" in sys.argv

# ---------------------------------------------------------------- input backends
class DryInput:
    name = "print-only"
    def key(self, k, down): print("key", k, "down" if down else "up")
    def button(self, b, down): print("mouse", b, "down" if down else "up")
    def move(self, dx, dy): print("move", dx, dy)
    def scroll(self, n): print("scroll", n)
    def text(self, s): print("text", repr(s))


class WindowsInput:
    """SendInput with hardware scancodes: works in Roblox and most games."""
    name = "Windows SendInput"
    # (scancode, extended)
    SC = {
        "esc": (0x01, 0), "1": (0x02, 0), "2": (0x03, 0), "3": (0x04, 0), "4": (0x05, 0), "5": (0x06, 0),
        "6": (0x07, 0), "7": (0x08, 0), "8": (0x09, 0), "9": (0x0A, 0), "0": (0x0B, 0), "minus": (0x0C, 0),
        "equals": (0x0D, 0), "backspace": (0x0E, 0), "tab": (0x0F, 0), "q": (0x10, 0), "w": (0x11, 0),
        "e": (0x12, 0), "r": (0x13, 0), "t": (0x14, 0), "y": (0x15, 0), "u": (0x16, 0), "i": (0x17, 0),
        "o": (0x18, 0), "p": (0x19, 0), "[": (0x1A, 0), "]": (0x1B, 0), "enter": (0x1C, 0), "ctrl": (0x1D, 0),
        "a": (0x1E, 0), "s": (0x1F, 0), "d": (0x20, 0), "f": (0x21, 0), "g": (0x22, 0), "h": (0x23, 0),
        "j": (0x24, 0), "k": (0x25, 0), "l": (0x26, 0), ";": (0x27, 0), "'": (0x28, 0), "`": (0x29, 0),
        "shift": (0x2A, 0), "\\": (0x2B, 0), "z": (0x2C, 0), "x": (0x2D, 0), "c": (0x2E, 0), "v": (0x2F, 0),
        "b": (0x30, 0), "n": (0x31, 0), "m": (0x32, 0), ",": (0x33, 0), ".": (0x34, 0), "slash": (0x35, 0),
        "/": (0x35, 0), "alt": (0x38, 0), "space": (0x39, 0), "capslock": (0x3A, 0),
        "f1": (0x3B, 0), "f2": (0x3C, 0), "f3": (0x3D, 0), "f4": (0x3E, 0), "f5": (0x3F, 0), "f6": (0x40, 0),
        "f7": (0x41, 0), "f8": (0x42, 0), "f9": (0x43, 0), "f10": (0x44, 0), "f11": (0x57, 0), "f12": (0x58, 0),
        "home": (0x47, 1), "up": (0x48, 1), "pgup": (0x49, 1), "left": (0x4B, 1), "right": (0x4D, 1),
        "end": (0x4F, 1), "down": (0x50, 1), "pgdn": (0x51, 1), "insert": (0x52, 1), "delete": (0x53, 1),
        "del": (0x53, 1), "win": (0x5B, 1), "rctrl": (0x1D, 1), "ralt": (0x38, 1),
    }
    ALIAS = {"control": "ctrl", "escape": "esc", "return": "enter", "cmd": "win", "super": "win",
             "meta": "win", "option": "alt", "pageup": "pgup", "pagedown": "pgdn", "spacebar": "space"}
    VK = {"playpause": 0xB3, "next": 0xB0, "prev": 0xB1, "volup": 0xAF, "voldown": 0xAE, "mute": 0xAD}

    def __init__(self):
        import ctypes
        from ctypes import wintypes
        self.ct = ctypes
        ULONG_PTR = ctypes.c_size_t

        class KEYBDINPUT(ctypes.Structure):
            _fields_ = [("wVk", wintypes.WORD), ("wScan", wintypes.WORD), ("dwFlags", wintypes.DWORD),
                        ("time", wintypes.DWORD), ("dwExtraInfo", ULONG_PTR)]

        class MOUSEINPUT(ctypes.Structure):
            _fields_ = [("dx", wintypes.LONG), ("dy", wintypes.LONG), ("mouseData", wintypes.DWORD),
                        ("dwFlags", wintypes.DWORD), ("time", wintypes.DWORD), ("dwExtraInfo", ULONG_PTR)]

        class HARDWAREINPUT(ctypes.Structure):
            _fields_ = [("uMsg", wintypes.DWORD), ("wParamL", wintypes.WORD), ("wParamH", wintypes.WORD)]

        class _U(ctypes.Union):
            _fields_ = [("ki", KEYBDINPUT), ("mi", MOUSEINPUT), ("hi", HARDWAREINPUT)]

        class INPUT(ctypes.Structure):
            _anonymous_ = ("u",)
            _fields_ = [("type", wintypes.DWORD), ("u", _U)]

        self.KEYBDINPUT, self.MOUSEINPUT, self.INPUT = KEYBDINPUT, MOUSEINPUT, INPUT
        self.user32 = ctypes.WinDLL("user32", use_last_error=True)
        self.user32.SendInput.argtypes = (wintypes.UINT, ctypes.POINTER(INPUT), ctypes.c_int)

    def _send(self, inp):
        self.user32.SendInput(1, self.ct.byref(inp), self.ct.sizeof(inp))

    def key(self, k, down):
        k = self.ALIAS.get(k, k)
        if k in self.VK:
            inp = self.INPUT(type=1)
            inp.ki = self.KEYBDINPUT(wVk=self.VK[k], wScan=0, dwFlags=0 if down else 0x0002, time=0, dwExtraInfo=0)
            return self._send(inp)
        if k not in self.SC:
            print("  (unknown key %r ignored)" % k); return
        sc, ext = self.SC[k]
        flags = 0x0008 | (0x0001 if ext else 0) | (0 if down else 0x0002)  # SCANCODE | EXTENDED | KEYUP
        inp = self.INPUT(type=1)
        inp.ki = self.KEYBDINPUT(wVk=0, wScan=sc, dwFlags=flags, time=0, dwExtraInfo=0)
        self._send(inp)

    def _mouse(self, flags, dx=0, dy=0, data=0):
        inp = self.INPUT(type=0)
        inp.mi = self.MOUSEINPUT(dx=dx, dy=dy, mouseData=data & 0xFFFFFFFF, dwFlags=flags, time=0, dwExtraInfo=0)
        self._send(inp)

    def button(self, b, down):
        f = {"left": (0x02, 0x04), "right": (0x08, 0x10), "middle": (0x20, 0x40)}.get(b)
        if f: self._mouse(f[0] if down else f[1])

    def move(self, dx, dy): self._mouse(0x0001, int(dx), int(dy))
    def scroll(self, n): self._mouse(0x0800, data=int(-n * 120))

    def text(self, s):
        for ch in s:
            for code in struct.unpack("<%dH" % (len(ch.encode("utf-16-le")) // 2), ch.encode("utf-16-le")):
                for up in (0, 0x0002):
                    inp = self.INPUT(type=1)
                    inp.ki = self.KEYBDINPUT(wVk=0, wScan=code, dwFlags=0x0004 | up, time=0, dwExtraInfo=0)
                    self._send(inp)


class PynputInput:
    name = "pynput"

    def __init__(self):
        from pynput import keyboard, mouse
        self.kb, self.ms = keyboard.Controller(), mouse.Controller()
        K, self.B = keyboard.Key, mouse.Button
        self.special = {
            "esc": K.esc, "tab": K.tab, "enter": K.enter, "backspace": K.backspace, "space": K.space,
            "shift": K.shift, "ctrl": K.ctrl, "alt": K.alt, "win": K.cmd, "up": K.up, "down": K.down,
            "left": K.left, "right": K.right, "home": K.home, "end": K.end, "pgup": K.page_up,
            "pgdn": K.page_down, "delete": K.delete, "del": K.delete, "slash": "/",
            "playpause": getattr(K, "media_play_pause", None), "next": getattr(K, "media_next", None),
            "prev": getattr(K, "media_previous", None), "volup": getattr(K, "media_volume_up", None),
            "voldown": getattr(K, "media_volume_down", None), "mute": getattr(K, "media_volume_mute", None),
        }
        for i in range(1, 13): self.special["f%d" % i] = getattr(K, "f%d" % i)

    def _k(self, k):
        if k in self.special: return self.special[k]
        return k if len(k) == 1 else None

    def key(self, k, down):
        kk = self._k(k)
        if kk is None: return
        (self.kb.press if down else self.kb.release)(kk)

    def button(self, b, down):
        bb = {"left": self.B.left, "right": self.B.right, "middle": self.B.middle}.get(b)
        if bb: (self.ms.press if down else self.ms.release)(bb)

    def move(self, dx, dy): self.ms.move(dx, dy)
    def scroll(self, n): self.ms.scroll(0, -n)
    def text(self, s): self.kb.type(s)


def make_input():
    if DRY: return DryInput()
    if platform.system() == "Windows":
        return WindowsInput()
    try:
        return PynputInput()
    except Exception:
        print("pynput not found: running in print-only mode (pip install pynput to control this computer).")
        return DryInput()

# ---------------------------------------------------------------- tiny websocket server (stdlib only)
async def ws_handshake(reader, writer):
    data = b""
    while b"\r\n\r\n" not in data:
        chunk = await reader.read(1024)
        if not chunk or len(data) > 8192: return False
        data += chunk
    head = data.split(b"\r\n\r\n")[0].decode("latin-1")
    headers = {}
    for line in head.split("\r\n")[1:]:
        if ":" in line:
            k, v = line.split(":", 1); headers[k.strip().lower()] = v.strip()
    key = headers.get("sec-websocket-key")
    if not key or "websocket" not in headers.get("upgrade", "").lower():
        body = b"DeskBuddy helper is running. Open the Controller tab on your phone."
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: %d\r\nConnection: close\r\n\r\n%s" % (len(body), body))
        await writer.drain(); return False
    accept = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
    writer.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                  "Sec-WebSocket-Accept: %s\r\n\r\n" % accept).encode())
    await writer.drain()
    return True


async def ws_recv(reader):
    """Returns (opcode, payload bytes) or (None, None) on close."""
    try:
        h = await reader.readexactly(2)
        op, ln, masked = h[0] & 0x0F, h[1] & 0x7F, h[1] & 0x80
        if ln == 126: ln = struct.unpack(">H", await reader.readexactly(2))[0]
        elif ln == 127: ln = struct.unpack(">Q", await reader.readexactly(8))[0]
        if ln > 1 << 20: return None, None
        mask = await reader.readexactly(4) if masked else b"\0\0\0\0"
        raw = await reader.readexactly(ln)
        return op, bytes(b ^ mask[i % 4] for i, b in enumerate(raw))
    except (asyncio.IncompleteReadError, ConnectionError):
        return None, None


def ws_frame(payload, op=1):
    n = len(payload)
    if n < 126: hdr = struct.pack(">BB", 0x80 | op, n)
    elif n < 65536: hdr = struct.pack(">BBH", 0x80 | op, 126, n)
    else: hdr = struct.pack(">BBQ", 0x80 | op, 127, n)
    return hdr + payload


async def send_json(writer, obj):
    writer.write(ws_frame(json.dumps(obj).encode())); await writer.drain()

# ---------------------------------------------------------------- client session
INP = None


async def client(reader, writer):
    peer = writer.get_extra_info("peername")
    if not await ws_handshake(reader, writer):
        writer.close(); return
    authed, held_keys, held_btns = False, set(), set()
    try:
        while True:
            op, data = await ws_recv(reader)
            if op is None or op == 8: break
            if op == 9: writer.write(ws_frame(data, 10)); await writer.drain(); continue
            if op != 1: continue
            try: m = json.loads(data.decode("utf-8"))
            except ValueError: continue
            t = m.get("t")
            if not authed:
                if t == "auth" and str(m.get("pin", "")).strip() == PIN:
                    authed = True
                    print("Phone connected from %s" % peer[0])
                    await send_json(writer, {"t": "ok", "name": socket.gethostname()})
                else:
                    print("Wrong PIN from %s" % peer[0])
                    await send_json(writer, {"t": "bad"}); break
                continue
            if t == "key":
                k = str(m.get("k", "")).lower(); d = bool(m.get("d"))
                INP.key(k, d); (held_keys.add if d else held_keys.discard)(k)
            elif t == "btn":
                b = m.get("b"); d = bool(m.get("d"))
                INP.button(b, d); (held_btns.add if d else held_btns.discard)(b)
            elif t == "click":
                INP.button(m.get("b", "left"), True); INP.button(m.get("b", "left"), False)
            elif t == "move":
                INP.move(int(m.get("dx", 0)), int(m.get("dy", 0)))
            elif t == "scroll":
                INP.scroll(int(m.get("dy", 0)))
            elif t == "combo":
                keys = [str(k).lower() for k in m.get("keys", [])][:6]
                for k in keys: INP.key(k, True); await asyncio.sleep(0.01)
                for k in reversed(keys): INP.key(k, False)
            elif t == "text":
                INP.text(str(m.get("s", ""))[:500])
    finally:
        for k in list(held_keys): INP.key(k, False)
        for b in list(held_btns): INP.button(b, False)
        if authed: print("Phone disconnected")
        try: writer.close()
        except Exception: pass


def local_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("10.255.255.255", 1)); ips.add(s.getsockname()[0]); s.close()
    except OSError: pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET): ips.add(info[4][0])
    except OSError: pass
    return sorted(ip for ip in ips if not ip.startswith("127.")) or ["127.0.0.1"]


async def main():
    global INP
    INP = make_input()
    server = await asyncio.start_server(client, "0.0.0.0", PORT)
    print("=" * 46)
    print("  DeskBuddy helper running  (%s)" % INP.name)
    for ip in local_ips(): print("  Address:  %s" % ip)
    print("  PIN:      %s" % PIN)
    print("=" * 46)
    print("Type these into the Controller tab on your phone.")
    print("Keep the game window focused on the PC. Ctrl+C to stop.\n")
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    try: asyncio.run(main())
    except KeyboardInterrupt: print("\nStopped.")
