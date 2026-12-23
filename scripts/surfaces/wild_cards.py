"""
The foliage cards of the continent. Each is drawn growing up from the middle of its lower edge.

Brightness above three quarters is for what may take a colour of its own (Paint.bloom): snow, petals,
silk, glowing caps. Leaves stay below that.
"""
import os
import cv2
import numpy as np
from make import OUT, branch, spray

UP = -np.pi / 2


def palm(r, line, blade):
    line([(0.5, 1.0), (0.5, 0.05)], 0.013, 0.62)
    for i in range(46):
        t = i / 45; y = 0.95 - 0.90 * t; l = 0.47 * np.sin(np.pi * (0.10 + 0.86 * t) ** 0.85) ** 0.6 * r.uniform(0.86, 1.05)
        for s in (-1, 1):
            if r.random() < 0.05: continue
            a, v = UP + s * (1.15 - 0.62 * t + r.normal() * 0.07), r.uniform(0.34, 0.70)
            # Each leaflet droops towards its tip.
            blade(0.5, y, a, l * 0.62, 0.0085, v, False)
            blade(0.5 + np.cos(a) * l * 0.43, y + np.sin(a) * l * 0.43, a + s * 0.22, l * 0.55, 0.0075, v * 0.94, False)


def umbrella(r, line, blade):
    # The crown of an acacia from the side: flat on top, open below, held up by a fan of thin limbs.
    for i in range(9):
        x, y = 0.5 + (i - 4) * 0.095, 0.44 + 0.02 * abs(i - 4) + r.normal() * 0.01
        line([(0.5, 0.98), (0.5 + (x - 0.5) * 0.45, 0.72), (x, y)], 0.010, 0.26)
        for s in (-1, 1): line([(0.5 + (x - 0.5) * 0.55, 0.66), (x + s * 0.05, y - 0.02)], 0.005, 0.28)
    for layer, (y0, half, n) in enumerate(((0.47, 0.36, 520), (0.40, 0.45, 950), (0.335, 0.40, 800), (0.285, 0.27, 420))):
        for _ in range(n):
            u = r.uniform(-1, 1); x = 0.5 + u * half
            # Clumped, with sky between the clumps.
            if np.sin(x * 47 + layer * 1.9) + np.sin(x * 23 + layer) < -0.75: continue
            blade(x, y0 + 0.03 * u * u + r.normal() * 0.016, r.uniform(0, 6.28), r.uniform(0.015, 0.027), 0.0062, min(0.72, 0.30 + 0.11 * layer + r.uniform(0, 0.2)), False)


def thorn(r, line, blade):
    def limb(x, y, a, l, w, depth):
        for i in range(5):
            # Never straight, never round: it changes its mind at every knot.
            a += r.choice([-1, 1]) * r.uniform(0.25, 0.65)
            nx, ny = x + np.cos(a) * l / 5, y + np.sin(a) * l / 5
            if np.hypot(nx - 0.5, (ny - 0.55) * 1.05) > 0.45: return
            line([(x, y), (nx, ny)], w * (1 - 0.13 * i), 0.40 + 0.2 * r.random())
            for s in (-1, 1):
                if r.random() < 0.8: b = a + s * r.uniform(0.9, 1.5); line([(nx, ny), (nx + np.cos(b) * 0.032, ny + np.sin(b) * 0.032)], 0.0038, 0.66)
            if depth and r.random() < 0.66: limb(nx, ny, a + r.choice([-1, 1]) * r.uniform(0.6, 1.1), l * r.uniform(0.5, 0.75), w * 0.62, depth - 1)
            if depth < 2 and r.random() < 0.3: blade(nx, ny, r.uniform(0, 6.28), 0.034, 0.010, r.uniform(0.45, 0.7), False)
            x, y = nx, ny
    for a in (-1.57, -2.3, -0.85, -1.95, -1.2): limb(0.5, 0.96, a, r.uniform(0.62, 0.86), 0.014, 3)


