from django.db import IntegrityError
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import InlineComment, ReviewRubric, Submission
from .permissions import CanResolveComment, IsSubmissionAuthorOrReadOnly
from .serializers import (
    InlineCommentSerializer,
    RegisterSerializer,
    ReviewRubricSerializer,
    SubmissionCreateSerializer,
    SubmissionDetailSerializer,
    SubmissionListSerializer,
    SubmissionStatusUpdateSerializer,
    UserSerializer,
)


def _annotated_submissions_queryset():
    return (
        Submission.objects.select_related("author")
        .annotate(
            rubric_count=Count("rubrics", distinct=True),
            comment_count=Count("comments", distinct=True),
            unresolved_comment_count=Count(
                "comments",
                filter=Q(comments__parent__isnull=True, comments__is_resolved=False),
                distinct=True,
            ),
            avg_readability=Avg("rubrics__readability_score"),
            avg_performance=Avg("rubrics__performance_score"),
            avg_security=Avg("rubrics__security_score"),
        )
        .order_by("-created_at")
    )


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        data["user"] = UserSerializer(serializer.user).data
        return Response(data, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response(
                {"detail": "Refresh token is required to log out."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response(
                {"detail": "Invalid or already expired refresh token."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        my_submissions = _annotated_submissions_queryset().filter(author=user)
        my_rubrics = (
            ReviewRubric.objects.filter(reviewer=user)
            .select_related("submission", "reviewer")
            .order_by("-created_at")
        )
        return Response(
            {
                "user": UserSerializer(user).data,
                "submissions": SubmissionListSerializer(my_submissions, many=True).data,
                "reviews_given": ReviewRubricSerializer(my_rubrics, many=True).data,
            }
        )


class SubmissionListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return SubmissionCreateSerializer
        return SubmissionListSerializer

    def get_queryset(self):
        queryset = _annotated_submissions_queryset()
        language = self.request.query_params.get("language", "").strip().lower()
        status_param = self.request.query_params.get("status", "").strip().upper()
        search = self.request.query_params.get("search", "").strip()
        mine = self.request.query_params.get("mine", "").strip().lower()

        if language and language != "all":
            queryset = queryset.filter(language=language)
        if status_param and status_param != "ALL":
            queryset = queryset.filter(status=status_param)
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(code_content__icontains=search)
                | Q(author__username__icontains=search)
            )
        if mine in ("true", "1", "yes"):
            queryset = queryset.filter(author=self.request.user)
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        submission = serializer.save(author=request.user)
        detail = _annotated_submissions_queryset().get(pk=submission.pk)
        return Response(
            SubmissionListSerializer(detail).data,
            status=status.HTTP_201_CREATED,
        )


class SubmissionDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated, IsSubmissionAuthorOrReadOnly]

    def get_queryset(self):
        return Submission.objects.select_related("author").prefetch_related(
            "rubrics__reviewer",
            "comments__author",
        )

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return SubmissionStatusUpdateSerializer
        return SubmissionDetailSerializer

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = SubmissionStatusUpdateSerializer(
            instance, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            SubmissionDetailSerializer(instance, context={"request": request}).data
        )


class SubmissionRubricView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        submission = get_object_or_404(Submission, pk=pk)
        existing = ReviewRubric.objects.filter(
            submission=submission, reviewer=request.user
        ).first()
        if existing:
            return Response(
                {
                    "detail": (
                        "You have already submitted a rubric review for this submission. "
                        "Use PATCH to update your existing review."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ReviewRubricSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            rubric = serializer.save(submission=submission, reviewer=request.user)
        except IntegrityError:
            return Response(
                {"detail": "You have already submitted a rubric review for this submission."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Automatically transition OPEN submissions to IN_REVIEW on first rubric
        if submission.status == Submission.Status.OPEN and submission.author_id != request.user.id:
            submission.status = Submission.Status.IN_REVIEW
            submission.save(update_fields=["status", "updated_at"])

        return Response(
            ReviewRubricSerializer(rubric).data,
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request, pk):
        submission = get_object_or_404(Submission, pk=pk)
        rubric = get_object_or_404(
            ReviewRubric, submission=submission, reviewer=request.user
        )
        serializer = ReviewRubricSerializer(rubric, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ReviewRubricSerializer(rubric).data, status=status.HTTP_200_OK)


class SubmissionCommentCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        submission = get_object_or_404(Submission, pk=pk)
        serializer = InlineCommentSerializer(
            data=request.data,
            context={"request": request, "submission": submission},
        )
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(submission=submission, author=request.user)
        return Response(
            InlineCommentSerializer(comment, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class CommentResolveView(APIView):
    permission_classes = [permissions.IsAuthenticated, CanResolveComment]

    def patch(self, request, pk):
        comment = get_object_or_404(
            InlineComment.objects.select_related("submission", "author"), pk=pk
        )
        self.check_object_permissions(request, comment)

        if "is_resolved" in request.data:
            raw_val = request.data.get("is_resolved")
            if isinstance(raw_val, bool):
                comment.is_resolved = raw_val
            elif isinstance(raw_val, str):
                comment.is_resolved = raw_val.lower() in ("true", "1", "yes")
            else:
                comment.is_resolved = bool(raw_val)
        else:
            comment.is_resolved = not comment.is_resolved

        comment.save(update_fields=["is_resolved"])
        return Response(
            InlineCommentSerializer(comment, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )
