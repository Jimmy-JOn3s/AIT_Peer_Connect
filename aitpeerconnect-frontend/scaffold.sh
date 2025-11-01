#!/bin/bash

# Services
ng generate service services/user --skip-tests
ng generate service services/study-group --skip-tests
ng generate service services/facility --skip-tests
ng generate service services/booking --skip-tests
ng generate service services/notification --skip-tests
ng generate service services/feedback --skip-tests

# User Components
ng generate component users/profile --skip-tests
ng generate component users/user-list --skip-tests
ng generate component users/user-edit --skip-tests

# Study Group Components
ng generate component groups/group-list --skip-tests
ng generate component groups/group-detail --skip-tests
ng generate component groups/group-form --skip-tests
ng generate component groups/group-members --skip-tests

# Facility Components
ng generate component facilities/facility-list --skip-tests
ng generate component facilities/facility-detail --skip-tests
ng generate component facilities/available-facilities --skip-tests

# Booking Components
ng generate component bookings/booking-list --skip-tests
ng generate component bookings/booking-form --skip-tests
ng generate component bookings/booking-detail --skip-tests
ng generate component bookings/my-bookings --skip-tests

# Notification Components
ng generate component notifications/notification-center --skip-tests
ng generate component notifications/notification-list --skip-tests

# Feedback Components
ng generate component feedback/feedback-form --skip-tests
ng generate component feedback/feedback-list --skip-tests

# Shared Components
ng generate component shared/navbar --skip-tests
ng generate component shared/dashboard --skip-tests
ng generate component shared/footer --skip-tests
ng generate component shared/loading --skip-tests
ng generate component shared/error --skip-tests

# Guards
ng generate guard guards/auth --skip-tests
ng generate guard guards/role --skip-tests

# Create models directory
mkdir -p src/app/models

echo "Scaffolding complete!"