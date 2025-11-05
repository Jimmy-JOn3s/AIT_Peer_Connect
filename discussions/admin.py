from django.contrib import admin
from .models import Discussion, Comment, DiscussionRating


@admin.register(Discussion)
class DiscussionAdmin(admin.ModelAdmin):
    list_display = ('title', 'group', 'author', 'status', 'created_at')
    search_fields = ('title', 'body')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('discussion', 'author', 'is_approved', 'created_at')
    list_filter = ('is_approved',)


@admin.register(DiscussionRating)
class DiscussionRatingAdmin(admin.ModelAdmin):
    list_display = ('discussion', 'user', 'rating', 'created_at')
