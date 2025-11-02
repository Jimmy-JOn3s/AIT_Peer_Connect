from django.urls import path
from .views import ping, test_db_connection, run_migrations, health_check

urlpatterns = [
    # Utility endpoints
    path('ping/', ping, name='ping'),
    path('test-db/', test_db_connection, name='test_db_connection'),
    path('migrate/', run_migrations, name='run_migrations'),
    path('health/', health_check, name='health_check'),
]