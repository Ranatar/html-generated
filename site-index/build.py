#!/usr/bin/env python3
"""Собирает index.html, README.md и 404.html в корне репозитория из site-index/catalog.json.

Запуск из любого места:  python site-index/build.py
Python 3.8+, без сторонних пакетов. Даты берутся из истории git
(первый и последний коммит, затронувший файл), размеры — с диска.

Проверки: каждый путь каталога существует; каждая .html в корне
и в каждой папке, где лежат записи каталога, есть в каталоге — иначе
сборка перечисляет пропущенные и завершается с кодом 1.
История git нужна полная: в обрезанном клоне (git clone --depth) все даты
съезжают на день клонирования, а с ними и звёзды карты неба, поэтому такая
сборка останавливается, ничего не записав.
404.html строится из site-index/redirects.json: старые адреса страниц
(до раскладки по папкам 2026-12-08) переводятся на новые.
"""
import html
import json
import os
import subprocess
import sys
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAGES_URL = "https://ranatar.github.io/html-generated/"

STATUS_LABEL = {"variant": "вариант", "draft": "черновик"}
MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля",
          "августа", "сентября", "октября", "ноября", "декабря"]


_OLD_PATHS = None


def old_paths(path):
    """Прежние пути файла по site-index/redirects.json — чтобы история не обрывалась на переезде."""
    global _OLD_PATHS
    if _OLD_PATHS is None:
        _OLD_PATHS = {}
        rp = os.path.join(HERE, "redirects.json")
        if os.path.isfile(rp):
            with open(rp, encoding="utf-8") as f:
                red = json.load(f)
            for o, n in red.get("files", {}).items():
                _OLD_PATHS.setdefault(n, []).append(o)
            _OLD_PATHS["__folders__"] = red.get("folders", {})
    olds = list(_OLD_PATHS.get(path, []))
    for o, n in _OLD_PATHS.get("__folders__", {}).items():
        if path.startswith(n + "/"):
            olds.append(o + path[len(n):])
    return olds


def _git_log_dates(paths, extra=()):
    try:
        return subprocess.run(
            ["git", "-C", ROOT, "log", "--format=%ad", "--date=short"] + list(extra) + ["--"] + paths,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            universal_newlines=True, encoding="utf-8").stdout.split()
    except OSError:
        return []


def is_shallow():
    """Обрезан ли клон (git clone --depth N)."""
    try:
        return subprocess.run(
            ["git", "-C", ROOT, "rev-parse", "--is-shallow-repository"],
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            universal_newlines=True, encoding="utf-8").stdout.strip() == "true"
    except OSError:
        return False


def git_dates(path):
    """Первая дата — появление файла (под любым прежним именем);
    последняя — последний коммит, менявший содержимое (переезды не в счёт)."""
    paths = [path] + old_paths(path)
    allc = _git_log_dates(paths)
    if not allc:
        return "", ""
    mods = _git_log_dates(paths, ["--diff-filter=M"])
    return allc[-1], (mods[0] if mods else allc[-1])


def human_size(n):
    if n >= 1024 * 1024:
        return "{:.1f} МБ".format(n / 1024 / 1024).replace(".", ",")
    return "{} КБ".format(max(1, round(n / 1024)))


def human_date(iso):
    if not iso:
        return ""
    y, m, d = iso.split("-")
    return "{} {} {}".format(int(d), MONTHS[int(m) - 1], y)


def esc(s):
    return html.escape(s or "", quote=True)


def load():
    with open(os.path.join(HERE, "catalog.json"), encoding="utf-8") as f:
        cat = json.load(f)
    problems = []
    seen = set()
    for sec in cat["sections"]:
        for it in sec["items"]:
            p = it["path"]
            full = os.path.join(ROOT, p)
            if p in seen:
                problems.append("дважды в каталоге: " + p)
            seen.add(p)
            if not os.path.isfile(full):
                problems.append("нет файла: " + p)
                continue
            it["size"] = os.path.getsize(full)
            it["first"], it["last"] = git_dates(p)
            it.setdefault("status", "main")
            it.setdefault("tags", [])
            it.setdefault("desc", "")
            if it.get("era") not in dict(cat["eras"]) or it.get("kind") not in dict(cat["kinds"]):
                problems.append("нет времени мира или рода: " + p)
    # каждая .html в корне и в папках, где лежат записи каталога, должна быть в каталоге;
    # index.html в подпапке — её собственное оглавление (как tolkien/aidan/), не запись
    dirs = {""} | {os.path.dirname(p) for p in seen}
    for d in sorted(dirs):
        full = os.path.join(ROOT, d)
        if not os.path.isdir(full):
            continue
        for name in sorted(os.listdir(full)):
            rel = (d + "/" + name) if d else name
            if name.endswith(".html") and rel not in ("index.html", "404.html") \
                    and not (d and name == "index.html") and rel not in seen:
                problems.append("нет в каталоге: " + rel)
    return cat, problems


