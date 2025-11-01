# AIT Peer Connect API Documentation

## Overview
This document describes the API endpoints for the AIT Peer Connect system, including group member role management and dashboard functionality.

## Authentication
All endpoints require authentication with a valid JWT token in the Authorization header:
```
Authorization: Bearer <access_token>
```

## Permissions
- **Admin users**: Can manage all groups
- **Group creators**: Can manage their own groups
- **Regular users**: Cannot manage group member roles

## Endpoints

### 1. Promote Member to Mentor
**Endpoint:** `POST /api/groups/{group_id}/members/{member_id}/promote/`

**Description:** Promotes a regular group member to mentor role.

**Parameters:**
- `group_id` (int): The ID of the study group
- `member_id` (int): The ID of the group member to promote

**Request Body:** None required

**Response:**
```json
{
  "message": "Successfully promoted {username} to mentor.",
  "membership": {
    "id": 123,
    "user": 456,
    "username": "john_doe",
    "group": 789,
    "role_in_group": "mentor",
    "created_at": "2025-11-02T10:00:00Z",
    "updated_at": "2025-11-02T11:00:00Z"
  }
}
```

**Error Responses:**
- `403 Forbidden`: User doesn't have permission to manage group members
- `404 Not Found`: Member not found in this group
- `400 Bad Request`: Member cannot be promoted (not a regular member)

---

### 2. Demote Mentor to Member
**Endpoint:** `POST /api/groups/{group_id}/members/{member_id}/demote/`

**Description:** Demotes a mentor to regular member role.

**Parameters:**
- `group_id` (int): The ID of the study group
- `member_id` (int): The ID of the group member to demote

**Request Body:** None required

**Response:**
```json
{
  "message": "Successfully demoted {username} to regular member.",
  "membership": {
    "id": 123,
    "user": 456,
    "username": "john_doe",
    "group": 789,
    "role_in_group": "member",
    "created_at": "2025-11-02T10:00:00Z",
    "updated_at": "2025-11-02T11:00:00Z"
  }
}
```

**Error Responses:**
- `403 Forbidden`: User doesn't have permission to manage group members
- `404 Not Found`: Member not found in this group
- `400 Bad Request`: Member cannot be demoted (not a mentor)

---

### 3. Update Member Role (Generic)
**Endpoint:** `PATCH /api/groups/{group_id}/members/{member_id}/`

**Description:** Generic endpoint to update a group member's role.

**Parameters:**
- `group_id` (int): The ID of the study group
- `member_id` (int): The ID of the group member to update

**Request Body:**
```json
{
  "role_in_group": "member" | "mentor"
}
```

**Response:**
```json
{
  "message": "Successfully updated {username}'s role to {role}.",
  "membership": {
    "id": 123,
    "user": 456,
    "username": "john_doe",
    "group": 789,
    "role_in_group": "mentor",
    "created_at": "2025-11-02T10:00:00Z",
    "updated_at": "2025-11-02T11:00:00Z"
  }
}
```

**Error Responses:**
- `403 Forbidden`: User doesn't have permission to manage group members
- `404 Not Found`: Member not found in this group
- `400 Bad Request`: Invalid role or cannot change admin roles

## Business Logic

### Role Hierarchy
- **Admin**: Cannot be demoted, highest privilege level
- **Mentor**: Can be promoted from member, can be demoted to member
- **Member**: Can be promoted to mentor, default role for new members

### Permission Rules
1. Only admin users (global role) or group creators can promote/demote members
2. Admin group members cannot have their roles changed
3. Only regular members can be promoted to mentor
4. Only mentors can be demoted to regular member
5. Cannot promote directly to admin role (admins are set when group is created)

### Notifications
- Users receive notifications when their role is changed
- Notifications include the group name and new role

### Audit Logging
- All role changes are logged in the audit system
- Logs include the user who made the change, the affected user, and the details

## Frontend Integration

The frontend Angular service includes these methods:

