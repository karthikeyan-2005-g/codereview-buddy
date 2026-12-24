from django.contrib import admin

from .models import InlineComment, ReviewRubric, Submission


@admin.register(Submission)
class SubmissionAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "author", "language", "status", "created_at")
    list_filter = ("language", "status", "created_at")
    search_fields = ("title", "description", "author__username")


@admin.register(ReviewRubric)
class ReviewRubricAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "submission",
        "reviewer",
        "readability_score",
        "performance_score",
        "security_score",
        "created_at",
    )
    list_filter = ("created_at",)
    search_fields = ("submission__title", "reviewer__username", "summary_feedback")


@admin.register(InlineComment)
class InlineCommentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "submission",
        "author",
        "line_number",
        "parent",
        "is_resolved",
        "created_at",
    )
    list_filter = ("is_resolved", "created_at")
    search_fields = ("body", "author__username", "submission__title")