def snowfir(r, line, blade):
    # A fir bough bent under three weeks of snow: it lies in heaps, and the needles show between them and at the rim.
    line([(0.5, 0.98), (0.5, 0.10)], 0.012, 0.26)
    for i in range(11):
        y = 0.94 - i * 0.078; l = 0.45 * (1 - i / 12.5)
        for s in (-1, 1):
            a = UP + s * r.uniform(0.95, 1.3); q = l * r.uniform(0.8, 1.08)
            for k in range(13):
                t = k / 12
                for d in (-1, 1):
                    for _ in range(2): blade(0.5 + np.cos(a) * q * t + r.normal() * 0.008, y + np.sin(a) * q * t + r.normal() * 0.008, a + d * r.uniform(0.3, 0.95), r.uniform(0.045, 0.078), 0.0042, r.uniform(0.20, 0.55), False)
    for _ in range(58):
        t = r.random() ** 0.85; y = 0.90 - 0.76 * t; x = 0.5 + r.uniform(-1, 1) * 0.36 * (1 - 0.86 * t); w = r.uniform(0.028, 0.062) * (1.1 - 0.5 * t); a = 0.5 * np.sign(x - 0.5) * r.uniform(0.4, 1.2)
        for k in range(5): blade(x + r.normal() * w * 0.5 - np.cos(a) * w, y + r.normal() * w * 0.28 - np.sin(a) * w, a + r.normal() * 0.25, w * r.uniform(1.6, 2.4), w * r.uniform(0.38, 0.56), r.uniform(0.84, 1.0), False)


def blossom(r, line, blade):
    spots = []
    def leaf(x, y, a, t):
        if np.hypot(x - 0.5, y - 0.52) > 0.40: return
        for _ in range(2):
            if r.random() < 0.5: blade(x, y, a + r.choice([-1, 1]) * r.uniform(0.4, 1.3), r.uniform(0.032, 0.052), 0.0115, r.uniform(0.32, 0.66), False)
            if r.random() < 0.85: spots.append((x + r.normal() * 0.026, y + r.normal() * 0.026))
    for a in (-1.57, -2.25, -0.9, -2.9, -0.25): branch(r, line, blade, 0.5, 0.92, a, r.uniform(0.42, 0.54) if a == -1.57 else r.uniform(0.32, 0.42), 0.011, 2, leaf)
    for x, y in spots:
        t, q = r.uniform(0, 6.28), r.uniform(0.016, 0.025)
        for k in range(5): blade(x, y, t + k * 1.257, q, q * 0.42, r.uniform(0.84, 1.0), False)
        blade(x - 0.004, y, 0, 0.009, 0.004, 0.5, False)


def frond(r, line, blade):
    # A fern: twice divided, widest a third of the way up.
    line([(0.5, 1.0), (0.5, 0.03)], 0.010, 0.42)
    for i in range(30):
        t = i / 29; y = 0.93 - 0.88 * t; l = 0.46 * (1 - t) ** 0.75 * min(1, 0.45 + t * 3.2)
        for s in (-1, 1):
            a = UP + s * (1.30 - 0.45 * t); m = max(4, int(l * 46)); v = r.uniform(0.36, 0.68)
            line([(0.5, y), (0.5 + np.cos(a) * l, y + np.sin(a) * l)], 0.0045, 0.46)
            for k in range(m):
                u = (k + 0.6) / m; w = 0.030 * (1 - u) ** 0.6 + 0.006
                for q in (-1, 1): blade(0.5 + np.cos(a) * l * u, y + np.sin(a) * l * u, a + q * 1.15, w, 0.0062, v * r.uniform(0.85, 1.1), False)


def bamboo(r, line, blade):
    def bunch(x, y, a, l):
        line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], 0.005, 0.5)
        for k in range(8):
            u = 0.25 + 0.75 * k / 7; px, py = x + np.cos(a) * l * u, y + np.sin(a) * l * u
            # Long narrow leaves that hang, whatever way the twig grows.
            b = 1.57 + r.normal() * 0.62 if r.random() < 0.7 else a + r.normal() * 0.6
            q = r.uniform(0.10, 0.17)
            if np.hypot(px + np.cos(b) * q - 0.5, py + np.sin(b) * q - 0.5) < 0.49: blade(px, py, b, q, 0.0115, r.uniform(0.34, 0.72))
    line([(0.5, 0.99), (0.5, 0.30)], 0.008, 0.55)
    for i in range(12):
        for s in (-1, 1): bunch(0.5, 0.86 - i * 0.052, UP + s * r.uniform(0.7, 1.35), r.uniform(0.18, 0.36))
    bunch(0.5, 0.34, UP, 0.22)


