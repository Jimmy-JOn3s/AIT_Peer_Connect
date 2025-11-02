#!/usr/bin/env python3
"""
Database management utility script for AITPeerConnect
"""

import sys
import os
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'AITPeerConnect.settings')
django.setup()

from django.db import connection
from django.core.management import call_command
from authentication.models import User


def test_connection():
    """Test database connection"""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return True
    except Exception as e:
        print(f"Database connection error: {e}")
        return False


def create_all_tables():
    """Run Django migrations to create tables"""
    try:
        call_command('migrate', verbosity=0)
        return True
    except Exception as e:
        print(f"Migration error: {e}")
        return False


def main():
    print("🔧 AITPeerConnect Database Management Utility")
    print("=" * 50)
    
    # Test database connection
    print("\n1️⃣  Testing database connection...")
    if test_connection():
        print("✅ Database connection successful!")
    else:
        print("❌ Database connection failed!")
        return
    
    # Create tables
    print("\n2️⃣  Creating database tables...")
    if create_all_tables():
        print("✅ Tables created successfully!")
    else:
        print("❌ Failed to create tables!")
        return
    
    # Create a sample user
    print("\n3️⃣  Creating a sample user...")
    sample_user = UserCRUD.create_user(
        username="johndoe",
        email="john.doe@example.com",
        first_name="John",
        last_name="Doe",
        bio="This is a sample user for testing.",
        is_active=True
    )
    
    if sample_user:
        print(f"✅ Sample user created: {sample_user}")
        print(f"📊 User data: {sample_user.to_dict()}")
    else:
        print("❌ Failed to create sample user!")
    
    # Get user count
    print(f"\n4️⃣  Total users in database: {UserCRUD.count_users()}")
    
    print("\n🎉 Database setup complete!")
    print("\nAvailable API endpoints:")
    print("- GET  /api/ping/                     - Test API")
    print("- GET  /api/test-db/                  - Test database connection")
    print("- POST /api/create-tables/            - Create database tables")
    print("- GET  /api/users/                    - List all users")
    print("- POST /api/users/                    - Create new user")
    print("- GET  /api/users/{id}/               - Get user by ID")
    print("- PUT  /api/users/{id}/               - Update user")
    print("- DELETE /api/users/{id}/             - Delete user")
    print("- GET  /api/users/search/?q=term      - Search users")
    print("- PATCH /api/users/{id}/soft-delete/  - Soft delete user")


def reset_database():
    """Reset the database by dropping and recreating all tables"""
    print("🔄 Resetting database...")
    
    if drop_all_tables():
        print("✅ Tables dropped successfully!")
    else:
        print("❌ Failed to drop tables!")
        return
    
    if create_all_tables():
        print("✅ Tables recreated successfully!")
    else:
        print("❌ Failed to recreate tables!")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "reset":
        reset_database()
    else:
        main()