```typescript
// Promote member to mentor
promoteMemberToMentor(groupId: number, memberId: number): Observable<{message: string, membership: GroupMember}>

// Demote mentor to member  
demoteMentorToMember(groupId: number, memberId: number): Observable<{message: string, membership: GroupMember}>

// Generic role update
updateMemberRole(groupId: number, memberId: number, newRole: 'member' | 'mentor'): Observable<{message: string, membership: GroupMember}>
```

## UI Features

### Admin Indicators
- Admin users see "Admin privileges" badge in group details
- Promote/demote buttons appear for eligible members
- Visual distinction between member roles (Member, Mentor, Admin)

### User Experience
- Confirmation dialogs before role changes
- Success/error messages with clear feedback
- Real-time UI updates after role changes
- Responsive design for mobile devices

## Dashboard API Endpoints

### 1. User Dashboard Statistics
**Endpoint:** `GET /api/dashboard/stats/`

**Description:** Get comprehensive dashboard statistics for the authenticated user including groups, bookings, notifications, and activity data.

**Authentication:** Required (JWT Bearer token)

**Response:**
```json
{
  "user_stats": {
    "user_info": {
      "username": "john_doe",
      "email": "john@example.com",
      "role": "student",
      "program_department": "Computer Science",
      "academic_interests": "AI, Machine Learning",
      "member_since": "2024-01-15"
    }
  },
  "group_stats": {
    "total_groups_joined": 5,
    "groups_as_member": 3,
    "groups_as_admin": 1,
    "groups_as_mentor": 1,
    "groups_created": 2,
    "recent_groups": [
      {
        "name": "AI Study Group",
        "role": "admin",
        "joined_date": "2024-10-15",
        "subject_tags": ["AI", "Machine Learning"]
      }
    ]
  },
  "booking_stats": {
    "total_bookings": 15,
    "upcoming_bookings": 3,
    "past_bookings": 12,
    "this_week_bookings": 2,
    "pending_bookings": 1,
    "confirmed_bookings": 2,
    "cancelled_bookings": 0,
    "completed_bookings": 12
  },
  "booking_details": {
    "recent_bookings": [...],
    "upcoming_bookings": [...]
  },
  "feedback_stats": {
    "total_feedback_given": 8,
    "average_rating_given": 4.2
  },
  "notification_stats": {
    "total_notifications": 25,
    "unread_notifications": 3,
    "recent_notifications": [...]
  },
  "recent_activity": {
    "bookings_last_30_days": 4,
    "groups_joined_last_30_days": 1,
    "feedback_given_last_30_days": 2
  },
  "facility_stats": {
    "most_used_facilities": [...]
  }
}
```

### 2. Quick Dashboard Stats
**Endpoint:** `GET /api/dashboard/quick-stats/`

**Description:** Get quick statistics for dashboard widgets/cards.

**Authentication:** Required (JWT Bearer token)

**Response:**
```json
{
  "total_groups": 5,
  "total_bookings": 15,
  "upcoming_bookings": 3,
  "unread_notifications": 3
}
```

### 3. System Overview (Admin Only)
**Endpoint:** `GET /api/dashboard/system-overview/`

**Description:** Get system-wide statistics for admin dashboard.

**Authentication:** Required (JWT Bearer token) + Admin role

**Response:**
```json
{
  "system_totals": {
    "total_users": 150,
    "total_groups": 45,
    "total_facilities": 12,
    "total_bookings": 350
  },
  "recent_activity": {
    "new_users_this_week": 8,
    "new_groups_this_week": 3,
    "new_bookings_this_week": 25
  },
  "booking_status_distribution": {
    "pending": 15,
    "confirmed": 45,
    "completed": 280,
    "cancelled": 10
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or missing JWT token
- `403 Forbidden`: Insufficient permissions (admin required for system overview)
- `500 Internal Server Error`: Server error during data retrieval

## Security Considerations

1. **Authentication Required**: All endpoints require valid JWT token
2. **Authorization Checks**: Permission validation on every request
3. **Role Validation**: Server-side validation of role transitions
4. **Audit Trail**: All changes are logged for accountability
5. **Error Handling**: Secure error messages without exposing sensitive data
6. **Data Privacy**: Users can only access their own dashboard data (except admin system overview)