def hanging(r, line, blade):
    # Beard moss. Drawn growing upwards; whoever hangs it up turns it over.
    for i in range(44):
        x = 0.5 + (i / 43 - 0.5) * 0.86 + r.normal() * 0.012; l = r.uniform(0.30, 0.94) * (1 - 0.65 * abs(x - 0.5)); a, v, y = r.normal() * 0.05, r.uniform(0.35, 0.72), 0.995 - 0.55 * (x - 0.5) ** 2 - 0.10 * r.random() ** 2 - 0.05 * np.sin(x * 23) ** 2; l = min(l, y - 0.03)
        for k in range(16):
            t = k / 16; a = 0.7 * a + r.normal() * 0.16; nx, ny = x + np.sin(a) * 0.02, y - l / 16
            line([(x, y), (nx, ny)], 0.0125 * (1 - t) ** 0.7 + 0.002, v)
            for s in (-1, 1):
                if r.random() < 0.8: line([(x, y), (x + s * r.uniform(0.008, 0.026) * (1.1 - t), y - r.uniform(0.02, 0.055))], 0.0036, v * 0.9)
            x, y = nx, ny


def kelp(r, line, blade):
    for i in range(7):
        x, a, l, ph, v = 0.5 + (i - 3) * 0.055, UP + (i - 3) * 0.10, r.uniform(0.70, 0.96), r.uniform(0, 6.28), r.uniform(0.36, 0.66)
        pts = [(x + np.cos(a) * l * t + 0.035 * np.sin(t * 9 + ph) * t, 0.99 + np.sin(a) * l * t) for t in np.linspace(0, 1, 16)]
        line(pts, 0.010, 0.4)
        for k in range(1, 15):
            for s in (-1, 1):
                if r.random() < 0.8: blade(*pts[k], UP + s * r.uniform(0.35, 0.75), r.uniform(0.09, 0.15) * (1 - 0.45 * k / 15), 0.014, v * r.uniform(0.85, 1.12))


def fan(r, line, blade):
    # A sea fan: a flat hand with too many fingers.
    def grow(x, y, a, l, w, depth):
        nx, ny = x + np.cos(a) * l, y + np.sin(a) * l
        if np.hypot(nx - 0.5, (ny - 0.99) * 0.98) > 0.96 or not 0.02 < nx < 0.98 or ny < 0.02: return
        line([(x, y), (nx, ny)], w, 0.40 + 0.34 * r.random())
        if depth:
            for s in (-1, 1): grow(nx, ny, a + s * r.uniform(0.18, 0.46), l * r.uniform(0.80, 0.96), max(0.0052, w * 0.76), depth - 1)
    for a in (-1.57, -2.15, -1.0, -2.65, -0.5): grow(0.5, 0.99, a, 0.155, 0.026, 7)


def plume(r, line, blade):
    # Feather grass: stiff below, silk above.
    for i in range(46):
        x = 0.5 + np.clip(r.normal(), -1.6, 1.6) * 0.075; lean = np.clip((x - 0.5) * 2.6 + r.normal() * 0.18, -0.55, 0.55); l = r.uniform(0.45, 0.70)
        pts = [(x + lean * 0.32 * t * t, 0.99 - l * t) for t in np.linspace(0, 1, 8)]
        line(pts, 0.0036, r.uniform(0.32, 0.6))
        if i % 2: continue
        px, py = pts[-1]; a = UP + lean * 0.9; d = np.sign(lean) or 1; v = r.uniform(0.80, 1.0)
        for k in range(13):
            a += d * 0.085; nx, ny = px + np.cos(a) * 0.024, py + np.sin(a) * 0.024
            for s in (-1, 1): line([(px, py), (px + np.cos(a + s * 0.35) * 0.05, py + np.sin(a + s * 0.35) * 0.05)], 0.0042 * (1 - k / 16), v)
            px, py = nx, ny
    for i in range(36):
        x = 0.5 + np.clip(r.normal(), -1.6, 1.6) * 0.10; blade(x, 0.99, UP + np.clip((x - 0.5) * 2.4 + r.normal() * 0.22, -0.7, 0.7), r.uniform(0.25, 0.48), 0.0055, r.uniform(0.34, 0.66), False)


