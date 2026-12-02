#!/usr/bin/env python3
"""Собирает bezdushnyi-razum-scenario.html из Markdown-экспорта сценария.

Источник: source/bezdushnyi-razum.md (экспорт документа Claude Docs).
Кадры: frames/*.png, подписи и привязка к сценам — frames.json.
Превью frames/thumbs/*.jpg (960×720) создаются, если их нет.

Запуск из корня репозитория или из этой папки:
    python3 bezdushnyi-razum-assets/build.py
"""
import html
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
ASSETS = HERE.name
SOURCE = HERE / "source" / "bezdushnyi-razum.md"
FRAMES = HERE / "frames.json"
OUT = ROOT / "bezdushnyi-razum-scenario.html"

MONTHS = {"Jan": "января", "Feb": "февраля", "Mar": "марта", "Apr": "апреля",
          "May": "мая", "Jun": "июня", "Jul": "июля", "Aug": "августа",
          "Sep": "сентября", "Oct": "октября", "Nov": "ноября", "Dec": "декабря"}


# ---------- превью ----------
def make_thumbs(frames):
    from PIL import Image
    tdir = HERE / "frames" / "thumbs"
    tdir.mkdir(parents=True, exist_ok=True)
    for f in frames:
        src = HERE / "frames" / (f["file"] + ".png")
        dst = tdir / (f["file"] + ".jpg")
        if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
            continue
        im = Image.open(src).convert("RGB")
        im.thumbnail((960, 720), Image.LANCZOS)
        im.save(dst, "JPEG", quality=84, progressive=True, optimize=True)


# ---------- инлайновая разметка ----------
def inline(s):
    links = []

    def keep_link(m):
        links.append((m.group(1), m.group(2)))
        return f"\x00{len(links) - 1}\x00"

    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", keep_link, s)
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*\((.+?)\)\*", r'<em class="paren">(\1)</em>', s)
    s = re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)

    def put_link(m):
        text, url = links[int(m.group(1))]
        return f'<a href="{html.escape(url)}">{html.escape(text, quote=False)}</a>'

    return re.sub(r"\x00(\d+)\x00", put_link, s)


# реплика с ремаркой: **ИМЯ** *(ремарка)***:** текст
RE_LINE_REM = re.compile(r"^\*\*(?P<who>[^*]+?)\*\* \*\((?P<rem>.+?)\)\*\*\*:\*\* (?P<text>.*)$")
# реплика без ремарки: **ИМЯ:** текст  (имя может содержать «(з. к.)»)
RE_LINE = re.compile(r"^\*\*(?P<who>[^*]+?):\*\* (?P<text>.*)$")


def is_speaker(name):
    first = name.split()[0]
    return first.isupper() and len(first) > 1


def render_paragraph(p):
    m = RE_LINE_REM.match(p)
    if m and is_speaker(m["who"]):
        return (f'<p class="line"><span class="who">{html.escape(m["who"])}</span> '
                f'<em class="paren">({inline(m["rem"])})</em>: {inline(m["text"])}</p>')
    m = RE_LINE.match(p)
    if m and is_speaker(m["who"]):
        return f'<p class="line"><span class="who">{html.escape(m["who"])}</span>: {inline(m["text"])}</p>'
    if p.startswith("*") and p.endswith("*") and not p.startswith("**") and p.count("*") == 2:
        return f'<p class="action">{inline(p[1:-1])}</p>'
    return f"<p>{inline(p)}</p>"


def render_table(rows):
    cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
    head, body = cells[0], [r for r in cells[2:]]
    out = ['<div class="table-wrap"><table>', "<thead><tr>"]
    out += [f"<th>{inline(c)}</th>" for c in head]
    out.append("</tr></thead><tbody>")
    for r in body:
        out.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
    out.append("</tbody></table></div>")
    return "\n".join(out)


def render_blocks(lines):
    out, para, i = [], [], 0
    while i < len(lines):
        ln = lines[i]
        if ln.startswith("- "):
            items = []
            while i < len(lines) and lines[i].startswith("- "):
                items.append(f"<li>{inline(lines[i][2:])}</li>")
                i += 1
            out.append("<ul>\n" + "\n".join(items) + "\n</ul>")
            continue
        if ln.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(lines[i])
                i += 1
            out.append(render_table(rows))
            continue
        if ln.strip():
            out.append(render_paragraph(ln.strip()))
        i += 1
    return "\n".join(out)


# ---------- разбор документа ----------
def section_id(title, n):
    m = re.search(r"[Сс]цена (\d+)", title)
    if m:
        return f"scene-{m.group(1)}"
    if title.startswith("Паспорт"):
        return "passport"
    if title.startswith("Примечания"):
        return "notes"
    return f"section-{n}"


