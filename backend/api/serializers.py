from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db.models import Avg
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import InlineComment, ReviewRubric, Submission

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name", "date_joined")
        read_only_fields = ("id", "date_joined")


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        required=True,
        validators=[UniqueValidator(queryset=User.objects.all(), message="An account with this email already exists.")],
    )
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={"input_type": "password"},
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "password",
            "password_confirm",
        )

    def validate_username(self, value: str) -> str:
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError("Username must be at least 3 characters long.")
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        return user


class ReviewRubricSerializer(serializers.ModelSerializer):
    reviewer = UserSerializer(read_only=True)
    average_score = serializers.FloatField(read_only=True)
    submission_title = serializers.CharField(source="submission.title", read_only=True)
    submission_language = serializers.CharField(source="submission.language", read_only=True)
    submission_status = serializers.CharField(source="submission.status", read_only=True)

    class Meta:
        model = ReviewRubric
        fields = (
            "id",
            "submission",
            "submission_title",
            "submission_language",
            "submission_status",
            "reviewer",
            "readability_score",
            "performance_score",
            "security_score",
            "average_score",
            "summary_feedback",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "submission", "reviewer", "created_at", "updated_at")

    def validate_summary_feedback(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Please provide summary feedback.")
        return value


class InlineCommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = InlineComment
        fields = (
            "id",
            "submission",
            "author",
            "line_number",
            "parent",
            "body",
            "is_resolved",
            "created_at",
            "replies",
        )
        read_only_fields = ("id", "submission", "author", "is_resolved", "created_at")

    def get_replies(self, obj):
        # Use pre-grouped replies map if provided in context to avoid N+1 queries.
        replies_map = self.context.get("replies_map")
        if replies_map is not None:
            children = replies_map.get(obj.id, [])
        else:
            children = obj.replies.select_related("author").order_by("created_at")
        return InlineCommentSerializer(children, many=True, context=self.context).data

    def validate_body(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Comment body cannot be empty.")
        return value

    def validate_line_number(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError("Line number must be a positive integer.")
        return value

    def validate(self, attrs):
        submission = self.context.get("submission")
        parent = attrs.get("parent")
        if parent is not None and submission is not None:
            if parent.submission_id != submission.id:
                raise serializers.ValidationError(
                    {"parent": "Parent comment does not belong to this submission."}
                )
            # Inherit line number from parent when replying if not explicitly provided.
            if attrs.get("line_number") is None:
                attrs["line_number"] = parent.line_number
        return attrs


class SubmissionListSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    rubric_count = serializers.IntegerField(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)
    unresolved_comment_count = serializers.IntegerField(read_only=True)
    avg_readability = serializers.FloatField(read_only=True)
    avg_performance = serializers.FloatField(read_only=True)
    avg_security = serializers.FloatField(read_only=True)
    avg_overall = serializers.SerializerMethodField()
    line_count = serializers.SerializerMethodField()

    class Meta:
        model = Submission
        fields = (
            "id",
            "author",
            "title",
            "description",
            "language",
            "pr_url",
            "status",
            "line_count",
            "rubric_count",
            "comment_count",
            "unresolved_comment_count",
            "avg_readability",
            "avg_performance",
            "avg_security",
            "avg_overall",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "author", "created_at", "updated_at")

    def get_avg_overall(self, obj):
        scores = [obj.avg_readability, obj.avg_performance, obj.avg_security]
        valid = [s for s in scores if s is not None]
        if not valid:
            return None
        return round(sum(valid) / len(valid), 1)

    def get_line_count(self, obj) -> int:
        if not obj.code_content:
            return 0
        return len(obj.code_content.splitlines())


class SubmissionDetailSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    rubrics = ReviewRubricSerializer(many=True, read_only=True)
    comments = serializers.SerializerMethodField()
    scores_summary = serializers.SerializerMethodField()
    line_count = serializers.SerializerMethodField()

    class Meta:
        model = Submission
        fields = (
            "id",
            "author",
            "title",
            "description",
            "language",
            "code_content",
            "pr_url",
            "status",
            "line_count",
            "scores_summary",
            "rubrics",
            "comments",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "author", "created_at", "updated_at")

    def get_comments(self, obj):
        all_comments = list(
            obj.comments.select_related("author").order_by("created_at")
        )
        replies_map = {}
        roots = []
        for comment in all_comments:
            if comment.parent_id is None:
                roots.append(comment)
            else:
                replies_map.setdefault(comment.parent_id, []).append(comment)
        context = {**self.context, "replies_map": replies_map}
        return InlineCommentSerializer(roots, many=True, context=context).data

    def get_scores_summary(self, obj):
        agg = obj.rubrics.aggregate(
            readability=Avg("readability_score"),
            performance=Avg("performance_score"),
            security=Avg("security_score"),
        )
        values = [v for v in agg.values() if v is not None]
        overall = round(sum(values) / len(values), 1) if values else None
        return {
            "count": obj.rubrics.count(),
            "readability": round(agg["readability"], 1) if agg["readability"] is not None else None,
            "performance": round(agg["performance"], 1) if agg["performance"] is not None else None,
            "security": round(agg["security"], 1) if agg["security"] is not None else None,
            "overall": overall,
        }

    def get_line_count(self, obj) -> int:
        if not obj.code_content:
            return 0
        return len(obj.code_content.splitlines())


class SubmissionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Submission
        fields = (
            "id",
            "title",
            "description",
            "language",
            "code_content",
            "pr_url",
            "status",
            "created_at",
        )
        read_only_fields = ("id", "status", "created_at")

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if len(value) < 4:
            raise serializers.ValidationError("Title must be at least 4 characters long.")
        return value

    def validate_code_content(self, value: str) -> str:
        if not value or not value.strip():
            raise serializers.ValidationError("Code snippet cannot be empty.")
        return value


class SubmissionStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Submission
        fields = ("status",)
