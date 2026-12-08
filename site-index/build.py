#!/usr/bin/env python3
"""Собирает index.html, README.md и 404.html в корне репозитория из site-index/catalog.json.

Запуск из любого места:  python site-index/build.py
Python 3.8+, без сторонних пакетов. Даты берутся из истории git
(первый и последний коммит, затронувший файл), размеры — с диска.

Проверки: каждый путь каталога существует; каждая .html в корне
и в каждой папке, где лежат записи каталога, есть в каталоге — иначе
сборка перечисляет пропущенные и завершается с кодом 1.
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
    # каждая .html в корне и в папках, где лежат записи каталога, должна быть в каталоге
    dirs = {""} | {os.path.dirname(p) for p in seen}
    for d in sorted(dirs):
        full = os.path.join(ROOT, d)
        if not os.path.isdir(full):
            continue
        for name in sorted(os.listdir(full)):
            rel = (d + "/" + name) if d else name
            if name.endswith(".html") and rel not in ("index.html", "404.html") \
                    and rel not in seen:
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


def starfield():
    """Плитка звёздного неба (детерминированная) — data:URI для фона ночи."""
    import random
    from urllib.parse import quote as q
    rnd = random.Random(1145)
    stars = []
    for _ in range(210):
        x, y = rnd.uniform(0, 640), rnd.uniform(0, 640)
        r = rnd.choice([0.5, 0.6, 0.75, 0.9, 1.1, 1.4]) if rnd.random() < 0.94 else 1.9
        o = rnd.uniform(0.3, 0.85)
        stars.append('<circle cx="{:.0f}" cy="{:.0f}" r="{}" fill-opacity="{:.2f}"/>'.format(x, y, r, o))
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" fill="#fff6dc">'
           + "".join(stars) + "</svg>")
    return "url(\"data:image/svg+xml," + q(svg, safe=" =:/.,-") + "\")"


def render_item(it, labels):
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
    search = " ".join([it["title"], it["desc"], it["path"], era_l, kind_l] + it["tags"]).lower()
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


def render_index(cat):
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
                    items="".join(render_item(it, labels) for it in sec["items"])))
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
               .replace("{{ERA_CHIPS}}", "".join(era_chips))
               .replace("{{KIND_CHIPS}}", "".join(kind_chips))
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
    cat, problems = load()
    if problems:
        print("Каталог не сходится с репозиторием:")
        for p in problems:
            print("  - " + p)
        sys.exit(1)
    with open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_index(cat))
    with open(os.path.join(ROOT, "README.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_readme(cat))
    with open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(render_404(cat))
    n = sum(len(s["items"]) for s in cat["sections"])
    print("index.html, README.md и 404.html собраны: {} записей в {} разделах".format(n, len(cat["sections"])))


if __name__ == "__main__":
    main()
