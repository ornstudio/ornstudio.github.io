"""첫 화면(2026-12-23 개편)의 HTML 조각: 큰 이름, 소식 띠, 게임 띠, 작은 프로젝트, 만든 사람.

모두 데이터(data/games.json, 공개 기록, content/pages/about.md)에서 그린다. 값은 html.escape를 거치고,
근거가 없는 조각은 빈 문자열을 돌려줘 칸이 통째로 사라지게 한다.
"""

from __future__ import annotations

import re
from html import escape

from tools.sitegen.content import LogEntry, bullet_items, extract_section
from tools.sitegen.studio import main_games, split_name

# about.md "## 소식" 한 줄: "2026.12 — 글"
_NEWS_LINE = re.compile(r"^(\d{4}\.\d{2}(?:\.\d{2})?)\s*[—–-]\s*(.+)$")
# 실험실 게임을 알리는 줄: "실험실 (첫 )게임 [이름](주소) 공개. 설명"
_LAB_LINE = re.compile(r"^실험실(?: 첫)? 게임 \[([^\]]+)\]\((https?://[^)\s]+)\) 공개\.\s*(.*)$")
_SENTENCE_END = re.compile(r"(?<=[.!?])\s+")
_MD_LINK = re.compile(r"\[([^\]]*)\]\([^)]*\)")


def _plain(md: str) -> str:
    """마크다운 한 줄을 평문으로(링크는 글자만)."""
    return re.sub(r"\s+", " ", re.sub(r"[*_`]", "", _MD_LINK.sub(r"\1", md))).strip()


def _sentences(text: str, n: int) -> str:
    return " ".join(_SENTENCE_END.split(text.strip())[:n])


def mast_title(title: str) -> str:
    """큰 이름. 'ORN Studio' → ORN <b>Studio</b>(둘째 낱말부터 황색)."""
    head, _, rest = title.partition(" ")
    return f"{escape(head)} <b>{escape(rest)}</b>" if rest else escape(head)


def about_news(about_md: str) -> list[tuple[str, str]]:
    """about.md '## 소식'의 줄들: (날짜, 마크다운 글). 꼴이 다른 줄은 건너뛴다."""
    out = []
    for item in bullet_items(extract_section(about_md, "소식")):
        m = _NEWS_LINE.match(item)
        if m:
            out.append((m.group(1), m.group(2).strip()))
    return out


def lab_games(about_md: str) -> list[dict]:
    """실험실 게임 목록. about.md 소식 줄에서만 뽑으므로 소개 페이지와 어긋나지 않는다. 설명은 첫 문장."""
    out = []
    for day, text in about_news(about_md):
        m = _LAB_LINE.match(text)
        if m:
            out.append({"name": m.group(1), "url": m.group(2), "date": day, "text": _sentences(_plain(m.group(3)), 1)})
    return out


def news_rows(base: str, games: list[dict], logs: list[LogEntry], about_md: str) -> list[dict]:
    """소식 띠에 놓을 줄: 주력 게임마다 가장 최근 것 1줄(공개 기록 제목, 없으면 games.json news 첫 칸) + about.md 소식 첫 줄."""
    rows = []
    for g in main_games(games):
        latest = next((log for log in logs if log.game == g["slug"]), None)   # logs는 최근 것부터
        news = g.get("news") or []
        if latest:
            rows.append({"key": g["slug"], "date": latest.date[5:].replace("-", "."), "label": g["name"], "text": latest.title,
                         "href": f"{base}/{latest.path}"})
        elif news and not g.get("url"):
            rows.append({"key": g["slug"], "date": news[0]["date"][5:].replace("-", "."), "label": g["name"], "text": news[0]["text"],
                         "href": f"{base}/games/{g['slug']}/"})
    first = about_news(about_md)[:1]
    for day, text in first:
        lab = _LAB_LINE.match(text)
        if lab:
            label, line = "실험실", f"{lab.group(1)} 공개. {_sentences(_plain(lab.group(3)), 1)}".strip()
        else:
            label, line = "", _sentences(_plain(text), 2)
        rows.append({"key": "about", "date": day, "label": label, "text": line, "href": f"{base}/about/"})
    return rows


def news_strip(rows: list[dict]) -> str:
    """소식 띠. 줄이 없으면 ''."""
    if not rows:
        return ""
    links = ""
    for r in rows:
        label = f'<i>{escape(r["label"])}</i>' if r["label"] else ""
        links += (f'<a href="{escape(r["href"])}" data-goatcounter-click="news-{escape(r["key"])}"><span class="d sf">{escape(r["date"])}</span>'
                  f'<span class="t">{label}{escape(r["text"])}</span></a>')
    return f'<section class="news" aria-label="최근 소식"><div class="wrap">{links}</div></section>'


