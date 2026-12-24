from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Submission(models.Model):
    class Language(models.TextChoices):
        PYTHON = "python", "Python"
        JAVASCRIPT = "javascript", "JavaScript"
        TYPESCRIPT = "typescript", "TypeScript"
        SQL = "sql", "SQL"
        HTML = "html", "HTML"
        CSS = "css", "CSS"
        JAVA = "java", "Java"
        GO = "go", "Go"
        RUST = "rust", "Rust"
        CPP = "cpp", "C++"
        CSHARP = "csharp", "C#"
        BASH = "bash", "Bash"
        JSON = "json", "JSON"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        OPEN = "OPEN", "Open"
        IN_REVIEW = "IN_REVIEW", "In Review"
        RESOLVED = "RESOLVED", "Resolved"

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="submissions",
    )
    title = models.CharField(max_length=200)
    description = models.TextField()
    language = models.CharField(
        max_length=32,
        choices=Language.choices,
        default=Language.PYTHON,
        db_index=True,
    )
    code_content = models.TextField()
    pr_url = models.URLField(max_length=500, blank=True, default="")
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.OPEN,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["language", "status"], name="idx_sub_lang_status"),
            models.Index(fields=["-created_at"], name="idx_sub_created_desc"),
        ]

    def __str__(self) -> str:
        return f"{self.title} ({self.language} - {self.status})"


class ReviewRubric(models.Model):
    submission = models.ForeignKey(
        Submission,
        on_delete=models.CASCADE,
        related_name="rubrics",
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="rubrics_given",
    )
    readability_score = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    performance_score = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    security_score = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    summary_feedback = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("submission", "reviewer")
        constraints = [
            models.UniqueConstraint(
                fields=["submission", "reviewer"],
                name="unique_rubric_per_reviewer",
            ),
            models.CheckConstraint(
                condition=models.Q(readability_score__gte=1, readability_score__lte=5),
                name="chk_readability_1_5",
            ),
            models.CheckConstraint(
                condition=models.Q(performance_score__gte=1, performance_score__lte=5),
                name="chk_performance_1_5",
            ),
            models.CheckConstraint(
                condition=models.Q(security_score__gte=1, security_score__lte=5),
                name="chk_security_1_5",
            ),
        ]

    def __str__(self) -> str:
        return f"Rubric by {self.reviewer} on #{self.submission_id}"

    @property
    def average_score(self) -> float:
        return round(
            (self.readability_score + self.performance_score + self.security_score) / 3,
            1,
        )


class InlineComment(models.Model):
    submission = models.ForeignKey(
        Submission,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="inline_comments",
    )
    line_number = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="replies",
    )
    body = models.TextField()
    is_resolved = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(
                fields=["submission", "line_number"],
                name="idx_comment_sub_line",
            ),
        ]

    def __str__(self) -> str:
        line_info = f"L{self.line_number}" if self.line_number else "general"
        return f"Comment by {self.author} on #{self.submission_id} ({line_info})"
