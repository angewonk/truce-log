import type { AccusedTarget, IncidentCategory, VerdictType } from '../types';
import heroIllustration from '../assets/images/hero_couple_calendar_1798545728485.jpg';
import emptyIllustration from '../assets/images/empty_peaceful_calendar_1798545728950.jpg';

export const HERO_ILLUSTRATION = heroIllustration;
export const EMPTY_ILLUSTRATION = emptyIllustration;

export const FIELD_LIMITS = {
  roomName: 60,
  roomMotto: 120,
  displayName: 60,
  nickname: 32,
  incidentTitle: 80,
  incidentNotes: 600,
  incidentLocation: 60,
  defenseNote: 500,
  peaceOffering: 80,
  email: 160,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export interface CategoryMeta {
  id: IncidentCategory;
  label: string;
  shortLabel: string;
  tagline: string;
  textClass: string;
  bgSoftClass: string;
  dotColor: string;
  barColor: string;
  borderActiveClass: string;
  weight: number;
}

export const CATEGORY_META: Record<IncidentCategory, CategoryMeta> = {
  annoy: {
    id: 'annoy',
    label: 'Annoyed Me',
    shortLabel: 'Annoyed',
    tagline: 'Pet peeves & low-level chaos',
    textClass: 'text-[#B45309]',
    bgSoftClass: 'bg-[#FEF3C7]',
    dotColor: '#D97706',
    barColor: '#D97706',
    borderActiveClass: 'border-[#D97706] bg-[#FFFBEB]',
    weight: 1,
  },
  fight: {
    id: 'fight',
    label: 'Tried to Fight Me',
    shortLabel: 'Fight',
    tagline: 'Debates, pillow wars & hangry standoffs',
    textClass: 'text-[#C2410C]',
    bgSoftClass: 'bg-[#FFEDD5]',
    dotColor: '#EA580C',
    barColor: '#EA580C',
    borderActiveClass: 'border-[#EA580C] bg-[#FFF7ED]',
    weight: 2.5,
  },
  kill: {
    id: 'kill',
    label: 'Tried to Kill Me',
    shortLabel: 'Kill Attempt',
    tagline: 'Dramatic crimes & lethal side-eye',
    textClass: 'text-[#BE123C]',
    bgSoftClass: 'bg-[#FFE4E6]',
    dotColor: '#E11D48',
    barColor: '#E11D48',
    borderActiveClass: 'border-[#E11D48] bg-[#FFF1F2]',
    weight: 4,
  },
  truce: {
    id: 'truce',
    label: 'Peaceful Truce',
    shortLabel: 'Truce',
    tagline: 'Good vibes, snacks & zero drama',
    textClass: 'text-[#047857]',
    bgSoftClass: 'bg-[#D1FAE5]',
    dotColor: '#059669',
    barColor: '#059669',
    borderActiveClass: 'border-[#059669] bg-[#ECFDF5]',
    weight: -1.5,
  },
};

export const CATEGORY_LIST: IncidentCategory[] = ['annoy', 'fight', 'kill', 'truce'];

export const SEVERITY_LABELS: Record<number, string> = {
  1: 'Mild sigh',
  2: 'Side-eye',
  3: 'Dramatic',
  4: 'Call HR',
  5: 'Witness protection',
};

export const ACCUSED_LABELS: Record<AccusedTarget, string> = {
  partner: 'My partner',
  self: 'Myself (confession)',
  both: 'Mutual chaos',
};

export const VERDICT_META: Record<VerdictType, { label: string; short: string }> = {
  guilty: { label: 'Guilty', short: 'Guilty' },
  petty: { label: 'Too petty', short: 'Petty' },
  worth_it: { label: 'Worth it', short: 'Worth it' },
  forgiven: { label: 'Forgiven', short: 'Forgiven' },
  drama: { label: 'Peak drama', short: 'Drama' },
};

export const VERDICT_LIST: VerdictType[] = ['guilty', 'petty', 'worth_it', 'forgiven', 'drama'];

export const QUICK_PRESETS: Array<{
  title: string;
  category: IncidentCategory;
  severity: number;
  location: string;
}> = [
  { title: 'Cold feet ambush under the blanket', category: 'kill', severity: 4, location: 'Bedroom' },
  { title: 'Said "I am fine" when clearly not fine', category: 'fight', severity: 3, location: 'Living Room' },
  { title: 'Ate the fries she said she did not want', category: 'annoy', severity: 2, location: 'Car' },
  { title: 'Brake-checked my soul in traffic', category: 'kill', severity: 5, location: 'Passenger Seat' },
  { title: 'Started a debate at 1:30 AM', category: 'fight', severity: 3, location: 'Bedroom' },
  { title: 'Left 32 browser tabs and empty mugs', category: 'annoy', severity: 1, location: 'Kitchen' },
  { title: 'Brought surprise iced coffee & truce', category: 'truce', severity: 1, location: 'Home' },
  { title: 'Survived IKEA without breaking up', category: 'truce', severity: 1, location: 'IKEA' },
];

export const PEACE_OFFERING_SUGGESTIONS: string[] = [
  'Iced matcha run',
  'Foot massage (15 min)',
  'Tacos & zero complaints',
  'Full TV remote control',
  'Dishwashing duty tonight',
  'Back scratch truce',
];
