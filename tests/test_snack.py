"""스낵 게임 칸: 목록(data/snack.json)의 그림과 주소가 실제로 있고, 첫 화면과 게임 목록에 모두 나온다."""
import json
import tempfile
import unittest
from pathlib import Path

from build import build_site


class SnackTest(unittest.TestCase):
    def test_every_snack_game_has_image_and_shows_on_both_pages(self):
        snacks = json.loads(Path("data/snack.json").read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "out"
            build_site(Path("."), out)
            pages = [(out / p).read_text(encoding="utf-8") for p in ("index.html", "games/index.html")]
            for s in snacks:
                self.assertTrue(Path(s["image"]).is_file(), s["slug"])
                if s["url"].startswith("/"):
                    self.assertTrue((out / s["url"].strip("/") / "index.html").is_file(), s["slug"])
                for html in pages:
                    self.assertIn(s["name"], html)
                    self.assertIn(s["url"], html)


if __name__ == "__main__":
    unittest.main()