# ---------- цвета разделов и знаки ----------

# Акцент раздела для ночной темы; дневной получается затемнением (см. day_tone).
SECTION_ACCENT = {
    "complex": "#a99bff", "math": "#8fb3ff", "instruments": "#e0aa62", "physics": "#6fd3e0",
    "life": "#93dc8f", "sound": "#7fd6bd", "philosophy-graph": "#ebcb86", "philosynth-docs": "#f2b46f",
    "treatises": "#ddd0a4", "petra-dubrava": "#cfa37c", "experimental": "#ea8fd6", "parody": "#c9e36a",
    "aidan": "#ec7a62", "tolkien": "#a9d8c4", "wh40k": "#62e2ff", "series": "#f59a8c",
    "games": "#ffbd6e", "visual": "#f6db7e", "maps": "#82bdff", "tools": "#b9c6dc", "poetry": "#f3a9c6",
}


def _hex(c):
    return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))


def day_tone(c):
    """Тот же оттенок, но тёмный и насыщенный — для светлой бумаги."""
    import colorsys
    h, l, s = colorsys.rgb_to_hls(*_hex(c))
    r, g, b = colorsys.hls_to_rgb(h, 0.33, min(1.0, s * 0.9 + 0.1))
    return "#{:02x}{:02x}{:02x}".format(int(r * 255), int(g * 255), int(b * 255))


def section_css():
    out = []
    for sid, c in SECTION_ACCENT.items():
        out.append('[data-sec="{0}"]{{--sec:{1}}}'.format(sid, c))
        out.append('[data-theme=day] [data-sec="{0}"]{{--sec:{1}}}'.format(sid, day_tone(c)))
        out.append('[data-theme=day] #sky [data-sec="{0}"]{{--sec:{1}}}'.format(sid, c))  # небо всегда ночное
    return "\n".join(out)


def _seed(s):
    import hashlib
    return int(hashlib.sha1(s.encode("utf-8")).hexdigest(), 16)


ERA_CORE = {
    # центр знака по «времени мира»
    "past": '<path d="M3.2-5.6A6.4 6.4 0 1 0 3.2 5.6A5 5 0 1 1 3.2-5.6Z"/>',          # серп
    "present": '<path d="M0-6.5L5.6-3.25V3.25L0 6.5L-5.6 3.25V-3.25Z M0 0V6.5M0 0L5.6-3.25M0 0L-5.6-3.25"/>',  # призма
    "future": '<path d="M0-8L1.6-1.6L8 0L1.6 1.6L0 8L-1.6 1.6L-8 0L-1.6-1.6Z"/>',     # звезда
    "timeless": '<circle r="5.6"/><circle r="1.4" class="f"/>',                       # орбита с точкой
    "unimaginable": '<path d="M0 0c1.2-.6 1.9.9 1.1 2-1.3 1.7-4.2.8-4.4-1.5-.3-3.2 3.3-5.1 6-3.6 3.4 1.9 3.2 7-.2 8.6"/>',  # спираль
}


