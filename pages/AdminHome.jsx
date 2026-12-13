import React, { useState, useEffect, useCallback } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import OverviewSection from '@/components/admin/OverviewSection';
import PracticeSection from '@/components/admin/PracticeSection';
import RetentionSection from '@/components/admin/RetentionSection';
import ActivitySection from '@/components/admin/ActivitySection';
import GoalsSection from '@/components/admin/GoalsSection';
import ConnectionsSection from '@/components/admin/ConnectionsSection';
import FunnelSection from '@/components/admin/FunnelSection';
import SystemHealthSection from '@/components/admin/SystemHealthSection';
import { fetchAdminMetrics, verifyAdmin } from '@/lib/adminClient';
import { useAuth } from '@/lib/AuthContext';
import { Loader2, ShieldOff, LayoutDashboard, Activity, Repeat, BarChart3, Target, Link2, Filter, TrendingUp, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'practice', label: 'Practice', icon: Activity },
  { key: 'retention', label: 'Retention', icon: Repeat },
  { key: 'activity', label: 'Weekly activity', icon: BarChart3 },
  { key: 'goals', label: 'Goals', icon: Target },
  { key: 'connections', label: 'Connections', icon: Link2 },
  { key: 'funnel', label: 'Funnel', icon: TrendingUp },
  { key: 'system', label: 'System health', icon: Heart },
];

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: 'custom', label: 'Custom' },
];

export default function AdminHome() {
  const { logout } = useAuth();
  const [authStatus, setAuthStatus] = useState('checking');
  const [section, setSection] = useState('overview');
  const [range, setRange] = useState('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Server-side admin verification (preserves the existing security gate).
  useEffect(() => {
    (async () => {
      try {
        const res = await verifyAdmin();
        setAuthStatus(res?.authorized ? 'authorized' : 'denied');
      } catch { setAuthStatus('denied'); }
    })();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminMetrics(range, from, to);
      setMetrics(data);
    } catch (e) {
      setError(e.message || 'Failed to load analytics');
      setMetrics(null);
    }
    setLoading(false);
  }, [range, from, to]);

  useEffect(() => {
    if (authStatus === 'authorized') load();
  }, [authStatus, load]);

  if (authStatus === 'checking') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }
  if (authStatus === 'denied') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
          <ShieldOff className="w-8 h-8 text-destructive" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-navy">Access denied</h1>
        <p className="text-muted-foreground mt-2 max-w-sm">You are not authorised to view this area. Admin access is verified server-side.</p>
      </div>
    );
  }

  const headerRight = (
    <div className="flex items-center gap-2">
      <div className="hidden sm:flex items-center gap-1.5">
        <Filter className="w-3.5 h-3.5 text-muted-foreground" />
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="h-9 rounded-lg border border-border bg-white text-sm font-semibold text-navy px-2"
        >
          {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
      </div>
      {range === 'custom' && (
        <div className="hidden sm:flex items-center gap-1">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 rounded-lg border border-border bg-white text-xs px-2" />
          <span className="text-muted-foreground text-xs">→</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-lg border border-border bg-white text-xs px-2" />
        </div>
      )}
      {/* mobile range select */}
      <select
        value={range}
        onChange={(e) => setRange(e.target.value)}
        className="sm:hidden h-9 rounded-lg border border-border bg-white text-sm font-semibold text-navy px-2"
      >
        {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
      </select>
    </div>
  );

  return (
    <AdminShell nav={NAV} active={section} onNavigate={setSection} headerRight={headerRight} loading={loading} onRefresh={load} onSignOut={() => logout()}>
      {metrics && (
        <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display text-xl font-extrabold text-navy">{NAV.find((n) => n.key === section)?.label}</h2>
          <span className="text-xs font-semibold text-brand-purple bg-brand-purple/10 px-2.5 py-1 rounded-md">
            Analysing: {metrics.range.label}
          </span>
        </div>
      )}

      {loading && !metrics && (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-7 h-7 text-brand-purple animate-spin" /></div>
      )}
      {error && <div className="rounded-xl bg-destructive/10 text-destructive text-sm p-3 mb-4">{error}</div>}

      {metrics && !error && (
        <>
          {section === 'overview' && <OverviewSection m={metrics} />}
          {section === 'practice' && <PracticeSection m={metrics} />}
          {section === 'retention' && <RetentionSection m={metrics} />}
          {section === 'activity' && <ActivitySection m={metrics} />}
          {section === 'goals' && <GoalsSection m={metrics} />}
          {section === 'connections' && <ConnectionsSection m={metrics} />}
          {section === 'funnel' && <FunnelSection m={metrics} />}
          {section === 'system' && <SystemHealthSection />}
        </>
      )}
    </AdminShell>
  );
}