from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import InlineComment, ReviewRubric, Submission

User = get_user_model()


class CodeReviewBuddyAPITests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            username="alice",
            email="alice@example.com",
            password="StrongPassword123!",
        )
        self.bob = User.objects.create_user(
            username="bob",
            email="bob@example.com",
            password="StrongPassword123!",
        )
        self.submission = Submission.objects.create(
            author=self.alice,
            title="Python Helper Refactor",
            description="Refactoring helper functions for clarity.",
            language=Submission.Language.PYTHON,
            code_content="def add(a, b):\n    return a + b\n",
            status=Submission.Status.OPEN,
        )

    def _auth_as(self, user):
        response = self.client.post(
            reverse("auth-login"),
            {"username": user.username, "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return response.data

    def test_register_login_and_logout(self):
        reg = self.client.post(
            reverse("auth-register"),
            {
                "username": "charlie",
                "email": "charlie@example.com",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", reg.data)
        self.assertIn("refresh", reg.data)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg.data['access']}")
        logout = self.client.post(
            reverse("auth-logout"),
            {"refresh": reg.data["refresh"]},
            format="json",
        )
        self.assertEqual(logout.status_code, status.HTTP_200_OK)

        # Blacklisted refresh token should be rejected on reuse
        reuse = self.client.post(
            reverse("auth-refresh"),
            {"refresh": reg.data["refresh"]},
            format="json",
        )
        self.assertEqual(reuse.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_submission_filtering_and_author_only_status_update(self):
        Submission.objects.create(
            author=self.bob,
            title="JS Fetch Wrapper",
            description="Retry helper for fetch.",
            language=Submission.Language.JAVASCRIPT,
            code_content="export const ping = () => fetch('/health');",
            status=Submission.Status.RESOLVED,
        )
        self._auth_as(self.bob)

        py_only = self.client.get(reverse("submission-list-create") + "?language=python")
        self.assertEqual(py_only.status_code, status.HTTP_200_OK)
        self.assertEqual(len(py_only.data), 1)
        self.assertEqual(py_only.data[0]["title"], "Python Helper Refactor")

        # Bob cannot update Alice's submission status
        forbidden = self.client.patch(
            reverse("submission-detail", args=[self.submission.id]),
            {"status": "RESOLVED"},
            format="json",
        )
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Alice can update her own submission status
        self._auth_as(self.alice)
        ok = self.client.patch(
            reverse("submission-detail", args=[self.submission.id]),
            {"status": "RESOLVED"},
            format="json",
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertEqual(ok.data["status"], "RESOLVED")

    def test_rubric_uniqueness_and_auto_in_review(self):
        self._auth_as(self.bob)
        url = reverse("submission-rubric", args=[self.submission.id])
        payload = {
            "readability_score": 5,
            "performance_score": 4,
            "security_score": 5,
            "summary_feedback": "Clean and straightforward.",
        }
        first = self.client.post(url, payload, format="json")
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.submission.refresh_from_db()
        self.assertEqual(self.submission.status, Submission.Status.IN_REVIEW)

        dup = self.client.post(url, payload, format="json")
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(ReviewRubric.objects.count(), 1)

        # Reviewer can PATCH their own rubric
        upd = self.client.patch(url, {"performance_score": 5}, format="json")
        self.assertEqual(upd.status_code, status.HTTP_200_OK)
        self.assertEqual(upd.data["performance_score"], 5)

    def test_nested_inline_comments_and_resolve(self):
        self._auth_as(self.bob)
        create_url = reverse("submission-comment", args=[self.submission.id])
        root = self.client.post(
            create_url,
            {"line_number": 2, "body": "Consider adding type annotations."},
            format="json",
        )
        self.assertEqual(root.status_code, status.HTTP_201_CREATED)

        self._auth_as(self.alice)
        reply = self.client.post(
            create_url,
            {"parent": root.data["id"], "body": "Will add int hints in the next commit."},
            format="json",
        )
        self.assertEqual(reply.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reply.data["line_number"], 2)

        detail = self.client.get(reverse("submission-detail", args=[self.submission.id]))
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(len(detail.data["comments"]), 1)
        self.assertEqual(len(detail.data["comments"][0]["replies"]), 1)

        # Submission author resolves the comment
        resolve = self.client.patch(
            reverse("comment-resolve", args=[root.data["id"]]),
            {"is_resolved": True},
            format="json",
        )
        self.assertEqual(resolve.status_code, status.HTTP_200_OK)
        self.assertTrue(resolve.data["is_resolved"])
        self.assertEqual(InlineComment.objects.filter(is_resolved=True).count(), 1)
