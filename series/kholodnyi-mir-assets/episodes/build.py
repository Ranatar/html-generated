#!/usr/bin/env python3
"""Собирает страницу сценария серии «Холодного мира» из Markdown.

Устройство то же, что у bezdushnyi-razum-assets/build.py:
  source/episode-NN.md        — текст сценария;
  episode-NN-frames.json      — кадры: подпись и место в тексте
                                (поле "after": фрагмент абзаца, после которого встаёт кадр;
                                должен встречаться в тексте сцены один раз).
Поле "file" — путь кадра без расширения относительно kholodnyi-mir-assets/frames/.
Если PNG по этому пути нет, на его месте выводится пустая карточка «нет изображения»
с ожидаемым именем файла. Достаточно положить PNG и пересобрать страницу.
Поле "bible" — номер карточки в библии сериала (или null для новых кадров серии).
Превью thumbs/*.jpg (960×540) создаются рядом с кадром, если их нет.
Если рядом лежит episode-NN-prompts.md (раздел «## NN. Заголовок» на кадр, строка
«**Приложить:**» и блок ```text с запросом), под пустой карточкой выводится
раскрывающийся запрос для генерации кадра с миниатюрами прилагаемых кадров.

Запуск из корня репозитория или из любой папки:
    python3 series/kholodnyi-mir-assets/episodes/build.py          # серия 1
    python3 series/kholodnyi-mir-assets/episodes/build.py 2        # серия 2
Результат: kholodnyi-mir-episode-NN.html в корне репозитория.
"""
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ASSETS_DIR = HERE.parent                 # kholodnyi-mir-assets
ROOT = ASSETS_DIR.parent
ASSETS = ASSETS_DIR.name
FRAMES_DIR = ASSETS_DIR / "frames"
BIBLE = "kholodnyi-mir-bible.html"


# ---------- кадры и превью ----------
def frame_paths(f):
    rel = Path(f["file"])
    png = FRAMES_DIR / rel.with_suffix(".png")
    thumb = FRAMES_DIR / rel.parent / "thumbs" / (rel.name + ".jpg")
    return png, thumb


def make_thumbs(frames):
    ready = [f for f in frames if frame_paths(f)[0].exists()]
    if not ready:
        return
    from PIL import Image
    for f in ready:
        src, dst = frame_paths(f)
        if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        im = Image.open(src).convert("RGB")
        im.thumbnail((960, 540), Image.LANCZOS)
        im.save(dst, "JPEG", quality=84, progressive=True, optimize=True)


def url(p):
    return p.relative_to(ROOT).as_posix()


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
        text, href = links[int(m.group(1))]
        return f'<a href="{html.escape(href)}">{html.escape(text, quote=False)}</a>'

    return re.sub(r"\x00(\d+)\x00", put_link, s)


# реплика с ремаркой: **ИМЯ** *(ремарка)***:** текст
RE_LINE_REM = re.compile(r"^\*\*(?P<who>[^*]+?)\*\* \*\((?P<rem>.+?)\)\*\*\*:\*\* (?P<text>.*)$")
# реплика без ремарки: **ИМЯ:** текст  (имя может содержать «(з. к.)»)
RE_LINE = re.compile(r"^\*\*(?P<who>[^*]+?):\*\* (?P<text>.*)$")
# место действия в начале ремарки при перебивке: «СТАНЦИЯ. …», «МАЧТА. …»
# (после имени персонажа в ремарке стоит запятая, поэтому имена сюда не попадают)
RE_LOC = re.compile(r"^(?P<loc>[А-ЯЁ]{3,}(?: [А-ЯЁ]+)*)(?P<rest>\. .*)$")


def is_speaker(name):
    first = name.split()[0]
    return first.isupper() and len(first) > 1


def render_action(body):
    m = RE_LOC.match(body)
    if m:
        return f'<p class="action"><span class="loc">{html.escape(m["loc"])}</span>{inline(m["rest"])}</p>'
    return f'<p class="action">{inline(body)}</p>'