def sigil(it):
    """Знак страницы: кольцо орбиты, узлы и хорды по имени файла, центр — по времени мира."""
    import math
    h = _seed(it["path"])
    n = 3 + h % 6                      # 3…8 узлов
    step = 1 + (h >> 4) % max(1, n // 2)
    rot = (h >> 8) % 360
    pts = []
    for i in range(n):
        a = math.radians(rot + 360.0 * i / n)
        pts.append((15 * math.cos(a), 15 * math.sin(a)))
    chords = []
    seen = set()
    for i in range(n):
        j = (i + step) % n
        key = tuple(sorted((i, j)))
        if key in seen or i == j:
            continue
        seen.add(key)
        chords.append("M{:.1f} {:.1f}L{:.1f} {:.1f}".format(pts[i][0], pts[i][1], pts[j][0], pts[j][1]))
    nodes = "".join('<circle cx="{:.1f}" cy="{:.1f}" r="1.7" class="f"/>'.format(x, y) for x, y in pts)
    arc = (h >> 12) % 2  # у половины знаков — внешняя дуга, как на эмблеме
    outer = '<path d="M-21 -6A22 22 0 0 1 21 -6" class="o"/>' if arc else '<path d="M-21 6A22 22 0 0 0 21 6" class="o"/>'
    return ('<svg class="sig" viewBox="-24 -24 48 48" aria-hidden="true">'
            '<circle r="19.5" class="o"/>{outer}<path d="{ch}" class="c"/>{nodes}<g class="core" transform="scale(1.35)">{core}</g></svg>'
            ).format(outer=outer, ch="".join(chords), nodes=nodes, core=ERA_CORE[it["era"]])


def star_list():
    """Звёзды фоновой плитки 640×640 (детерминированно): (x, y, r, яркость)."""
    import random
    rnd = random.Random(1145)
    out = []
    for _ in range(210):
        x, y = rnd.uniform(0, 640), rnd.uniform(0, 640)
        r = rnd.choice([0.5, 0.6, 0.75, 0.9, 1.1, 1.4]) if rnd.random() < 0.94 else 1.9
        o = rnd.uniform(0.3, 0.85)
        out.append((round(x), round(y), r, round(o, 2)))
    return out


def starfield():
    """Плитка звёздного неба — data:URI для фона ночи."""
    from urllib.parse import quote as q
    stars = ['<circle cx="{}" cy="{}" r="{}" fill-opacity="{:.2f}"/>'.format(x, y, r, o) for x, y, r, o in star_list()]
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" fill="#fff6dc">'
           + "".join(stars) + "</svg>")
    return "url(\"data:image/svg+xml," + q(svg, safe=" =:/.,-") + "\")"


def stars_json():
    return json.dumps([[x, y, r] for x, y, r, _ in star_list()], separators=(",", ":"))


def fold(s):
    """Для поиска: нижний регистр, й → и, ё → е (так же сворачивает запрос скрипт страницы)."""
    return s.lower().replace("й", "и").replace("ё", "е")


def render_item(it, labels, sec_title=""):
    href = quote(it["path"])
    st = it["status"]
    badge = ""
    if st in STATUS_LABEL:
        badge = '<span class="badge">{}</span>'.format(STATUS_LABEL[st])
    tags = "".join('<span class="tag">{}</span>'.format(esc(t)) for t in it["tags"])
    when = human_date(it["first"])
    if it["last"] and it["last"] != it["first"]:
        when += " · правка " + human_date(it["last"])
    era_l, kind_l = labels["era"][it["era"]], labels["kind"][it["kind"]]
    search = fold(" ".join([it["title"], it["desc"], it["path"], era_l, kind_l, sec_title] + it["tags"]))
    return (
        '<li class="item s-{st}" data-status="{st}" data-era="{era}" data-kind="{kind}" data-q="{q}">'
        '{sig}<div class="body">'
        '<p class="axes">{era_l} · {kind_l}{badge}</p>'
        '<a class="ttl" href="{href}">{title}</a>'
        '<p class="desc">{desc}</p>'
        '<p class="meta"><code>{path}</code><span>{when}</span><span>{size}</span>{tags}</p>'
        '</div></li>').format(st=st, era=it["era"], kind=it["kind"], q=esc(search), sig=sigil(it),
                             era_l=esc(era_l), kind_l=esc(kind_l), badge=badge, href=href,
                             title=esc(it["title"]), desc=esc(it["desc"]), path=esc(it["path"]),
                             when=esc(when), size=human_size(it["size"]), tags=tags)


MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"]


def resolve_threads(cat, problems):
    """Нити родства: пары путей; концы задаются окончанием пути и должны находиться однозначно."""
    paths = [it["path"] for sec in cat["sections"] for it in sec["items"]]
    out = []
    for a, b in cat.get("threads", []):
        ends = []
        for x in (a, b):
            hits = [p for p in paths if p == x or p.endswith("/" + x)]
            if len(hits) != 1:
                problems.append("нить: «{}» находится {} раз".format(x, len(hits)))
            ends.append(hits[0] if hits else None)
        if None not in ends:
            out.append(tuple(ends))
    return out


