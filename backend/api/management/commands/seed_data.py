from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from api.models import InlineComment, ReviewRubric, Submission

User = get_user_model()


class Command(BaseCommand):
    help = "Seed the database with sample users, 3 code submissions, rubrics, and threaded comments."

    @transaction.atomic
    def handle(self, *args, **options):
        alice, _ = User.objects.get_or_create(
            username="alice",
            defaults={
                "email": "alice@codereviewbuddy.dev",
                "first_name": "Alice",
                "last_name": "Chen",
            },
        )
        alice.set_password("BuddyPass123!")
        alice.save()

        bob, _ = User.objects.get_or_create(
            username="bob",
            defaults={
                "email": "bob@codereviewbuddy.dev",
                "first_name": "Bob",
                "last_name": "Martinez",
            },
        )
        bob.set_password("BuddyPass123!")
        bob.save()

        maya, _ = User.objects.get_or_create(
            username="maya",
            defaults={
                "email": "maya@codereviewbuddy.dev",
                "first_name": "Maya",
                "last_name": "Patel",
            },
        )
        maya.set_password("BuddyPass123!")
        maya.save()

        python_code = '''import time
from collections import defaultdict, deque


class SlidingWindowRateLimiter:
    """In-memory per-client sliding window rate limiter."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits = defaultdict(deque)

    def allow(self, client_id: str) -> bool:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        bucket = self._hits[client_id]

        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

        if len(bucket) >= self.max_requests:
            return False

        bucket.append(now)
        return True

    def remaining(self, client_id: str) -> int:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        bucket = self._hits[client_id]
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        return max(0, self.max_requests - len(bucket))
'''

        js_code = '''import { useEffect, useState } from "react";

export function useDebouncedSearch(query, delayMs = 300) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        setResults(data.items ?? []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, delayMs]);

  return { results, loading, error };
}
'''

        sql_code = '''-- Monthly cohort retention report for active workspaces
WITH first_seen AS (
    SELECT
        user_id,
        DATE_TRUNC('month', MIN(created_at)) AS cohort_month
    FROM review_events
    GROUP BY user_id
),
monthly_activity AS (
    SELECT DISTINCT
        e.user_id,
        DATE_TRUNC('month', e.created_at) AS activity_month
    FROM review_events e
    WHERE e.created_at >= NOW() - INTERVAL '12 months'
)
SELECT
    f.cohort_month,
    COUNT(DISTINCT f.user_id) AS cohort_size,
    COUNT(DISTINCT m.user_id) AS active_users,
    ROUND(
        100.0 * COUNT(DISTINCT m.user_id) / NULLIF(COUNT(DISTINCT f.user_id), 0),
        2
    ) AS retention_pct,
    EXTRACT(MONTH FROM AGE(m.activity_month, f.cohort_month)) AS month_offset
FROM first_seen f
LEFT JOIN monthly_activity m
    ON m.user_id = f.user_id
   AND m.activity_month >= f.cohort_month
GROUP BY f.cohort_month, m.activity_month
ORDER BY f.cohort_month DESC, month_offset ASC;
'''

        samples = [
            {
                "author": alice,
                "title": "Sliding Window Rate Limiter Middleware",
                "description": (
                    "Implementing a lightweight sliding window rate limiter in Python before wiring "
                    "it into Redis. Looking for feedback on thread safety, memory cleanup for idle "
                    "clients, and edge cases around monotonic clock skew."
                ),
                "language": Submission.Language.PYTHON,
                "code_content": python_code,
                "pr_url": "https://github.com/codereview-buddy/api/pull/142",
                "status": Submission.Status.IN_REVIEW,
            },
            {
                "author": bob,
                "title": "useDebouncedSearch React Hook with AbortController",
                "description": (
                    "Custom hook to debounce live search inputs and cancel stale network requests. "
                    "Want to verify cleanup behavior when switching routes and whether error state "
                    "clears correctly on empty input."
                ),
                "language": Submission.Language.JAVASCRIPT,
                "code_content": js_code,
                "pr_url": "https://github.com/codereview-buddy/web/pull/89",
                "status": Submission.Status.OPEN,
            },
            {
                "author": maya,
                "title": "Monthly Cohort Retention PostgreSQL Query",
                "description": (
                    "SQL CTE query powering our reviewer engagement dashboard. Please check the "
                    "month_offset calculation across year boundaries and suggest indexing strategies "
                    "for a 50M-row review_events table."
                ),
                "language": Submission.Language.SQL,
                "code_content": sql_code,
                "pr_url": "https://github.com/codereview-buddy/analytics/pull/31",
                "status": Submission.Status.OPEN,
            },
        ]

        created_submissions = []
        for item in samples:
            sub, created = Submission.objects.get_or_create(
                title=item["title"],
                defaults=item,
            )
            created_submissions.append((sub, created))

        sub_py, py_created = created_submissions[0]
        sub_js, js_created = created_submissions[1]
        sub_sql, sql_created = created_submissions[2]

        # Seed rubrics
        ReviewRubric.objects.get_or_create(
            submission=sub_py,
            reviewer=bob,
            defaults={
                "readability_score": 5,
                "performance_score": 4,
                "security_score": 3,
                "summary_feedback": (
                    "Very clean API and readable deque logic. Main concern is unbounded growth of "
                    "`self._hits` when many one-off client IPs hit the endpoint, plus missing lock "
                    "synchronization under multi-threaded WSGI servers."
                ),
            },
        )
        ReviewRubric.objects.get_or_create(
            submission=sub_js,
            reviewer=maya,
            defaults={
                "readability_score": 5,
                "performance_score": 4,
                "security_score": 4,
                "summary_feedback": (
                    "Great use of `AbortController` and `encodeURIComponent`. Consider clearing "
                    "`error` when `trimmed` becomes empty so stale banners don't linger."
                ),
            },
        )

        # Seed inline comments and nested replies idempotently
        if py_created or not sub_py.comments.exists():
            c1 = InlineComment.objects.create(
                submission=sub_py,
                author=bob,
                line_number=11,
                body=(
                    "`defaultdict(deque)` grows indefinitely if unique client_ids stop returning. "
                    "Consider periodic eviction or switching to an LRU cache with maxsize."
                ),
            )
            InlineComment.objects.create(
                submission=sub_py,
                author=alice,
                line_number=11,
                parent=c1,
                body="Good catch! I'll track a TTL sweep every N calls before moving this to Redis.",
            )
            InlineComment.objects.create(
                submission=sub_py,
                author=maya,
                line_number=29,
                body="You could extract the eviction loop into a shared `_prune(bucket, now)` helper to avoid repeating lines 18-19.",
                is_resolved=True,
            )

        if js_created or not sub_js.comments.exists():
            c2 = InlineComment.objects.create(
                submission=sub_js,
                author=maya,
                line_number=10,
                body="When `trimmed` is empty, call `setError(null)` here too so an old error disappears immediately.",
            )
            InlineComment.objects.create(
                submission=sub_js,
                author=bob,
                line_number=10,
                parent=c2,
                body="Agreed, will add `setError(null)` right below `setResults([])`.",
            )

        if sql_created or not sub_sql.comments.exists():
            InlineComment.objects.create(
                submission=sub_sql,
                author=alice,
                line_number=24,
                body=(
                    "`EXTRACT(MONTH FROM AGE(...))` wraps around after 11 months! Use "
                    "`(EXTRACT(YEAR FROM age_val) * 12 + EXTRACT(MONTH FROM age_val))` instead."
                ),
            )
            InlineComment.objects.create(
                submission=sub_sql,
                author=bob,
                line_number=14,
                body="A covering composite index on `(created_at, user_id)` will keep the 12-month scan fast.",
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Seed complete! Demo accounts (password: BuddyPass123!): alice, bob, maya. "
                f"Submissions available: {Submission.objects.count()}"
            )
        )
