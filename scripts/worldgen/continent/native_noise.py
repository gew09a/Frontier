"""Noise by place and not by window: the same metre has the same number in every zone's grid."""
import numpy as np
from native import f32, fbm


def wave(X, Z, seed, metres, octaves=4):
    a = fbm(f32(X), f32(Z), 90210 + 7100 + seed, metres, octaves)
    return (a / max(float(np.std(a)), 1e-6)).astype(np.float32)
