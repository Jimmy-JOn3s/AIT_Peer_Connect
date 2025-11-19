import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../navbar/navbar';

interface Persona {
  picture: string;
  name: string;
  age: number;
  role: string;
  occupation: string;
  housing: string;
  income: string;
  shortTermGoals: string[];
  longTermGoals: string[];
  questions: string[];
  tech: string;
  personalNotes: string;
}

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  templateUrl: './user-management.html',
  styleUrls: ['./user-management.css']
})
export class UserManagementComponent {
  readonly today = new Date();
  readonly planHighlights = [
    {
      title: 'Main Purpose',
      body: 'AIT Peer Connect builds a strong, sustainable academic community driven by collaboration. The system ensures departmental and library resources are properly utilized and that students can easily access support, mentoring, and peer-led learning opportunities.'
    },
    {
      title: 'Value Proposition',
      body: 'Users gain access to opportunities for peer learning, structured mentoring, and cross-department collaboration. Whether to join study groups, get tutoring, collaborate across faculties, or organize academic meet-ups, AIT Peer Connect offers a unified platform for seamless communication and facility management.'
    },
    {
      title: 'Design Philosophy',
      body: 'The platform should feel Simple, Fast, Supportive, Clear and intuitive. Users should be able to achieve their goals with as few steps as possible and never feel lost while navigating the system.'
    }
  ];

  readonly userClasses = [
    {
      name: 'Students (Normal Users)',
      description: 'Browse or join study groups based on interests or academic needs.'
    },
    {
      name: 'Group Mentors',
      description: 'Conduct discussions, answer questions, and arrange facility bookings for study sessions.'
    },
    {
      name: 'Group Admins',
      description: 'Create groups, promote members to mentors, and manage discussions and bookings.'
    },
    {
      name: 'System Administrators (TAs / Department Admins)',
      description: 'Manage system-wide resources, create facilities, oversee bookings, and maintain audit logs.'
    }
  ];

