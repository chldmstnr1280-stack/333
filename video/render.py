#!/usr/bin/env python3
"""16화 '호수와 강이 만나는 곳' 동화 영상 렌더러.

일러스트 한 장 + 대본(ep16_script.txt)으로
카메라 이동(켄 번스) · 색 보정 · 반짝임 · 자막 · 배경음악이 들어간 MP4를 만든다.

사용법: python3 render.py [--preview SECONDS] [--out FILE]
"""
import argparse, math, os, random, subprocess, sys, wave
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1920, 1080, 30
SR = 44100
FONT_DIR = "/usr/share/fonts/truetype/nanum"
F_SUB = os.path.join(FONT_DIR, "NanumSquareRoundB.ttf")
F_TITLE = os.path.join(FONT_DIR, "NanumMyeongjoBold.ttf")
F_BODY = os.path.join(FONT_DIR, "NanumMyeongjo.ttf")

# 카메라 위치: (중심x, 중심y, 보이는 폭) — 원본 1536x1024 좌표
CAMS = {
    "full": (768, 512, 1536),
    "lake": (360, 760, 900),
    "yun": (310, 470, 780),
    "river": (1150, 650, 950),
    "bridge": (1290, 180, 480),
    "boat": (1080, 640, 860),
    "on": (1010, 420, 800),
    "meet": (690, 470, 1150),
    "hands": (745, 470, 720),
    "sky": (1296, 145, 480),
    "lefttrees": (240, 260, 860),
}
# 릴스(세로 9:16)용 카메라: (중심x, 중심y, 보이는 폭)
CAMS_V = {
    "full": (700, 662, 410),
    "lake": (330, 700, 470),
    "yun": (275, 600, 460),
    "river": (1300, 640, 440),
    "boat": (1060, 600, 500),
    "on": (1010, 660, 410),
    "meet": (690, 662, 410),
    "hands": (745, 660, 400),
}
MAXW, SUB_Y, HEAD_Y, END_DUR, FS = 1600, 1010, 110, 8.0, 1.0


def use_reels():
    global W, H, CAMS, MAXW, SUB_Y, HEAD_Y, END_DUR, FS
    W, H = 1080, 1920
    CAMS = CAMS_V
    MAXW, SUB_Y, HEAD_Y, END_DUR, FS = 960, 1450, 330, 5.0, 1.15


# 색 보정: (채도, 밝기, R, G, B 배율, 반짝임 세기)
GRADES = {
    "warm": (1.0, 1.0, 1.0, 1.0, 1.0, 1.0),
    "winter": (0.35, 0.70, 0.90, 0.97, 1.12, 0.15),
    "cool": (0.60, 0.85, 0.95, 1.0, 1.07, 0.45),
    "sunset": (1.08, 1.0, 1.07, 0.98, 0.90, 1.0),
}

# ---------------------------------------------------------------- 대본 파싱
def parse_script(path):
    segs = []  # dict(kind, text, cam, mode, grade, header, dur)
    st = dict(cam="full", mode="story", grade="warm", header="")
    buf = []

    def flush():
        if buf:
            text = "\n".join(buf).strip()
            n = len(text.replace("\n", "").replace(" ", ""))
            dur = max(3.0, 1.3 + n * 0.11)
            if st["mode"] == "emph":
                dur += 1.8
            segs.append(dict(kind="text", text=text, dur=dur, **st))
            buf.clear()

    for raw in open(path, encoding="utf-8"):
        line = raw.rstrip("\n")
        if not line.strip():
            flush(); continue
        if line.startswith("@"):
            flush()
            parts = line[1:].split(None, 1)
            key, val = parts[0], (parts[1] if len(parts) > 1 else "")
            if key == "pause":
                segs.append(dict(kind="pause", text="", dur=float(val), **st))
            elif key == "end":
                segs.append(dict(kind="end", text="", dur=END_DUR, **dict(st, cam="full", mode="story")))
            else:
                st[key] = val
            continue
        if line.startswith("## "):
            flush(); st["header"] = line[3:].strip(); continue
        if line.startswith("# "):
            flush()
            title = line[2:].strip()
            st["header"] = title
            segs.append(dict(kind="title", text=title, dur=4.2, **st))
            continue
        buf.append(line)
    flush()
    t = 0.0
    for s in segs:
        s["start"] = t
        t += s["dur"]
    return segs, t


