"""Generate the static homepage and translations with Python 3.9+."""
import json
from html import escape as esc
from pathlib import Path

ROOT = Path(__file__).resolve().parent
papers = json.loads((ROOT / "papers.json").read_text(encoding="utf-8"))
icons = {
    "mail": '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
    "globe": '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>',
    "github": '<path fill="currentColor" stroke="none" d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.14c-3.21.7-3.89-1.36-3.89-1.36-.53-1.33-1.29-1.69-1.29-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.04 1.77 2.71 1.26 3.38.97.1-.75.41-1.26.74-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.12-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.64 1.59.24 2.76.12 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.27 5.68.42.36.79 1.06.79 2.14v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"/>',
    "orcid": '<circle cx="12" cy="12" r="11" fill="currentColor" stroke="none"/><path stroke="white" d="M7.5 10v7m0-10v.1M11 7.5V17h2.5c6.4 0 6.4-9.5 0-9.5Z"/>',
    "file": '<path d="M14 2H5v20h14V7l-5-5v6h5M9 12h6m-6 4h6"/>',
    "quote": '<path d="M4 14h5V6H2v8q0 4 5 5M16 14h5V6h-7v8q0 4 5 5"/>',
    "copy": '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
    "close": '<path d="m6 6 12 12M18 6 6 18"/>',
    "up": '<path d="M12 21V3m-7 7 7-7 7 7"/>',
    "zoom": '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6m-14-11h6m-3-3v6"/>',
    "link": '<path d="M14 3h7v7M21 3 10 14M10 5H4v15h15v-6"/>',
}


def icon(name):
    return f'<svg aria-hidden="true" viewBox="0 0 24 24">{icons[name]}</svg>'


def link(url, label, symbol):
    return f'<a href="{esc(url)}" target="_blank" rel="noopener">{icon(symbol)}{label}</a>'


def citation(p, url):
    kind = {"conference": "inproceedings", "journal": "article", "preprint": "misc"}[p["kind"]]
    key = "zhao" if p["id"] != "sensors" else "li"
    fields = dict(title="{" + p["title"] + "}", author=p["authors"].replace(", ", " and "))
    if kind == "misc":
        fields.update(eprint=p["arxiv"], archivePrefix="arXiv", url=url)
    elif kind == "article":
        fields["journal"] = p["source"]
    else:
        fields["booktitle"] = p["source"] + " (" + p["venue"] + ")"
    fields.update({k: p[k] for k in ("year", "volume", "number", "pages", "doi") if k in p})
    if p.get("accepted"):
        fields.update(note="Accepted", url=url)
    rows = ",\n".join(f"  {k} = {{{v}}}" for k, v in fields.items())
    return f'@{kind}{{{key}{p["year"]}{p["id"]},\n{rows}\n}}'


def paper(p, lang, base):
    zh = lang == "zh"
    title, pid = esc(p["title"]), p["id"]
    names = []
    for n, name in enumerate(p["authors"].split(", ")):
        text = f'<strong>{esc(name)}</strong>' if name == "Zhiguo Zhao" else esc(name)
        names.append('<span>' + text + '</span>' + ("<sup>†</sup>" if n < p.get("equal", 0) else ""))
    authors = ", ".join(names)
    if p.get("equal"):
        authors += ' <small>† ' + ("共同一作" if zh else "Equal contribution") + "</small>"
    if "arxiv" in p:
        url = "https://arxiv.org/abs/" + p["arxiv"]
        source = "arXiv:" + p["arxiv"]
        actions = link("https://arxiv.org/pdf/" + p["arxiv"], "PDF", "file") + link(url, "arXiv", "link")
    else:
        url = p.get("url") or "https://doi.org/" + p["doi"]
        source = p["source"]
        if p["kind"] == "journal":
            source = ("Vol. " if p["venue"] == source else source + " · ") + p["volume"] + "(" + p["number"] + ")"
        if p.get("accepted"):
            source += " · " + ("已录用" if zh else "Accepted")
            actions = link(url, "公开稿" if zh else "Public PDF", "file")
        else:
            actions = link(url, "论文" if zh else "Paper", "file")
    if p.get("code"):
        actions += link(p["code"], "代码" if zh else "Code", "github")
    zoom = "放大查看" if zh else "Enlarge"
    return f"""
    <article class="{p['kind']}" id="{pid}">
      <button class="figure" aria-label="{zoom} · {title}" aria-haspopup="dialog">
        <img src="{base}assets/{pid}.webp" alt="{title}" loading="{'eager' if pid in ('trace','gap2co') else 'lazy'}">
        {icon('zoom')}
      </button>
      <div class="details">
        <div class="venue"><b>{esc(p['venue'])} {p['year']}</b><span>{esc(source)}</span></div>
        <h3><a href="{esc(url)}" target="_blank" rel="noopener">{title}</a></h3>
        <p class="authors">{authors}</p>
        <p class="summary">{esc(p[lang])}</p>
        <div class="actions">{actions}<button class="cite" aria-haspopup="dialog">{icon('quote')}BibTeX</button></div>
        <template>{esc(citation(p, url))}</template>
      </div>
    </article>"""


def build(folder, lang):
    zh = lang == "zh"
    base = "../" if folder else ""
    about, pubs, switch, role, bio, close, copy, copied, top = (
        ("个人简介", "发表论文", "English", "同济大学交通学院 · 博士研究生",
         "我的研究方向是车路协同感知与自动驾驶规划。我关注如何融合车端与路侧的观测，让车辆在信息不完整时也能评估风险、选择轨迹。",
         "关闭", "复制引用", "已复制", "回到顶部") if zh else
        ("About", "Publications", "中文", "PhD Student · College of Transportation, Tongji University",
         "I study cooperative perception and planning for autonomous driving. My research explores how vehicles combine onboard and roadside observations, assess risk and plan trajectories with incomplete information.",
         "Close", "Copy BibTeX", "Copied", "Back to top"))
    groups = ["all", "conference", "journal", "preprint"]
    labels = ["全部", "会议", "期刊", "预印本"] if zh else ["All", "Conferences", "Journals", "Preprints"]
    filters = ""
    for key, label in zip(groups, labels):
        count = sum(key == "all" or p["kind"] == key for p in papers)
        filters += f'<button data-kind="{key}" aria-pressed="{str(key == "all").lower()}">{label} <span>{count}</span></button>'
    name = "赵治国 <span>Zhiguo Zhao</span>" if zh else "Zhiguo Zhao <span>赵治国</span>"
    other = base + ("en/" if zh else "") + "index.html"
    html = f"""<!doctype html>
<html lang="{'zh-CN' if zh else 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{'赵治国 · Zhiguo Zhao | 同济大学' if zh else 'Zhiguo Zhao | Tongji University'}</title>
  <meta name="description" content="{bio}">
  <link rel="icon" href="{base}assets/mark.svg">
  <link rel="stylesheet" href="{base}style.css">
  <script defer src="{base}app.js"></script>
</head>
<body id="about">
<header>
  <nav class="wrap">
    <a class="brand" href="#about"><img alt="" src="{base}assets/mark.svg">Zhiguo Zhao</a>
    <a class="section" href="#about" aria-current="location">{about}</a>
    <a class="section" href="#publications">{pubs}</a>
    <a class="lang" href="{other}" lang="{'en' if zh else 'zh-CN'}">{icon('globe')}{switch}</a>
  </nav>
</header>
<main>
  <section class="hero" aria-labelledby="name">
    <div class="wrap">
      <img class="portrait" src="{base}assets/zhiguo-zhao.webp" alt="赵治国">
      <div class="identity"><h1 id="name">{name}</h1><p>{role}</p></div>
      <p class="bio">{bio}</p>
      <div class="contact">
        <a href="mailto:2410805@tongji.edu.cn">{icon('mail')}2410805@tongji.edu.cn</a>
        {link('https://github.com/ZhiguoZhao', 'GitHub', 'github')}
        {link('https://orcid.org/0009-0006-9823-0833', 'ORCID', 'orcid')}
      </div>
    </div>
  </section>
  <section id="publications" class="wrap">
    <div class="toolbar"><h2>{pubs}</h2>
      <div class="filters" role="group" aria-label="{'论文类别' if zh else 'Publication type'}">{filters}</div>
    </div>
{''.join(paper(p, lang, base) for p in papers)}
  </section>
</main>
<footer class="wrap">© 2026 Zhiguo Zhao<a href="#about">{top}{icon('up')}</a></footer>
<dialog id="viewer" aria-labelledby="caption">
  <button class="close" aria-label="{close}">{icon('close')}</button>
  <h2 id="caption"></h2>
  <img alt="" id="large">
  <pre tabindex="0"></pre>
  <button class="copy" data-label="{copy}" data-done="{copied}">{icon('copy')}<span aria-live="polite">{copy}</span></button>
</dialog>
</body>
</html>
"""
    out = ROOT / folder
    out.mkdir(exist_ok=True)
    (out / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    for folder, lang in [("", "zh"), ("cn", "zh"), ("en", "en")]:
        build(folder, lang)