def render_sky(cat, threads):
    """Карта неба: сектор — раздел, радиус — дата появления, величина — объём страницы."""
    import math
    from datetime import date
    R0, R1 = 245.0, 880.0
    days = [it["first"] for s in cat["sections"] for it in s["items"] if it["first"]]
    d0 = date.fromisoformat(min(days))
    d1 = date.fromisoformat(max(max(days), max(it["last"] for s in cat["sections"] for it in s["items"] if it["last"])))
    span = max(1, (d1 - d0).days)

    def rad(iso):
        return R0 + (R1 - R0) * ((date.fromisoformat(iso) - d0).days / span)

    weights = [math.sqrt(len(s["items"])) + 1.2 for s in cat["sections"]]
    gap = math.radians(2.2)
    total = 2 * math.pi - gap * len(weights)
    pos = {}
    parts = []
    # кольца времени — по кварталам
    rings = []
    y, m = d0.year, ((d0.month - 1) // 3 + 1) * 3 + 1
    while True:
        if m > 12:
            y, m = y + 1, m - 12
        d = date(y, m, 1)
        if d > d1:
            break
        r = rad(d.isoformat())
        rings.append('<circle r="{:.1f}" class="ring"/>'.format(r))
        if r - R0 > 70:  # у самого первого кольца подпись съела бы дату начала
            rings.append('<text class="ring-l" x="0" y="{0:.1f}" transform="rotate(-90 0 {0:.1f})">{1} {2}</text>'.format(-r - 8, MONTHS_SHORT[m - 1], y))
        m += 3
    rings.append('<circle r="{:.1f}" class="ring edge"/>'.format(R1))
    rings.append('<text class="ring-l" x="0" y="{0:.1f}" transform="rotate(-90 0 {0:.1f})">{1}</text>'.format(-R0 + 4, human_date(d0.isoformat())))
    rings.append('<circle r="{:.1f}" class="ring"/>'.format(R0))
    a = -math.pi / 2 + gap / 2
    secs_svg, labels = [], []
    for sec, w in zip(cat["sections"], weights):
        width = total * w / sum(weights)
        items = sorted(sec["items"], key=lambda it: (it["first"], it["path"]))
        n = len(items)
        pts = []
        groups = {}
        for i, it in enumerate(items):
            groups.setdefault(it["first"], []).append(i)
        for day, idx in groups.items():
            if len(idx) == 1:
                i = idx[0]
                it = items[i]
                ang = a + width * (i + 0.5) / n
                r = rad(day) + ((_seed(it["path"]) % 13) - 6)
                pts.append((r * math.cos(ang), r * math.sin(ang), it))
                continue
            # ровесники одного дня — скопление «подсолнухом» вокруг точки своей даты
            ang = a + width * (sum(idx) / len(idx) + 0.5) / n
            spread = 15.0
            rc = rad(day) + spread * math.sqrt(len(idx)) * 0.6
            cx, cy = rc * math.cos(ang), rc * math.sin(ang)
            for k, i in enumerate(idx):
                rr_ = spread * math.sqrt(k + 0.5)
                th = k * 2.39996 + ang
                pts.append((cx + rr_ * math.cos(th), cy + rr_ * math.sin(th), items[i]))
        for x, y, it in pts:
            pos[it["path"]] = (x, y)
        pts.sort(key=lambda p: (p[2]["first"], p[2]["path"]))
        # созвездие — по порядку появления, только основные и варианты
        line = [(x, y) for x, y, it in pts if it["status"] != "draft"]
        cons = ""
        if len(line) > 1:
            cons = '<path class="cons" d="M' + "L".join("{:.1f} {:.1f}".format(x, y) for x, y in line) + '"/>'
        stars = []
        for x, y, it in pts:
            size_kb = max(1, it["size"] / 1024)
            rr = 2.6 + 2.3 * math.log10(size_kb)
            spark = ""
            if size_kb > 400:
                L = rr * 2.6
                spark = '<path class="spark" d="M{x:.1f} {y1:.1f}V{y2:.1f}M{x1:.1f} {y:.1f}H{x2:.1f}"/>'.format(
                    x=x, y=y, y1=y - L, y2=y + L, x1=x - L, x2=x + L)
            stars.append(
                '<a class="star s-{st}" href="{href}" data-path="{path}" data-era="{era}" data-kind="{kind}">'
                '<title>{title}</title>{spark}<circle class="halo" cx="{x:.1f}" cy="{y:.1f}" r="{h:.1f}" fill="url(#h-{sid})"/>'
                '<circle class="core" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/></a>'.format(
                    st=it["status"], href=quote(it["path"]), path=esc(it["path"]), era=it["era"], kind=it["kind"],
                    title=esc(it["title"]), spark=spark, x=x, y=y, r=rr, h=rr * 3.2, sid=sec["id"]))
        secs_svg.append('<g class="const" data-sec="{0}">{1}{2}</g>'.format(sec["id"], cons, "".join(stars)))
        mid = a + width / 2
        deg = math.degrees(mid)
        flip = 90 < (deg % 360) < 270
        lx, ly = (R1 + 34) * math.cos(mid), (R1 + 34) * math.sin(mid)
        rot = deg + (180 if flip else 0)
        labels.append('<text class="sec-l" data-sec="{id}" x="{x:.1f}" y="{y:.1f}" transform="rotate({r:.1f} {x:.1f} {y:.1f})" '
                      'text-anchor="{an}" dominant-baseline="middle">{t}</text>'.format(
                          id=sec["id"], x=lx, y=ly, r=rot, an="end" if flip else "start", t=esc(sec["short"])))
        labels.append('<path class="sec-arc" data-sec="{id}" d="M{x1:.1f} {y1:.1f}A{R:.0f} {R:.0f} 0 0 1 {x2:.1f} {y2:.1f}"/>'.format(
            id=sec["id"], R=R1 + 14, x1=(R1 + 14) * math.cos(a), y1=(R1 + 14) * math.sin(a),
            x2=(R1 + 14) * math.cos(a + width), y2=(R1 + 14) * math.sin(a + width)))
        a += width + gap
    th = []
    for p1, p2 in threads:
        (x1, y1), (x2, y2) = pos[p1], pos[p2]
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        k = 0.82  # дуга прогибается к центру неба
        th.append('<path class="thread" data-a="{a}" data-b="{b}" d="M{x1:.1f} {y1:.1f}Q{cx:.1f} {cy:.1f} {x2:.1f} {y2:.1f}"/>'.format(
            a=esc(p1), b=esc(p2), x1=x1, y1=y1, x2=x2, y2=y2, cx=mx * k, cy=my * k))
    center = ('<image href="site-index/img/logo-320.webp" x="-150" y="-150" width="300" height="300" class="hub"/>')
    return ('<svg id="skymap" viewBox="-1080 -1080 2160 2160" role="img" aria-label="Карта неба: разделы — созвездия, страницы — звёзды">'
            '<defs>' + "".join(
                '<radialGradient id="h-{0}"><stop offset="0" stop-color="{1}" stop-opacity=".55"/>'
                '<stop offset=".35" stop-color="{1}" stop-opacity=".22"/><stop offset="1" stop-color="{1}" stop-opacity="0"/></radialGradient>'
                .format(sid, c) for sid, c in SECTION_ACCENT.items()) + '</defs>'
            '<g id="skyview">' + "".join(rings) + '<g class="threads">' + "".join(th) + '</g>' + center
            + "".join(labels) + "".join(secs_svg) + '</g></svg>')


def render_index(cat, threads):
    labels = {"era": dict(cat["eras"]), "kind": dict(cat["kinds"])}
    secs, nav = [], []
    total = {"main": 0, "variant": 0, "draft": 0}
    era_n = {k: 0 for k, _ in cat["eras"]}
    kind_n = {k: 0 for k, _ in cat["kinds"]}
    for sec in cat["sections"]:
        for it in sec["items"]:
            total[it["status"]] += 1
            if it["status"] != "draft":
                era_n[it["era"]] += 1
                kind_n[it["kind"]] += 1
        n_main = sum(1 for it in sec["items"] if it["status"] == "main")
        nav.append('<a href="#{0}" data-sec="{0}"><i></i>{1}<span>{2}</span></a>'.format(
            sec["id"], esc(sec["title"]), n_main))
        intro = '<p class="intro">{}</p>'.format(esc(sec["intro"])) if sec.get("intro") else ""
        secs.append(
            '<section id="{id}" class="sec" data-sec="{id}"><h2>{title}</h2>{intro}<ul class="items">{items}</ul></section>'
            .format(id=sec["id"], title=esc(sec["title"]), intro=intro,
                    items="".join(render_item(it, labels, sec["title"]) for it in sec["items"])))
    era_chips = ['<button type="button" class="chip" data-era="" aria-pressed="true">все времена</button>']
    for k, lab in cat["eras"]:
        era_chips.append('<button type="button" class="chip" data-era="{0}" aria-pressed="false">'
                         '<svg viewBox="-9 -9 18 18" aria-hidden="true">{1}</svg>{2}<span>{3}</span></button>'
                         .format(k, ERA_CORE[k], esc(lab), era_n[k]))
    kind_chips = ['<button type="button" class="chip small" data-kind="" aria-pressed="true">любой род</button>']
    for k, lab in cat["kinds"]:
        kind_chips.append('<button type="button" class="chip small" data-kind="{0}" aria-pressed="false">{1}<span>{2}</span></button>'
                          .format(k, esc(lab), kind_n[k]))
    n_worlds = total["main"] + total["variant"]
    stats = "{} страниц, из них {} — ранние варианты; ещё {} черновиков в архиве".format(
        n_worlds, total["variant"], total["draft"])
    with open(os.path.join(HERE, "template.html"), encoding="utf-8") as f:
        tpl = f.read()
    return (tpl.replace("{{TITLE}}", esc(cat["title"]))
               .replace("{{SUBTITLE}}", esc(cat["subtitle"]))
               .replace("{{STATS}}", esc(stats))
               .replace("{{SECTION_CSS}}", section_css())
               .replace("{{STARS}}", starfield())
               .replace("{{STARS_JSON}}", stars_json())
               .replace("{{ERA_CHIPS}}", "".join(era_chips))
               .replace("{{KIND_CHIPS}}", "".join(kind_chips))
               .replace("{{SKY}}", render_sky(cat, threads))
               .replace("{{NAV}}", "".join(nav))
               .replace("{{SECTIONS}}", "".join(secs)))


def render_404(cat):
    """404.html: старые адреса Pages (до раскладки по папкам) ведут на новые."""
    red_path = os.path.join(HERE, "redirects.json")
    red = {"files": {}, "folders": {}, "fonts": {}}
    if os.path.isfile(red_path):
        with open(red_path, encoding="utf-8") as f:
            red = json.load(f)
    red["paths"] = [it["path"] for sec in cat["sections"] for it in sec["items"]]
    data = json.dumps(red, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    with open(os.path.join(HERE, "template-404.html"), encoding="utf-8") as f:
        tpl = f.read()
    return tpl.replace("{{DATA}}", data).replace("{{STARS}}", starfield())


def md_link(text, path):
    return "[{}]({})".format(text.replace("[", "\\[").replace("]", "\\]"), quote(path))


def render_readme(cat):
    out = ["# " + cat["title"], "", cat["subtitle"] + ".", "",
           "Оглавление с поиском: **[{0}]({0})** (это `index.html` в корне).".format(PAGES_URL),
           "Ссылки ниже ведут на исходники; открыть страницу — через оглавление или",
           "`{}<имя файла>`.".format(PAGES_URL), "",
           "## Как устроено", "",
           "Страницы разложены по тематическим папкам — тем же разделам, что в оглавлении;",
           "отслужившие черновики лежат в `archive/`, общие шрифты — в `fonts/`.",
           "Чтобы добавить страницу: положить файл в подходящую папку, дописать запись",
           "в `site-index/catalog.json` и выполнить `python site-index/build.py` —",
           "он пересоберёт `index.html`, этот README и `404.html` и откажется собирать,",
           "если какая-то страница не попала в каталог или запись ведёт на несуществующий файл.",
           "`404.html` переводит старые адреса (до раскладки по папкам) на новые.", ""]
    for sec in cat["sections"]:
        out += ["## " + sec["title"], ""]
        for it in sec["items"]:
            mark = " *({})*".format(STATUS_LABEL[it["status"]]) if it["status"] in STATUS_LABEL else ""
            desc = " — " + it["desc"] if it["desc"] else ""
            out.append("- " + md_link(it["title"], it["path"]) + mark + desc)
        out.append("")
    return "\n".join(out)


def main():
    if is_shallow():
        print("История git неполная (клон с --depth): даты страниц получились бы неверными.")
        print("Догрузите её и повторите сборку:  git fetch --unshallow")
        sys.exit(1)
    cat, problems = load()
    threads = resolve_threads(cat, problems) if not problems else []
    if problems:
        print("Каталог не сходится с репозиторием:")
        for p in problems:
            print("  - " + p)
        sys.exit(1)
    with open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_index(cat, threads))
    with open(os.path.join(ROOT, "README.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_readme(cat))
    with open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_404(cat))
    n = sum(len(s["items"]) for s in cat["sections"])
    print("index.html, README.md и 404.html собраны: {} записей в {} разделах".format(n, len(cat["sections"])))


if __name__ == "__main__":
    main()
