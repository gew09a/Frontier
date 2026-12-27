"""The Elderwood, drawn: hills under tall trees. Two rivers run to the sea through valleys with steps of rock on both sides, brooks come down to them in
gorges, terraces stand one over the other towards the east, and in the north the hills break off to the bay in ribs with ravines between them."""
import cv2
import numpy as np

import drawn as D
import forms as M
from relief import blur, smooth

CELL = 5.0
# Ground that stays: town and villages, the camps with a stone, the mouth of Silkfall and what lies before it (somebody else builds behind that door), the Hollow Heart, the quay, the founding sites.
KEPT = [(-3526, -213, 98, 45), (-3116, 607, 120, 45), (-4268, 278, 100, 45), (-3545, 618, 28, 24), (-2939, -1120, 24, 80), (-2960, -900, 34, 26), (-3830, -370, 30, 26), (-4600, 340, 16, 20), (-3520, 990, 70, 40), (-3340, -1300, 62, 40), (-2980, 50, 54, 36)]

EDGES = [
    # The two steps over the river between Rootholm and the sea.
    dict(pts=[(-4478, 150), (-4392, 92), (-4300, 52), (-4212, -8)], high=[7, 13, 13, 8], back=170, gather=48),
    dict(pts=[(-4018, -38), (-3935, 6), (-3842, 32), (-3745, 12), (-3655, 14)], high=[8, 14, 17, 13, 8], back=180, gather=48),
    dict(pts=[(-3636, 262), (-3742, 306), (-3862, 324), (-3982, 316), (-4092, 344), (-4196, 352)], high=[8, 15, 17, 15, 13, 8], back=190, gather=52),
    # The Deep Fern lies in a bowl.
    dict(pts=[(-4128, 705), (-4152, 612), (-4140, 520), (-4172, 428)], high=[8, 15, 15, 8], back=150),
    # Over and under the Burning Ground.
    dict(pts=[(-4014, 852), (-3932, 800), (-3850, 750), (-3758, 710), (-3660, 688)], high=[7, 13, 15, 12, 7], back=160),
    dict(pts=[(-3560, 802), (-3660, 842), (-3760, 886), (-3850, 936), (-3946, 992)], high=[7, 12, 16, 16, 9], back=180, gather=52),
    # The Windfalls stand on a step beside the road.
    dict(pts=[(-3222, 790), (-3190, 880), (-3196, 960), (-3232, 1032)], high=[8, 14, 14, 8], back=150, gather=46, ends=80),
    # From Thornglade up to the Ringed Acre.
    dict(pts=[(-2992, 235), (-2962, 335), (-2978, 430), (-2944, 522), (-2962, 618)], high=[9, 16, 17, 15, 9], back=190, gather=50),
    # The gorge of the Leaffall.
    dict(pts=[(-3345, -128), (-3235, -152), (-3122, -112), (-3008, -96)], high=[8, 15, 16, 9], back=170, gather=46),
    dict(pts=[(-2905, 92), (-3010, 118), (-3130, 92), (-3240, 38), (-3352, 12)], high=[7, 11, 14, 14, 8], back=170, gather=50),
    # Two terraces, one over the other, to the stones and to Ivy Court.
    dict(pts=[(-2972, -402), (-2936, -290), (-2952, -185), (-2912, -92)], high=[8, 13, 13, 7], back=130, gather=42),
    dict(pts=[(-2800, -652), (-2758, -545), (-2778, -440), (-2742, -330), (-2762, -215), (-2738, -112)], high=[9, 17, 20, 17, 15, 8], back=190, gather=52),
    # The Silk Water: a wall on this side and a wall on that.
    dict(pts=[(-3222, -682), (-3170, -780), (-3122, -876), (-3104, -950)], high=[10, 18, 21, 10], back=170, gather=54),
    dict(pts=[(-2782, -1060), (-2838, -985), (-2882, -905), (-2920, -812), (-2988, -716)], high=[9, 17, 22, 19, 9], back=190, gather=46),
    # Round the Heart's Ground.
    dict(pts=[(-3996, -462), (-3892, -498), (-3782, -478), (-3682, -432)], high=[8, 15, 16, 8], back=170),
    dict(pts=[(-3645, -168), (-3662, -270), (-3646, -372), (-3676, -462)], high=[8, 14, 14, 7], back=150, gather=44),
    # Between the Rent Table and the Named Wood.
    dict(pts=[(-4392, -482), (-4366, -385), (-4386, -290), (-4360, -190)], high=[8, 14, 14, 8], back=150, gather=48),
    # The Dim Edge.
    dict(pts=[(-3192, -1448), (-3166, -1352), (-3184, -1258), (-3142, -1176), (-3118, -1096)], high=[9, 14, 15, 12, 7], back=140, gather=66),
    # Swallowed Tower, towards the sea.
    dict(pts=[(-4236, 700), (-4262, 600), (-4238, 500)], high=[8, 13, 8], back=120, gather=40, ends=80),
]

VALLEYS = [
    dict(pts=[(-4300, 140), (-4308, 50), (-4330, -50)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3862, 130), (-3850, 30), (-3842, -80)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3872, 215), (-3858, 322), (-3874, 430)], half=[13, 9, 15], deep=0.6),
    dict(pts=[(-4060, 236), (-4040, 330), (-4010, 430)], half=[13, 9, 15], deep=0.6),
    dict(pts=[(-4075, 560), (-4150, 566), (-4245, 560), (-4330, 570)], half=[14, 10, 11, 15], deep=0.6),
    dict(pts=[(-3862, 822), (-3842, 745), (-3862, 650)], half=[13, 9, 15], deep=0.6),
    dict(pts=[(-3718, 780), (-3742, 880), (-3700, 975)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3275, 900), (-3192, 912), (-3110, 900)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3052, 470), (-2966, 446), (-2872, 408)], half=[14, 10, 15], deep=0.6),
    dict(pts=[(-3060, 300), (-2966, 312), (-2880, 300)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3170, -60), (-3182, -140), (-3150, -230)], half=[12, 9, 14], deep=0.6),
    dict(pts=[(-3140, 20), (-3128, 96), (-3120, 180)], half=[12, 9, 14], deep=0.6),
    dict(pts=[(-3030, -250), (-2942, -246), (-2860, -262)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-2850, -500), (-2762, -488), (-2670, -470)], half=[13, 10, 15], deep=0.6),
    dict(pts=[(-2850, -262), (-2752, -266), (-2660, -240)], half=[13, 10, 15], deep=0.6),
    dict(pts=[(-3095, -845), (-3142, -838), (-3235, -858), (-3330, -900)], half=[12, 9, 10, 15], deep=0.6),
    dict(pts=[(-2968, -838), (-2900, -826), (-2810, -790)], half=[12, 9, 14], deep=0.6),
    dict(pts=[(-3862, -420), (-3842, -490), (-3852, -590)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3590, -318), (-3656, -318), (-3752, -340)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-4450, -338), (-4376, -336), (-4290, -318)], half=[13, 9, 14], deep=0.6),
    dict(pts=[(-3268, -1292), (-3176, -1304), (-3075, -1296)], half=[13, 9, 14], deep=0.6),
    # Ravines down to the bay: the ways to the water in the north.
    dict(pts=[(-4392, -668), (-4376, -770), (-4392, -870), (-4372, -960), (-4392, -1040)], half=[12, 13, 15, 18, 24], deep=[4, 14, 16, 10, 2], ends=(80, 40), grade=0.36, down=1, walls=0.85),
    dict(pts=[(-4152, -650), (-4160, -740), (-4140, -840), (-4152, -930)], half=[12, 13, 16, 24], deep=[3, 12, 12, 2], ends=(80, 40), grade=0.36, down=1, walls=0.8),
    dict(pts=[(-3752, -690), (-3740, -780), (-3722, -880), (-3700, -985)], half=[12, 13, 16, 24], deep=[4, 14, 12, 2], ends=(80, 40), grade=0.36, down=1, walls=0.8),
    dict(pts=[(-3512, -690), (-3520, -780), (-3560, -880), (-3578, -1010)], half=[12, 13, 16, 24], deep=[4, 14, 12, 2], ends=(80, 40), grade=0.36, down=1, walls=0.8),
    # And from the headland between two of them through the rib of rock into the western one.
    dict(pts=[(-4385, -838), (-4358, -841), (-4316, -843)], half=[11, 10, 13], deep=0.6, ends=(20, 20), walls=1.4, least=(3, 5)),
]
# The brook over the Leaffall, and the two rivers: they come down in steps.
STEPS = 7.0
# Mossmere: arms and bays instead of an oval: x, z, how long, how wide, which way.
MOSSMERE = ('Mossmere', [(-3452, -652, 92, 46, 152), (-3404, -566, 84, 48, 168), (-3392, -532, 44, 32, 150), (-3462, -578, 44, 30, 70)])


def land(done, w, say):
    p, q, g = done['people'], done['water'], done['shape']
    old, coast = p['h'][w.win].astype(np.float32), g['coast'][w.win]
    sites = [dict(s) for s in p['sites'] if s['region'] in w.on and s['kind'] not in ('bridge', 'waystone')]
    sea = (coast <= 0) & (old <= 0.3)
    keep = D.held(w, KEPT)
    lines = list(q['rivers'])
    h = D.even(w, old, 1.2, soft=8, lines=lines)
    h, under, lake, lv = D.reshaped(w, h, q, *MOSSMERE)
    # The ravined hills over the bay become ribs of rock and ground between them.
    still = sea | lake
    rough = (1 - smooth(-640, -520, w.zs)) * (1 - smooth(-3330, -3250, w.xs)) + smooth(-1020, -1120, w.zs) * (1 - smooth(-3230, -3150, w.xs))
    wild, _low, wall = M.crisp(w, h + (blur(h, 22, CELL) - h) * 0.8, still | (keep > 0.6), np.maximum(keep, 0), 0.46)
    h = h + (wild - h) * np.clip(rough, 0, 1) * (~still)
    D.rock(w, np.s_[:, :], (wall * rough > 5))
    for k, s in enumerate(EDGES):
        h = D.edge(w, h, s, 200 + k)
    h = D.seacliff(w, h, coast, dict(waves=5, shingle=1.0, **{'from': 90}))
    h = np.where(lake, np.minimum(h, lv - 0.3), h)
    h = old + (h - old) * (1 - keep)
    h, streams, streamside = D.waters(w, h, lines, keep, sites, small=dict(room=24, wall=0.6, rise=0.24, falls=1), heads=7.5, first=400, falls=STEPS, roads=p['roads'])
    for k, v in enumerate(VALLEYS):
        h, _v = D.valley(w, h, v, 200 + k)
    h = old + (h - old) * (1 - keep)
    h = D.rimmed(h, lake, lv, streamside, D.outside(lake))
    whole, roads = D.finish(done, w, h, streams, streamside, sea, keep, sites, say, pools=lake, crumbs=70, coast=coast)
    away = D.outside(lake)
    whole[w.win] = np.where((away > 0) & (away < 14) & (streamside > 4), np.maximum(whole[w.win], lv + 0.4), whole[w.win])
    return D.handed(done, w, whole, streams, roads, sites, [], under=under)