# ---------------------------------------------------------------- 상태 타임라인
def smoothstep(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def build_states(segs, total):
    nf = int(math.ceil(total * FPS))
    # 카메라: 같은 cam이 이어지는 구간을 하나의 '샷'으로 묶어 천천히 줌인
    shots = []
    for s in segs:
        if shots and shots[-1]["cam"] == s["cam"]:
            shots[-1]["end"] = s["start"] + s["dur"]
        else:
            shots.append(dict(cam=s["cam"], start=s["start"], end=s["start"] + s["dur"]))
    rng = random.Random(16)
    for i, sh in enumerate(shots):
        cx, cy, w = CAMS[sh["cam"]]
        L = sh["end"] - sh["start"]
        push = min(0.12, 0.012 * L)  # 길수록 조금 더 줌인 (최대 12%)
        dx = rng.uniform(-1, 1) * w * 0.04
        dy = rng.uniform(-1, 1) * w * 0.02
        sh["a"] = (cx - dx / 2, cy - dy / 2, w)
        sh["b"] = (cx + dx / 2, cy + dy / 2, w * (1 - push))

    states = []
    si = 0
    seg_i = 0
    blur = 0.0; emph = 0.0
    grade = np.array(GRADES["warm"], dtype=float)
    TRANS = 1.8
    for f in range(nf):
        t = f / FPS
        while si + 1 < len(shots) and t >= shots[si + 1]["start"]:
            si += 1
        while seg_i + 1 < len(segs) and t >= segs[seg_i + 1]["start"]:
            seg_i += 1
        sh = shots[si]
        u = (t - sh["start"]) / max(1e-6, sh["end"] - sh["start"])
        cur = [a + (b - a) * u for a, b in zip(sh["a"], sh["b"])]
        if si > 0 and t - sh["start"] < TRANS:
            prev = shots[si - 1]
            p = prev["b"]
            k = smoothstep((t - sh["start"]) / TRANS)
            cur = [pa + (ca - pa) * k for pa, ca in zip(p, cur)]
        seg = segs[seg_i]
        tb = 1.0 if (seg["kind"] == "title" or seg["mode"] == "info") else 0.0
        te = 1.0 if seg["mode"] == "emph" else 0.0
        if seg["kind"] == "pause":
            tb = 0.0; te = 0.0
        if seg["kind"] == "end":
            tb = 1.0 if t - seg["start"] > 0.5 else 0.0; te = 0.0
        blur += (tb - blur) * 0.06
        emph += (te - emph) * 0.06
        grade += (np.array(GRADES[seg["grade"]]) - grade) * 0.025
        states.append(dict(f=f, t=t, cam=tuple(cur), blur=blur, emph=emph,
                           grade=tuple(grade), seg=seg_i))
    return states


# ---------------------------------------------------------------- 그리기 도구
def wrap(draw, text, font, maxw):
    out = []
    for para in text.split("\n"):
        words = para.split(" ")
        line = ""
        for wd in words:
            cand = (line + " " + wd).strip()
            if draw.textlength(cand, font=font) <= maxw or not line:
                line = cand
            else:
                out.append(line); line = wd
        out.append(line)
    return out


def text_block(text, font_path, size, color, maxw, spacing=1.45, glow=(0, 0, 0), glow_r=10,
               glow_a=200, align="center"):
    size = int(size * FS)
    font = ImageFont.truetype(font_path, size)
    tmp = ImageDraw.Draw(Image.new("L", (10, 10)))
    lines = wrap(tmp, text, font, maxw)
    lh = int(size * spacing)
    widths = [tmp.textlength(l, font=font) for l in lines]
    bw = int(max(widths) + glow_r * 4 + 20)
    bh = int(lh * len(lines) + glow_r * 4 + size * 0.4)
    mask = Image.new("L", (bw, bh), 0)
    d = ImageDraw.Draw(mask)
    pad = glow_r * 2
    for i, (l, lw) in enumerate(zip(lines, widths)):
        x = (bw - lw) / 2 if align == "center" else pad
        d.text((x, pad + i * lh), l, font=font, fill=255)
    halo = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(glow_r))
    m = np.asarray(mask, dtype=np.float32) / 255.0
    g = np.clip(np.asarray(halo, dtype=np.float32) / 255.0 * (glow_a / 255.0) * 1.6, 0, 1)
    a = m + g * (1 - m)
    rgb = (np.array(color, np.float32)[None, None, :] * m[..., None] +
           np.array(glow, np.float32)[None, None, :] * (g * (1 - m))[..., None])
    rgb = rgb / np.maximum(a[..., None], 1e-4)
    return np.dstack([rgb, a[..., None] * 255]).astype(np.float32)  # straight alpha


