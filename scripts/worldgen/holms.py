"""Rocks in the sea that carry a village: broad, sheer all round, with room on top. What `zoneform.stacks` makes ends in broken blocks nobody could build on."""
import numpy as np

from relief import smooth


def holms(sheet, h, some):
    """(x, z, half its length, half its width, turned, how high the rim is, how much higher the middle). A wall of chalk with a ledge half way up on some sides, buttresses between clefts, and a top that rises towards the middle, so that whoever builds there builds in rows over each other."""
    for k, (x, z, long, wide, turn, rim, crown) in enumerate(some):
        win = sheet.box([(x, z)], 1.5 * long + 60)
        X, Z = sheet.shaken(win, 1900 + 7 * k, ((0.16 * wide, 64), (0.11 * wide, 27), (1.6, 11)))
        a = np.radians(turn); u, v = (X - x) * np.sin(a) + (Z - z) * np.cos(a), (X - x) * np.cos(a) - (Z - z) * np.sin(a)
        die = np.random.default_rng(1700 + k).random(6); v = v / (1 - 0.20 * np.clip(u / long, -1, 1) * (1 if die[0] > 0.5 else -1))
        e = 1 - (np.abs(u / long) ** 2.5 + np.abs(v / wide) ** 2.5) ** (1 / 2.5); d = e * wide * (1 if wide > 40 else 46 / wide)
        # Clefts from top to bottom, a few only, each leaving a pillar that stands a little before the wall.
        way = np.arctan2(v, u); cleft = np.exp(-((np.mod(way * 2.5 / np.pi + die[1] * 5, 1.0) - 0.5) / 0.055) ** 2); d = d - 6.5 * cleft * smooth(-4, 6, d) * smooth(26, 12, d)
        ledge = smooth(-0.1, 0.25, sheet.noise(win, 1960 + k, 70, 2)) * (0.42 + 0.2 * die[2]); low = np.clip(d / 6.0, 0, 1) ** 0.7; up = np.clip((d - 6.0 - 5.0 * (ledge > 0.05)) / 6.0, 0, 1) ** 0.8
        side = np.where(ledge > 0.05, ledge * low + (1 - ledge) * up, np.clip(d / 9.0, 0, 1) ** 0.75)
        top = rim + crown * smooth(0.22, 0.62, e) + 1.1 * sheet.noise(win, 1980 + k, 34, 2) + 2.2 * (1 if die[3] > 0.5 else -1) * u / long
        rubble = -4.0 + 4.6 * smooth(-0.30, 0.0, e) + 3.0 * sheet.noise(win, 1990 + k, 13, 2, mode='ridged') * smooth(-0.26, -0.04, e)
        h[win] = np.where(e > -0.34, np.maximum(h[win], np.where(d > 0, np.maximum(top * side, rubble), rubble)), h[win])
    return h