def render_paragraph(p):
    m = RE_LINE_REM.match(p)
    if m and is_speaker(m["who"]):
        return (f'<p class="line"><span class="who">{html.escape(m["who"])}</span> '
                f'<em class="paren">({inline(m["rem"])})</em>: {inline(m["text"])}</p>')
    m = RE_LINE.match(p)
    if m and is_speaker(m["who"]):
        return f'<p class="line"><span class="who">{html.escape(m["who"])}</span>: {inline(m["text"])}</p>'
    if p.startswith("*") and p.endswith("*") and not p.startswith("**") and p.count("*") == 2:
        return render_action(p[1:-1])
    return f"<p>{inline(p)}</p>"


def render_table(rows):
    cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
    head, body = cells[0], cells[2:]
    out = ['<div class="table-wrap"><table>', "<thead><tr>"]
    out += [f"<th>{inline(c)}</th>" for c in head]
    out.append("</tr></thead><tbody>")
    for r in body:
        out.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
    out.append("</tbody></table></div>")
    return "\n".join(out)


def render_blocks(lines, frames=()):
    out, i = [], 0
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
            out += [render_frame(n, f) for n, f in frames if f["after"] in ln]
        i += 1
    return "\n".join(out)


# ---------- разбор документа ----------
def section_info(title, n):
    """id раздела, метка над заголовком, заголовок без метки, подпись в содержании."""
    m = re.match(r"[Сс]цена (\d+)\. (.*)$", title)
    if m:
        rest = m.group(2)
        return f"scene-{m.group(1)}", f"Сцена {m.group(1)}", rest, f"{m.group(1)}. {rest.split('. ')[-1]}"
    if title.startswith("Пролог"):
        rest = title.split(". ", 1)[1] if ". " in title else title
        return "prologue", "Пролог", rest, "Пролог"
    if title.startswith("Анонс"):
        return "preview", "Анонс", title, "Анонс"
    if title.startswith("Паспорт"):
        return "passport", "", title, "Паспорт"
    if title.startswith("Примечания"):
        return "notes", "", title, "Библия и серия"
    return f"section-{n}", "", title, title.split(":")[0]


def parse(md):
    lines = md.splitlines()
    title = lines[0].lstrip("# ").strip()
    byline = lines[2].strip()
    sections, cur = [], None
    for ln in lines[3:]:
        if ln.startswith("## "):
            cur = {"title": ln[3:].strip(), "lines": []}
            sections.append(cur)
        elif cur is not None:
            cur["lines"].append(ln)
    for n, s in enumerate(sections):
        s["id"], s["label"], s["head"], s["toc"] = section_info(s["title"], n)
    return title, byline, sections


# ---------- запросы для генерации ----------
def parse_prompts(path):
    """{номер кадра: (имена прилагаемых файлов, пояснение, текст запроса)}"""
    if not path.exists():
        return {}
    prompts = {}
    for chunk in re.split(r"^## ", path.read_text(encoding="utf-8"), flags=re.M)[1:]:
        no = int(chunk.split(".", 1)[0])
        attach = re.search(r"^\*\*Приложить:\*\* (.*)$", chunk, re.M)
        files = re.findall(r"`([^`]+\.png)`", attach.group(1)) if attach else []
        note = re.sub(r"`[^`]+`(, )?", "", attach.group(1)).lstrip(". ") if attach else ""
        text = re.search(r"```text\n(.*?)\n```", chunk, re.S).group(1)
        prompts[no] = (files, note, text)
    return prompts


def render_prompt(p):
    files, note, text = p
    refs = "".join(
        f'<a href="{url(FRAMES_DIR / name)}" title="{html.escape(name)}">'
        f'<img src="{url(FRAMES_DIR / "thumbs" / (Path(name).stem + ".jpg"))}" alt="{html.escape(name)}" loading="lazy"></a>'
        for name in files)
    return ('  <details class="prompt"><summary>Запрос для GPT Image</summary>\n'
            f'    <div class="prompt-refs"><span>Приложить:</span>{refs}</div>\n'
            f'    <p class="prompt-note">{html.escape(note)}</p>\n'
            f'    <button class="copy" type="button">Копировать запрос</button>\n'
            f'    <pre>{html.escape(text)}</pre>\n  </details>\n')


