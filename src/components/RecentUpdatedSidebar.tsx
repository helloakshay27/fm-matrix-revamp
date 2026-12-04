import React, { useState, useEffect } from "react";
import { Star, MessageSquare, Flag, ChevronRight, ChevronLeft } from "lucide-react";
import "@/components/analytics-ui/analytics-ui.css";
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';
import { AddCommentModal } from "./AddCommentModal";
import { useNavigate } from "react-router-dom";
import { recentUpdatedApi } from "@/services/recentUpdatedApi";
import { apiClient } from "@/utils/apiClient";
import { useToast } from "@/hooks/use-toast";
import { changeSite } from "@/store/slices/siteSlice";
interface RecentTicketsSidebarProps {
  onTicketUpdate?: () => void; // Callback to refresh parent data
}

export const RecentUpdatedSidebar: React.FC<RecentTicketsSidebarProps> = ({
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
    try {
      return localStorage.getItem("sidebarCollapsed") === "true";
    } catch {
      return false;
    }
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
      // Use the new recent updates API
      const activities = await recentUpdatedApi.getRecentUpdates();
      // Map each activity based on its type
      const mappedTickets = (activities || []).map((item: any) => {
        if (item.type === "Complaint") {
          // Ticket/Complaint
          return {
            id: `Ticket ID: ${item.id}`,
            ticketNumber: `Ticket ID: ${item.ticket_number}`,
            title: item.heading,
            category: item.category_type,
            subCategory: item.sub_category_type,
            assigneeName: item.assigned_to || "Unassigned",
            site: item.site_name,
            priority: item.priority,
            tat: item.response_escalation,
            status: item.status,
            is_flagged: item.is_flagged || false,
            is_golden_ticket: item.is_golden_ticket || false,
            type: "ticket",
            updatedAt: item.updated_at,
            handledBy: item.assigned_to,
          };
        } else if (item.type === "Pms::Asset") {
          // Asset
          let tatDisplay = "0 hrs / Fully Operational";
          if (item.tat) {
            const {
              tat_status,
              average_tat_days,
              current_breakdown_tat_days,
              last_breakdown_tat_days,
            } = item.tat;
            const tatDays =
              current_breakdown_tat_days !== null &&
              current_breakdown_tat_days !== undefined
                ? current_breakdown_tat_days
                : last_breakdown_tat_days !== null &&
                  last_breakdown_tat_days !== undefined
                ? last_breakdown_tat_days
                : average_tat_days;
            if (tatDays !== null && tatDays !== undefined && tatDays > 0) {
              const days = Math.floor(tatDays);
              const hours = Math.floor((tatDays - days) * 24);
              tatDisplay = `${days}d ${hours}h`;
            }
          }
          return {
            id: `Asset ID: ${item.id}`,
            type: "asset",
            assetCode: item.asset_code,
            name: item.name,
            tat: tatDisplay,
            status: item.status,
            warranty: item.warranty,
            warrantyExpiry: item.warranty_expiry,
            site: item.site_name,
            updatedAt: item.updated_at,
            critical: item.critical,
          };
        } else if (item.type === "Pms::AssetTaskOccurrence") {
          // Task, mapped to ticket-like structure
          return {
            id: `Task ID: ${item.id}`,
            type: "task",
            ticketNumber: `Task ID: ${item.id}`,
            title: item.checklist_name || item.task_comments || "Task Update",
            category: "-",
            subCategory: "-",
            assigneeName:
              item.assigned_to_name ||
              (item.closed_by_id ? `User ${item.closed_by_id}` : "Unassigned"),
            site: item.site_name,
            priority: "-",
            tat: item.start_date
              ? new Date(item.start_date).toLocaleString()
              : "-",
            status: item.task_status,
            is_flagged: false,
            is_golden_ticket: false,
            updatedAt: item.updated_at,
            handledBy:
              item.assigned_to_name ||
              (item.closed_by_id ? `User ${item.closed_by_id}` : "Unassigned"),
          };
        } else if (item.type === "Pms::Consumption") {
          // Inventory/Consumption
          return {
            id: `Inventory ID: ${item.id}`,
            type: "inventory",
            inventoryName: item.inventory_name,
            moveType: item.move_type,
            wastageType: item.inventory_wastage_type,
            site: item.site_name,
            updatedBy: item.updated_by,
            updatedAt: item.updated_at,
          };
        } else {
          // Unknown type, return as is
          return item;
        }
      });
      setRecentTickets(mappedTickets);

      // Initialize localStorage sets with actual API data
      const newFlaggedTickets = new Set<string>();
      const newGoldenTickets = new Set<string>();
      mappedTickets.forEach((ticket: any) => {
        const ticketId = ticket.id?.toString();
        if (ticket.type === "ticket" && ticket.is_flagged) {
          newFlaggedTickets.add(ticketId);
        }
        if (ticket.type === "ticket" && ticket.is_golden_ticket) {
          newGoldenTickets.add(ticketId);
        }
      });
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
  }, [location.pathname, localStorage.getItem('selectedSiteId') ]);

  // Utility to format status values (e.g., 'in_use' -> 'in use')
  const formatStatus = (status: string) => {
    if (!status) return '';
    return status
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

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
  const handleViewDetails = (ticket: any) => {
    if (ticket.type === "ticket") {
      // Ticket detail
      const id = ticket.id.replace("Ticket ID: ", "");
      navigate(`/maintenance/ticket/details/${id}`);
    } else if (ticket.type === "task") {
      // Task detail
      const id = ticket.id.replace("Task ID: ", "");
      navigate(`/maintenance/task/task-details/${id}`);
    } else if (ticket.type === "asset") {
      // Asset detail
      const id = ticket.id.replace("Asset ID: ", "");
      navigate(`/maintenance/asset/details/${id}`);
    } else if (ticket.type === "inventory") {
      // Inventory detail
      const id = ticket.id.replace("Inventory ID: ", "");
      navigate(`/maintenance/inventory/details/${id}`);
    }
  };
  const pillStyle = (status: string): React.CSSProperties => {
    switch ((status || "").toLowerCase()) {
      case "in_use":
      case "in use":
      case "closed":
      case "completed":
        return { background: "#E0F7EA", color: "#0B6B36" };
      case "breakdown":
      case "overdue":
        return { background: "#FDE3E4", color: "#A32126" };
      case "in_storage":
      case "in storage":
      case "in store":
      case "open":
      case "pending":
        return { background: "#E8EFFE", color: "#2447A8" };
      default:
        return { background: "#F5F4F0", color: "rgba(26,26,24,.68)" };
    }
  };

  // Normalise each mapped item into: id line, title, one-line summary, status pill.
  const describe = (ticket: any) => {
    if (ticket.type === "ticket") {
      return {
        idLine: ticket.ticketNumber,
        title: ticket.title,
        summary: [ticket.category, ticket.subCategory].filter((v) => v && v !== "-").join(" / ") +
          (ticket.site ? ` · ${ticket.site}` : ""),
        pill: ticket.priority || ticket.status,
      };
    }
    if (ticket.type === "asset") {
      return {
        idLine: ticket.id,
        title: ticket.name,
        summary: `TAT ${ticket.tat}${ticket.site ? ` · ${ticket.site}` : ""}`,
        pill: ticket.status,
      };
    }
    if (ticket.type === "task") {
      return {
        idLine: ticket.ticketNumber,
        title: ticket.title,
        summary: `TAT ${ticket.tat}${ticket.site ? ` · ${ticket.site}` : ""}`,
        pill: ticket.status,
      };
    }
    return {
      idLine: ticket.id,
      title: ticket.inventoryName,
      summary: [ticket.moveType, ticket.updatedBy, ticket.site].filter(Boolean).join(" · "),
      pill: ticket.moveType ? "" : "",
    };
  };

  return (
    <>
      <div
        ref={stickyRailRef} className="an-card an-rail"
        style={{
          width: isCollapsed ? 48 : 300,
          minWidth: isCollapsed ? 48 : 300,
          maxWidth: isCollapsed ? 48 : 300,
          padding: isCollapsed ? "12px 8px" : "18px 18px 8px",
          alignSelf: "flex-start",
          position: "sticky",
          top: 0,
          maxHeight: "calc(100vh - 120px)",
          overflow: "hidden",
          transition: "width .2s",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ marginBottom: 4, flexDirection: isCollapsed ? "column" : "row", gap: 8 }}
        >
          {!isCollapsed && <div className="an-title">Recent Updates</div>}
          <button
            className="an-gbtn"
            onClick={() =>
              setIsCollapsed((v) => {
                const next = !v;
                try { localStorage.setItem("sidebarCollapsed", String(next)); } catch {}
                return next;
              })
            }
            title={isCollapsed ? "Expand" : "Collapse"}
            aria-label={isCollapsed ? "Show recent updates" : "Hide recent updates"}
          >
            {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {isCollapsed && (
          <div className="flex flex-1 items-center justify-center">
            <span
              className="text-xs font-semibold tracking-widest"
              style={{ writingMode: "vertical-rl", color: "rgba(26,26,24,.48)", transform: "rotate(180deg)" }}
            >
              Recent Updates
            </span>
          </div>
        )}

        {!isCollapsed && (
          <div className="overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {loading && <div className="an-empty">Loading recent updates...</div>}
            {!loading && recentTickets.length === 0 && (
              <div className="an-empty">No recent update data is available</div>
            )}
            {!loading &&
              recentTickets.map((ticket, index) => {
                if (!["ticket", "asset", "task", "inventory"].includes(ticket.type)) return null;
                const d = describe(ticket);
                const idStr = ticket.id.toString();
                const isGolden = goldenTickets.has(idStr);
                const isFlagged = flaggedTickets.has(idStr);
                return (
                  <div
                    key={`${ticket.id}-${index}`}
                    onClick={() => handleViewDetails(ticket)}
                    className="cursor-pointer"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0,1fr) auto",
                      gap: "4px 12px",
                      padding: "14px 4px",
                      borderBottom:
                        index === recentTickets.length - 1 ? "none" : "1px solid rgba(26,26,24,.08)",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11, color: "rgba(26,26,24,.48)", fontVariantNumeric: "tabular-nums" }}>
                        {d.idLine}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 500, margin: "2px 0 6px" }}>{d.title}</div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "rgba(26,26,24,.68)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                        title={d.summary}
                      >
                        {d.summary}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {d.pill ? (
                        <span
                          style={{
                            ...pillStyle(d.pill),
                            fontSize: 11.5,
                            fontWeight: 500,
                            padding: "4px 10px",
                            borderRadius: 999,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatStatus(d.pill)}
                        </span>
                      ) : null}
                      {ticket.type === "ticket" && (
                        <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="an-gbtn"
                            title="Golden ticket"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleGoldenTicket(ticket.id);
                            }}
                          >
                            <Star size={15} className={isGolden ? "fill-[#1A1A18] text-[#1A1A18]" : ""} />
                          </button>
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
                            <Flag size={15} className={isFlagged ? "fill-[#1A1A18] text-[#1A1A18]" : ""} />
                          </button>
                          <button
                            type="button"
                            className="an-gbtn"
                            title="Add comment"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddComment(ticket.id);
                            }}
                          >
                            <MessageSquare size={15} />
                          </button>
                        </div>
                      )}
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
