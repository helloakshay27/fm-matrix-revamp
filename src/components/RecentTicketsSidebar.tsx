import React, { useState, useEffect } from "react";
import {
  Star,
  MessageSquare,
  Flag,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";
import '@/components/analytics-ui/analytics-ui.css';
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';
import { AddCommentModal } from "./AddCommentModal";
import { useNavigate } from "react-router-dom";
import { ticketAnalyticsAPI } from "@/services/ticketAnalyticsAPI";
import { apiClient } from "@/utils/apiClient";
import { useToast } from "@/hooks/use-toast";
interface RecentTicketsSidebarProps {
  onTicketUpdate?: () => void; // Callback to refresh parent data
}

export const RecentTicketsSidebar: React.FC<RecentTicketsSidebarProps> = ({
  onTicketUpdate,
}) => {
  const { toast } = useToast();
  const [commentModal, setCommentModal] = useState<{
    isOpen: boolean;
    ticketId: string;
  }>({
    isOpen: false,
    ticketId: "",
  });
  // Initialize state from localStorage
  const [flaggedTickets, setFlaggedTickets] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem("flaggedTickets");
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [goldenTickets, setGoldenTickets] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem("goldenTickets");
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("sidebarCollapsed") === "true"; } catch { return false; }
  });
  const navigate = useNavigate();

  // Save to localStorage whenever state changes
  useEffect(() => {
    localStorage.setItem(
      "flaggedTickets",
      JSON.stringify(Array.from(flaggedTickets))
    );
  }, [flaggedTickets]);

  useEffect(() => {
    localStorage.setItem(
      "goldenTickets",
      JSON.stringify(Array.from(goldenTickets))
    );
  }, [goldenTickets]);

  const fetchRecentTickets = async () => {
    try {
      setLoading(true);
      const response = await ticketAnalyticsAPI.getRecentTickets();
      const mappedTickets = response.complaints.map((ticket: any) => ({
        id: ticket.id,
        ticketNumber: ticket.ticket_number,
        title: ticket.heading,
        category: ticket.category_type,
        subCategory: ticket.sub_category_type,
        assigneeName: ticket.assigned_to || "Unassigned",
        site: ticket.site_name,
        priority: ticket.priority,
        tat: ticket.response_escalation,
        status: ticket.issue_status,
        nextStatus: ticket.status.name,
        handledBy: ticket.updated_by,
        is_flagged: ticket.is_flagged || false,
        is_golden_ticket: ticket.is_golden_ticket || false,
      }));
      setRecentTickets(mappedTickets);

      // Initialize localStorage sets with actual API data
      const newFlaggedTickets = new Set<string>();
      const newGoldenTickets = new Set<string>();

      mappedTickets.forEach((ticket: any) => {
        const ticketId = ticket.id.toString();
        if (ticket.is_flagged) {
          newFlaggedTickets.add(ticketId);
        }
        if (ticket.is_golden_ticket) {
          newGoldenTickets.add(ticketId);
        }
      });

      // Update state with API data (this will override localStorage)
      setFlaggedTickets(newFlaggedTickets);
      setGoldenTickets(newGoldenTickets);

      // Debug logging
      console.log(
        "API Response - Flagged tickets from server:",
        mappedTickets
          .filter((t) => t.is_flagged)
          .map((t) => ({ id: t.id, is_flagged: t.is_flagged }))
      );
      console.log(
        "API Response - Golden tickets from server:",
        mappedTickets
          .filter((t) => t.is_golden_ticket)
          .map((t) => ({ id: t.id, is_golden_ticket: t.is_golden_ticket }))
      );
      console.log(
        "Updated localStorage - Flagged:",
        Array.from(newFlaggedTickets)
      );
      console.log(
        "Updated localStorage - Golden:",
        Array.from(newGoldenTickets)
      );
    } catch (error) {
      console.error("Error fetching recent tickets:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentTickets();
  }, []);
  const handleAddComment = (ticketId: string) => {
    setCommentModal({
      isOpen: true,
      ticketId,
    });
  };
  const handleFlag = async (ticketId: string | number) => {
    const ticketIdStr = ticketId.toString();
    const currentlyFlagged = flaggedTickets.has(ticketIdStr);

    console.log(
      `Flag clicked - Ticket ID: ${ticketIdStr}, Currently flagged: ${currentlyFlagged}`
    );

    try {
      // Update local state first for immediate UI feedback
      setFlaggedTickets((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(ticketIdStr)) {
          newSet.delete(ticketIdStr);
          console.log(`Removed ${ticketIdStr} from flagged tickets`);
        } else {
          newSet.add(ticketIdStr);
          console.log(`Added ${ticketIdStr} to flagged tickets`);
        }
        console.log(
          `Flag state updated - New flagged tickets:`,
          Array.from(newSet)
        );
        return newSet;
      });

      // Make API call
      await apiClient.post(
        `/pms/admin/complaints/mark_as_flagged.json?ids=[${ticketId}]`
      );

      toast({
        title: "Success",
        description: `Ticket ${
          !currentlyFlagged ? "flagged" : "unflagged"
        } successfully`,
      });

      // Notify parent to refresh data
      if (onTicketUpdate) {
        onTicketUpdate();
      }
    } catch (error) {
      console.error("Error flagging ticket:", error);

      toast({
        title: "Error",
        description: "Failed to update flag status",
        variant: "destructive",
      });

      // Revert state on error
      setFlaggedTickets((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(ticketIdStr)) {
          newSet.delete(ticketIdStr);
        } else {
          newSet.add(ticketIdStr);
        }
        return newSet;
      });
    }
  };
  const handleGoldenTicket = async (ticketId: string | number) => {
    const ticketIdStr = ticketId.toString();
    const currentlyGolden = goldenTickets.has(ticketIdStr);

    console.log(
      `Golden ticket clicked - Ticket ID: ${ticketIdStr}, Currently golden: ${currentlyGolden}`
    );

    try {
      // Update local state first for immediate UI feedback
      setGoldenTickets((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(ticketIdStr)) {
          newSet.delete(ticketIdStr);
          console.log(`Removed ${ticketIdStr} from golden tickets`);
        } else {
          newSet.add(ticketIdStr);
          console.log(`Added ${ticketIdStr} to golden tickets`);
        }
        console.log(
          `Golden state updated - New golden tickets:`,
          Array.from(newSet)
        );
        return newSet;
      });

      // Make API call
      await apiClient.post(
        `/pms/admin/complaints/mark_as_golden_ticket.json?ids=[${ticketId}]`
      );

      toast({
        title: "Success",
        description: `Golden Ticket ${
          !currentlyGolden ? "marked" : "unmarked"
        } successfully`,
      });

      // Notify parent to refresh data
      if (onTicketUpdate) {
        onTicketUpdate();
      }
    } catch (error) {
      console.error("Error marking as golden ticket:", error);

      toast({
        title: "Error",
        description: "Failed to update golden ticket status",
        variant: "destructive",
      });

      // Revert state on error
      setGoldenTickets((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(ticketIdStr)) {
          newSet.delete(ticketIdStr);
        } else {
          newSet.add(ticketIdStr);
        }
        return newSet;
      });
    }
  };
  const handleViewDetails = (ticketId: string) => {
    navigate(`details/${ticketId}`);
  };
  const priorityPill = (priority: string): React.CSSProperties => {
    const p = String(priority || '').toLowerCase();
    if (p.includes('p1') || p.includes('critical') || p.includes('urgent')) return { background: '#FDE3E4', color: '#A32126' };
    if (p.includes('p2') || p.includes('high')) return { background: '#FEF3DC', color: '#8A5A00' };
    if (p.includes('p3') || p.includes('medium')) return { background: '#E8EFFE', color: '#2447A8' };
    return { background: '#F5F4F0', color: 'rgba(26,26,24,.68)' };
  };
  const muted = 'rgba(26,26,24,.48)';
  const rowLabel: React.CSSProperties = { color: muted, minWidth: 84, flexShrink: 0 };

  return (
    <>
      <div
        ref={stickyRailRef} className="an-card an-rail flex flex-col"
        style={{
          width: isCollapsed ? 48 : 340,
          minWidth: isCollapsed ? 48 : 340,
          maxWidth: isCollapsed ? 48 : 340,
          padding: isCollapsed ? '12px 8px' : '18px 18px 8px',
          transition: 'width .2s',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between flex-shrink-0" style={{ marginBottom: 4, flexDirection: isCollapsed ? 'column' : 'row', gap: 8 }}>
          {!isCollapsed && <div className="an-title">Recent Tickets</div>}
          <button
            onClick={() => setIsCollapsed((v) => {
              const next = !v;
              try { localStorage.setItem("sidebarCollapsed", String(next)); } catch {}
              return next;
            })}
            title={isCollapsed ? "Expand" : "Collapse"}
            className="an-gbtn"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Collapsed vertical label */}
        {isCollapsed && (
          <div className="flex-1 flex items-center justify-center">
            <span
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', color: 'rgba(26,26,24,.68)' }}
            >
              Recent Tickets
            </span>
          </div>
        )}

        {/* Tickets List */}
        {!isCollapsed && (
        <div className="flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {recentTickets.map((ticket, index) => {
            const isFlagged = flaggedTickets.has(ticket.id.toString());
            const isGolden = goldenTickets.has(ticket.id.toString());
            const details: [string, React.ReactNode][] = [
              ['Category', ticket.category],
              ['Sub-Category', ticket.subCategory],
              ['TAT', ticket.tat],
              ['Assignee', ticket.assigneeName],
              ['Site', ticket.site],
            ];

            return (
              <div
                key={`${ticket.id}-${index}`}
                style={{
                  padding: '14px 4px',
                  borderBottom: index === recentTickets.length - 1 ? 'none' : '1px solid rgba(26,26,24,.08)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: muted, fontVariantNumeric: 'tabular-nums' }}>{ticket.ticketNumber}</div>
                    <div style={{ fontSize: 13, fontWeight: 500, margin: '2px 0 8px' }}>{ticket.title}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleGoldenTicket(ticket.id);
                      }}
                      className="transition-all duration-200 hover:scale-110 active:scale-95"
                    >
                      <Star
                        className={`h-4 w-4 cursor-pointer transition-all duration-200 ${
                          isGolden ? "fill-[#F2A312] text-[#F2A312]" : "text-[rgba(26,26,24,.28)] hover:text-[#F2A312]"
                        }`}
                      />
                    </button>
                    <span style={{ ...priorityPill(ticket.priority), fontSize: 11.5, fontWeight: 500, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                      {ticket.priority}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5" style={{ fontSize: 12, color: 'rgba(26,26,24,.68)' }}>
                  {details.map(([label, value]) => (
                    <div key={label} className="flex gap-3">
                      <span style={rowLabel}>{label}</span>
                      <span style={{ color: '#1A1A18', minWidth: 0 }}>{value}</span>
                    </div>
                  ))}
                  <div className="flex gap-3">
                    <span style={rowLabel}>Status</span>
                    <span style={{ color: '#1A1A18', minWidth: 0 }}>
                      {ticket.status}
                      <span style={{ color: muted }}> (Handled By {ticket.handledBy})</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="an-gbtn"
                    title="Flag"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleFlag(ticket.id);
                    }}
                  >
                    <Flag size={16} className={isFlagged ? "fill-[#E5484D] text-[#E5484D]" : ""} />
                  </button>
                  <button className="an-gbtn" title="Add comment" onClick={() => handleAddComment(ticket.id)}>
                    <MessageSquare size={16} />
                  </button>
                  <button className="an-gbtn" title="View details" onClick={() => handleViewDetails(ticket.id)}>
                    <Eye size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      <AddCommentModal
        isOpen={commentModal.isOpen}
        onClose={() =>
          setCommentModal({
            isOpen: false,
            ticketId: "",
          })
        }
        itemId={commentModal.ticketId}
        itemType="ticket"
      />
    </>
  );
};
