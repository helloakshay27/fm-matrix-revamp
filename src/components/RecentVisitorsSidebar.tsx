import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '@/components/analytics-ui/analytics-ui.css';
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';
import { AddCommentModal } from './AddCommentModal';
import { useNavigate } from 'react-router-dom';
import { fetchRecentVisitors, RecentVisitor as APIRecentVisitor } from '../services/recentVisitorsAPI';
import { toast } from 'sonner';

// Transform API data to match component interface
interface RecentVisitor {
  id: string;
  visitorName: string;
  purpose: string;
  host: string;
  status: string;
  checkinTime: string;
  location: string;
  phoneNumber: string;
  avatar: string;
  visitDuration?: string;
  approvedBy?: string;
  guestFrom?: string;
  vehicleNumber?: string;
}

export function RecentVisitorsSidebar() {
  const [commentModal, setCommentModal] = useState<{
    isOpen: boolean;
    visitorId: string;
  }>({
    isOpen: false,
    visitorId: ''
  });
  
  // Initialize state from localStorage
  const [flaggedVisitors, setFlaggedVisitors] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('flaggedVisitors');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  
  const [goldenVisitors, setGoldenVisitors] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('goldenVisitors');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  
  const [recentVisitors, setRecentVisitors] = useState<RecentVisitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("sidebarCollapsed") === "true"; } catch { return false; }
  });
  const navigate = useNavigate();

  // Save to localStorage whenever state changes
  useEffect(() => {
    localStorage.setItem('flaggedVisitors', JSON.stringify(Array.from(flaggedVisitors)));
  }, [flaggedVisitors]);

  useEffect(() => {
    localStorage.setItem('goldenVisitors', JSON.stringify(Array.from(goldenVisitors)));
  }, [goldenVisitors]);

  const transformAPIDataToComponent = (apiVisitors: APIRecentVisitor[]): RecentVisitor[] => {
    return apiVisitors.map(visitor => ({
      id: visitor.id.toString(),
      visitorName: visitor.guest_name,
      purpose: visitor.visit_purpose,
      host: visitor.primary_host,
      status: visitor.approve_status,
      checkinTime: visitor.created_at_formatted,
      location: visitor.guest_from || 'N/A', // Using guest_from as location
      phoneNumber: visitor.guest_number,
      avatar: visitor.visitor_image,
      guestFrom: visitor.guest_from,
      vehicleNumber: visitor.guest_vehicle_number,
      approvedBy: visitor.approve_status === 'Approved' ? 'System' : undefined
    }));
  };

  const fetchRecentVisitorsData = useCallback(async () => {
    try {
      setLoading(true);
      console.log('=== Fetching recent visitors from API ===');
      
      // Add debug logging for API configuration
      console.log('API Base URL:', import.meta.env.VITE_API_BASE_URL);
      console.log('Token available:', !!localStorage.getItem('token'));
      
      const response = await fetchRecentVisitors();
      console.log('Raw API response:', response);
      
      if (response && response.recent_visitors && Array.isArray(response.recent_visitors)) {
        const transformedVisitors = transformAPIDataToComponent(response.recent_visitors);
        console.log('Transformed visitors:', transformedVisitors);
        setRecentVisitors(transformedVisitors);
        console.log('Recent visitors loaded successfully, count:', transformedVisitors.length);
        
        if (transformedVisitors.length > 0) {
          toast.success(`Loaded ${transformedVisitors.length} recent visitors`);
        } else {
          toast.info('No recent visitors found');
        }
      } else {
        console.error('Invalid API response structure:', response);
        throw new Error('Invalid API response structure');
      }
      
    } catch (error) {
      console.error('Error fetching recent visitors:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      
      toast.error('Failed to fetch recent visitors - using fallback data');
      
      // Fallback to mock data if API fails
      const mockVisitors: RecentVisitor[] = [
        {
          id: 'MOCK-001',
          visitorName: 'John Smith (Mock Data)',
          purpose: 'Business Meeting',
          host: 'Sarah Johnson',
          status: 'Approved',
          checkinTime: '24/08/25, 10:30 AM',
          location: 'Mumbai Office',
          phoneNumber: '+91 9876543210',
          avatar: '/placeholder.svg',
          visitDuration: '2.5 hrs',
          approvedBy: 'Reception Team',
          guestFrom: 'Mumbai',
          vehicleNumber: 'MH01AB1234'
        },
        {
          id: 'MOCK-002',
          visitorName: 'Mike Chen (Mock Data)',
          purpose: 'Personal Visit',
          host: 'David Wilson',
          status: 'Pending',
          checkinTime: '24/08/25, 09:45 AM',
          location: 'Delhi Office',
          phoneNumber: '+91 8765432109',
          avatar: '/placeholder.svg',
          visitDuration: '1.5 hrs',
          approvedBy: 'Security',
          guestFrom: 'Delhi',
          vehicleNumber: 'DL02XY5678'
        }
      ];
      
      setRecentVisitors(mockVisitors);
      console.log('Set mock data, count:', mockVisitors.length);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecentVisitorsData();
  }, [fetchRecentVisitorsData]);

  const handleAddComment = (visitorId: string) => {
    setCommentModal({
      isOpen: true,
      visitorId
    });
  };

  const handleFlag = async (visitorId: string) => {
    try {
      // Update local state first for immediate UI feedback
      setFlaggedVisitors(prev => {
        const newSet = new Set(prev);
        if (newSet.has(visitorId)) {
          newSet.delete(visitorId);
        } else {
          newSet.add(visitorId);
        }
        return newSet;
      });

      // TODO: Make API call when visitor flagging endpoint is available
      // await apiClient.post(`/visitors/mark_as_flagged?ids=[${visitorId}]`);
      
      console.log(`Visitor ${visitorId} flagged/unflagged successfully`);
      
    } catch (error) {
      console.error('Error flagging visitor:', error);
      
      // Revert state on error
      setFlaggedVisitors(prev => {
        const newSet = new Set(prev);
        if (newSet.has(visitorId)) {
          newSet.delete(visitorId);
        } else {
          newSet.add(visitorId);
        }
        return newSet;
      });
    }
  };

  const handleGoldenVisitor = async (visitorId: string) => {
    try {
      // Update local state first for immediate UI feedback
      setGoldenVisitors(prev => {
        const newSet = new Set(prev);
        if (newSet.has(visitorId)) {
          newSet.delete(visitorId);
        } else {
          newSet.add(visitorId);
        }
        return newSet;
      });

      // TODO: Make API call when visitor golden marking endpoint is available
      // await apiClient.post(`/visitors/mark_as_golden?ids=[${visitorId}]`);
      
      console.log(`Visitor ${visitorId} marked/unmarked as golden visitor successfully`);
      
    } catch (error) {
      console.error('Error marking as golden visitor:', error);
      
      // Revert state on error
      setGoldenVisitors(prev => {
        const newSet = new Set(prev);
        if (newSet.has(visitorId)) {
          newSet.delete(visitorId);
        } else {
          newSet.add(visitorId);
        }
        return newSet;
      });
    }
  };

  const handleViewDetails = (visitorId: string) => {
    navigate(`/security/visitor/details/${visitorId}`);
  };

  const pillStyle = (status: string): React.CSSProperties => {
    switch ((status || '').toLowerCase()) {
      case 'approved':
        return { background: '#E0F7EA', color: '#0B6B36' };
      case 'pending':
        return { background: '#FEF3DC', color: '#8A5B00' };
      case 'rejected':
        return { background: '#FDE3E4', color: '#A32126' };
      default:
        return { background: '#F5F4F0', color: 'rgba(26,26,24,.68)' };
    }
  };

  return (
    <>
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
          {!isCollapsed && <div className="an-title">Recent Visitors</div>}
          <button
            className="an-gbtn"
            onClick={() => setIsCollapsed((v) => {
              const next = !v;
              try { localStorage.setItem("sidebarCollapsed", String(next)); } catch { /* ignore */ }
              return next;
            })}
            title={isCollapsed ? "Show recent visitors" : "Hide"}
            aria-label={isCollapsed ? "Show recent visitors" : "Hide recent visitors"}
          >
            {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {!isCollapsed && (
          <div>
            {loading && <div className="an-empty">Loading recent visitors...</div>}
            {!loading && recentVisitors.length === 0 && <div className="an-empty">No recent visitors found</div>}
            {!loading && recentVisitors.map((visitor, i) => (
              <div
                key={`${visitor.id}-${i}`}
                onClick={() => handleViewDetails(visitor.id)}
                className="cursor-pointer"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '4px 12px',
                  padding: '14px 4px',
                  borderBottom: i === recentVisitors.length - 1 ? 'none' : '1px solid rgba(26,26,24,.08)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: 'rgba(26,26,24,.48)', fontVariantNumeric: 'tabular-nums' }}>{visitor.id}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, margin: '2px 0 6px' }}>{visitor.visitorName}</div>
                  <div style={{ fontSize: 11.5, color: 'rgba(26,26,24,.68)' }}>
                    {[visitor.purpose, visitor.host, visitor.checkinTime].filter(Boolean).join(' \u00b7 ')}
                  </div>
                </div>
                <div>
                  <span style={{ ...pillStyle(visitor.status), fontSize: 11.5, fontWeight: 500, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                    {visitor.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddCommentModal
        isOpen={commentModal.isOpen}
        onClose={() => setCommentModal({
          isOpen: false,
          visitorId: ''
        })}
        itemId={commentModal.visitorId}
        itemType="ticket"
      />
    </>
  );
}