def wildflower(r, line, blade):
    for i in range(20):
        x = 0.5 + np.clip(r.normal(), -1.5, 1.5) * 0.13; blade(x, 0.99, UP + np.clip((x - 0.5) * 1.7 + r.normal() * 0.2, -0.5, 0.5), r.uniform(0.22, 0.52), 0.0085, r.uniform(0.30, 0.64), False)
    for i in range(11):
        x = 0.5 + (i - 5) * 0.036 + r.normal() * 0.01; l = r.uniform(0.44, 0.88); lean = (i - 5) * 0.040 + r.normal() * 0.03
        pts = [(x + lean * t * t, 0.99 - l * t) for t in np.linspace(0, 1, 7)]; line(pts, 0.0062, 0.48)
        for k in (2, 3, 4): blade(*pts[k], UP + r.choice([-1, 1]) * r.uniform(0.5, 1.0), 0.075, 0.011, r.uniform(0.36, 0.62), False)
        px, py = pts[-1]; q = r.uniform(0.052, 0.078); t = r.uniform(0, 6.28)
        for k in range(7): b = t + k * 6.283 / 7; blade(px, py, b, q * (0.72 + 0.28 * abs(np.cos(b))), q * 0.24, r.uniform(0.84, 1.0), False)
        for b in (0, 2.1, 4.2): blade(px, py, b, 0.017, 0.010, 0.55, False)


def bigleaf(r, line, blade):
    # Taro and its like: a leaf one could sleep under, and the rain has torn it.
    for a, d, v in ((-2.65, 0.52, 0.42), (-0.5, 0.50, 0.46), (-2.15, 0.66, 0.52), (-0.98, 0.64, 0.50), (-1.75, 0.80, 0.62), (-1.36, 0.70, 0.68)):
        ex, ey = 0.5 + np.cos(a) * d * 0.52, 0.99 + np.sin(a) * d * 0.66
        line([(0.5, 0.99), (0.5 + (ex - 0.5) * 0.42, 0.99 + (ey - 0.99) * 0.62), (ex, ey)], 0.012, 0.52)
        b, l, w = a * 0.45 + (-0.30 if ex > 0.5 else -1.43), 0.36 * r.uniform(0.9, 1.05), 0.135
        side = lambda t, q, out: (ex + np.cos(b) * l * t + np.cos(b + q * 1.57) * w * out, ey + np.sin(b) * l * t + np.sin(b + q * 1.57) * w * out)
        # Heart shaped: the lobes reach back behind the stalk.
        for q in (-1, 1): blade(*side(-0.17, q, 0.26), b + q * 0.10, l * 0.90, w * 0.55, v * (1.0 if q > 0 else 0.86), False)
        blade(ex, ey, b, l, w * 0.72, v)
        for k in range(1, 6):
            t = k / 6.5
            for q in (-1, 1): line([side(t * 0.8, q, 0), side(t * 0.8 + 0.16, q, 0.52 * (1 - t))], 0.0032, min(0.74, v * 1.25))


def heather(r, line, blade):
    for i in range(54):
        x = 0.5 + np.clip(r.normal(), -1.5, 1.5) * 0.15; a = UP + (x - 0.5) * 1.2 + r.normal() * 0.10; l = r.uniform(0.42, 0.90) * (1 - abs(x - 0.5) * 0.8); flowers = r.random() < 0.8
        for k in range(24):
            t = k / 24; px, py = x + np.cos(a) * l * t, 0.99 + np.sin(a) * l * t
            if py < 0.03 or not 0.03 < px < 0.97: break
            for s in (-1, 1):
                if flowers and t > 0.50: blade(px, py, a + s * r.uniform(0.6, 1.4), 0.021, 0.0072, r.uniform(0.80, 1.0), False)
                else: blade(px, py, a + s * r.uniform(0.4, 0.9), 0.024, 0.0042, r.uniform(0.30, 0.60), False)
        line([(x, 0.99), (x + np.cos(a) * l * 0.6, 0.99 + np.sin(a) * l * 0.6)], 0.004, 0.32)


