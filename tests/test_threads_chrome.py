"""Chrome 예약용 명령: 다음 글 꺼내기(next_post)와 예약 표시(mark_scheduled)."""
import unittest
from datetime import timedelta

from tests.test_threads_post import NOW, Base
from tools.threads_post import mark_scheduled, next_post


class NextPostTest(Base):
    def nxt(self, now=NOW, published=True, url_ok=True):
        return next_post(self.root, self.store, now, ["비밀어"], lambda p: published, lambda u: url_ok)

    def test_returns_oldest_unposted_hand_written_post(self):
        self.post("2026-11-09")
        self.post("2026-11-08")
        code, out = self.nxt()
        self.assertEqual(code, 0)
        self.assertTrue(out["due"])
        self.assertEqual(out["date"], "2026-11-08")
        self.assertEqual(out["text"], "글 2026-11-08")
        self.assertEqual(out["media_path"], "")

    def test_media_path_is_absolute_local_file(self):
        (self.root / "media/a.png").write_bytes(b"x")
        self.thread("2026-11-09", "직접 쓴 글", head="media: media/a.png\n")
        code, out = self.nxt()
        self.assertEqual(code, 0)
        self.assertEqual(out["media_path"], str((self.root / "media/a.png").resolve()))

    def test_nothing_due_is_not_an_error(self):
        code, out = self.nxt()
        self.assertEqual((code, out["due"]), (0, False))

    def test_already_scheduled_today_gives_nothing(self):
        self.post("2026-11-08")
        self.post("2026-11-09")
        mark_scheduled(self.store, "2026-11-08", NOW)
        code, out = self.nxt()
        self.assertEqual((code, out["due"]), (0, False))
        code, out = self.nxt(now=NOW + timedelta(days=1))
        self.assertEqual(out["date"], "2026-11-09")

    def test_private_term_blocks_with_error(self):
        self.thread("2026-11-09", "비밀어가 들어간 글")
        code, out = self.nxt()
        self.assertEqual((code, out["due"]), (1, False))
        self.assertNotIn("비밀어", out["reason"])

    def test_unpublished_source_blocks(self):
        self.post("2026-11-09")
        code, out = self.nxt(published=False)
        self.assertEqual((code, out["due"]), (1, False))

    def test_dead_media_link_blocks(self):
        (self.root / "media/a.png").write_bytes(b"x")
        self.thread("2026-11-09", "직접 쓴 글", head="media: media/a.png\n")
        code, out = self.nxt(url_ok=False)
        self.assertEqual((code, out["due"]), (1, False))

    def test_today_excluded_by_default_included_with_flag(self):
        self.post("2026-11-10")
        code, out = self.nxt()
        self.assertEqual((code, out["due"]), (0, False))
        code, out = next_post(self.root, self.store, NOW, ["비밀어"], lambda p: True, lambda u: True, include_today=True)
        self.assertEqual((code, out["date"]), (0, "2026-11-10"))

    def test_topic_is_returned(self):
        self.thread("2026-11-09", "직접 쓴 글", head="topic: Game Dev\n")
        code, out = self.nxt()
        self.assertEqual((code, out["topic"]), (0, "Game Dev"))

    def test_no_topic_gives_empty_string(self):
        self.post("2026-11-09")
        self.assertEqual(self.nxt()[1]["topic"], "")

    def test_bad_topic_blocks(self):
        for bad in ("#게임", "Game.Dev", "A&B", "가" * 51):
            self.thread("2026-11-09", "직접 쓴 글", head=f"topic: {bad}\n")
            code, out = self.nxt()
            self.assertEqual((code, out["due"]), (1, False), bad)


class MarkTest(Base):
    def test_mark_records_day_and_rejects_repeat(self):
        self.assertEqual(mark_scheduled(self.store, "2026-11-09", NOW), 0)
        state = self.store.load_state()
        self.assertEqual(state["posted"]["2026-11-09"], "chrome")
        self.assertEqual(state["last_post_day"], "2026-11-10")
        self.assertEqual(mark_scheduled(self.store, "2026-11-09", NOW), 1)

    def test_mark_rejects_bad_date(self):
        self.assertEqual(mark_scheduled(self.store, "11/09", NOW), 1)
        self.assertEqual(self.store.load_state()["posted"], {})


class MorningSlotTest(Base):
    """아침 짧은 글 칸(2026-12-06, docs/64 10절): D-am.md는 저녁 글과 따로 고르고 따로 표시한다."""

    def nxt(self, slot="am", include_today=True):
        return next_post(self.root, self.store, NOW, ["비밀어"], lambda p: True, lambda u: True, include_today=include_today, slot=slot)

    def test_am_slot_picks_only_am_files(self):
        self.post("2026-11-09")
        self.thread("2026-11-09-am", "아침 글")
        code, out = self.nxt()
        self.assertEqual((code, out["date"], out["text"]), (0, "2026-11-09-am", "아침 글"))
        code, out = self.nxt(slot="")
        self.assertEqual(out["date"], "2026-11-09")

    def test_am_mark_does_not_block_evening(self):
        self.post("2026-11-09")
        self.thread("2026-11-09-am", "아침 글")
        self.assertEqual(mark_scheduled(self.store, "2026-11-09-am", NOW), 0)
        self.assertEqual(self.nxt()[1]["due"], False)
        self.assertEqual(self.nxt(slot="")[1]["date"], "2026-11-09")
        self.assertEqual(mark_scheduled(self.store, "2026-11-09", NOW), 0)
        self.assertEqual(mark_scheduled(self.store, "2026-11-09-am", NOW), 1)

    def test_evening_ignores_am_file(self):
        self.thread("2026-11-09-am", "아침 글")
        self.assertEqual(self.nxt(slot="")[1]["due"], False)

    def test_bad_slot_key_rejected(self):
        self.assertEqual(mark_scheduled(self.store, "2026-11-09-pm", NOW), 1)


if __name__ == "__main__":
    unittest.main()
