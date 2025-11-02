from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.db import connection
from django.core.management import call_command
from django.core.management.base import CommandError


@api_view(['GET'])
@permission_classes([AllowAny])
def ping(request):
    """Test API endpoint"""
    return Response({"message": "pong"})


@api_view(['GET'])
@permission_classes([AllowAny])
def test_db_connection(request):
    """Test database connection"""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"message": "Database connection successful!"})
    except Exception as e:
        return Response(
            {"error": f"Database connection failed: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([AllowAny])
def run_migrations(request):
    """Run Django migrations"""
    try:
        call_command('makemigrations')
        call_command('migrate')
        return Response({"message": "Migrations completed successfully!"})
    except CommandError as e:
        return Response(
            {"error": f"Migration failed: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Comprehensive health check endpoint"""
    try:
        # Check database connection
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        
        # Check if migrations are up to date
        from django.db.migrations.executor import MigrationExecutor
        executor = MigrationExecutor(connection)
        plan = executor.migration_plan(executor.loader.graph.leaf_nodes())
        
        return Response({
            "status": "healthy",
            "database": "connected",
            "migrations": "up_to_date" if not plan else "pending",
            "pending_migrations": len(plan) if plan else 0,
            "message": "All systems operational"
        })
    except Exception as e:
        return Response(
            {
                "status": "unhealthy",
                "error": str(e),
                "message": "System check failed"
            }, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )