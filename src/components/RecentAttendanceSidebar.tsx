import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '@/components/analytics-ui/analytics-ui.css';
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';

type RecentUser = {
  id: number;
  firstname?: string;
  lastname?: string;
  full_name?: string;
  department_name?: string;
};

export function RecentAttendanceSidebar() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<RecentUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("sidebarCollapsed") === "true"; } catch { return false; }
  });

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const baseUrl = localStorage.getItem('baseUrl');
        const token = localStorage.getItem('token');
        if (!baseUrl || !token) {
          setLoading(false);
          return;
        }
        const url = `https://${baseUrl}/pms/attendances.json?recent=true`;
        const res = await fetch(url, { signal: controller.signal, headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) {
          setError('Failed to load recent attendance');
          setUsers([]);
          setLoading(false);
          return;
        }
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) {
          setError('Unexpected response');
          setUsers([]);
          setLoading(false);
          return;
        }
        const data = await res.json();
        const list = Array.isArray(data?.users) ? (data.users as RecentUser[]) : [];
        setUsers(list);
        setLoading(false);
      } catch (e: any) {
        if (e?.name === 'AbortError') return;
        setError('Failed to load recent attendance');
        setUsers([]);
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  const viewDetails = (id: number) => {
    navigate(`/maintenance/attendance/details/${id}`);
  };

  const pill = { background: '#F5F4F0', color: 'rgba(26,26,24,.68)' } as React.CSSProperties;

  return (
    <div
      ref={stickyRailRef} className="an-card an-rail"
      style={{
        width: isCollapsed ? 48 : 300,
        minWidth: isCollapsed ? 48 : 300,
        padding: isCollapsed ? '12px 8px' : '18px 18px 8px',
        alignSelf: 'flex-start',
        position: 'sticky',
        top: 0,
        transition: 'width .2s',
      }}
    >
      <div className="flex items-center justify-between" style={{ marginBottom: 4, flexDirection: isCollapsed ? 'column' : 'row', gap: 8 }}>
        {!isCollapsed && <div className="an-title">Recent Attendance</div>}
        <button
          className="an-gbtn"
          onClick={() => setIsCollapsed((v) => {
            const next = !v;
            try { localStorage.setItem("sidebarCollapsed", String(next)); } catch {}
            return next;
          })}
          title={isCollapsed ? "Show recent attendance" : "Hide"}
          aria-label={isCollapsed ? "Show recent attendance" : "Hide recent attendance"}
        >
          {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {!isCollapsed && (
        <div>
          {loading && <div className="an-empty">Loading recent attendance...</div>}
          {!loading && error && <div className="an-empty" style={{ color: '#A32126' }}>{error}</div>}
          {!loading && !error && users.length === 0 && <div className="an-empty">No recent attendance found</div>}

          {!loading && !error && users.map((u, i) => {
            const name = (u.full_name && String(u.full_name).trim().length > 0)
              ? String(u.full_name).trim()
              : `${(u.firstname || '').trim()} ${(u.lastname || '').trim()}`.trim() || '-';
            return (
              <div
                key={u.id}
                onClick={() => viewDetails(u.id)}
                className="cursor-pointer"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '4px 12px',
                  padding: '14px 4px',
                  borderBottom: i === users.length - 1 ? 'none' : '1px solid rgba(26,26,24,.08)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: 'rgba(26,26,24,.48)', fontVariantNumeric: 'tabular-nums' }}>{u.id || '-'}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, margin: '2px 0 6px', overflowWrap: 'anywhere' }}>{name}</div>
                  <div style={{ fontSize: 11.5, color: 'rgba(26,26,24,.68)', overflowWrap: 'anywhere' }}>{u.department_name || '-'}</div>
                </div>
                <div>
                  <span style={{ ...pill, fontSize: 11.5, fontWeight: 500, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>EMP</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