def band(base: str, g: dict, *, flip: bool = False, first: bool = False, has_together: bool = False, has_logs: bool = False) -> str:
    """게임 띠 한 폭(화면 전체 너비): 그림, 도장, 세로 제목, 한 줄 소개, 단추 둘, 게임 화면 미리보기.

    그림은 가로 그림(hero_media)과 세로 그림(hero_media_mobile)이 둘 다 있으면 화면 폭에 따라 고르고, 없으면 카드 그림이다.
    미리보기는 card_video(처음에는 포스터만 받고 site.js가 화면에 들어올 때 재생)이고, 설명은 play_label이다.
    """
    slug = escape(g["slug"])
    head, tail = split_name(g["name"])
    small = f"<small>{escape(tail)}</small>" if tail else ""
    load = "" if first else ' loading="lazy"'
    wide, tall, card = g.get("hero_media", ""), g.get("hero_media_mobile", ""), g.get("card_image", "")
    note = ""
    if wide and tall:
        art = (f'<picture><source media="(max-width: 900px)" srcset="{base}/{escape(tall)}">'
               f'<img class="band-art" src="{base}/{escape(wide)}" alt=""{load}></picture>')
        if g.get("hero_label"):
            note = f'<span class="art-note">{escape(g["hero_label"])}</span>'   # 게임 화면이 아니라 그림(키아트)이라는 표시
    elif card:
        art = f'<img class="band-art" src="{base}/{escape(card)}" alt=""{load}>'
    else:
        art = ""
    seal = f'<span class="seal st">{escape(g.get("status", "개발 중"))}</span>'
    vt = f'<p class="vt" aria-hidden="true">{escape(head)}{small}</p>'
    art_wrap = f'<div class="band-art-wrap{"" if art else " bare"}">{art}{seal}{vt}{note}</div>'

    external = g.get("url", "")
    if external:
        cta = (f'<a class="btn" href="{escape(external)}" data-goatcounter-click="card-{slug}" rel="noopener">'
               f'{escape(external.split("//", 1)[-1].rstrip("/"))} ↗</a>')
    else:
        cta = f'<a class="btn" href="{base}/games/{slug}/" data-goatcounter-click="card-{slug}">이 게임 보기</a>'
        # 두 번째 단추: 같이하기 페이지가 있으면 명단, 없으면 그 게임의 기록(날마다 쓰는 기록이 없으면 게임 페이지의 최근 기록 칸).
        if has_together:
            cta += f'<a class="btn ghost" href="{base}/games/{slug}/together/" data-goatcounter-click="band-tester-{slug}">같이 사냥할 명단 올리기</a>'
        elif has_logs:
            cta += f'<a class="btn ghost" href="{base}/log/{slug}/" data-goatcounter-click="band-log-{slug}">개발 기록</a>'
        elif g.get("news"):
            cta += f'<a class="btn ghost" href="{base}/games/{slug}/#news" data-goatcounter-click="band-log-{slug}">개발 기록</a>'
    if g.get("logo_image"):
        title = f'<img src="{base}/{escape(g["logo_image"])}" alt="{escape(g["name"])}">'
    else:
        title = f"{escape(head)}{small}"
    platform = f'<span class="plat">{escape(g["platform"])}</span>' if g.get("platform") else ""
    stage = f'<p class="stage">{escape(g["stage"])}</p>' if g.get("stage") else ""
    body = (f'<div class="band-body">{platform}<h3 class="has-vt">{title}</h3><p class="one">{escape(g.get("summary", ""))}</p>{stage}'
            f'<div class="cta-row">{cta}</div></div>')

    clip = ""
    if g.get("card_video"):
        still = g.get("clip_poster") or card   # clip_poster는 build.py가 채운다(영상의 한 장면이 있으면 그것)
        poster = f' poster="{base}/{escape(still)}"' if still else ""
        caption = f'<figcaption>{escape(g["play_label"])}</figcaption>' if g.get("play_label") else ""
        clip = (f'<figure class="band-clip"><video class="card-video" data-src="{base}/{escape(g["card_video"])}"{poster} muted loop playsinline '
                f'preload="none" aria-hidden="true" tabindex="-1"></video>{caption}</figure>')
    return f'<article class="band{" flip" if flip else ""}" id="b-{slug}">{art_wrap}<div class="band-in">{body}{clip}</div></article>'


def bands(base: str, games: list[dict], together: set[str], logged: set[str]) -> str:
    """주력 게임마다 띠 하나, games.json 순서. 띠마다 오방색 띠로 닫고, 짝수 번째는 좌우를 뒤집는다."""
    out = ""
    for i, g in enumerate(main_games(games)):
        out += band(base, g, flip=bool(i % 2), first=(i == 0), has_together=g["slug"] in together, has_logs=g["slug"] in logged)
        out += '<div class="obang" aria-hidden="true"></div>'
    return out


