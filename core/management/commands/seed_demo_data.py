from django.core.management.base import BaseCommand
from facilities.models import Facility


class Command(BaseCommand):
    help = 'Seed the database with facilities for AIT PeerConnect.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing facilities before seeding.',
        )

    def handle(self, *args, **options):
        if options.get('clear'):
            self.stdout.write('Clearing existing facilities...')
            Facility.objects.all().delete()

        self.stdout.write('Seeding facilities...')
        
        # Department Study Rooms - First come first serve (approval_required=False)
        self.stdout.write('Creating Department Study Rooms...')
        dept_room = Facility.objects.create(
            name='CS Department Study Room',
            type='room',
            capacity=10,
            location='CS Department Building',
            approval_required=False  # First come first serve
        )
        self.stdout.write(f"✓ Created: {dept_room.name} (First-Come-First-Serve)")
        
        # Library Booking Rooms - Requires approval
        self.stdout.write('\nCreating Library Booking Rooms...')
        
        # Room No. 1-10, 13-15: Minimum 2 user IDs (Regular), Minimum 4 user IDs (Exam periods)
        small_rooms = []
        room_numbers = list(range(1, 11)) + [13, 14, 15]  # 1-10, 13-15
        for room_num in room_numbers:
            room = Facility.objects.create(
                name=f'Library Study Room {room_num}',
                type='library',
                capacity=4,  # Minimum 2 IDs regular, 4 during exams
                location=f'Library - Room {room_num}',
                approval_required=True  # Requires approval
            )
            small_rooms.append(room)
            self.stdout.write(f"✓ Created: {room.name} (Min 2 users, 4 during exams)")
        
        # Room No. 11-12, 16: Minimum 4 user IDs (Regular), Minimum 8 user IDs (Exam periods)
        large_rooms = []
        room_numbers = [11, 12, 16]
        for room_num in room_numbers:
            room = Facility.objects.create(
                name=f'Library Study Room {room_num}',
                type='library',
                capacity=8,  # Minimum 4 IDs regular, 8 during exams
                location=f'Library - Room {room_num}',
                approval_required=True  # Requires approval
            )
            large_rooms.append(room)
            self.stdout.write(f"✓ Created: {room.name} (Min 4 users, 8 during exams)")
        
        # Summary
        total_facilities = Facility.objects.count()
        self.stdout.write('\n' + '='*60)
        self.stdout.write('Facility Seeding Complete!')
        self.stdout.write('='*60)
        self.stdout.write(f"\nTotal Facilities Created: {total_facilities}")
        self.stdout.write(f"  - Department Study Rooms (First-Come-First-Serve): 1")
        self.stdout.write(f"  - Library Study Rooms (Approval Required): {len(small_rooms) + len(large_rooms)}")
        self.stdout.write(f"    * Small Rooms (1-10, 13-15): {len(small_rooms)}")
        self.stdout.write(f"    * Large Rooms (11-12, 16): {len(large_rooms)}")
        self.stdout.write('\nNote: Library rooms redirect to https://apps2.ait.ac.th/librarybooking/groupstudy')
        self.stdout.write('\nTo run: python manage.py seed_demo_data [--clear]')
