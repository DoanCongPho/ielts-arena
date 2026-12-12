"""Tests for youpass_to_test.convert_group. Run: python3 -m unittest scripts/test_youpass_to_test.py"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import youpass_to_test as yp  # noqa: E402


def gap(n):
    return f'<span class="gap-placeholder" data-question-id="gf_{n}">_____</span>'


def flow_set(options, answers=("D", "B")):
    return {
        "title": "Questions 16–17",
        "description": "<strong>Questions 16–17</strong> Complete the flow-chart below. Choose TWO correct letter, A-D, next to questions 16-17.",
        "content": (
            "<h4><strong>Baytown Gazette competition</strong></h4>"
            f"<p>Buy the Baytown Gazette and check {gap(16)}</p><p>↓</p><p>Choose {gap(17)}</p>"
        ),
        "options": options,
        "questions": [
            {"order": 16 + i, "question_type": "SUMMARY_COMPLETION", "correct_answer": a, "correct_answers": [a]}
            for i, a in enumerate(answers)
        ],
    }


BOX = [
    {"option": "A", "text": "a short paragraph"},
    {"option": "B", "text": "a picture"},
    {"option": "C", "text": "the answers"},
    {"option": "D", "text": "the competition rules"},
]


class FlowChartLetterBox(unittest.TestCase):
    def test_box_of_options_becomes_the_word_bank(self):
        group = yp.convert_group(flow_set(BOX), 2, "listening")
        self.assertEqual(group["question_type"], "flow-chart-completion")
        self.assertTrue(group["has_word_bank"])
        self.assertEqual([o["id"] for o in group["word_bank"]], ["A", "B", "C", "D"])
        self.assertEqual(group["word_bank"][3]["text"], "the competition rules")
        # Graded as before: the letter is an accepted answer.
        self.assertEqual(group["questions"][0]["accepted_answers"], ["D"])

    def test_without_a_box_there_is_no_word_bank(self):
        group = yp.convert_group(flow_set([], answers=("rules", "picture")), 2, "listening")
        self.assertNotIn("word_bank", group)
        self.assertNotIn("has_word_bank", group)

    def test_answer_outside_the_box_is_refused(self):
        with self.assertRaises(yp.ConvertError):
            yp.convert_group(flow_set(BOX, answers=("D", "G")), 2, "listening")


if __name__ == "__main__":
    unittest.main()