def composite(frame, layer, x, y, alpha):
    if alpha <= 0.003:
        return
    h, w = layer.shape[:2]
    x, y = int(x), int(y)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    lay = layer[y0 - y:y1 - y, x0 - x:x1 - x]
    a = lay[..., 3:4] / 255.0 * alpha
    region = frame[y0:y1, x0:x1]
    frame[y0:y1, x0:x1] = region * (1 - a) + lay[..., :3] * a


def make_sprite(r):
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32)
    d = np.sqrt(xx ** 2 + yy ** 2) / r
    core = np.exp(-(d ** 2) * 18)
    halo = np.exp(-(d ** 2) * 4) * 0.35
    rays = (np.exp(-(yy / r) ** 2 * 300) + np.exp(-(xx / r) ** 2 * 300)) * np.clip(1 - d, 0, 1) * 0.6
    return np.clip(core + halo + rays, 0, 1)


# ---------------------------------------------------------------- 렌더 워커
G = {}


def init_worker(segs, total):
    G["segs"] = segs
    G["total"] = total
    src = Image.open(os.path.join(HERE, "ep16.png")).convert("RGB")
    G["src"] = src
    G["blur"] = src.filter(ImageFilter.GaussianBlur(14))
    G["sprites"] = [make_sprite(r) for r in (6, 9, 13, 18)]
    rng = random.Random(7)
    G["parts"] = [dict(x=rng.uniform(0, W), y=rng.uniform(0, H), sp=rng.uniform(8, 28),
                       ph=rng.uniform(0, 6.28), fr=rng.uniform(0.6, 1.8), s=rng.randrange(4),
                       drift=rng.uniform(-6, 6),
                       col=rng.choice([(1.0, 0.92, 0.65), (1.0, 0.85, 0.55), (0.85, 0.95, 1.0)]))
                  for _ in range(60)]
    G["cache"] = {}


def layers_for(i):
    c = G["cache"]
    if i in c:
        return c[i]
    seg = G["segs"][i]
    L = {}
    if seg["kind"] == "title":
        L["ep"] = text_block("16화", F_TITLE, 40, (255, 230, 170), 800, glow=(60, 30, 0), glow_r=8)
        L["main"] = text_block(seg["text"], F_TITLE, 88, (255, 246, 225), MAXW, glow=(70, 40, 10), glow_r=16, glow_a=230)
        L["orn"] = text_block("───────  ♥  ───────", F_BODY, 34, (255, 215, 150), 1200, glow=(60, 30, 0), glow_r=6)
    elif seg["kind"] == "end":
        L["main"] = text_block("몸속 나라의 작은 여행자들 3\n— 다시, 빛 쪽으로", F_TITLE, 60, (255, 246, 225), MAXW, glow=(70, 40, 10), glow_r=14)
        L["sub"] = text_block("16화  끝", F_TITLE, 44, (255, 220, 160), 800, glow=(60, 30, 0), glow_r=10)
    elif seg["kind"] == "text":
        if seg["mode"] == "story":
            L["main"] = text_block(seg["text"], F_SUB, 54, (255, 255, 250), MAXW, glow=(20, 15, 30), glow_r=12, glow_a=235)
        elif seg["mode"] == "info":
            L["main"] = text_block(seg["text"], F_SUB, 60, (255, 250, 238), MAXW, spacing=1.6, glow=(30, 20, 30), glow_r=12, glow_a=200)
            if seg["header"]:
                L["head"] = text_block("·  " + seg["header"] + "  ·", F_TITLE, 42, (255, 214, 140), MAXW, glow=(50, 25, 0), glow_r=10)
        else:  # emph
            L["main"] = text_block(seg["text"], F_TITLE, 80, (255, 240, 200), MAXW, spacing=1.5, glow=(120, 60, 10), glow_r=22, glow_a=255)
    if len(c) > 12:
        c.clear()
    c[i] = L
    return L