def bells(r, line, blade):
    for i in range(24):
        x = 0.5 + np.clip(r.normal(), -1.5, 1.5) * 0.12; blade(x, 0.99, UP + np.clip((x - 0.5) * 2.4 + r.normal() * 0.25, -0.75, 0.75), r.uniform(0.28, 0.58), 0.0125, r.uniform(0.32, 0.64))
    for i in range(9):
        x, d, l = 0.5 + (i - 4) * 0.055, (1, -1, 1, 1, -1, 1, -1, -1, 1)[i], (0.62, 0.80, 0.70, 0.93, 0.74, 0.86, 0.66, 0.90, 0.60)[i]
        pts = [(x + d * (0.05 * t + 0.34 * max(0, t - 0.55) ** 1.4), 0.99 - l * (t - 0.30 * max(0, t - 0.7) ** 1.6)) for t in np.linspace(0, 1, 14)]; line(pts, 0.0075, 0.50)
        # They all hang to one side, and open downwards.
        for px, py in pts[7:]:
            for q in (-0.35, 0.0, 0.35): blade(px, py, 1.57 - d * 0.35 + q, 0.056, 0.0125, r.uniform(0.80, 1.0), False)


def spire(r, line, blade):
    for i in range(7):
        x, l, lean = 0.5 + (i - 3) * 0.06 + r.normal() * 0.01, r.uniform(0.70, 0.96) * (1 - 0.05 * abs(i - 3)), (i - 3) * 0.055
        at = lambda t: (x + lean * t * t, 0.99 - l * t)
        line([at(t) for t in np.linspace(0, 1, 8)], 0.0068, 0.44)
        for k in range(14): t = 0.06 + 0.42 * k / 13; blade(*at(t), UP + (1 if k % 2 else -1) * r.uniform(0.6, 1.05), 0.10 * (1 - 0.7 * t), 0.0085, r.uniform(0.32, 0.62), False)
        for k in range(30):
            u = k / 29; w = 0.040 * (1.05 - u) + 0.008
            for s in (-1, 1): blade(*at(0.46 + 0.54 * u), UP + s * r.uniform(0.7, 1.5), w, w * 0.34, r.uniform(0.80, 1.0), False)


def clover(r, line, blade):
    # From above, lying flat: leaves of three.
    for i in range(130):
        q, a = 0.44 * np.sqrt(r.random()), r.uniform(0, 6.28); t, l, v = r.uniform(0, 6.28), r.uniform(0.030, 0.052), r.uniform(0.32, 0.72)
        for k in range(3): blade(0.5 + np.cos(a) * q, 0.5 + np.sin(a) * q, t + k * 2.094, l, l * 0.46, v * r.uniform(0.92, 1.06))


def litter(r, line, blade):
    for i in range(64):
        q, a = 0.42 * np.sqrt(r.random()), r.uniform(0, 6.28); blade(0.5 + np.cos(a) * q, 0.5 + np.sin(a) * q, r.uniform(0, 6.28), r.uniform(0.055, 0.10), r.uniform(0.014, 0.026), r.uniform(0.30, 0.74))
    for i in range(9): a = r.uniform(0, 6.28); x, y = 0.5 + r.normal() * 0.17, 0.5 + r.normal() * 0.17; line([(x, y), (x + np.cos(a) * 0.12, y + np.sin(a) * 0.12)], 0.005, 0.34)


def bough(r, line, blade):
    # A limb's worth of leaves in clumps with real gaps between them: the outline stays torn when the picture is a dozen pixels high.
    def clump(x, y, a, l, w, n, v):
        for _ in range(n):
            u, q = r.random() ** 0.8, r.normal() * 0.42; k = np.sin(np.pi * min(1, 0.12 + 0.86 * u)) ** 0.7
            blade(x + np.cos(a) * l * u - np.sin(a) * w * q * k, y + np.sin(a) * l * u + np.cos(a) * w * q * k, a + r.normal() * 0.9, r.uniform(0.026, 0.044), r.uniform(0.0085, 0.0135), min(0.74, v * r.uniform(0.78, 1.25)), False)
    line([(0.5, 1.0), (0.48, 0.70), (0.53, 0.42), (0.50, 0.24)], 0.012, 0.28)
    for x, y, a, l, w, n, v in ((0.49, 0.82, -2.75, 0.34, 0.085, 60, 0.40), (0.49, 0.76, -0.30, 0.38, 0.095, 75, 0.44), (0.49, 0.62, -2.45, 0.42, 0.105, 95, 0.52), (0.51, 0.55, -0.72, 0.40, 0.10, 90, 0.55), (0.53, 0.42, -2.20, 0.34, 0.095, 75, 0.60), (0.52, 0.36, -1.05, 0.33, 0.085, 65, 0.62), (0.51, 0.30, -1.72, 0.27, 0.075, 50, 0.66)):
        line([(x, y), (x + np.cos(a) * l * 0.8, y + np.sin(a) * l * 0.8)], 0.006, 0.28); clump(x, y, a, l, w, n, v)


