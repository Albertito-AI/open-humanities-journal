import unittest

from domain import EXAMPLE, analyse


class IssueTests(unittest.TestCase):
    def test_shared_endpoint_and_gap(self):
        result = analyse(EXAMPLE)
        self.assertEqual(result["overlaps"], [{"pages": [8, 8], "rows": [1, 2]}])
        self.assertEqual(result["uncovered"], [[19, 20]])

    def test_order_independent(self):
        first, second = EXAMPLE["articles"]
        result = analyse(dict(EXAMPLE, articles=[dict(second, pages="9 - 20"), first]))
        self.assertFalse(result["review"] or result["overlaps"] or result["uncovered"])

    def test_wrong_issue_and_non_numeric_labels_do_not_fill_gaps(self):
        first, second = EXAMPLE["articles"]
        result = analyse(dict(EXAMPLE, articles=[
            dict(first, issueSlug="other"), dict(second, pages="e102"), dict(first, pages="15-7")]))
        self.assertEqual(len(result["review"]), 4)
        self.assertEqual(result["uncovered"], [[1, 20]])

    def test_clips_and_partitions_three_way_overlap(self):
        rows = [dict(slug=name, issueSlug="example", pages=pages)
                for name, pages in (("one", "1–24"), ("two", "2-8"), ("three", "4"))]
        result = analyse(dict(EXAMPLE, articles=rows))
        self.assertEqual(result["overlaps"][1], {"pages": [4, 4], "rows": [1, 2, 3]})
        self.assertEqual(result["review"][0]["check"], "extends beyond issue")
