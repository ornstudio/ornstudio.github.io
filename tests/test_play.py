"""스낵 게임(play/<이름>/): 파일을 그대로 내보내고 사이트맵에 주소를 넣는다."""
import re
import shutil
import tempfile
import unittest
from pathlib import Path

from build import build_site

FX = Path("tests/fixtures/site")


class PlayTest(unittest.TestCase):
    def test_play_pages_are_copied_as_is_and_listed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root, out = Path(tmp) / "src", Path(tmp) / "out"
            shutil.copytree(FX, root)
            page = root / "play/sled/index.html"
            page.parent.mkdir(parents=True)
            page.write_bytes("<!DOCTYPE html><title>썰매 {{x}}</title>".encode("utf-8"))
            build_site(root, out)
            self.assertEqual((out / "play/sled/index.html").read_bytes(), page.read_bytes())
            self.assertIn("/play/sled/</loc>", (out / "sitemap.xml").read_text(encoding="utf-8"))

    def test_real_play_pages_have_title_and_share_image(self):
        for page in Path("play").glob("*/index.html"):
            html = page.read_text(encoding="utf-8")
            self.assertRegex(html, r"<title>[^<]+</title>", page)
            image = re.search(r'og:image" content="https://ornstudio\.github\.io/([^"]+)"', html)
            self.assertTrue(image and Path(image.group(1)).is_file(), page)


if __name__ == "__main__":
    unittest.main()
