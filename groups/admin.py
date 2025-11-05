from django.contrib import admin
from .models import StudyGroup, GroupMember, GroupRating


@admin.register(StudyGroup)
class StudyGroupAdmin(admin.ModelAdmin):
	list_display = ('name', 'created_by', 'created_at')
	search_fields = ('name', 'subject_tags')


@admin.register(GroupMember)
class GroupMemberAdmin(admin.ModelAdmin):
	list_display = ('user', 'group', 'role_in_group', 'created_at')
	list_filter = ('role_in_group',)


@admin.register(GroupRating)
class GroupRatingAdmin(admin.ModelAdmin):
	list_display = ('group', 'user', 'rating', 'created_at')
	search_fields = ('user__username', 'group__name')