def crop(img, cam):
    cx, cy, w = cam
    sw, sh = img.size
    w = min(w, sw, sh * W / H)
    h = w * H / W
    cx = min(max(cx, w / 2), sw - w / 2)
    cy = min(max(cy, h / 2), sh - h / 2)
    box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
    return np.asarray(img.resize((W, H), Image.BICUBIC, box=box), dtype=np.float32)


def render_frame(st):
    segs = G["segs"]
    seg = segs[st["seg"]]
    t = st["t"]
    sat, bri, r, g, b, spk = st["grade"]

    if st["blur"] < 0.98:
        fr = crop(G["src"], st["cam"])
    if st["blur"] > 0.02:
        bl = crop(G["blur"], st["cam"]) * 0.42
        fr = bl if st["blur"] >= 0.98 else fr * (1 - st["blur"]) + bl * st["blur"]
    if abs(sat - 1) > 0.01 or abs(bri - 1) > 0.01 or abs(r - 1) + abs(g - 1) + abs(b - 1) > 0.01:
        lum = fr @ np.array([0.299, 0.587, 0.114], np.float32)
        fr = lum[..., None] + (fr - lum[..., None]) * sat
        fr = fr * (np.array([r, g, b], np.float32) * bri)
    if st["emph"] > 0.01:
        fr *= 1 - 0.35 * st["emph"]

    # 하단 그라데이션 (스토리 자막 가독성)
    if seg["kind"] == "text" and seg["mode"] == "story":
        grad = G.setdefault("grad", (np.clip((np.arange(H) - H * 0.62) / (H * 0.38), 0, 1) ** 1.5 * 0.55)[:, None, None].astype(np.float32))
        fade = min(1.0, (t - seg["start"]) / 0.6, (seg["start"] + seg["dur"] - t) / 0.6 + 1) if True else 1
        fr *= 1 - grad * max(0.0, min(1.0, fade + 0.5))

    # 반짝임 입자
    inten = spk * (0.55 + 0.45 * (1 - st["blur"]))
    if inten > 0.03:
        for p in G["parts"]:
            y = (p["y"] - p["sp"] * t) % (H + 80) - 40
            x = (p["x"] + p["drift"] * t + 20 * math.sin(t * 0.3 + p["ph"])) % W
            tw = max(0.0, math.sin(t * p["fr"] * 2 + p["ph"])) ** 3
            if tw < 0.02:
                continue
            spr = G["sprites"][p["s"]]
            rr = spr.shape[0] // 2
            xi, yi = int(x) - rr, int(y) - rr
            x0, y0, x1, y1 = max(0, xi), max(0, yi), min(W, xi + spr.shape[1]), min(H, yi + spr.shape[0])
            if x0 >= x1 or y0 >= y1:
                continue
            s = spr[y0 - yi:y1 - yi, x0 - xi:x1 - xi][..., None] * (255 * tw * inten * 0.9)
            fr[y0:y1, x0:x1] += s * np.array(p["col"], np.float32)

    # 텍스트
    L = layers_for(st["seg"])
    lt = t - seg["start"]
    rem = seg["start"] + seg["dur"] - t
    a = max(0.0, min(1.0, lt / 0.5, rem / 0.45))
    if seg["kind"] == "title":
        a = max(0.0, min(1.0, (lt - 0.3) / 0.8, rem / 0.6))
        rise = (1 - smoothstep(lt / 1.4)) * 20
        m = L["main"]
        composite(fr, L["ep"], (W - L["ep"].shape[1]) / 2, H / 2 - m.shape[0] / 2 - 70 + rise, a)
        composite(fr, m, (W - m.shape[1]) / 2, (H - m.shape[0]) / 2 + rise, a)
        composite(fr, L["orn"], (W - L["orn"].shape[1]) / 2, H / 2 + m.shape[0] / 2 - 10 + rise, a * 0.9)
    elif seg["kind"] == "end":
        a = max(0.0, min(1.0, (lt - 0.8) / 1.2))
        m = L["main"]
        composite(fr, m, (W - m.shape[1]) / 2, H * 0.40 - m.shape[0] / 2, a)
        composite(fr, L["sub"], (W - L["sub"].shape[1]) / 2, H * 0.40 + m.shape[0] / 2 + 10, a)
        black = smoothstep((lt - (seg["dur"] - 2.5)) / 2.5)
        fr *= 1 - black
    elif seg["kind"] == "text":
        m = L["main"]
        if seg["mode"] == "story":
            composite(fr, m, (W - m.shape[1]) / 2, SUB_Y - m.shape[0], a)
        elif seg["mode"] == "info":
            composite(fr, m, (W - m.shape[1]) / 2, (H - m.shape[0]) / 2 + 40, a)
            if "head" in L:
                # 같은 헤더가 이어지면 깜빡이지 않게 유지
                prev = segs[st["seg"] - 1] if st["seg"] > 0 else None
                nxt = segs[st["seg"] + 1] if st["seg"] + 1 < len(segs) else None
                same_prev = prev and prev["kind"] == "text" and prev["mode"] == "info" and prev["header"] == seg["header"]
                same_next = nxt and nxt["kind"] == "text" and nxt["mode"] == "info" and nxt["header"] == seg["header"]
                ha = min(1.0 if same_prev else lt / 0.5, 1.0 if same_next else rem / 0.45)
                composite(fr, L["head"], (W - L["head"].shape[1]) / 2, HEAD_Y, max(0.0, min(1.0, ha)))
        else:
            sc = 1.0
            composite(fr, m, (W - m.shape[1]) / 2, (H - m.shape[0]) / 2, a)

    return np.clip(fr, 0, 255).astype(np.uint8)


