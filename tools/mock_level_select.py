# -*- coding: utf-8 -*-
"""关卡页（选关）界面稿 v2：卡片墙 —— 每关一块像素底板（750x1334 基准，2 倍输出）"""

import math
import os
import random

from PIL import Image, ImageDraw, ImageFont

OUT = r"D:\projects\math-monster\设计\模拟图"
os.makedirs(OUT, exist_ok=True)

W, H = 750, 1334
K = 2

F_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"
F_REG = r"C:\Windows\Fonts\msyh.ttc"

NAMES = [
    "5以内加减", "10以内加减", "凑十", "20以内不进位", "20以内进位", "20以内连加减",
    "整十数加减", "两位数加减", "两步混合", "比大小", "填运算符",
    "2–6口诀", "7–9口诀", "乘加乘减", "表内除法", "有余数除法",
    "小括号", "整十整百乘", "两位数乘一位", "三位数除以一位", "三位数乘一位",
    "两位数除以一位", "简便计算",
    "长度质量换算", "面积体积换算", "小数点移动", "时间计算",
    "一位小数加减", "小数加减", "小数乘法", "小数除法",
    "同分母分数", "异分母分数", "因数与倍数", "约分通分", "小数分数比",
    "带分数加减", "分数乘整数", "分数乘分数", "分数除以分数", "分数小数互化",
    "百分数互化", "百分率与折扣",
]

random.seed(20261229)
STARS = {}
for i in range(1, 44):
    if i <= 14:
        STARS[i] = random.choice([3, 3, 2, 3, 2, 1, 3, 2])
    elif i <= 24:
        STARS[i] = random.choice([2, 1, 2, 0, 1, 2])
    elif i <= 30:
        STARS[i] = random.choice([1, 0, 0, 1])
    else:
        STARS[i] = 0

star_sum = lambda: sum(STARS.values())
_max_starred = max([n for n in STARS if STARS[n] >= 1])
MAX_OPEN = min(43, _max_starred + 1)
CURRENT = MAX_OPEN

COLS = 4
CELL_W = 152
GAP_X = 16
PAD_X = (W - (COLS * CELL_W + (COLS - 1) * GAP_X)) / 2
CELL_H = 158
ROW_H = 172
TOP = 164

C_TEXT = (0xF4, 0xF6, 0xFA, 255)
C_CYAN = (0x38, 0xE1, 0xCE, 255)
C_GOLD = (0xFF, 0xD3, 0x5C, 255)
C_STARDIM = (0x2C, 0x3A, 0x72, 255)
C_NAME = (0x8A, 0x94, 0xB8, 255)
C_EDGE = (0x3A, 0x22, 0x33, 255)


def draw_bg(w, h):
    img = Image.new("RGBA", (w, h), (0x0B, 0x0F, 0x1F, 255))
    dr = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        c = (int(0x0B + 0x0E * (1 - t)), int(0x0F + 0x0C * (1 - t)), int(0x1F + 0x1B * (1 - t)))
        dr.line([(0, y), (w, y)], fill=c + (255,))
    random.seed(7)
    for _ in range(90):
        x, y = random.randint(0, w), random.randint(0, int(h * 0.9))
        r = random.choice([1, 1, 1, 2])
        a = random.randint(40, 120)
        dr.ellipse([x, y, x + r, y + r], fill=(0x9A, 0xA6, 0xCC, a))
    return img


def star_pts(cx, cy, r):
    pts = []
    for k in range(10):
        a = math.radians(-90 + 36 * k)
        rr = r if k % 2 == 0 else r * 0.44
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def draw_top(img, stars, total):
    dr = ImageDraw.Draw(img)
    dr.rectangle([0, 0, W, 132], fill=(0x14, 0x1B, 0x3D, 238))
    dr.line([(0, 132), (W, 132)], fill=(0x38, 0xE1, 0xCE, 120), width=2)
    b = 60
    x0, y0 = 34, 36
    dr.rounded_rectangle([x0, y0, x0 + b, y0 + b], radius=14,
                         fill=(0x1E, 0x2A, 0x5A, 255), outline=(0x2C, 0x3A, 0x72, 255), width=3)
    cx, cy = x0 + b / 2, y0 + b / 2
    dr.line([(cx + 8, cy - 13), (cx - 6, cy), (cx + 8, cy + 13)],
            fill=C_TEXT, width=6, joint="curve")
    f = ImageFont.truetype(F_BOLD, 40)
    txt = f"{stars} / {total}"
    tw = dr.textlength(txt, font=f)
    sx = W / 2 - (tw + 52) / 2
    dr.polygon(star_pts(sx + 20, 66, 19), fill=C_GOLD, outline=C_EDGE)
    dr.text((sx + 52, 44), txt, font=f, fill=C_TEXT)