PROMPTS = {}


# ---------- кадры ----------
def render_frame(n, f):
    png, thumb = frame_paths(f)
    title = html.escape(f["title"])
    bible = (f' <a class="bible-ref" href="{BIBLE}#frame-{f["bible"]}" title="Карточка в библии сериала">библия № {f["bible"]}</a>'
             if f.get("bible") else ' <span class="new-ref">новый кадр</span>')
    caption = (f'  <figcaption><span class="frame-no">{n:02d}</span> <span class="tag">{html.escape(f["tag"])}</span>{bible}'
               f'<strong class="frame-title">{title}</strong>'
               f'<span class="frame-text">{html.escape(f["text"])}</span></figcaption>\n')
    if png.exists():
        return (f'<figure class="frame" id="frame-{n}">\n'
                f'  <a class="frame-link" href="{url(png)}">'
                f'<img src="{url(thumb)}" width="960" height="540" loading="lazy" alt="{title}"></a>\n'
                f'{caption}</figure>')
    return (f'<figure class="frame frame-missing" id="frame-{n}">\n'
            f'  <div class="slate" role="img" aria-label="Кадра пока нет: {title}">'
            f'<span class="slate-word">Нет изображения</span>'
            f'<span class="slate-file">{html.escape(url(png))}</span></div>\n'
            f'{caption}{render_prompt(PROMPTS[n]) if n in PROMPTS else ""}</figure>')


# ---------- сборка ----------
def build(num):
    nn = f"{num:02d}"
    source = HERE / "source" / f"episode-{nn}.md"
    frames = json.loads((HERE / f"episode-{nn}-frames.json").read_text(encoding="utf-8"))
    out = ROOT / f"kholodnyi-mir-episode-{nn}.html"
    make_thumbs(frames)
    PROMPTS.clear()
    PROMPTS.update(parse_prompts(HERE / f"episode-{nn}-prompts.md"))
    title, byline, sections = parse(source.read_text(encoding="utf-8"))

    numbered = list(enumerate(frames, 1))
    placed = set()
    toc, body = [], []
    for s in sections:
        toc.append(f'<li><a href="#{s["id"]}">{html.escape(s["toc"])}</a></li>')
        cls = ' class="scene"' if s["label"] else ""
        label = f'<span class="scene-label">{html.escape(s["label"])}</span>' if s["label"] else ""
        here = [(n, f) for n, f in numbered if any(f["after"] in ln for ln in s["lines"])]
        placed |= {n for n, _ in here}
        body.append(f'<section id="{s["id"]}"{cls}>\n<h2>{label}{inline(s["head"])}</h2>\n'
                    f'{render_blocks(s["lines"], here)}\n</section>')
    missing = [f["file"] for n, f in numbered if n not in placed]
    if missing:
        raise SystemExit(f"не нашлось места в тексте для кадров: {missing}")

    ready = sum(frame_paths(f)[0].exists() for f in frames)
    stats = f"Кадров {len(frames)}: готово {ready}, ждут {len(frames) - ready}"
    ep_title = title.split(" — ", 1)[1] if " — " in title else title
    ep_title = ep_title[:1].upper() + ep_title[1:]
    page = (TEMPLATE.replace("{{TITLE}}", html.escape(title))
            .replace("{{EP_TITLE}}", inline(ep_title))
            .replace("{{BYLINE}}", html.escape(byline))
            .replace("{{STATS}}", stats)
            .replace("{{BIBLE}}", BIBLE)
            .replace("{{TOC}}", "\n      ".join(toc))
            .replace("{{BODY}}", "\n\n".join(body)))
    out.write_text(page, encoding="utf-8")
    print(f"{out.name}: {len(sections)} разделов; {stats.lower()}")


