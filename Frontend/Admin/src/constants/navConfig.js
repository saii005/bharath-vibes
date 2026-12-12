import {
  PlayCircle,
  Trophy,
  MessageCircle,
  Clock,
  BookOpenCheck,
  CreditCard,
  MessageSquare,
  LayoutDashboard,
  LayoutGrid,
  ClipboardCheck,
  Video,
  BarChart3
} from 'lucide-react';

/**
 * Navigation configurations for different user roles
 */
export const KID_NAV = [
  { to: '/kids/learn', label: 'Learn', icon: PlayCircle },
  { to: '/kids/rewards', label: 'My Rewards', icon: Trophy },
  { to: '/kids/messages', label: 'Ask Teacher', icon: MessageCircle }
];

export const PARENT_NAV = [
  { to: '/parents/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/parents/screen-time', label: 'Screen Time', icon: Clock },
  { to: '/parents/gradebook', label: 'Gradebook', icon: BookOpenCheck },
  { to: '/parents/messages', label: 'Messages', icon: MessageSquare },
  { to: '/parents/billing', label: 'Billing', icon: CreditCard }
];

export const TEACHER_NAV = [
  { to: '/teacher/curriculum', label: 'Curriculum Builder', icon: LayoutGrid },
  { to: '/teacher/grading', label: 'Grading Queue', icon: ClipboardCheck },
  { to: '/teacher/live', label: 'Live Sessions', icon: Video },
  { to: '/teacher/analytics', label: 'Cohort Analytics', icon: BarChart3 },
  { to: '/teacher/messages', label: 'Messages', icon: MessageSquare }
];

/**
 * Editorial Paper & Kinetic Ink Theme Palette
 */
export const COLORS = {
  cream: '#FBF4E8',
  paper: '#FFFAF1',
  navy: '#1B2440',
  night: '#141A30',
  saffron: '#E8946F',
  peach: '#F6B89A',
  green: '#3F8F5E',
  gold: '#D9A93A',
  white: '#FFFAF1',
};
