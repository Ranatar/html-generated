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


def git_dates(path):
    try:
        out = subprocess.run(
            ["git", "-C", ROOT, "log", "--format=%ad", "--date=short", "--", path],
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            universal_newlines=True, encoding="utf-8").stdout.split()
    except OSError:
        out = []
    if not out:
        return "", ""
    return out[-1], out[0]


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


def render_item(it):
    href = quote(it["path"])
    st = it["status"]
    badge = ""
    if st in STATUS_LABEL:
        badge = '<span class="badge b-{0}">{1}</span>'.format(st, STATUS_LABEL[st])
    tags = "".join('<span class="tag">{}</span>'.format(esc(t)) for t in it["tags"])
    when = human_date(it["first"])
    if it["last"] and it["last"] != it["first"]:
        when += " · правка " + human_date(it["last"])
    search = " ".join([it["title"], it["desc"], it["path"]] + it["tags"]).lower()
    return (
        '<li class="item s-{st}" data-status="{st}" data-q="{q}">'
        '<div class="head"><a class="ttl" href="{href}">{title}</a>{badge}</div>'
        '<p class="desc">{desc}</p>'
        '<p class="meta"><code>{path}</code><span>{when}</span><span>{size}</span>{tags}</p>'
        '</li>').format(st=st, q=esc(search), href=href, title=esc(it["title"]),
                         badge=badge, desc=esc(it["desc"]), path=esc(it["path"]),
                         when=esc(when), size=human_size(it["size"]), tags=tags)


def render_index(cat):
    secs, nav = [], []
    total = {"main": 0, "variant": 0, "draft": 0}
    for sec in cat["sections"]:
        for it in sec["items"]:
            total[it["status"]] += 1
        n_main = sum(1 for it in sec["items"] if it["status"] == "main")
        nav.append('<a href="#{0}">{1}<span>{2}</span></a>'.format(
            sec["id"], esc(sec["title"]), n_main))
        intro = '<p class="intro">{}</p>'.format(esc(sec["intro"])) if sec.get("intro") else ""
        secs.append(
            '<section id="{id}" class="sec"><h2>{title}</h2>{intro}<ul class="items">{items}</ul></section>'
            .format(id=sec["id"], title=esc(sec["title"]), intro=intro,
                    items="".join(render_item(it) for it in sec["items"])))
    stats = "{} страниц · ещё {} вариантов и {} черновиков".format(
        total["main"], total["variant"], total["draft"])
    with open(os.path.join(HERE, "template.html"), encoding="utf-8") as f:
        tpl = f.read()
    return (tpl.replace("{{TITLE}}", esc(cat["title"]))
               .replace("{{SUBTITLE}}", esc(cat["subtitle"]))
               .replace("{{STATS}}", esc(stats))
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
    return tpl.replace("{{DATA}}", data)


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