TEMPLATE = r"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{TITLE}}</title>
<style>
  :root {
    --bg: #e7e4dd;
    --paper: #f9f7f2;
    --ink: #1b1e21;
    --muted: #5f656b;
    --rule: #d2cdc3;
    --accent: #a3271d;
    --accent-soft: #f2dcd7;
    --steel: #2f5a74;
    --steel-soft: #dde7ed;
    --th-bg: #eeebe4;
    --panel: #1c2328;
    --panel-ink: #d6dde1;
    --panel-muted: #8b979e;
    --slate-a: #d9d5cc;
    --slate-b: #cfcac0;
    --mono: ui-monospace, "SF Mono", "PT Mono", Menlo, Consolas, monospace;
    --sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #121517;
      --paper: #1a1e21;
      --ink: #e3e5e3;
      --muted: #9aa2a7;
      --rule: #343a3e;
      --accent: #e3735f;
      --accent-soft: #3b2421;
      --steel: #82b3d1;
      --steel-soft: #1f2d36;
      --th-bg: #22272a;
      --panel: #0c0f11;
      --panel-ink: #d6dde1;
      --panel-muted: #7d8a91;
      --slate-a: #22272a;
      --slate-b: #1d2124;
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
  /* ---- верхняя панель ---- */
  nav.bar {
    position: sticky; top: 0; z-index: 10;
    background: var(--panel); color: var(--panel-ink);
    font-family: var(--sans); font-size: 14px; line-height: 1.45;
    box-shadow: 0 1px 0 rgba(0,0,0,.25);
  }
  .bar-inner { max-width: 920px; margin: 0 auto; padding: 10px 24px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 18px; }
  .on-air { font-family: var(--mono); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--panel-ink); white-space: nowrap; }
  .on-air::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #d8392b; box-shadow: 0 0 6px #d8392b; margin-right: 8px; vertical-align: 1px; }
  .bar a { color: var(--panel-ink); text-decoration: none; border-bottom: 1px solid transparent; }
  .bar a:hover, .bar a:focus-visible { color: #fff; border-bottom-color: #d8392b; outline: none; }
  .bar .bible-link { color: var(--panel-muted); white-space: nowrap; }
  .bar ol { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; }
  .bar li { margin: 0; white-space: nowrap; }
  /* ---- лист ---- */
  .layout { max-width: 920px; margin: 0 auto; padding: 28px 24px 80px; }
  main { background: var(--paper); border: 1px solid var(--rule); border-radius: 4px; padding: 48px 56px 56px; }
  header.title .series { font-family: var(--mono); font-size: 13px; letter-spacing: .18em; text-transform: uppercase; color: var(--accent); margin-bottom: 6px; }
  header.title h1 { font-size: 36px; line-height: 1.2; margin: 0 0 10px; font-weight: 600; }
  header.title .byline {
    font-family: var(--sans); font-size: 14px; color: var(--muted);
    display: flex; flex-wrap: wrap; gap: 4px 18px; justify-content: space-between;
    margin-bottom: 32px; padding-bottom: 22px;
    border-bottom: 3px double var(--steel);
  }
  .stats { font-family: var(--mono); font-size: 12px; }
  h2 { font-size: 25px; line-height: 1.25; margin: 54px 0 14px; font-weight: 600; scroll-margin-top: 70px; }
  .scene-label { display: block; font-family: var(--mono); font-size: 12px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--accent); margin-bottom: 4px; }
  section.scene h2 { border-top: 1px solid var(--rule); padding-top: 18px; }
  p { margin: 0 0 14px; }
  ul { margin: 0 0 16px; padding-left: 26px; }
  li { margin: 6px 0; }
  li::marker { color: var(--accent); }
  strong { font-weight: 600; }
  a { color: var(--steel); }
  /* ---- сценарная запись ---- */
  p.action { font-style: italic; color: var(--muted); border-left: 2px solid var(--steel); padding-left: 14px; margin: 18px 0; }
  p.action em { font-style: normal; }
  .loc { font-family: var(--mono); font-style: normal; font-size: 12px; font-weight: 600; letter-spacing: .12em; color: var(--accent); }
  p.line { margin: 0 0 12px 24px; text-indent: -24px; }
  .who { font-family: var(--mono); font-size: 13px; font-weight: 700; letter-spacing: .05em; color: var(--steel); }
  em.paren { color: var(--muted); }
  /* ---- таблица ---- */
  .table-wrap { overflow-x: auto; margin: 8px 0 20px; }
  table { border-collapse: collapse; width: 100%; font-size: 15px; line-height: 1.45; }
  th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--rule); }
  th { font-family: var(--sans); font-size: 13px; font-weight: 600; background: var(--th-bg); border-bottom: 2px solid var(--rule); }
  td:nth-child(2) { white-space: nowrap; font-family: var(--mono); font-size: 13px; color: var(--steel); }
  /* ---- кадры ---- */
  .tag { display: inline-block; font-family: var(--mono); font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--accent); background: var(--accent-soft); padding: 2px 7px; border-radius: 2px; vertical-align: 2px; white-space: nowrap; }
  .bible-ref, .new-ref { font-family: var(--sans); font-size: 12px; margin-left: 6px; white-space: nowrap; }
  .bible-ref { color: var(--steel); text-decoration: none; border-bottom: 1px solid var(--steel-soft); }
  .bible-ref:hover { border-bottom-color: var(--steel); }
  .new-ref { color: var(--muted); }
  .frame { margin: 26px 0 30px; scroll-margin-top: 70px; }
  .frame-link, .slate { display: block; border-radius: 3px; overflow: hidden; border: 1px solid var(--rule); aspect-ratio: 16 / 9; }
  .frame-link { background: var(--th-bg); }
  .frame-link img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .35s ease; }
  .frame-link:hover img, .frame-link:focus-visible img { transform: scale(1.03); }
  .frame-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .frame:target .frame-link, .frame:target .slate { outline: 2px solid var(--accent); outline-offset: 2px; }
  .slate {
    position: relative;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    border-style: dashed; border-width: 2px;
    background: repeating-linear-gradient(135deg, var(--slate-a) 0 14px, var(--slate-b) 14px 28px);
    color: var(--muted);
  }
  .slate::before, .slate::after { content: ""; position: absolute; background: var(--rule); }
  .slate::before { left: 50%; top: 18%; bottom: 18%; width: 1px; }
  .slate::after { top: 50%; left: 30%; right: 30%; height: 1px; }
  .slate-word, .slate-file { position: relative; z-index: 1; background: var(--paper); padding: 3px 10px; border-radius: 2px; font-family: var(--mono); }
  .slate-word { font-size: 14px; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; color: var(--accent); }
  .slate-file { font-size: 11px; }
  details.prompt { margin-top: 10px; font-family: var(--sans); font-size: 13px; color: var(--muted); }
  details.prompt summary { cursor: pointer; color: var(--steel); width: max-content; }
  details.prompt summary::marker { color: var(--accent); }
  .prompt-refs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 0 4px; }
  .prompt-refs img { display: block; width: 112px; aspect-ratio: 16 / 9; object-fit: cover; border: 1px solid var(--rule); border-radius: 2px; }
  .prompt-note { margin: 4px 0 8px; }
  details.prompt pre { white-space: pre-wrap; margin: 8px 0 0; padding: 12px 14px; background: var(--th-bg); border: 1px solid var(--rule); border-radius: 3px; font-family: var(--mono); font-size: 12px; line-height: 1.55; color: var(--ink); max-height: 360px; overflow: auto; }
  button.copy { font: inherit; font-size: 12px; color: var(--paper); background: var(--steel); border: 0; border-radius: 2px; padding: 4px 10px; cursor: pointer; }
  button.copy:hover, button.copy:focus-visible { background: var(--accent); outline: none; }
  .frame figcaption { font-size: 14px; line-height: 1.5; margin-top: 10px; color: var(--muted); }
  .frame figcaption .frame-title { color: var(--ink); }
  .frame-no { font-family: var(--mono); font-size: 12px; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; margin-right: 2px; }
  .frame-title { display: block; font-size: 16px; margin: 4px 0 3px; }
  .frame-text { display: block; }
  /* ---- просмотр ---- */
  .lightbox { position: fixed; inset: 0; z-index: 100; display: none; background: rgba(10, 12, 14, .95); color: #e3e5e3; }
  .lightbox.open { display: grid; grid-template-rows: minmax(0, 1fr) auto; }
  .lb-stage { display: flex; align-items: center; justify-content: center; min-height: 0; padding: 48px 72px 12px; }
  .lb-stage img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 2px; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
  .lb-caption { max-width: 900px; max-height: 44vh; overflow: auto; margin: 0 auto; padding: 4px 24px 24px; font-size: 15px; line-height: 1.5; }
  .lb-caption .lb-head { font-family: var(--mono); font-size: 12px; letter-spacing: .04em; color: #9aa2a7; margin-bottom: 4px; }
  .lb-caption strong { font-size: 17px; color: #fff; }
  .lb-btn { position: absolute; background: rgba(255,255,255,.08); color: #fff; border: 0; border-radius: 50%; width: 44px; height: 44px; font-size: 22px; line-height: 44px; cursor: pointer; font-family: var(--sans); }
  .lb-btn:hover, .lb-btn:focus-visible { background: rgba(255,255,255,.2); outline: none; }
  .lb-close { top: 12px; right: 14px; }
  .lb-prev { left: 14px; top: 42%; }
  .lb-next { right: 14px; top: 42%; }
  body.lb-lock { overflow: hidden; }
  @media (max-width: 900px) {
    nav.bar { position: static; }
    .bar-inner { padding: 10px 16px; }
    .layout { padding: 16px 12px 60px; }
    main { padding: 28px 20px 36px; }
    header.title h1 { font-size: 28px; }
    h2 { font-size: 22px; }
    .lb-stage { padding: 56px 8px 8px; }
    .lb-prev, .lb-next { top: 12px; }
    .lb-next { left: 66px; right: auto; }
  }
  @media print {
    body { background: #fff; color: #000; font-size: 11pt; }
    nav.bar { display: none; }
    .layout { padding: 0; }
    main { border: none; padding: 0; }
    h2 { break-after: avoid; }
    tr, .frame, p.line { break-inside: avoid; }
    .frame-link img { transform: none !important; }
    .lightbox, details.prompt { display: none !important; }
  }
</style>
</head>
<body>
<nav class="bar" aria-label="Содержание">
  <div class="bar-inner">
    <span class="on-air">Холодный мир</span>
    <a class="bible-link" href="{{BIBLE}}">← библия сериала</a>
    <ol>
      {{TOC}}
    </ol>
  </div>
</nav>
<div class="layout">
<main>
<header class="title">
  <div class="series">«Холодный мир»</div>
  <h1>{{EP_TITLE}}</h1>
  <div class="byline"><span>{{BYLINE}}</span><span class="stats">{{STATS}}</span></div>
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
document.querySelectorAll('button.copy').forEach(function (b) {
  b.addEventListener('click', function () {
    var text = b.parentNode.querySelector('pre').textContent, label = b.textContent;
    function done() { b.textContent = 'Скопировано'; setTimeout(function () { b.textContent = label; }, 1500); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done);
    else { var r = document.createRange(); r.selectNodeContents(b.parentNode.querySelector('pre')); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand('copy'); sel.removeAllRanges(); done(); }
  });
});
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.frame-link'));
  var total = document.querySelectorAll('.frame').length;
  var lb = document.getElementById('lightbox'), img = document.getElementById('lb-img');
  var head = document.getElementById('lb-head'), title = document.getElementById('lb-title'), text = document.getElementById('lb-text');
  var cur = 0, lastFocus = null;
  if (!links.length) return;
  function show(i) {
    cur = (i + links.length) % links.length;
    var a = links[cur], fig = a.closest('figure');
    var ref = fig.querySelector('.bible-ref');
    img.src = a.getAttribute('href');
    img.alt = fig.querySelector('.frame-title').textContent;
    head.textContent = 'Кадр № ' + fig.querySelector('.frame-no').textContent + ' из ' + total + ' · ' +
      fig.querySelector('.tag').textContent + (ref ? ' · ' + ref.textContent : '');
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
    build(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