def draw_cell(img, x, y, no):
    dr = ImageDraw.Draw(img)
    n = STARS[no]
    locked = no > MAX_OPEN
    is_cur = (no == CURRENT)
    full = (n == 3)

    if is_cur:
        face, edge = (0x2C, 0x3A, 0x72), C_CYAN[:3]
    elif full:
        face, edge = (0x22, 0x2F, 0x63), (0x3A, 0x4A, 0x8C)
    elif locked:
        face, edge = (0x17, 0x1F, 0x42), (0x24, 0x30, 0x5E)
    elif n >= 1:
        face, edge = (0x1E, 0x2A, 0x5A), (0x35, 0x45, 0x82)
    else:
        face, edge = (0x1C, 0x28, 0x55), (0x2C, 0x3A, 0x72)

    dr.rounded_rectangle([x, y + 6, x + CELL_W, y + CELL_H + 6], radius=12,
                         fill=(0x07, 0x0A, 0x16, 255))
    dr.rounded_rectangle([x, y, x + CELL_W, y + CELL_H], radius=12,
                         fill=face + (255,), outline=edge + (255,), width=3)

    f = ImageFont.truetype(F_BOLD, 38)
    s = str(no)
    tw = dr.textlength(s, font=f)
    col = C_CYAN if is_cur else ((0x58, 0x64, 0x8C, 255) if locked else C_TEXT)
    dr.text((x + CELL_W / 2 - tw / 2, y + 12), s, font=f, fill=col)

    sr, gap = 12, 9
    total_w = sr * 2 * 3 + gap * 2
    sx0 = x + CELL_W / 2 - total_w / 2 + sr
    for i in range(3):
        cx = sx0 + i * (sr * 2 + gap)
        cy = y + 78
        if i < n:
            dr.polygon(star_pts(cx, cy, sr), fill=C_GOLD, outline=C_EDGE)
        else:
            dr.polygon(star_pts(cx, cy, sr), fill=C_STARDIM, outline=(0x0D, 0x12, 0x2C, 255))

    f2 = ImageFont.truetype(F_REG, 17)
    nm = NAMES[no - 1]
    tw2 = dr.textlength(nm, font=f2)
    dr.text((x + CELL_W / 2 - tw2 / 2, y + 108), nm, font=f2,
            fill=(0x41, 0x4C, 0x72, 255) if locked else C_NAME)


def layout():
    pos = {}
    for no in range(1, 44):
        row = (no - 1) // COLS
        col = (no - 1) % COLS
        pos[no] = (PAD_X + col * (CELL_W + GAP_X), TOP + row * ROW_H)
    last_row = (43 - 1) // COLS
    y_end = TOP + last_row * ROW_H + CELL_H + 6
    return pos, y_end


def tint_dark(im, k):
    r, g, b, a = im.split()
    r = r.point(lambda v: int(v * k))
    g = g.point(lambda v: int(v * k))
    b = b.point(lambda v: int(v * k))
    return Image.merge("RGBA", (r, g, b, a))


def build_long():
    pos, y_end = layout()
    img = draw_bg(W, int(y_end + 120))
    for no in range(1, 44):
        x, y = pos[no]
        draw_cell(img, x, y, no)
    draw_top(img, star_sum(), 129)
    return img


def build_screen(offset=0):
    img = draw_bg(W, H)
    pos, _ = layout()
    for no in range(1, 44):
        x, y = pos[no]
        yy = y - offset
        if -CELL_H < yy < H:
            draw_cell(img, x, yy, no)
    fade = Image.new("RGBA", (W, 150), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fade)
    for i in range(150):
        fd.line([(0, i), (W, i)], fill=(0x0B, 0x0F, 0x1F, int(255 * (i / 150) ** 1.7)))
    img.alpha_composite(fade, (0, H - 150))
    draw_top(img, star_sum(), 129)
    return img


if __name__ == "__main__":
    lo = build_long()
    lo.save(os.path.join(OUT, "选关页-全览-1x.png"))
    lo.resize((W * K, lo.height * K), Image.NEAREST).save(os.path.join(OUT, "选关页-全览-2x.png"))

    s1 = build_screen(0)
    s1.save(os.path.join(OUT, "选关页-第一屏-1x.png"))
    s1.resize((W * K, H * K), Image.NEAREST).save(os.path.join(OUT, "选关页-第一屏-2x.png"))

    pos, y_end = layout()
    s2 = build_screen(max(0, y_end - H + 60))
    s2.save(os.path.join(OUT, "选关页-底部-1x.png"))
    s2.resize((W * K, H * K), Image.NEAREST).save(os.path.join(OUT, "选关页-底部-2x.png"))

    print("stars", star_sum(), "max_open", MAX_OPEN, "long h", lo.height)



