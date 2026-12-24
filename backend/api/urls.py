from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    CommentResolveView,
    LoginView,
    LogoutView,
    ProfileView,
    RegisterView,
    SubmissionCommentCreateView,
    SubmissionDetailView,
    SubmissionListCreateView,
    SubmissionRubricView,
)

urlpatterns = [
    # Authentication & Profile
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/me/", ProfileView.as_view(), name="auth-me"),
    # Submissions
    path("submissions/", SubmissionListCreateView.as_view(), name="submission-list-create"),
    path("submissions/<int:pk>/", SubmissionDetailView.as_view(), name="submission-detail"),
    path("submissions/<int:pk>/rubrics/", SubmissionRubricView.as_view(), name="submission-rubric"),
    path("submissions/<int:pk>/comments/", SubmissionCommentCreateView.as_view(), name="submission-comment"),
    # Comments
    path("comments/<int:pk>/resolve/", CommentResolveView.as_view(), name="comment-resolve"),
]