def snack_section(base: str, snacks: list[dict]) -> str:
    """스낵 게임: 설치 없이 바로 켜서 한 판 하는 게임을 같은 크기 카드로. data/snack.json 순서(새 것을 맨 위에 더한다). 없으면 ''."""
    cards = ""
    for s in snacks:
        inside = s["url"].startswith("/")
        href, rel = (f'{base}{escape(s["url"])}', "") if inside else (escape(s["url"]), ' rel="noopener"')
        cards += (f'<li><a class="snack" href="{href}"{rel} data-goatcounter-click="snack-{escape(s["slug"])}">'
                  f'<img src="{base}/{escape(s["image"])}" alt="" loading="lazy" width="800" height="500">'
                  f'<span class="t sf">{escape(s["name"])}</span><span class="s">{escape(s["text"])}</span></a></li>')
    if not cards:
        return ""
    return (f'<div class="wrap home-sec" id="snack"><div class="sec-head"><h2>스낵 게임</h2></div>'
            f'<p class="snack-lead">설치 없이 눌러서 바로 한 판 하는 게임들입니다.</p><ul class="snack-grid">{cards}</ul></div>')


def small_projects(base: str, games: list[dict], labs: list[dict]) -> str:
    """작은 프로젝트: minor 게임은 그림 카드, 실험실 게임은 글 줄 목록. 둘 다 없으면 ''."""
    cards = ""
    for g in games:
        if not g.get("minor"):
            continue
        slug = escape(g["slug"])
        status = g.get("status", "개발 중")
        if g.get("store_url"):
            href, rel, tag = escape(g["store_url"]), ' rel="noopener"', f'<span class="tag live">{escape(g.get("store_label", "스토어에서 보기"))} ↗</span>'
        elif g.get("url"):
            href, rel, tag = escape(g["url"]), ' rel="noopener"', f'<span class="tag">{escape(status)} ↗</span>'
        else:
            href, rel, tag = f"{base}/games/{slug}/", "", f'<span class="tag">{escape(status)}</span>'
        pic = f'<img src="{base}/{escape(g["card_image"])}" alt="" loading="lazy" width="800" height="500">' if g.get("card_image") else ""
        cards += (f'<li><a class="sp" href="{href}"{rel} data-goatcounter-click="card-{slug}">{pic}'
                  f'<span class="b"><span class="t sf">{escape(g["name"])}</span><span class="s">{escape(g.get("summary", ""))}</span>{tag}</span></a></li>')
    rows = ""
    for lab in labs:
        rows += (f'<li><a class="lab" href="{escape(lab["url"])}" rel="noopener" data-goatcounter-click="lab"><span class="t">{escape(lab["name"])} ↗</span>'
                 f'<span class="s">{escape(lab["text"])}</span><span class="tag">{escape(lab["date"])}</span></a></li>')
    if not cards and not rows:
        return ""
    grid = f'<ul class="small-grid">{cards}</ul>' if cards else ""
    lab_list = f'<div><p class="lab-head">실험실 · 브라우저 게임</p><div class="minor-games"><ul>{rows}</ul></div></div>' if rows else ""
    return (f'<div class="wrap home-sec" id="small"><div class="sec-head"><h2>작은 프로젝트</h2></div>'
            f'<div class="small-cols">{grid}{lab_list}</div></div>')


def about_intro(about_md: str) -> tuple[str, str]:
    """만든 사람 칸의 글: (소개 페이지 첫 문단, 그 뒤 문단들에서 링크가 없는 문장). 첫 절 제목(##) 앞까지만 본다."""
    paragraphs = []
    for line in about_md.split("\n"):
        line = line.strip()
        if line.startswith("## "):
            break
        if line and not line.startswith(("#", "-", "|", "{{", "<")):
            paragraphs.append(line)
    if not paragraphs:
        return "", ""
    rest = [s for p in paragraphs[1:] for s in _SENTENCE_END.split(p) if "](" not in s]
    return _plain(paragraphs[0]), _plain(" ".join(rest))


def maker(base: str, about_md: str, about_title: str, follow: str) -> str:
    """만든 사람: 모루 표시와 소개 글, 그 아래 '다음 소식 받기'와 응원 한 줄. 소개 글도 follow도 없으면 ''."""
    lead, more = about_intro(about_md)
    inner = ""
    if lead:
        muted = f'<p class="muted">{escape(more)}</p>' if more else ""
        inner = (f'<div class="sec-head"><h2>만든 사람</h2><a href="{base}/about/">{escape(about_title)} →</a></div>'
                 f'<div class="maker-in"><div class="maker-mark"><img src="{base}/static/brand/favicon.svg" alt="" width="108" height="108" loading="lazy"></div>'
                 f'<div><p>{escape(lead)}</p>{muted}</div></div>')
    if not inner and not follow:
        return ""
    return f'<div class="maker"><div class="wrap home-sec">{inner}{follow}</div></div>'
