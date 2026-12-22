"""첫 화면 개편(2026-12-23): 큰 이름 → 소식 띠 → 게임 띠 → 작은 프로젝트 → 만든 사람. 모두 데이터에서 그린다."""
import json
import shutil
import unittest

from tests.test_renewal import B, SiteTest
from tools.sitegen import home

ABOUT = """---
title: 스튜디오 소개
order: 1
---
혼자 만드는 스튜디오입니다.

첫 게임은 2026년에 시작했습니다. 자세한 것은 [게임 페이지](/games/)에 있습니다.

## 소식

- 2026.12 — 실험실 게임 [귤 트럭](https://play.example.com/a) 공개. 귤을 싣고 내려가는 브라우저 게임입니다. [지금 해 보기](https://play.example.com/a)
- 2026.12 — 실험실 첫 게임 [몽몽](https://play.example.com/b) 공개. 꿈을 먹는 게임입니다.
- 2026.11 — 시험 프로그램에 선정됐습니다.

## 도구

{{ai_table}}
"""


def studio(root):
    """실제 사이트와 같은 꼴: 주력 게임 둘(하나는 기록, 하나는 news), 작은 게임 둘, 숨긴 게임 하나, 소개 페이지 소식."""
    (root / "content/pages/about.md").write_text(ABOUT, encoding="utf-8")
    shutil.rmtree(root / "content/log/curvy")
    path = root / "data/games.json"
    games = {g["slug"]: g for g in json.loads(path.read_text(encoding="utf-8"))}
    games["curvy"].update({"minor": True, "store_url": "https://example.itch.io/x", "store_label": "itch에서 보기"})
    games["gohyang"]["minor"] = True
    second = {"slug": "bottari", "name": "보따리(가제)", "status": "개발 중", "summary": "둘째 게임",
              "news": [{"date": "2026-12-20", "text": "새 화면"}, {"date": "2026-12-10", "text": "옛 화면"}]}
    hidden = {"slug": "secret-game", "name": "비밀게임", "hidden": True, "summary": "아직 숨김", "news": [{"date": "2026-12-21", "text": "숨긴 소식"}]}
    path.write_text(json.dumps([games["tamna"], second, hidden, games["curvy"], games["gohyang"]], ensure_ascii=False), encoding="utf-8")


