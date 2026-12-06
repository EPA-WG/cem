"""Test-only native input on the probe's authenticated, private X server."""
import ctypes as C
import ctypes.util
import json
import os
import sys
import struct
import zlib

assert os.environ.get('DISPLAY', '').startswith('127.0.0.1:')
assert '/cem-native-zoom-' in os.environ.get('XAUTHORITY', '')
assert sys.argv[1] in ('ping', 'geometry', 'resize', 'key', 'screenshot', 'pointer')
x = C.CDLL(ctypes.util.find_library('X11'))
t = C.CDLL(ctypes.util.find_library('Xtst'))
P, W, U, I = C.c_void_p, C.c_ulong, C.c_uint, C.c_int
x.XOpenDisplay.argtypes, x.XOpenDisplay.restype = [C.c_char_p], P
x.XDefaultRootWindow.argtypes, x.XDefaultRootWindow.restype = [P], W
x.XQueryTree.argtypes = [P, W, C.POINTER(W), C.POINTER(W), C.POINTER(C.POINTER(W)), C.POINTER(U)]
x.XInternAtom.argtypes, x.XInternAtom.restype = [P, C.c_char_p, I], W
x.XGetWindowProperty.argtypes = [P, W, W, C.c_long, C.c_long, I, W, C.POINTER(W), C.POINTER(I), C.POINTER(W), C.POINTER(W), C.POINTER(C.POINTER(C.c_ubyte))]
x.XFetchName.argtypes = [P, W, C.POINTER(C.c_char_p)]
x.XFree.argtypes = [P]
x.XSetInputFocus.argtypes = [P, W, I, W]
x.XRaiseWindow.argtypes = [P, W]
x.XResizeWindow.argtypes = [P, W, U, U]
x.XStringToKeysym.argtypes, x.XStringToKeysym.restype = [C.c_char_p], W
x.XKeysymToKeycode.argtypes, x.XKeysymToKeycode.restype = [P, W], U
x.XSync.argtypes = [P, I]
x.XCloseDisplay.argtypes = [P]
x.XGetGeometry.argtypes = [P, W, C.POINTER(W), C.POINTER(I), C.POINTER(I), C.POINTER(U), C.POINTER(U), C.POINTER(U), C.POINTER(U)]
t.XTestFakeKeyEvent.argtypes = [P, U, I, W]
t.XTestFakeMotionEvent.argtypes = [P, I, I, I, W]
t.XTestFakeButtonEvent.argtypes = [P, U, I, W]
x.XTranslateCoordinates.argtypes = [P, W, W, I, I, C.POINTER(I), C.POINTER(I), C.POINTER(W)]
display = x.XOpenDisplay(None)
assert display, 'Private X display is not ready'
try:
    if sys.argv[1] == 'ping':
        sys.exit(0)
    root, parent, count = W(), W(), U()
    children = C.POINTER(W)()
    x.XQueryTree(display, x.XDefaultRootWindow(display), C.byref(root), C.byref(parent), C.byref(children), C.byref(count))
    found = []
    for index in range(count.value):
        window = children[index]
        actual, items, remaining, fmt = W(), W(), W(), I()
        data = C.POINTER(C.c_ubyte)()
        x.XGetWindowProperty(display, window, x.XInternAtom(display, b'_NET_WM_NAME', 0), 0, 1024, 0, 0, C.byref(actual), C.byref(fmt), C.byref(items), C.byref(remaining), C.byref(data))
        label = ''
        if data:
            label = C.string_at(data, items.value).decode(errors='replace')
            x.XFree(data)
        if not label:
            name = C.c_char_p()
            x.XFetchName(display, window, C.byref(name))
            label = (name.value or b'').decode(errors='replace')
            if name:
                x.XFree(name)
        if 'CEM native zoom probe' in label:
            found.append(window)
    x.XFree(children)
    assert len(found) == 1, 'Expected exactly one named probe window'
    window = found[0]
    if sys.argv[1] in ('resize', 'key'):
        x.XRaiseWindow(display, window)
        x.XSetInputFocus(display, window, 2, 0)
    if sys.argv[1] == 'resize':
        x.XResizeWindow(display, window, int(sys.argv[2]), int(sys.argv[3]))
    elif sys.argv[1] == 'key':
        assert sys.argv[2] in ('equal', '0', 'Return')
        ctrl = x.XKeysymToKeycode(display, x.XStringToKeysym(b'Control_L'))
        key = x.XKeysymToKeycode(display, x.XStringToKeysym(sys.argv[2].encode()))
        assert ctrl and key
        for code, state in [(ctrl, 1), (key, 1), (key, 0), (ctrl, 0)]:
            t.XTestFakeKeyEvent(display, code, state, 0)
    x.XSync(display, 0)
    root, left, top, width, height, border, depth = W(), I(), I(), U(), U(), U(), U()
    x.XGetGeometry(display, window, C.byref(root), C.byref(left), C.byref(top), C.byref(width), C.byref(height), C.byref(border), C.byref(depth))
    if sys.argv[1] == 'pointer':
        origin_x, origin_y, child = I(), I(), W()
        x.XTranslateCoordinates(display, window, x.XDefaultRootWindow(display), 0, 0, C.byref(origin_x), C.byref(origin_y), C.byref(child))
        px, py, ticks = map(int, sys.argv[2:5])
        assert 0 <= px < width.value and 0 <= py < height.value and abs(ticks) <= 50
        t.XTestFakeMotionEvent(display, -1, origin_x.value + px, origin_y.value + py, 0)
        for _ in range(abs(ticks)):
            button = 7 if ticks > 0 else 6
            t.XTestFakeButtonEvent(display, button, 1, 0)
            t.XTestFakeButtonEvent(display, button, 0, 0)
        x.XSync(display, 0)
    if sys.argv[1] == 'screenshot':
        class XImage(C.Structure):
            _fields_ = [('width', I), ('height', I), ('xoffset', I), ('format', I),
                        ('data', P), ('byte_order', I), ('bitmap_unit', I),
                        ('bitmap_bit_order', I), ('bitmap_pad', I), ('depth', I),
                        ('bytes_per_line', I), ('bits_per_pixel', I),
                        ('red_mask', W), ('green_mask', W), ('blue_mask', W)]
        x.XGetImage.argtypes = [P, W, I, I, U, U, W, I]
        x.XGetImage.restype = C.POINTER(XImage)
        x.XDestroyImage.argtypes = [C.POINTER(XImage)]
        image = x.XGetImage(display, window, 0, 0, width, height, W(-1), 2)
        assert image
        try:
            info = image.contents
            assert (info.bits_per_pixel, info.byte_order, info.red_mask, info.green_mask, info.blue_mask) == (32, 0, 0xff0000, 0xff00, 0xff)
            raw = C.string_at(info.data, info.bytes_per_line * info.height)
            rows = bytearray()
            for y in range(info.height):
                rows.append(0)  # PNG row filter: none.
                start = y * info.bytes_per_line
                for offset in range(start, start + info.width * 4, 4):
                    rows.extend((raw[offset + 2], raw[offset + 1], raw[offset]))
            def chunk(kind, value):
                return struct.pack('!I', len(value)) + kind + value + struct.pack('!I', zlib.crc32(kind + value))
            png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!2I5B', info.width, info.height, 8, 2, 0, 0, 0))
            png += chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b'')
            with open(sys.argv[2], 'wb') as target:
                target.write(png)
        finally:
            x.XDestroyImage(image)
    print(json.dumps({'width': width.value, 'height': height.value}))
finally:
    x.XCloseDisplay(display)
