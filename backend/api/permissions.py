from rest_framework import permissions


class IsSubmissionAuthorOrReadOnly(permissions.BasePermission):
    """Allow safe reads for authenticated users, edits only by the submission author."""

    message = "Only the submission author can update this submission's status."

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.author_id == request.user.id


class CanResolveComment(permissions.BasePermission):
    """Allow the submission author or the comment author to resolve a thread."""

    message = "Only the submission author or comment author can resolve this comment."

    def has_object_permission(self, request, view, obj):
        return (
            obj.author_id == request.user.id
            or obj.submission.author_id == request.user.id
        )