def berries(r, line, blade):
    def spray(x, y, a, l):
        line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], 0.005, 0.32)
        for k in range(7):
            u = (k + 1) / 7
            for s in (-1, 1): blade(x + np.cos(a) * l * u, y + np.sin(a) * l * u, a + s * r.uniform(0.7, 1.1), r.uniform(0.055, 0.075), 0.0105, r.uniform(0.34, 0.68), False)
    for a, l in ((-1.57, 0.50), (-2.2, 0.44), (-0.95, 0.46), (-2.75, 0.36), (-0.4, 0.38)):
        spray(0.5, 0.92, a, l * 0.55)
        for t in (0.45, 0.8): spray(0.5 + np.cos(a) * l * t, 0.92 + np.sin(a) * l * t, a + 0.55, l * 0.5); spray(0.5 + np.cos(a) * l * t, 0.92 + np.sin(a) * l * t, a - 0.55, l * 0.5)
    for _ in range(11):
        q, a = 0.31 * np.sqrt(r.random()), r.uniform(0, 6.28); x, y = 0.5 + np.cos(a) * q, 0.50 + np.sin(a) * q
        for _ in range(15): blade(x + r.normal() * 0.024 - 0.008, y + r.normal() * 0.017, r.uniform(0, 6.28), 0.0165, 0.0075, r.uniform(0.84, 1.0), False)


def needles(r, line, blade):
    # A long bough of an old conifer: feathers that hang from it on both sides, none of them touching the next.
    pts = [(0.5, 1.0), (0.49, 0.72), (0.52, 0.44), (0.50, 0.12)]; line(pts, 0.011, 0.26)
    def feather(x, y, a, l, v):
        px, py, n = x, y, max(6, int(l * 46))
        for k in range(n):
            t = k / n; a += r.normal() * 0.035; px += np.cos(a) * l / n; py += np.sin(a) * l / n
            for s in (-1, 1):
                for _ in range(2): blade(px, py, a + s * r.uniform(0.35, 0.8), r.uniform(0.028, 0.046) * (1.15 - 0.5 * t), 0.0042, min(0.74, v * r.uniform(0.75, 1.3)), False)
        line([(x, y), (px, py)], 0.0045, 0.28)
    for i in range(9):
        y = 0.90 - i * 0.092; l = (0.40 - 0.028 * i) * r.uniform(0.85, 1.1)
        for s in (-1, 1): feather(0.5, y + s * 0.018, UP + s * r.uniform(0.75, 1.15), l, 0.36 + 0.035 * i)
    feather(0.5, 0.16, UP, 0.14, 0.62)


# The order goes on where make.py ends: the same as CARDS in surfaces.ts.
SPRAYS = [palm, umbrella, thorn, snowfir, blossom, frond, bamboo, hanging, kelp, fan, plume, wildflower, bigleaf, heather, bells, spire, clover, litter, bough, berries, needles]


def cards():
    sprays = [spray(f, 260 + i) for i, f in enumerate(SPRAYS)]
    cv2.imwrite(os.path.join(OUT, 'cards-wild.webp'), np.vstack([np.hstack(s) for s in sprays]), [cv2.IMWRITE_WEBP_QUALITY, 80])
    if os.environ.get('SHEET'):
        both = [np.vstack([c, b]) for c, b in sprays]; both += [np.zeros_like(both[0])] * (-len(both) % 9)
        cv2.imwrite(os.environ['SHEET'].replace('.png', '-cards.png'), cv2.resize(np.vstack([np.hstack(both[i:i + 9]) for i in range(0, len(both), 9)]), None, fx=0.38, fy=0.38, interpolation=cv2.INTER_AREA))