class HomeTest(SiteTest):
    def setUp(self):
        self.out = self.build(studio)
        self.home = self.read(self.out, "index.html")

    def test_sections_come_in_the_approved_order(self):
        marks = ['<section class="mast">', '<section class="news"', '<section class="games" id="games">', 'id="small"', '<div class="maker">', "<footer"]
        places = [self.home.index(m) for m in marks]
        self.assertEqual(places, sorted(places))
        for gone in ("scroll-snap", 'class="summary-en"', 'class="latest"', 'class="live"', "최근 기록", 'class="dots"'):
            self.assertNotIn(gone, self.home)

    def test_news_strip_has_three_lines_from_data(self):
        strip = self.home[self.home.index('<section class="news"'):]
        strip = strip[:strip.index("</section>")]
        self.assertEqual(strip.count("<a "), 3)
        # 탐라: 가장 최근 공개 기록의 제목
        self.assertIn(f'<a href="{B}/log/tamna/2026-11-07/" data-goatcounter-click="news-tamna"><span class="d sf">11.07</span>'
                      '<span class="t"><i>탐라(가제)</i>사이트 설계와 사례 조사</span></a>', strip)
        # 기록이 없는 게임: games.json news 첫 칸
        self.assertIn(f'<a href="{B}/games/bottari/" data-goatcounter-click="news-bottari"><span class="d sf">12.20</span>'
                      '<span class="t"><i>보따리(가제)</i>새 화면</span></a>', strip)
        self.assertNotIn("옛 화면", strip)
        # 소개 페이지 "## 소식" 첫 줄: 실험실 게임은 이름과 첫 문장만
        self.assertIn(f'<a href="{B}/about/" data-goatcounter-click="news-about"><span class="d sf">2026.12</span>'
                      '<span class="t"><i>실험실</i>귤 트럭 공개. 귤을 싣고 내려가는 브라우저 게임입니다.</span></a>', strip)

    def test_two_game_bands_in_games_json_order(self):
        self.assertEqual(self.home.count('<article class="band'), 2)
        self.assertIn('<article class="band" id="b-tamna">', self.home)
        self.assertIn('<article class="band flip" id="b-bottari">', self.home)
        self.assertLess(self.home.index('id="b-tamna"'), self.home.index('id="b-bottari"'))
        self.assertIn('<h3 class="has-vt">보따리<small>가제</small></h3>', self.home)
        self.assertIn('<p class="vt" aria-hidden="true">보따리<small>가제</small></p>', self.home)
        # 두 번째 단추는 있는 곳으로만 간다: 날마다 쓰는 기록이 있으면 그 목록, 없으면 게임 페이지의 소식 칸
        self.assertIn(f'<a class="btn ghost" href="{B}/log/tamna/" data-goatcounter-click="band-log-tamna">개발 기록</a>', self.home)
        self.assertIn(f'<a class="btn ghost" href="{B}/games/bottari/#news" data-goatcounter-click="band-log-bottari">개발 기록</a>', self.home)
        self.assertIn('id="news"', self.read(self.out, "games/bottari/index.html"))

    def test_hidden_game_shows_nowhere(self):
        for page in self.out.rglob("*"):
            if page.suffix in (".html", ".xml", ".txt", ".json"):
                text = page.read_text(encoding="utf-8")
                for word in ("secret-game", "비밀게임", "아직 숨김", "숨긴 소식"):
                    self.assertNotIn(word, text, page)
        self.assertFalse((self.out / "games/secret-game").exists())

    def test_small_projects_are_cards_and_lab_games_are_text_rows(self):
        small = self.home[self.home.index('id="small"'):self.home.index('<div class="maker">')]
        self.assertEqual(small.count('<a class="sp" '), 2)
        self.assertEqual(small.count('<a class="lab" '), 2)
        self.assertIn('<a class="lab" href="https://play.example.com/a" rel="noopener" data-goatcounter-click="lab"><span class="t">귤 트럭 ↗</span>'
                      '<span class="s">귤을 싣고 내려가는 브라우저 게임입니다.</span><span class="tag">2026.12</span></a>', small)
        self.assertNotIn("선정", small)          # 게임이 아닌 소식 줄은 목록에 넣지 않는다
        self.assertNotIn("지금 해 보기", small)

    def test_maker_block_quotes_the_about_page(self):
        maker = self.home[self.home.index('<div class="maker">'):self.home.index("<footer")]
        self.assertIn(f'<a href="{B}/about/">스튜디오 소개 →</a>', maker)
        self.assertIn("<p>혼자 만드는 스튜디오입니다.</p>", maker)
        self.assertIn('<p class="muted">첫 게임은 2026년에 시작했습니다.</p>', maker)   # 링크가 든 문장은 옮기지 않는다

    def test_empty_site_drops_the_sections_instead_of_showing_blanks(self):
        def bare(root):
            shutil.rmtree(root / "content/log"); (root / "content/log").mkdir()
            (root / "content/pages/about.md").unlink()
        home_html = self.read(self.build(bare), "index.html")
        for gone in ('class="news"', 'id="small"', "만든 사람", "개발 기록 전체"):
            self.assertNotIn(gone, home_html)
        self.assertEqual(home_html.count('<article class="band'), 3)


class PiecesTest(unittest.TestCase):
    def test_about_news_skips_lines_without_a_date(self):
        md = "## 소식\n\n- 2026.12 — 하나\n- 날짜 없는 줄\n- 2026.11.03 - 둘\n\n## 다음\n- 2026.10 — 다른 절\n"
        self.assertEqual(home.about_news(md), [("2026.12", "하나"), ("2026.11.03", "둘")])
        self.assertEqual(home.about_news("본문만"), [])

    def test_values_are_escaped(self):
        html = home.news_strip([{"key": "a", "date": "12.01", "label": "<b>", "text": "1 < 2", "href": "/x"}])
        self.assertIn("<i>&lt;b&gt;</i>1 &lt; 2", html)
        self.assertEqual(home.news_strip([]), "")
        self.assertEqual(home.mast_title("A&B Studio"), "A&amp;B <b>Studio</b>")