def toc_label(title, sid):
    if sid.startswith("scene-"):
        parts = title.split(". ")
        return f'{sid.split("-")[1]}. {parts[1] if len(parts) > 1 else parts[0]}'
    return title.split(":")[0]


def parse(md):
    lines = md.splitlines()
    title = lines[0].lstrip("# ").strip()
    byline = lines[2].strip()
    byline = re.sub(r"(\w{3}) (\d{1,2}), (\d{4})",
                    lambda m: f"{m[2]} {MONTHS.get(m[1], m[1])} {m[3]}", byline)
    byline = byline.replace("@", "")
    sections, cur = [], None
    for ln in lines[3:]:
        if ln.startswith("## "):
            cur = {"title": ln[3:].strip(), "lines": []}
            sections.append(cur)
        elif cur is not None:
            cur["lines"].append(ln)
    for n, s in enumerate(sections):
        s["id"] = section_id(s["title"], n)
    return title, byline, sections


# ---------- галерея ----------
def render_gallery(frames):
    out = ['<section id="gallery">', "<h2>Кадры</h2>",
           f'<p class="lead">{len(frames)} кадров в порядке серии, сгенерированы по сценарию в GPT Image. '
           "Кадр открывается в просмотрщике, стрелки листают, Esc закрывает.</p>",
           '<div class="gallery">']
    for i, f in enumerate(frames, 1):
        no = f"{i:02d}"
        alt = html.escape(f["title"])
        out.append(
            f'<figure class="frame" id="frame-{i}">\n'
            f'  <a class="frame-link" href="{ASSETS}/frames/{f["file"]}.png">'
            f'<img src="{ASSETS}/frames/thumbs/{f["file"]}.jpg" width="960" height="720" loading="lazy" alt="{alt}"></a>\n'
            f'  <figcaption><span class="frame-no">{no}</span> <span class="tag">{html.escape(f["tag"])}</span>'
            f'<strong class="frame-title">{html.escape(f["title"])}</strong>'
            f'<span class="frame-text">{html.escape(f["text"])}</span> '
            f'<a class="scene-link" href="#scene-{f["scene"]}">к сцене →</a></figcaption>\n'
            f"</figure>")
    out += ["</div>", "</section>"]
    return "\n".join(out)


def scene_frames_line(sid, frames):
    if not sid.startswith("scene-"):
        return ""
    n = int(sid.split("-")[1])
    refs = [f'<a href="#frame-{i}">{i:02d}</a>' for i, f in enumerate(frames, 1) if f["scene"] == n]
    return f'<p class="scene-frames">Кадры: {", ".join(refs)}</p>' if refs else ""


# ---------- сборка ----------
def build():
    frames = json.loads(FRAMES.read_text(encoding="utf-8"))
    make_thumbs(frames)
    title, byline, sections = parse(SOURCE.read_text(encoding="utf-8"))

    toc, body = [], []
    for s in sections:
        if s["id"] == "notes":
            toc.append('<li><a href="#gallery">Кадры</a></li>')
            body.append(render_gallery(frames))
        toc.append(f'<li><a href="#{s["id"]}">{html.escape(toc_label(s["title"], s["id"]))}</a></li>')
        cls = ' class="scene"' if s["id"].startswith("scene-") else ""
        body.append(f'<section id="{s["id"]}"{cls}>\n<h2>{inline(s["title"])}</h2>\n'
                    f'{scene_frames_line(s["id"], frames)}\n{render_blocks(s["lines"])}\n</section>')

    page = (TEMPLATE.replace("{{TITLE}}", html.escape(title))
            .replace("{{BYLINE}}", html.escape(byline))
            .replace("{{TOC}}", "\n    ".join(toc))
            .replace("{{BODY}}", "\n\n".join(body)))
    OUT.write_text(page, encoding="utf-8")
    print(f"{OUT.name}: {len(sections)} разделов, {len(frames)} кадров")


