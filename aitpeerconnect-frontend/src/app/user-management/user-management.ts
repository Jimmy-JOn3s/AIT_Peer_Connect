import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../navbar/navbar';

interface Persona {
  name: string;
  role: string;
  details: string[];
  goals: string[];
  questions: string[];
  tech: string;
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
      title: 'Community Focus',
      body: 'AIT Peer Connect helps AIT students discover peer mentors, reserve collaborative spaces, and document shared learning workflows so that study groups can self-organize without needing multiple disjointed tools.'
    },
    {
      title: 'Desired Takeaways',
      body: 'Visitors should leave feeling that the platform is trustworthy, easy to navigate on any device, and offers immediate value through curated study groups and ready-to-book facilities.'
    },
    {
      title: 'Smartphone Expectations',
      body: 'Mobile users can browse magnet content, follow usage scenarios, join or create groups, and confirm bookings with the same clarity as on desktop thanks to responsive layouts.'
    }
  ];

  readonly userClasses = [
    {
      name: 'Learners',
      description: 'Undergraduate and graduate students searching for study groups, mentors, or quick facility bookings.'
    },
    {
      name: 'Mentors & Facilitators',
      description: 'Students or staff who moderate discussions, publish magnet content, and keep collaboration flowing.'
    },
    {
      name: 'Administrators',
      description: 'Program coordinators who ensure policies are respected, manage backups, and remove bozos when needed.'
    }
  ];

  readonly personas: Persona[] = [
    {
      name: 'Maya Singh',
      role: 'Graduate Student, Data Science (Age 24)',
      details: ['On-campus shared apartment', 'Scholarship stipend ~฿25,000/mo'],
      goals: ['Find machine learning partners before thesis defenses', 'Reserve lab space with reliable GPU machines'],
      questions: ['Which groups are active this week?', 'Can I trust the mentors listed in each cluster?'],
      tech: 'MacBook Air M2, fiber internet (300 Mbps)' 
    },
    {
      name: 'Phyo Min',
      role: 'Undergraduate Mentor, Software Engineering (Age 21)',
      details: ['Dormitory single room', 'Part-time income from tutoring'],
      goals: ['Advertise mentorship slots', 'Host weekend debugging clinics'],
      questions: ['How do I filter mentee requests?', 'What moderation tools do I get while leading chats?'],
      tech: 'Custom Windows desktop, campus Wi-Fi (dual band)'
    },
    {
      name: 'Dr. Rana Devi',
      role: 'Faculty Coordinator & Admin (Age 38)',
      details: ['Faculty housing with family', 'Department budget oversight'],
      goals: ['Ensure equitable access to facilities', 'Guarantee weekly database backups for compliance'],
      questions: ['What analytics show adoption by program?', 'How do I remove disruptive users quickly?'],
      tech: 'ThinkPad X1 Carbon, wired office connection with VPN'
    }
  ];

  readonly usageScenarios = [
    {
      user: 'Learner',
      steps: [
        'Skims magnet content that highlights trending analytics workshops.',
        'Joins a group, checks delegated mentor credentials, and books a free evening slot from a mobile phone.',
        'Receives smart reminders plus immediate search links for related threads.'
      ]
    },
    {
      user: 'Mentor',
      steps: [
        'Publishes a reusable workflow template, tags it for search, and opens Q&A comments.',
        'Uses bozo filter toggles to escalate disruptive replies then flags them for admin review.',
        'Checks collaborative metrics to keep magnet content fresh.'
      ]
    },
    {
      user: 'Administrator',
      steps: [
        'Monitors delegated moderation queues and resolves reported users.',
        'Triggers nightly Postgres dumps to the secure object store and validates integrity.',
        'Reviews sustainability checklist to spot gaps in collaboration or search coverage.'
      ]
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
        'Student services bulletin boards for study group flyers',
        'Department spreadsheets for facility reservations',
        'Phone trees or messaging apps managed manually by coordinators'
      ],
      summary: 'While low-cost, these approaches are fragmented, lack analytics, and provide no automated backup or moderation trail.'
    },
    online: {
      title: 'Online Alternatives',
      items: [
        'Generic Facebook/Discord groups with ad-driven feeds',
        'Commercial coworking schedulers without academic context',
        'Learning platforms that lack physical facility booking'
      ],
      summary: 'Existing communities rarely check all six sustainability elements and seldom integrate AIT-specific authentication or privacy terms.'
    }
  };

  readonly governance = {
    magnetSources: [
      'Weekly mentor features summarizing lab breakthroughs',
      'Auto-imported booking analytics that highlight demand trends',
      'Student-led recap blogs syndicated from key programs'
    ],
    ipRights: [
      'Developers retain copyright over the platform code under the team license.',
      'Student authors license educational artifacts to the community with attribution-required terms.',
      'Uploaded assets include consent clauses and revocation paths following AIT guidelines.'
    ],
    backups: 'Nightly encrypted snapshots replicate the Postgres database to the team’s private object storage bucket with 30-day retention and quarterly restore drills.'
  };
}
