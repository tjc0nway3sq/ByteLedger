import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSettings, saveSettings, clearAllData, exportSnapshot, importSnapshot } from '@/lib/db';
import type { Settings } from '@shared/schema';
import { downloadCSV } from '@/lib/csv-parser';

const DEFAULT_SETTINGS: Settings = {
  walletAddresses: [],
  defaultCurrency: 'GBP',
  priceProvider: 'coingecko',
  annualExemptAmount: 3000,
  basicRateCGT: 10,
  higherRateCGT: 20,
  theme: 'light',
};

export function useSettings() {
  return useQuery({
    queryKey: ['/api/settings'],
    queryFn: async () => {
      const settings = await getSettings();
      return settings || DEFAULT_SETTINGS;
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (settings: Partial<Settings>) => {
      const current = await getSettings() || DEFAULT_SETTINGS;
      const updated = { ...current, ...settings };
      await saveSettings(updated);
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
    },
  });
}

export function useClearAllData() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async () => {
      await clearAllData();
      await saveSettings(DEFAULT_SETTINGS);
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

export function useExportSnapshot() {
  return useMutation({
    mutationFn: async () => {
      const data = await exportSnapshot();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `byteledger-snapshot-${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      return data;
    },
  });
}

export function useImportSnapshot() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text();
      const data = JSON.parse(text);
      await importSnapshot(data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
