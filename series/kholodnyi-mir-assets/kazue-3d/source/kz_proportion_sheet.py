"""
Схема пропорций: ортогональные виды спереди и сбоку (поза «стоит», бельё)
с уровнями модели (синие) и уровнями по таблице Дриллиса — Контини (красные).

Запуск:  python3 kz_proportion_sheet.py [kazue.blend] [docs/check_report.json] [выходной png]
"""

import json
import os
import sys

import bpy
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import kz_poses as PS  # noqa: E402
import kz_preview as PV  # noqa: E402

ORTHO = 1.75      # высота кадра, м
CENTER_Z = 0.80
W, H = 600, 900
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf"


def render_views(blend, tmp):
    bpy.ops.wm.open_mainfile(filepath=blend)
    arm = bpy.data.objects["Kazue_Armature"]
    if arm.animation_data:
        arm.animation_data.action = None
    for col in bpy.data.collections:
        hidden = col.name.startswith("Outfit_")
        col.hide_render = hidden
        col.hide_viewport = hidden
    PS.POSE_BUILDERS["Pose_Stand"](arm)
    PV.setup_render(width=W, height=H, samples=16)
    front = os.path.join(tmp, "_front.png")
    side = os.path.join(tmp, "_side.png")
    PV.render_view(front, (0, -4.0, CENTER_Z), (0, 0, CENTER_Z), ortho_scale=ORTHO)
    PV.render_view(side, (4.0, 0, CENTER_Z), (0, 0, CENTER_Z), ortho_scale=ORTHO)
    return front, side


def z_to_px(z):
    return (CENTER_Z + ORTHO / 2 - z) / ORTHO * H


def draw_sheet(front, side, report, out):
    rows = [r for r in report["пропорции"] if r["тип"] == "уровень"]
    font = ImageFont.truetype(FONT, 15)
    title = ImageFont.truetype(FONT, 20)
    sheet = Image.new("RGB", (W * 2 + 420, H + 60), (246, 242, 234))
    sheet.paste(Image.open(front).convert("RGB"), (0, 60))
    sheet.paste(Image.open(side).convert("RGB"), (W, 60))
    d = ImageDraw.Draw(sheet)
    d.text((14, 16), "Кадзуэ Осанаи: пропорции (рост %.3f м)" % report["рост, м"],
           fill=(30, 30, 40), font=title)
    x_text = W * 2 + 16
    d.text((x_text, 70), "синие — модель, красные — канон", fill=(60, 60, 70), font=font)
    for i, r in enumerate(rows):
        zm = r["модель, см"] / 100
        zc = r["канон, см"] / 100
        ym, yc = 60 + z_to_px(zm), 60 + z_to_px(zc)
        d.line([(0, ym), (W * 2, ym)], fill=(40, 90, 200), width=1)
        for x in range(0, W * 2, 14):
            d.line([(x, yc), (x + 7, yc)], fill=(200, 50, 50), width=1)
        d.text((x_text, 100 + i * 46), r["что"], fill=(30, 30, 40), font=font)
        d.text((x_text, 100 + i * 46 + 18),
               "модель %.1f см · канон %.1f · откл. %+.1f" % (r["модель, см"], r["канон, см"], r["откл., см"]),
               fill=(90, 90, 100), font=font)
    sheet.save(out)


if __name__ == "__main__":
    blend = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "model", "kazue.blend")
    report_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "..", "docs", "check_report.json")
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(HERE, "..", "docs", "proportions.png")
    with open(report_path, encoding="utf-8") as f:
        report = json.load(f)
    tmp = os.path.dirname(os.path.abspath(out))
    front, side = render_views(blend, tmp)
    draw_sheet(front, side, report, out)
    os.remove(front)
    os.remove(side)