TEMPLATE = r"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{TITLE}}</title>
<style>
  :root {
    --bg: #f5eff0;
    --paper: #fffcfb;
    --ink: #221b1d;
    --muted: #74666a;
    --rule: #e3d6d8;
    --accent: #8e2c48;
    --accent-soft: #f5e3e8;
    --gold: #a8843c;
    --code-bg: #f0e7e9;
    --th-bg: #f3eaec;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #161214;
      --paper: #1e191b;
      --ink: #ece3e5;
      --muted: #a8999d;
      --rule: #3c3235;
      --accent: #e3889f;
      --accent-soft: #3b242b;
      --gold: #d2b06a;
      --code-bg: #2a2326;
      --th-bg: #272023;
    }
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "PT Serif", Georgia, "Times New Roman", serif;
    font-size: 17px;
    line-height: 1.6;
  }
  .sans { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .layout {
    display: grid;
    grid-template-columns: 240px minmax(0, 760px);
    gap: 40px;
    max-width: 1080px;
    margin: 0 auto;
    padding: 40px 24px 80px;
  }
  nav.toc {
    position: sticky; top: 24px; align-self: start;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 14px; line-height: 1.45;
  }
  nav.toc .toc-title { font-weight: 600; text-transform: uppercase; letter-spacing: .08em; font-size: 12px; color: var(--muted); margin-bottom: 10px; }
  nav.toc ol { list-style: none; padding: 0; margin: 0; }
  nav.toc li { margin: 6px 0; }
  nav.toc a { color: var(--ink); text-decoration: none; border-bottom: 1px solid transparent; }
  nav.toc a:hover { color: var(--accent); border-bottom-color: var(--accent); }
  main { background: var(--paper); border: 1px solid var(--rule); border-radius: 6px; padding: 48px 56px 56px; }
  header.title h1 { font-size: 36px; line-height: 1.2; margin: 0 0 8px; font-weight: 600; }
  header.title .byline {
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 14px; color: var(--muted);
    margin-bottom: 32px; padding-bottom: 24px;
    border-bottom: 2px solid var(--accent);
    box-shadow: 0 3px 0 -1px var(--gold);
  }
  h2 { font-size: 26px; line-height: 1.25; margin: 52px 0 12px; font-weight: 600; scroll-margin-top: 24px; }
  section.scene h2::before { content: "❦"; color: var(--gold); margin-right: 10px; font-size: .8em; vertical-align: 2px; }
  p { margin: 0 0 14px; }
  .lead { font-size: 18px; }
  ul { margin: 0 0 16px; padding-left: 26px; }
  li { margin: 6px 0; }
  li::marker { color: var(--accent); }
  strong { font-weight: 600; }
  a { color: var(--accent); }
  /* ---- сценарная запись ---- */
  .scene-frames { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 13px; color: var(--muted); margin: -4px 0 18px; }
  .scene-frames a { text-decoration: none; font-variant-numeric: tabular-nums; }
  .scene-frames a:hover { text-decoration: underline; }
  p.action { font-style: italic; color: var(--muted); border-left: 2px solid var(--gold); padding-left: 14px; margin: 18px 0; }
  p.action em { font-style: normal; }
  p.line { margin: 0 0 12px 24px; text-indent: -24px; }
  .who {
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; font-weight: 700; letter-spacing: .06em;
    color: var(--accent);
  }
  em.paren { color: var(--muted); }
  /* ---- таблица ---- */
  .table-wrap { overflow-x: auto; margin: 8px 0 20px; }
  table { border-collapse: collapse; width: 100%; font-size: 15px; line-height: 1.45; }
  th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--rule); }
  th { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 13px; font-weight: 600; background: var(--th-bg); border-bottom: 2px solid var(--rule); }
  .tag {
    display: inline-block;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 12px; font-weight: 600; letter-spacing: .02em;
    color: var(--accent); background: var(--accent-soft);
    padding: 1px 7px; border-radius: 10px; vertical-align: 2px; white-space: nowrap;
  }
  /* ---- галерея кадров ---- */
  .gallery { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 24px; margin: 12px 0 24px; }
  .frame { margin: 0; scroll-margin-top: 24px; }
  .frame-link { display: block; border-radius: 4px; overflow: hidden; border: 1px solid var(--rule); background: var(--code-bg); aspect-ratio: 4 / 3; }
  .frame-link img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .35s ease; }
  .frame-link:hover img, .frame-link:focus-visible img { transform: scale(1.03); }
  .frame-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .frame:target .frame-link { outline: 2px solid var(--accent); outline-offset: 2px; }
  .frame figcaption { font-size: 15px; line-height: 1.5; margin-top: 10px; }
  .frame-no { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 12px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; margin-right: 2px; }
  .frame-title { display: block; font-size: 16px; margin: 4px 0 3px; }
  .frame-text { display: block; }
  .scene-link { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 13px; text-decoration: none; white-space: nowrap; }
  .scene-link:hover { text-decoration: underline; }
  .lightbox { position: fixed; inset: 0; z-index: 100; display: none; background: rgba(14, 10, 12, .94); color: #ece3e5; }
  .lightbox.open { display: grid; grid-template-rows: minmax(0, 1fr) auto; }
  .lb-stage { display: flex; align-items: center; justify-content: center; min-height: 0; padding: 48px 72px 12px; }
  .lb-stage img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 3px; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
  .lb-caption { max-width: 900px; max-height: 44vh; overflow: auto; margin: 0 auto; padding: 4px 24px 24px; font-size: 15px; line-height: 1.5; }
  .lb-caption .lb-head { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 13px; color: #a8999d; margin-bottom: 4px; }
  .lb-caption strong { font-size: 17px; color: #fff; }
  .lb-btn { position: absolute; background: rgba(255,255,255,.08); color: #fff; border: 0; border-radius: 50%; width: 44px; height: 44px; font-size: 22px; line-height: 44px; cursor: pointer; font-family: system-ui, sans-serif; }
  .lb-btn:hover, .lb-btn:focus-visible { background: rgba(255,255,255,.2); outline: none; }
  .lb-close { top: 12px; right: 14px; }
  .lb-prev { left: 14px; top: 42%; }
  .lb-next { right: 14px; top: 42%; }
  body.lb-lock { overflow: hidden; }
  @media (max-width: 900px) {
    .layout { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 20px 16px 60px; }
    nav.toc { position: static; background: var(--paper); border: 1px solid var(--rule); border-radius: 6px; padding: 16px 20px; }
    main { padding: 28px 20px 36px; }
    header.title h1 { font-size: 28px; }
    h2 { font-size: 22px; }
    .gallery { grid-template-columns: minmax(0, 1fr); }
    .lb-stage { padding: 56px 8px 8px; }
    .lb-prev, .lb-next { top: 12px; }
    .lb-next { left: 66px; right: auto; }
  }
  @media print {
    body { background: #fff; color: #000; font-size: 11pt; }
    .layout { display: block; padding: 0; }
    nav.toc { display: none; }
    main { border: none; padding: 0; }
    h2 { break-after: avoid; }
    tr, .frame, p.line { break-inside: avoid; }
    .frame-link img { transform: none !important; }
    .lightbox { display: none !important; }
  }
</style>
</head>
<body>
<div class="layout">

<nav class="toc" aria-label="Содержание">
  <div class="toc-title">Содержание</div>
  <ol>
    {{TOC}}
  </ol>
</nav>

<main>
<header class="title">
  <h1>{{TITLE}}</h1>
  <div class="byline">{{BYLINE}}</div>
</header>

{{BODY}}

</main>
</div>
<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Просмотр кадра">
  <div class="lb-stage"><img id="lb-img" alt=""></div>
  <div class="lb-caption" tabindex="0"><div class="lb-head" id="lb-head"></div><strong id="lb-title"></strong><div id="lb-text"></div></div>
  <button class="lb-btn lb-close" type="button" aria-label="Закрыть">×</button>
  <button class="lb-btn lb-prev" type="button" aria-label="Предыдущий кадр">‹</button>
  <button class="lb-btn lb-next" type="button" aria-label="Следующий кадр">›</button>
</div>
<script>
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.frame-link'));
  var lb = document.getElementById('lightbox'), img = document.getElementById('lb-img');
  var head = document.getElementById('lb-head'), title = document.getElementById('lb-title'), text = document.getElementById('lb-text');
  var cur = 0, lastFocus = null;
  function show(i) {
    cur = (i + links.length) % links.length;
    var a = links[cur], fig = a.closest('figure');
    img.src = a.getAttribute('href');
    img.alt = fig.querySelector('.frame-title').textContent;
    head.textContent = 'Кадр № ' + fig.querySelector('.frame-no').textContent + ' из ' + links.length + ' · ' + fig.querySelector('.tag').textContent;
    title.textContent = fig.querySelector('.frame-title').textContent;
    text.textContent = fig.querySelector('.frame-text').textContent;
    [cur - 1, cur + 1].forEach(function (j) { var n = links[(j + links.length) % links.length]; (new Image()).src = n.getAttribute('href'); });
  }
  function open(i) { lastFocus = document.activeElement; show(i); lb.classList.add('open'); document.body.classList.add('lb-lock'); lb.querySelector('.lb-close').focus(); }
  function close() { lb.classList.remove('open'); document.body.classList.remove('lb-lock'); img.removeAttribute('src'); if (lastFocus) lastFocus.focus(); }
  links.forEach(function (a, i) { a.addEventListener('click', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    open(i);
  }); });
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-stage')) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + (e.key === 'ArrowLeft' ? -1 : 1)); }
    else if (e.key === 'Tab') {
      var buttons = lb.querySelectorAll('.lb-btn, [tabindex="0"]');
      var first = buttons[0], last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var sx = null;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
})();
</script>
</body>
</html>
"""

if __name__ == "__main__":
    build()
