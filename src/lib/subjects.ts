import {
  Activity,
  Bone,
  Bug,
  ClipboardCheck,
  FlaskConical,
  Microscope,
  Pill,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';

export interface SubjectStyle {
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  accentVar: string;
  textVar: string;
  softVar: string;
}

export const SUBJECT_STYLES: Record<string, SubjectStyle> = {
  pathology: {
    label: 'Pathology',
    shortLabel: 'Patho',
    icon: ShieldAlert,
    accentVar: 'var(--subj-pathology)',
    textVar: 'var(--subj-pathology-text)',
    softVar: 'var(--subj-pathology-soft)',
  },
  anatomy: {
    label: 'Anatomy',
    shortLabel: 'Anat',
    icon: Bone,
    accentVar: 'var(--subj-anatomy)',
    textVar: 'var(--subj-anatomy-text)',
    softVar: 'var(--subj-anatomy-soft)',
  },
  pharmacology: {
    label: 'Pharmacology',
    shortLabel: 'Pharma',
    icon: Pill,
    accentVar: 'var(--subj-pharmacology)',
    textVar: 'var(--subj-pharmacology-text)',
    softVar: 'var(--subj-pharmacology-soft)',
  },
  physiology: {
    label: 'Physiology',
    shortLabel: 'Physio',
    icon: Activity,
    accentVar: 'var(--subj-physiology)',
    textVar: 'var(--subj-physiology-text)',
    softVar: 'var(--subj-physiology-soft)',
  },
  microbiology: {
    label: 'Microbiology',
    shortLabel: 'Micro',
    icon: FlaskConical,
    accentVar: 'var(--subj-microbiology)',
    textVar: 'var(--subj-microbiology-text)',
    softVar: 'var(--subj-microbiology-soft)',
  },
  histology: {
    label: 'Histology',
    shortLabel: 'Histo',
    icon: Microscope,
    accentVar: 'var(--subj-histology)',
    textVar: 'var(--subj-histology-text)',
    softVar: 'var(--subj-histology-soft)',
  },
  parasitology: {
    label: 'Parasitology',
    shortLabel: 'Para',
    icon: Bug,
    accentVar: 'var(--subj-parasitology)',
    textVar: 'var(--subj-parasitology-text)',
    softVar: 'var(--subj-parasitology-soft)',
  },
  clinical: {
    label: 'Clinical STIs',
    shortLabel: 'Clinical',
    icon: Stethoscope,
    accentVar: 'var(--subj-clinical)',
    textVar: 'var(--subj-clinical-text)',
    softVar: 'var(--subj-clinical-soft)',
  },
  predicted: {
    label: 'Predicted Pool',
    shortLabel: 'Predicted',
    icon: Sparkles,
    accentVar: 'var(--subj-predicted)',
    textVar: 'var(--subj-predicted-text)',
    softVar: 'var(--subj-predicted-soft)',
  },
  mock: {
    label: 'Mock Exams',
    shortLabel: 'Mock',
    icon: ClipboardCheck,
    accentVar: 'var(--subj-mock)',
    textVar: 'var(--subj-mock-text)',
    softVar: 'var(--subj-mock-soft)',
  },
  integrated: {
    label: 'Integrated',
    shortLabel: 'Case',
    icon: Stethoscope,
    accentVar: 'var(--subj-predicted)',
    textVar: 'var(--subj-predicted-text)',
    softVar: 'var(--subj-predicted-soft)',
  },
};

export function getSubjectStyle(subjectId: string): SubjectStyle {
  return SUBJECT_STYLES[subjectId.toLowerCase()] ?? SUBJECT_STYLES.integrated;
}
