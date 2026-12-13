import { base44 } from '@/api/base44Client';

export const fetchAdminMetrics = async (range, from, to) =>
  (await base44.functions.invoke('getAdminMetrics', { range, from, to })).data;
export const verifyAdmin = async () =>
  (await base44.functions.invoke('verifyAdminAccess', {})).data;