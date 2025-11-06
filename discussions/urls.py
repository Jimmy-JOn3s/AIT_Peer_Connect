from django.urls import path
from .views import (
    DiscussionListCreateView, DiscussionDetailView, CommentListCreateView,
    CommentDetailView, approve_comment, DiscussionRatingCreateUpdateView, 
    discussion_ratings
)

urlpatterns = [
    path('', DiscussionListCreateView.as_view(), name='discussion_list_create'),
    path('<int:pk>/', DiscussionDetailView.as_view(), name='discussion_detail'),
    path('<int:discussion_id>/comments/', CommentListCreateView.as_view(), name='comment_list_create'),
    path('<int:discussion_id>/comments/<int:pk>/', CommentDetailView.as_view(), name='comment_detail'),
    path('<int:discussion_id>/comments/<int:comment_id>/approve/', approve_comment, name='approve_comment'),
    path('<int:discussion_id>/ratings/', discussion_ratings, name='discussion_ratings'),
    path('ratings/create/', DiscussionRatingCreateUpdateView.as_view(), name='discussion_rating_create'),
]
