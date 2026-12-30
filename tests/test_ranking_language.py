import unittest
from datetime import date
from types import SimpleNamespace

from app.ranking import score_page


class RankingLanguageTests(unittest.TestCase):

    def test_spanish_query_gets_no_english_bonus(self):
        from app.ranking import score_page

        result = score_page(
            query="cuerpo de solicitud validación",
            role="engineering",
            title="Request Body - FastAPI",
            snippet="FastAPI request body validation",
            url=SimpleNamespace(path="/tutorial/body"),
            doc_host="fastapi.tiangolo.com",
            position=3,
            hint=None,
            today=date.today(),
        )

        self.assertNotIn(
            "language_preference",
            result["score_parts"],
        )

    def test_turkish_query_gets_no_english_bonus(self):
        from app.ranking import score_page

        result = score_page(
            query="istek gövdesi doğrulama",
            role="engineering",
            title="Request Body - FastAPI",
            snippet="FastAPI request body validation",
            url=SimpleNamespace(path="/tutorial/body"),
            doc_host="fastapi.tiangolo.com",
            position=3,
            hint=None,
            today=date.today(),
        )

        self.assertNotIn(
            "language_preference",
            result["score_parts"],
        )

    def test_english_docs_preferred_for_english_query(self):
        query = "FastAPI request body validation documentation"
        today = date.today()

        def score(path, position):
            return score_page(
                query=query,
                role="engineering",
                title="Request Body - FastAPI",
                snippet="FastAPI request body validation",
                url=SimpleNamespace(path=path),
                doc_host="fastapi.tiangolo.com",
                position=position,
                hint=None,
                today=today,
            )["score"]

        english = score("/tutorial/body", 3)
        spanish = score("/es/tutorial/body", 1)
        turkish = score("/tr/tutorial/body", 2)

        print(
            "\nEnglish:", english,
            "Spanish:", spanish,
            "Turkish:", turkish,
        )

        self.assertGreater(english, spanish)
        self.assertGreater(english, turkish)


if __name__ == "__main__":
    unittest.main()
