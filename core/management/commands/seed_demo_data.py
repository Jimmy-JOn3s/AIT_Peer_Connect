from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth import get_user_model

from facilities.models import Facility
from groups.models import StudyGroup, GroupMember, GroupRating
from bookings.models import Booking
from discussions.models import Discussion, Comment, DiscussionRating

import random
from datetime import timedelta


class Command(BaseCommand):
    help = 'Seed the database with demo/fake data for local demos and testing.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing demo objects for the models touched before seeding.',
        )

    def handle(self, *args, **options):
        User = get_user_model()

        if options.get('clear'):
            self.stdout.write('Clearing existing demo data...')
            # Remove ratings, comments, discussions, bookings, memberships, groups, facilities and demo users
            DiscussionRating.objects.all().delete()
            GroupRating.objects.all().delete()
            Comment.objects.all().delete()
            Discussion.objects.all().delete()
            Booking.objects.all().delete()
            GroupMember.objects.all().delete()
            StudyGroup.objects.all().delete()
            Facility.objects.all().delete()
            # Note: We do NOT delete all users; only those created by this script (email contains +demo)
            User.objects.filter(email__icontains='+demo').delete()

        self.stdout.write('Seeding demo users...')

        demo_users = []
        # Create at least 10 demo users
        base_names = [
            ('alice+demo@example.com', 'alice', 'Alice', 'Anderson'),
            ('bob+demo@example.com', 'bob', 'Bob', 'Brown'),
            ('carol+demo@example.com', 'carol', 'Carol', 'Clark'),
            ('dave+demo@example.com', 'dave', 'Dave', 'Dawson'),
            ('eve+demo@example.com', 'eve', 'Eve', 'Evans'),
            ('frank+demo@example.com', 'frank', 'Frank', 'Foster'),
            ('grace+demo@example.com', 'grace', 'Grace', 'Green'),
            ('heidi+demo@example.com', 'heidi', 'Heidi', 'Hunt'),
            ('ivan+demo@example.com', 'ivan', 'Ivan', 'Iverson'),
            ('judy+demo@example.com', 'judy', 'Judy', 'Jones'),
        ]

        for email, username, first, last in base_names:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'username': username,
                    'first_name': first,
                    'last_name': last,
                    'is_active': True,
                }
            )
            # set a known password for demos
            user.set_password('demo1234')
            user.save()
            demo_users.append(user)

        self.stdout.write(f"Created {len(demo_users)} demo users")

        self.stdout.write('Seeding demo facilities...')
        facilities_data = [
            ('Quiet Study Room 101', 'room', 4, 'Building A - Floor 1'),
            ('Computer Lab A', 'lab', 24, 'Building B - Lab Wing'),
            ('Main Library - Group Area', 'library', 12, 'Central Library'),
            ('Conference Room C', 'conference', 8, 'Admin Block'),
        ]

        facilities = []
        for name, ftype, cap, location in facilities_data:
            f, _ = Facility.objects.get_or_create(
                name=name,
                defaults={'type': ftype, 'capacity': cap, 'location': location}
            )
            facilities.append(f)

        self.stdout.write(f"Created/verified {len(facilities)} facilities")

        self.stdout.write('Seeding demo study groups and memberships...')
        groups = []
        num_groups = 5
        # Ensure we have at least num_groups creators available
        for i in range(num_groups):
            creator = demo_users[i]
            group_name = f"Study Group {i+1} - {creator.first_name}"
            group, _ = StudyGroup.objects.get_or_create(
                name=group_name,
                defaults={'subject_tags': 'math,cs', 'created_by': creator}
            )
            groups.append(group)

        # add members and ensure the creator is an admin; ensure each group has at least 3 users
        for group in groups:
            creator = group.created_by
            GroupMember.objects.get_or_create(user=creator, group=group, defaults={'role_in_group': 'admin'})

            # pick additional members
            remaining = [u for u in demo_users if u != creator]
            selected = random.sample(remaining, k=2)  # ensure at least 2 more members
            for u in selected:
                GroupMember.objects.get_or_create(user=u, group=group)

            # Optionally add a few more members randomly
            extra = random.sample(remaining, k=1)
            for u in extra:
                GroupMember.objects.get_or_create(user=u, group=group)

        self.stdout.write(f"Created {len(groups)} groups and memberships")

        self.stdout.write('Seeding demo bookings (future 2-hour slots)...')
        bookings_created = 0
        now = timezone.now()
        # create bookings on subsequent days starting tomorrow 10:00-12:00
        for i, facility in enumerate(facilities):
            start = (now + timedelta(days=(i + 1))).replace(hour=10, minute=0, second=0, microsecond=0)
            end = start + timedelta(hours=2)
            # pick a random user and group
            user = random.choice(demo_users)
            group = random.choice(groups)
            try:
                booking = Booking.objects.create(
                    facility=facility,
                    user=user,
                    group=group,
                    start_time=start,
                    end_time=end,
                    status='confirmed',
                )
                bookings_created += 1
            except Exception as e:
                # If a booking cannot be created because of validation, skip and continue
                self.stderr.write(f"Skipped booking for {facility.name}: {e}")

        self.stdout.write(f"Created {bookings_created} bookings")

        # Add demo discussions, comments and ratings per group
        self.stdout.write('Seeding demo discussions, comments and ratings for groups...')
        discussions_created = 0
        comments_created = 0
        group_ratings_created = 0
        discussion_ratings_created = 0

        for group in groups:
            # gather group members
            members = list(User.objects.filter(groupmember__group=group).distinct())
            if not members:
                members = [group.created_by]

            # create 2 discussions per group
            for d_i in range(2):
                author = random.choice(members)
                discussion = Discussion.objects.create(
                    group=group,
                    title=f"Topic {d_i+1} for {group.name}",
                    body=f"Discussion {d_i+1} about study topics for {group.name}.",
                    author=author,
                    status='published'
                )
                discussions_created += 1

                # create 2 comments from other group members
                commenters = [m for m in members if m != author]
                for commenter in commenters[:2]:
                    Comment.objects.create(
                        discussion=discussion,
                        author=commenter,
                        body=f"Hi, I'm {commenter.first_name}. I think this topic is important.",
                        is_approved=True
                    )
                    comments_created += 1

                # add discussion ratings from up to 3 different members
                raters = commenters[:3] if len(commenters) >= 3 else commenters
                for r in raters:
                    # rating 3-5
                    rating_val = random.randint(3, 5)
                    DiscussionRating.objects.get_or_create(
                        discussion=discussion,
                        user=r,
                        defaults={'rating': rating_val}
                    )
                    discussion_ratings_created += 1

            # add group ratings from 3 random members
            raters = random.sample(members, k=min(5, max(3, len(members))))
            for r in raters:
                rating_val = random.randint(3, 5)
                GroupRating.objects.get_or_create(
                    group=group,
                    user=r,
                    defaults={'rating': rating_val, 'comment': 'Demo rating'}
                )
                group_ratings_created += 1

        self.stdout.write(f"Created {discussions_created} discussions, {comments_created} comments")
        self.stdout.write(f"Created {group_ratings_created} group ratings and {discussion_ratings_created} discussion ratings")

        # Summary
        self.stdout.write('\nDemo seed complete — summary:')
        self.stdout.write(f"Users: {User.objects.filter(email__icontains='+demo').count()}")
        self.stdout.write(f"Facilities: {Facility.objects.count()}")
        self.stdout.write(f"Groups: {StudyGroup.objects.count()}")
        self.stdout.write(f"Bookings: {Booking.objects.count()}")
        self.stdout.write(f"Discussions: {Discussion.objects.count()}")
        self.stdout.write(f"Comments: {Comment.objects.count()}")
        self.stdout.write(f"Group Ratings: {GroupRating.objects.count()}")
        self.stdout.write(f"Discussion Ratings: {DiscussionRating.objects.count()}")

        self.stdout.write('\nTo run: python manage.py seed_demo_data')
