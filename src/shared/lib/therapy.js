import { THERAPY_LABELS } from '@/shared/constants/roles';
import { ActivityIcon, BookIcon, FileIcon, HandIcon, MessageIcon } from '@/shared/components/icons';

// How each therapy is named and coloured in the parent portal.
const SHORT = { speech: 'Speech', ot: 'Occupational', pt: 'Physiotherapy', special_educator: 'Special Education', aba: 'ABA' };
const ICONS = { speech: MessageIcon, ot: HandIcon, pt: ActivityIcon, special_educator: BookIcon };

export const therapyShort = (therapy) => SHORT[therapy] ?? 'Care team';
export const therapyName = (therapy) => THERAPY_LABELS[therapy] ?? 'Care team';
// CSS class that sets --tone / --tone-soft (see caregiver.css). Reports with no therapy use "general".
export const toneClass = (therapy) => `tone--${ICONS[therapy] ? therapy : 'general'}`;
export const therapyIcon = (therapy) => ICONS[therapy] ?? FileIcon;

// "Dr. Priya Nair" -> "Priya", "Aarav Patil" -> "Aarav"
export const firstName = (name = '') => name.replace(/^Dr\.\s*/, '').split(' ')[0];