def render_chunk(args):
    idx, states, path = args
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                          "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", path],
                         stdin=subprocess.PIPE)
    for st in states:
        p.stdin.write(render_frame(st).tobytes())
    p.stdin.close()
    p.wait()
    return idx


# ---------------------------------------------------------------- 음악
def note_hz(n):  # MIDI → Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def make_music(total, segs, path):
    n = int((total + 1) * SR)
    out = np.zeros(n, np.float32)
    t = np.arange(n) / SR
    rng = np.random.default_rng(16)
    # F장조 계열의 포근한 코드 진행 (각 8초)
    chords = [[53, 60, 64, 69], [57, 60, 64, 67], [50, 57, 60, 65], [58, 62, 65, 69],
              [53, 60, 64, 69], [57, 60, 64, 67], [55, 58, 62, 65], [48, 55, 60, 64]]
    CL = 8.0
    nch = int(total / CL) + 2
    pad = np.zeros(n, np.float32)
    for ci in range(nch):
        s0 = ci * CL - 1.5
        i0, i1 = max(0, int(s0 * SR)), min(n, int((s0 + CL + 3.0) * SR))
        if i0 >= i1:
            continue
        tt = t[i0:i1] - s0
        env = np.clip(tt / 2.5, 0, 1) * np.clip((CL + 3.0 - tt) / 2.5, 0, 1)
        env = env ** 1.5
        for m in chords[ci % len(chords)]:
            f = note_hz(m)
            for det in (-0.6, 0.6):
                pad[i0:i1] += (np.sin(2 * np.pi * (f + det) * tt) + 0.25 * np.sin(2 * np.pi * 2 * (f + det) * tt)) * env * 0.022
    out += pad
    # 오르골 멜로디
    box = np.zeros(n, np.float32)
    step = 0.5
    k = 0
    while k * step < total:
        tm = k * step
        ci = int(tm / CL) % len(chords)
        if rng.random() < (0.42 if k % 2 == 0 else 0.22):
            pool = [m + 12 for m in chords[ci]] + [m + 24 for m in chords[ci][:2]]
            m = rng.choice(pool)
            f = note_hz(m)
            i0 = int(tm * SR); L = int(2.2 * SR); i1 = min(n, i0 + L)
            tt = np.arange(i1 - i0) / SR
            env = np.exp(-tt * 2.6) * np.clip(tt / 0.004, 0, 1)
            box[i0:i1] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2.01 * f * tt) * np.exp(-tt * 4)
                           + 0.12 * np.sin(2 * np.pi * 3.98 * f * tt) * np.exp(-tt * 7)) * env * 0.05
        k += 1
    # 챕터 제목에 맑은 차임
    for s in segs:
        if s["kind"] == "title":
            for j, m in enumerate([77, 81, 84, 89]):
                tm = s["start"] + 0.2 + j * 0.16
                f = note_hz(m)
                i0 = int(tm * SR); i1 = min(n, i0 + int(3 * SR))
                tt = np.arange(i1 - i0) / SR
                env = np.exp(-tt * 1.8) * np.clip(tt / 0.003, 0, 1)
                box[i0:i1] += (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * 2.76 * f * tt) * np.exp(-tt * 3)) * env * 0.045
    # 간단한 리버브 (감쇠 노이즈 임펄스와 FFT 합성곱)
    ir_len = int(2.5 * SR)
    ir = rng.standard_normal(ir_len).astype(np.float32) * np.exp(-np.arange(ir_len) / SR * 2.2)
    ir /= np.sqrt(np.sum(ir ** 2))
    wet = fft_convolve(box + pad * 0.5, ir)[:n]
    out += box + wet * 0.35
    # 잔잔한 물소리 (저역 통과한 노이즈)
    noise = rng.standard_normal(n).astype(np.float32)
    water = np.zeros(n, np.float32)
    a = 0.02; acc = 0.0
    water = lowpass(noise, 0.015)
    water = water / (np.abs(water).max() + 1e-6) * 0.03 * (0.7 + 0.3 * np.sin(2 * np.pi * t / 11.0))
    out += water
    # 페이드 인/아웃, 정규화
    fade_in = np.clip(t / 3.0, 0, 1)
    fade_out = np.clip((total - t) / 5.0, 0, 1)
    out *= fade_in * fade_out
    out = out / (np.abs(out).max() + 1e-6) * 0.5
    stereo = np.stack([out, np.roll(out, int(0.012 * SR))], 1)
    pcm = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def fft_convolve(x, h):
    L = len(x) + len(h) - 1
    N = 1 << (L - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N)[:L].astype(np.float32)


