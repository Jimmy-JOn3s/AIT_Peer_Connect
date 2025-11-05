from django.urls import path
from .views import (
    StudyGroupListCreateView, StudyGroupDetailView, GroupMemberListCreateView,
    GroupMemberDetailView, group_members, join_group, leave_group, check_membership,
    promote_member, demote_member, update_member_role, rate_group, list_group_ratings
)

urlpatterns = [
    # Study Group endpoints
    path('', StudyGroupListCreateView.as_view(), name='group_list_create'),
    path('<int:group_id>/', StudyGroupDetailView.as_view(), name='group_detail'),
    path('<int:group_id>/members/', group_members, name='group_members'),
    path('<int:group_id>/join/', join_group, name='join_group'),
    path('<int:group_id>/leave/', leave_group, name='leave_group'),
    path('<int:group_id>/membership/', check_membership, name='check_membership'),
    path('<int:group_id>/members/<int:member_id>/promote/', promote_member, name='promote_member'),
    path('<int:group_id>/members/<int:member_id>/demote/', demote_member, name='demote_member'),
    path('<int:group_id>/members/<int:member_id>/', update_member_role, name='update_member_role'),
    path('<int:group_id>/rate/', rate_group, name='rate_group'),
    path('<int:group_id>/ratings/', list_group_ratings, name='list_group_ratings'),
    
    # Group Member endpoints
    path('members/', GroupMemberListCreateView.as_view(), name='group_member_list_create'),
    path('members/<int:pk>/', GroupMemberDetailView.as_view(), name='group_member_detail'),
]