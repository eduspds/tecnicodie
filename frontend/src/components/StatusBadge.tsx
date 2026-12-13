'use client';

import { useOptions } from '@/components/OptionsContext';
import {
  DEMAND_PRIORITY_COLORS,
  DEMAND_PRIORITY_LABELS,
  SAC_STATUS_COLORS,
  SAC_STATUS_LABELS,
  getDueDateBadge,
  type DemandPriority,
  type DemandStatus,
  type SacStatus,
} from '@/lib/types';

export function DemandStatusBadge({ status }: { status: DemandStatus }) {
  const { getLabel, getBadgeClass } = useOptions();
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${getBadgeClass('DEMAND_STATUS', status)}`}
    >
      {getLabel('DEMAND_STATUS', status)}
    </span>
  );
}

export function DemandPriorityBadge({ priority }: { priority: DemandPriority }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${DEMAND_PRIORITY_COLORS[priority]}`}
    >
      {DEMAND_PRIORITY_LABELS[priority]}
    </span>
  );
}

export function SacStatusBadge({
  hasSac,
  sacStatus,
  showPrefix = true,
}: {
  hasSac: boolean;
  sacStatus: SacStatus;
  showPrefix?: boolean;
}) {
  if (!hasSac || sacStatus === 'NONE') return null;
  const normalized: SacStatus = sacStatus === 'IN_ANALYSIS' ? 'PENDING' : sacStatus;
  const label = SAC_STATUS_LABELS[normalized];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${SAC_STATUS_COLORS[normalized]}`}
    >
      {showPrefix ? `SAC: ${label}` : label}
    </span>
  );
}

export function DueDateBadge({
  dueDate,
  status,
}: {
  dueDate?: string | null;
  status?: DemandStatus;
}) {
  const badge = getDueDateBadge(dueDate, status);
  if (!badge) return null;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}
