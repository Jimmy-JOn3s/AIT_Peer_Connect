from django.test import TestCase
from rest_framework.test import APIClient
from django.urls import reverse
from authentication.models import User
from groups.models import StudyGroup, GroupMember


class DiscussionsWorkflowUAT(TestCase):
    def setUp(self):
        # Create users
        self.admin = User.objects.create_user(email='adminuser@example.com', password='pass', username='adminuser')
        self.mentor = User.objects.create_user(email='mentoruser@example.com', password='pass', username='mentoruser')
        self.member = User.objects.create_user(email='memberuser@example.com', password='pass', username='memberuser')

        # Create a group and membership
        self.group = StudyGroup.objects.create(name='Test Group', subject_tags='math,cs', created_by=self.admin)
        GroupMember.objects.create(user=self.admin, group=self.group, role_in_group='admin')
        GroupMember.objects.create(user=self.mentor, group=self.group, role_in_group='mentor')
        GroupMember.objects.create(user=self.member, group=self.group, role_in_group='member')

        self.client = APIClient()

    def test_discussion_comment_rating_flow(self):
        # Mentor creates a discussion (published) - only admin/mentor can create
        self.client.force_authenticate(user=self.mentor)
        resp = self.client.post('/api/discussions/', {
            'group': self.group.group_id,
            'title': 'Test Discussion',
            'body': 'This is a test discussion',
            'status': 'published'
        }, format='json')
        self.assertEqual(resp.status_code, 201)
        discussion_id = resp.data['id']

        # Member posts a comment
        self.client.force_authenticate(user=self.member)
        resp = self.client.post(f'/api/discussions/{discussion_id}/comments/', {'body': 'Nice post!'}, format='json')
        self.assertIn(resp.status_code, (200, 201))
        comment_id = resp.data.get('id') or resp.data.get('comment', {}).get('id')
        self.assertIsNotNone(comment_id)

        # Admin approves the comment
        self.client.force_authenticate(user=self.admin)
        resp = self.client.post(f'/api/discussions/{discussion_id}/comments/{comment_id}/approve/')
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.data['comment']['is_approved'])

        # Member rates the group
        self.client.force_authenticate(user=self.member)
        resp = self.client.post(f'/api/groups/{self.group.group_id}/rate/', {'rating': 4}, format='json')
        self.assertEqual(resp.status_code, 200)

        # Check average via group ratings endpoint
        resp = self.client.get(f'/api/groups/{self.group.group_id}/ratings/')
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data['average_rating'], 4)