  readonly personas: Persona[] = [
    {
      picture: 'https://media.istockphoto.com/id/871752462/th/%E0%B9%80%E0%B8%A7%E0%B8%84%E0%B9%80%E0%B8%95%E0%B8%AD%E0%B8%A3%E0%B9%8C/%E0%B8%95%E0%B8%B1%E0%B8%A7%E0%B9%81%E0%B8%97%E0%B8%99%E0%B8%AA%E0%B8%B5%E0%B9%80%E0%B8%97%E0%B8%B2%E0%B9%80%E0%B8%A3%E0%B8%B4%E0%B9%88%E0%B8%A1%E0%B8%95%E0%B9%89%E0%B8%99.jpg?s=612x612&w=0&k=20&c=tyMJr3k9fplFiEXnDbEi31ss7gZtRc7Sf0Q-KCQngOc=',
      name: 'Alex',
      age: 21,
      role: 'Student (Normal User)',
      occupation: 'MSc student',
      housing: 'Dorm resident',
      income: 'Limited student budget',
      shortTermGoals: [
        'Join study groups',
        'Find peers for assignments'
      ],
      longTermGoals: [
        'Build academic competence and strong study routine'
      ],
      questions: [
        'Which study groups should I join?',
        'Is there a room available for group study today?'
      ],
      tech: 'Budget laptop, Android phone, dorm Wi-Fi',
      personalNotes: 'Curious and enthusiastic but often overwhelmed during peak academic weeks.'
    },
    {
      picture: 'https://media.istockphoto.com/id/2060009001/th/%E0%B9%80%E0%B8%A7%E0%B8%84%E0%B9%80%E0%B8%95%E0%B8%AD%E0%B8%A3%E0%B9%8C/%E0%B8%AD%E0%B8%A7%E0%B8%95%E0%B8%B2%E0%B8%A3-%E0%B9%82%E0%B8%9B%E0%B8%A3%E0%B9%84%E0%B8%9F%E0%B8%A5%E0%B9%8C%E0%B8%9C%E0%B8%B9%E0%B9%89%E0%B9%83%E0%B8%8A%E0%B9%89-%E0%B9%84%E0%B8%AD%E0%B8%84%E0%B8%AD%E0%B8%99%E0%B8%9A%E0%B8%B8%E0%B8%84%E0%B8%84%E0%B8%A5-%E0%B8%A3%E0%B8%B9%E0%B8%9B%E0%B9%82%E0%B8%9B%E0%B8%A3%E0%B9%84%E0%B8%9F%E0%B8%A5%E0%B9%8C%E0%B8%AA%E0%B9%8D%E0%B8%B2%E0%B8%AB%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B9%82%E0%B8%9B%E0%B8%A3%E0%B9%84%E0%B8%9F%E0%B8%A5%E0%B9%8C%E0%B9%82%E0%B8%8B%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%A5%E0%B8%A1%E0%B8%B5%E0%B9%80%E0%B8%94%E0%B8%B5%E0%B8%A2-%E0%B9%84%E0%B8%AD%E0%B8%84%E0%B8%AD%E0%B8%99-%E0%B8%AA%E0%B8%81%E0%B8%A3%E0%B8%B5%E0%B8%99%E0%B9%80%E0%B8%8B%E0%B8%9F%E0%B9%80%E0%B8%A7%E0%B8%AD%E0%B8%A3.jpg?s=2048x2048&w=is&k=20&c=6ss4WY74jIumww31eS3UARE-tfwSqHKExGTvJNHLesM=',
      name: 'Priya',
      age: 24,
      role: 'Group Mentor',
      occupation: '2nd-year student, strong academic background',
      housing: 'On-campus apartment',
      income: 'Modest monthly stipend',
      shortTermGoals: [
        'Support juniors and help them understand complex topics'
      ],
      longTermGoals: [
        'Build leadership skills and contribute to the AIT community'
      ],
      questions: [
        'How can I organize discussions more efficiently?',
        'How can I book a study room for the weekend?'
      ],
      tech: 'Mid-range laptop, iPhone, stable Wi-Fi',
      personalNotes: 'Patient, responsible, and enjoys teaching.'
    },
    {
      picture: 'https://media.istockphoto.com/id/1934800957/th/%E0%B9%80%E0%B8%A7%E0%B8%84%E0%B9%80%E0%B8%95%E0%B8%AD%E0%B8%A3%E0%B9%8C/%E0%B8%AD%E0%B8%A7%E0%B8%95%E0%B8%B2%E0%B8%A3%E0%B8%97%E0%B8%B5%E0%B9%88%E0%B8%A7%E0%B9%88%E0%B8%B2%E0%B8%87%E0%B9%80%E0%B8%9B%E0%B8%A5%E0%B9%88%E0%B8%B2%E0%B8%82%E0%B8%AD%E0%B8%87%E0%B8%A1%E0%B8%99%E0%B8%B8%E0%B8%A9%E0%B8%A2%E0%B9%8C-%E0%B8%95%E0%B8%B1%E0%B8%A7%E0%B8%A2%E0%B8%B6%E0%B8%94%E0%B8%A0%E0%B8%B2%E0%B8%9E%E0%B9%80%E0%B8%A7%E0%B8%81%E0%B9%80%E0%B8%95%E0%B8%AD%E0%B8%A3%E0%B9%8C%E0%B8%AA%E0%B9%8D%E0%B8%B2%E0%B8%AB%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B9%80%E0%B8%84%E0%B8%A3%E0%B8%B7%E0%B8%AD%E0%B8%82%E0%B9%88%E0%B8%B2%E0%B8%A2%E0%B8%AA%E0%B8%B1%E0%B8%87%E0%B8%84%E0%B8%A1.jpg?s=2048x2048&w=is&k=20&c=RUJvhCH4tTsA7N_SSO9f5GXI2QUjqWY6AwbB0FkgYVM=',
      name: 'Dr. Kim',
      age: 34,
      role: 'System Administrator (TA / Dept Admin)',
      occupation: 'Department Teaching Assistant',
      housing: 'Off-campus',
      income: 'Standard TA salary',
      shortTermGoals: [
        'Maintain facility records',
        'Ensure fair room bookings'
      ],
      longTermGoals: [
        'Improve departmental management efficiency'
      ],
      questions: [
        'Are any facilities overbooked?',
        'Are mentors using the system correctly?'
      ],
      tech: 'High-performance laptop, tablet, office Wi-Fi',
      personalNotes: 'Efficient, detail-oriented, ensures the system runs smoothly.'
    }
  ];

