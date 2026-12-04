import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { MessageSquare, Flag, Eye, Star, Hash, Timer, Activity, EyeIcon, Building2, Building2Icon, User2Icon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AddCommentModal } from '@/components/AddCommentModal';
import { recentAssetsService, RecentAsset } from '@/services/recentAssetsAPI';
import { useQuery } from '@tanstack/react-query';
import '@/components/analytics-ui/analytics-ui.css';
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';

interface Asset {
  id: string;
  name: string;
  assetNo: string;
  status: string;
  tat: string;
  tatStatus: 'normal' | 'warning' | 'critical';
}

export const RecentAssetsSidebar = () => {
  const navigate = useNavigate();
  const [flaggedAssets, setFlaggedAssets] = useState<Set<string>>(new Set());
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("assetSidebarCollapsed") === "true"; } catch (_) { return false; }
  });

  // Fetch recent assets from API
  const {
    data: recentAssetsData,
    isLoading,
    error,
    isError
  } = useQuery({
    queryKey: ['recent-assets'],
    queryFn: recentAssetsService.getRecentAssets,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Log API data for debugging
  useEffect(() => {
    if (recentAssetsData) {
      console.log('Recent assets API data:', recentAssetsData);
    }
    if (error) {
      console.error('Recent assets API error:', error);
    }
  }, [recentAssetsData, error]);

  // Transform API data to match local interface
  const transformAsset = (apiAsset: RecentAsset): Asset => {
    // Calculate TAT display string
    let tatDisplay = '0 hrs / Fully Operational'; // Default TAT display
    let tatStatus: 'normal' | 'warning' | 'critical' = 'normal';

    if (apiAsset.tat) {
      const { tat_status, average_tat_days, current_breakdown_tat_days, last_breakdown_tat_days } = apiAsset.tat;

      // Use appropriate TAT value - prioritize current breakdown, then last breakdown, then average
      const tatDays = current_breakdown_tat_days !== null ? current_breakdown_tat_days :
        last_breakdown_tat_days !== null ? last_breakdown_tat_days :
          average_tat_days;

      if (tatDays !== null && tatDays > 0) {
        // Convert days to days and hours format
        const days = Math.floor(tatDays);
        const hours = Math.floor((tatDays - days) * 24);
        tatDisplay = `${days}d ${hours}h`;
      }

      // Map TAT status from API to component status
      if (tat_status === 'critical') {
        tatStatus = 'critical';
      } else if (tat_status === 'warning') {
        tatStatus = 'warning';
      } else {
        tatStatus = 'normal';
      }
    }

    return {
      id: apiAsset.id.toString(),
      name: apiAsset.name,
      assetNo: apiAsset.id.toString(), // Show asset ID instead of asset_code
      status: apiAsset.status,
      tat: tatDisplay,
      tatStatus
    };
  };

  // Get recent assets, fallback to empty array if loading or error
  const recentAssets = recentAssetsData?.recent_assets?.map(transformAsset) || [];

  const handleAddComment = (assetId: string) => {
    setSelectedAssetId(assetId);
    setCommentModalOpen(true);
  };

  const handleFlag = (assetId: string) => {
    const newFlagged = new Set(flaggedAssets);
    if (newFlagged.has(assetId)) {
      newFlagged.delete(assetId);
    } else {
      newFlagged.add(assetId);
    }
    setFlaggedAssets(newFlagged);
  };

  const handleViewDetails = (assetId: string) => {
    navigate(`/maintenance/asset/details/${assetId}`);
  };

  const getTatColor = (tatStatus: string) => {
    switch (tatStatus) {
      case 'critical':
        return 'text-red-600';
      case 'warning':
        return 'text-yellow-600';
      default:
        return 'text-green-600';
    }
  };

  // const getStatusColor = (status: string) => {
  //   switch (status) {
  //     case 'In Use':
  //       return "bg-[#DBC2A9] text-[#1A1A1A]";
  //     case 'Breakdown':  
  //       return "bg-[#E4626F] text-[#1A1A1A]"; 
  //     case 'Maintenance':
  //       return 'bg-yellow-100 text-yellow-700';
  //     default:
  //       return 'bg-gray-100 text-gray-700';
  //   }
  // };
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "in_use":
      case "in use":
        return "bg-[#DBC2A9] text-[#1A1A1A]";
      case "breakdown":
        return "bg-[#E4626F] text-[#1A1A1A]";
      case "in_storage":
      case "in store":
        return "bg-[#C4B89D] text-[#1A1A1A]";
      case "disposed":
        return "bg-[#D5DbDB] text-[#1A1A1A]";
      default:
        return "bg-[#AAB9C5] text-[#1A1A1A]";
    }
  };


  const pillStyle = (status: string): React.CSSProperties => {
    switch (status.toLowerCase()) {
      case 'in_use':
      case 'in use':
        return { background: '#E0F7EA', color: '#0B6B36' };
      case 'breakdown':
        return { background: '#FDE3E4', color: '#A32126' };
      case 'in_storage':
      case 'in storage':
      case 'in store':
        return { background: '#E8EFFE', color: '#2447A8' };
      default:
        return { background: '#F5F4F0', color: 'rgba(26,26,24,.68)' };
    }
  };
  const statusLabel = (status: string) =>
    status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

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
        {!isCollapsed && <div className="an-title">Recent Assets</div>}
        <button
          className="an-gbtn"
          onClick={() => setIsCollapsed((v) => {
            const next = !v;
            try { localStorage.setItem("assetSidebarCollapsed", String(next)); } catch (_) { /* ignore */ }
            return next;
          })}
          title={isCollapsed ? "Show recent assets" : "Hide"}
          aria-label={isCollapsed ? "Show recent assets" : "Hide recent assets"}
        >
          {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {!isCollapsed && (
        <div>
          {isLoading && <div className="an-empty">Loading recent assets...</div>}
          {isError && <div className="an-empty" style={{ color: '#A32126' }}>Failed to load recent assets</div>}
          {!isLoading && !isError && recentAssets.length === 0 && <div className="an-empty">No recent assets found</div>}

          {!isLoading && !isError && recentAssets.map((asset, i) => (
            <div
              key={asset.id}
              onClick={() => handleViewDetails(asset.id)}
              className="cursor-pointer"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                gap: '4px 12px',
                padding: '14px 4px',
                borderBottom: i === recentAssets.length - 1 ? 'none' : '1px solid rgba(26,26,24,.08)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, color: 'rgba(26,26,24,.48)', fontVariantNumeric: 'tabular-nums' }}>{asset.assetNo}</div>
                <div style={{ fontSize: 13, fontWeight: 500, margin: '2px 0 6px' }}>{asset.name}</div>
                <div style={{ fontSize: 11.5, color: 'rgba(26,26,24,.68)' }}>TAT {asset.tat}</div>
              </div>
              <div>
                <span style={{ ...pillStyle(asset.status), fontSize: 11.5, fontWeight: 500, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                  {statusLabel(asset.status)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddCommentModal
        isOpen={commentModalOpen}
        onClose={() => setCommentModalOpen(false)}
        itemId={selectedAssetId}
        itemType="asset"
      />
    </div>
  );
};
