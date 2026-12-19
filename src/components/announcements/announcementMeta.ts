import {
  AlertTriangle,
  CalendarClock,
  FilePlus2,
  Megaphone,
  RefreshCw,
} from 'lucide-react';
import type { AnnouncementPriority, AnnouncementType } from '@/types/domain';

export function getAnnouncementTypeIcon(type: AnnouncementType) {
  switch (type) {
    case 'exam':
      return CalendarClock;
    case 'new_material':
      return FilePlus2;
    case 'important':
      return AlertTriangle;
    case 'update':
      return RefreshCw;
    case 'general':
    default:
      return Megaphone;
  }
}

export function getAnnouncementTypeTone(
  type: AnnouncementType,
): 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  switch (type) {
    case 'exam':
      return 'warning';
    case 'new_material':
      return 'success';
    case 'important':
      return 'danger';
    case 'update':
      return 'info';
    case 'general':
    default:
      return 'primary';
  }
}

export function getAnnouncementPriorityTone(
  priority: AnnouncementPriority,
): 'neutral' | 'warning' | 'danger' {
  switch (priority) {
    case 'urgent':
      return 'danger';
    case 'important':
      return 'warning';
    case 'normal':
    default:
      return 'neutral';
  }
}
