'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getToken, optionsApi } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  CONTACT_ROLE_LABELS,
  DEMAND_CATEGORY_LABELS,
  DEMAND_CHANNEL_LABELS,
  DEMAND_STATUS_COLORS,
  DEMAND_STATUS_LABELS,
  KNOWLEDGE_CATEGORY_LABELS,
  OPTION_COLOR_CLASSES,
  REQUESTER_TYPE_LABELS,
  type AppOption,
  type OptionGroup,
} from '@/lib/types';

interface OptionsContextValue {
  options: AppOption[];
  loading: boolean;
  getGroup: (group: OptionGroup) => AppOption[];
  getLabel: (group: OptionGroup, value: string) => string;
  getBadgeClass: (group: OptionGroup, value: string) => string;
  reloadOptions: () => Promise<void>;
}

const FALLBACK_LABELS: Record<OptionGroup, Record<string, string>> = {
  DEMAND_STATUS: DEMAND_STATUS_LABELS,
  DEMAND_CATEGORY: DEMAND_CATEGORY_LABELS,
  DEMAND_CHANNEL: DEMAND_CHANNEL_LABELS,
  REQUESTER_TYPE: REQUESTER_TYPE_LABELS,
  CONTACT_ROLE: CONTACT_ROLE_LABELS,
  KNOWLEDGE_CATEGORY: KNOWLEDGE_CATEGORY_LABELS,
};

function buildFallbackOptions(group: OptionGroup): AppOption[] {
  return Object.entries(FALLBACK_LABELS[group]).map(([value, label], index) => ({
    id: `${group}_${value}`,
    group,
    value,
    label,
    color: group === 'DEMAND_STATUS' && value === 'RESOLVED' ? 'emerald' : 'slate',
    sortOrder: value === 'RESOLVED' ? 999 : index + 1,
    isSystem: group === 'DEMAND_STATUS' && value === 'RESOLVED',
  }));
}

const OptionsContext = createContext<OptionsContextValue>({
  options: [],
  loading: false,
  getGroup: (group) => buildFallbackOptions(group),
  getLabel: (group, value) => FALLBACK_LABELS[group][value] || value,
  getBadgeClass: (_group, value) => DEMAND_STATUS_COLORS[value] || OPTION_COLOR_CLASSES.slate,
  reloadOptions: async () => {},
});

export function OptionsProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setHasToken(Boolean(getToken()));
  }, []);

  const { data: options = [], isPending } = useQuery({
    queryKey: queryKeys.options.all,
    queryFn: () => optionsApi.list(),
    enabled: hasToken,
    staleTime: 10 * 60 * 1000,
  });

  const reloadOptions = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.options.all });
  }, [queryClient]);

  const value = useMemo<OptionsContextValue>(() => {
    const getGroup = (group: OptionGroup): AppOption[] => {
      const items = options.filter((o) => o.group === group);
      if (items.length > 0) return items;
      return buildFallbackOptions(group);
    };

    const getLabel = (group: OptionGroup, val: string): string => {
      const found = options.find((o) => o.group === group && o.value === val);
      if (found) return found.label;
      return FALLBACK_LABELS[group][val] || val;
    };

    const getBadgeClass = (group: OptionGroup, val: string): string => {
      const found = options.find((o) => o.group === group && o.value === val);
      if (found) {
        return OPTION_COLOR_CLASSES[found.color] || OPTION_COLOR_CLASSES.slate;
      }
      if (group === 'DEMAND_STATUS' && DEMAND_STATUS_COLORS[val]) {
        return DEMAND_STATUS_COLORS[val];
      }
      return OPTION_COLOR_CLASSES.slate;
    };

    return {
      options,
      loading: hasToken && isPending,
      getGroup,
      getLabel,
      getBadgeClass,
      reloadOptions,
    };
  }, [options, hasToken, isPending, reloadOptions]);

  return <OptionsContext.Provider value={value}>{children}</OptionsContext.Provider>;
}

export function useOptions() {
  return useContext(OptionsContext);
}