def lowpass(x, alpha):
    # 1차 IIR 저역 통과를 FFT 영역에서 근사 (빠르게)
    N = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(N, 1 / SR)
    fc = alpha * SR / (2 * np.pi)
    X /= np.sqrt(1 + (f / fc) ** 2)
    return np.fft.irfft(X, N).astype(np.float32)


# ---------------------------------------------------------------- 자막 파일
def srt_time(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def write_srt(segs, path):
    with open(path, "w", encoding="utf-8") as f:
        k = 1
        for s in segs:
            if s["kind"] in ("text", "title"):
                f.write(f"{k}\n{srt_time(s['start'] + 0.2)} --> {srt_time(s['start'] + s['dur'] - 0.2)}\n{s['text']}\n\n")
                k += 1


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=float, default=0, help="앞부분 N초만 렌더")
    ap.add_argument("--start", type=float, default=0)
    ap.add_argument("--out", default=None)
    ap.add_argument("--reels", action="store_true", help="세로 9:16 릴스 버전")
    ap.add_argument("--jobs", type=int, default=os.cpu_count() or 2)
    args = ap.parse_args()
    name = "ep16_reels" if args.reels else "ep16"
    if args.reels:
        use_reels()
    args.out = args.out or os.path.join(HERE, name + ".mp4")

    segs, total = parse_script(os.path.join(HERE, "ep16_reels.txt" if args.reels else "ep16_script.txt"))
    print(f"segments={len(segs)} total={total:.1f}s ({total / 60:.1f}분)")
    states = build_states(segs, total)
    if args.preview:
        f0 = int(args.start * FPS)
        states = states[f0:f0 + int(args.preview * FPS)]
    work = os.path.join(HERE, ".work_reels" if args.reels else ".work")
    os.makedirs(work, exist_ok=True)
    write_srt(segs, os.path.join(HERE, name + ".srt"))
    wav = os.path.join(work, "music.wav")
    make_music(total, segs, wav)
    print("music done")

    nj = max(1, args.jobs)
    size = math.ceil(len(states) / nj)
    chunks = [(i, states[i * size:(i + 1) * size], os.path.join(work, f"part{i:02d}.mp4")) for i in range(nj)]
    chunks = [c for c in chunks if c[1]]
    with ProcessPoolExecutor(nj, initializer=init_worker, initargs=(segs, total)) as ex:
        for idx in ex.map(render_chunk, chunks):
            print(f"chunk {idx} done", flush=True)
    lst = os.path.join(work, "list.txt")
    with open(lst, "w") as f:
        for c in chunks:
            f.write(f"file '{c[2]}'\n")
    a_off = args.start if args.preview else 0
    a_len = len(states) / FPS
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-ss", str(a_off), "-t", str(a_len), "-i", wav,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest",
                    "-movflags", "+faststart", args.out], check=True)
    print("wrote", args.out)


if __name__ == "__main__":
    main()
