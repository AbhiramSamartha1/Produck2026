import unittest
from types import SimpleNamespace

from app.evidence_check import select_evidence


def passage(text, source="source-1"):
    return SimpleNamespace(
        passage=text,
        source_id=source,
        match_role="candidate",
    )


class EvidenceCheckTests(unittest.TestCase):

    def test_strong_match_requires_review(self):
        items = [
            passage(
                "FastAPI validates request body data using "
                "Pydantic models."
            )
        ]
        selected, check = select_evidence(
            "FastAPI request body validation",
            items,
            5,
        )
        self.assertEqual(check.decision, "review")
        self.assertEqual(len(selected), 1)

    def test_navigation_words_do_not_block_evidence(self):
        items = [
            passage(
                "FastAPI validates request body data "
                "using Pydantic models."
            )
        ]

        selected, check = select_evidence(
            "FastAPI request body validation documentation",
            items,
            5,
        )

        self.assertEqual(check.decision, "review")
        self.assertEqual(len(selected), 1)

    def test_unrelated_text_is_rejected(self):
        items = [
            passage("PostgreSQL stores relational data.")
        ]
        selected, check = select_evidence(
            "FastAPI request body validation",
            items,
            5,
        )
        self.assertEqual(check.decision, "insufficient_evidence")
        self.assertEqual(selected, [])

    def test_missing_number_is_rejected(self):
        items = [
            passage("The service supports 100 requests per minute.")
        ]
        selected, check = select_evidence(
            "Does the service support 500 requests per minute?",
            items,
            5,
        )
        self.assertEqual(check.decision, "insufficient_evidence")
        self.assertEqual(selected, [])

    def test_missing_exact_phrase_is_rejected(self):
        items = [
            passage("The system stores evidence with citations.")
        ]
        selected, check = select_evidence(
            'Does the system support "cryptographic verification"?',
            items,
            5,
        )
        self.assertEqual(check.decision, "insufficient_evidence")
        self.assertEqual(selected, [])


if __name__ == "__main__":
    unittest.main()