  readonly usageScenarios = [
    {
      user: 'Student',
      problem: 'Needs a study group or collaborative partner.',
      steps: [
        'Logs in',
        'Browses available groups',
        'Joins a preferred group',
        'Participates in discussions'
      ],
      outcome: 'Gains peer support, access to mentors, and structured academic collaboration.'
    },
    {
      user: 'Mentor',
      problem: 'Needs to guide group members and arrange study sessions.',
      steps: [
        'Views group questions',
        'Creates a discussion thread',
        'Schedules a group study session',
        'Books a facility'
      ],
      outcome: 'Efficient mentoring workflow, clear communication, organized meetings.'
    },
    {
      user: 'Group Admin',
      problem: 'Needs to manage group members and maintain engagement.',
      steps: [
        'Creates the group',
        'Promotes interested students to mentors',
        'Monitors group activity',
        'Oversees bookings'
      ],
      outcome: 'Active, well-managed group with good learning dynamics.'
    },
    {
      user: 'System Admin',
      problem: 'Needs to manage departmental resources and ensure fair access.',
      steps: [
        'Adds new facilities',
        'Monitors audit logs',
        'Handles booking conflicts',
        'Resolves user reports'
      ],
      outcome: 'Smooth operation of the entire system and proper facility utilization.'
    }
  ];

  readonly sustainabilityChecklist = [
    { label: 'Magnet Content', detail: 'Mentor-authored study guides, downloadable lab workflows, and recap videos for every flagship course.' },
    { label: 'Collaboration', detail: 'Threaded comments, lightweight chat rooms, and pair-programming booking links tied to facilities.' },
    { label: 'Search & Browse', detail: 'Tag-based browsing, semantic search for groups, and filters for availability or interests.' },
    { label: 'Delegated Moderation', detail: 'Mentors can pin highlights, archive stale posts, and escalate issues directly to admins.' },
    { label: 'Bozo Filters', detail: 'Rate-limited posting, verified profiles, and strike-based suspensions to curb spam.' },
    { label: 'Extensibility', detail: 'Public API endpoints plus roadmap for integrating external LMS badges.' }
  ];

  readonly alternatives = {
    offline: {
      title: 'Offline Alternatives',
      items: [
        'Major reliance on personal contacts',
        'Word-of-mouth updates',
        'Bulletin board flyers',
        'Classroom discussions',
        'In-person requests at the department office'
      ],
      strengths: [
        'Simple',
        'Direct interpersonal communication',
        'No technological barrier'
      ],
      limitations: [
        'No real-time room availability tracking',
        'Users must physically check availability',
        'Information is scattered and unorganized',
        'Cannot scale for multiple groups',
        'Library booking system exists but is confusing to navigate'
      ],
      summary: 'AIT Peer Connect provides a centralized, intuitive, and accessible platform for all group collaboration and facility bookings. It modernizes the workflow, reduces confusion, and ensures that resources are used efficiently.'
    },
    online: {
      title: 'Online Alternatives',
      platforms: ['Facebook', 'Line groups', 'WhatsApp groups', 'Discord', 'Microsoft Teams'],
      strengths: [
        'Familiar interfaces',
        'Real-time chat',
        'Quick onboarding'
      ],
      weaknesses: [
        'Poor organization',
        'No integration with AIT resources',
        'No facility booking',
        'No mentor/admin workflow',
        'Information quickly becomes buried'
      ],
      summary: 'Existing tools lack structured mentoring, group management, facility integration, and fine-grained privileges (mentor, system admin, audit logs).'
    }
  };

  readonly governance = {
    magnetSources: [
      'CS department study groups',
      'Important departmental resources (e.g., Puffer server links)',
      'Library study room availability (manually synced)',
      'Course discussions and initial FAQ topics'
    ],
    maintenance: [
      'Department resources maintained by developers and TAs',
      'Library data sourced through their public booking interface',
      'Mentors and group admins keep discussions active'
    ],
    codeOwnership: 'The development team will make the project open source. Full rights will be granted to AIT for future use and modification.',
    userContent: 'AIT owns the content generated through the system. Users grant permission to host and reuse content within the platform.',
    licensing: 'An open-source license that allows academic and commercial use with proper attribution (e.g., MIT or Apache).',
    contributorRights: 'Contributors (students, mentors) maintain rights to their posts. Developers retain authorship of the code but grant AIT permanent usage rights.'
  };

  readonly backupPolicy = {
    database: 'PostgreSQL',
    frequency: 'Daily automated backups',
    retention: '7 days',
    storage: 'Azure Cloud Storage',
    description: 'All PostgreSQL database backups are performed daily through automated processes. Each backup is retained for 7 days, ensuring a full week of recovery points. Backups are securely stored in Azure Cloud Storage with encryption at rest and in transit, providing reliable disaster recovery capabilities.'
  };
}
