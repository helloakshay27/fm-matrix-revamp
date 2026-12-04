// unifiedselector // new comment //
import React, { useState } from "react";
import {
  ChevronDown,
  BarChart3,
  SlidersHorizontal,
  Activity,
  Calendar,
  Package,
  Settings,
  CheckSquare,
  Zap,
  Footprints,
  Leaf,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "react-router-dom";

interface SelectedAnalytic {
  id: string;

  module:
  "tickets" |
  "tasks" |
  "schedule" |
  "inventory" |
  "amc" |
  "assets" |
  "meeting_room" |
  "community" |
  "helpdesk" |
  "asset_management" |
  "inventory_management" |
  "parking_management" |
  "visitor_management" |
  "checklist_management" |
  "surveys" |
  "permit_to_work" |
  "incident_management" |
  "utility" |
  "amount_management" |
  "quickgate_management" |
  "escalation_management" |
  "occupancy_management" |
  "renewable_energy" |
  "patrolling";

  endpoint: string;
  title: string;
}

interface UnifiedAnalyticsSelectorProps {
  selectedAnalytics: SelectedAnalytic[];
  onSelectionChange: (analytics: SelectedAnalytic[]) => void;
}

// Analytics for regular dashboard (/dashboard)
const baseDashboardAnalyticsOptions = {
  tickets: {
    icon: Activity,
    label: "Tickets",
    color: "#C72030",
    options: [
      {
        id: "tickets_categorywise",
        endpoint: "tickets_categorywise",
        label: "Category-wise Tickets",
      },
      {
        id: "ticket_status",
        endpoint: "ticket_status",
        label: "Ticket Status Overview",
      },
      {
        id: "tickets_proactive_reactive",
        endpoint: "tickets_proactive_reactive",
        label: "Proactive/Reactive Tickets",
      },
      {
        id: "ticket_aging_matrix",
        endpoint: "ticket_aging_matrix",
        label: "Ticket Aging Matrix",
      },
      // {
      //   id: "unit_categorywise",
      //   endpoint: "unit_categorywise",
      //   label: "Unit Category-wise",
      // },
      {
        id: "response_tat",
        endpoint: "response_tat",
        label: "Response TAT Report",
      },
      {
        id: "resolution_tat",
        endpoint: "resolution_tat",
        label: "Resolution TAT Report",
      },

    ],
  },
  assets: {
    icon: Package,
    label: "Assets",
    color: "#06B6D4",
    options: [
      {
        id: "assets_status",
        endpoint: "asset_status",
        label: "Asset Status Distribution",
      },
      {
        id: "assets_statistics",
        endpoint: "asset_statistics",
        label: "Asset Statistics Overview",
      },
      {
        id: "assets_group_wise",
        endpoint: "group_wise",
        label: "Assets Group-Wise",
      },
      {
        id: "assets_category_wise",
        endpoint: "category_wise",
        label: "Category Wise Assets",
      },
      // {
      //   id: "assets_distribution",
      //   endpoint: "asset_distribution",
      //   label: "Asset Distribution (IT vs Non-IT)",
      // },
    ],
  },
  tasks: {
    icon: CheckSquare,
    label: "Tasks",
    color: "#10B981",
    options: [
      {
        id: "technical_checklist",
        endpoint: "technical_checklist",
        label: "Technical Checklist",
      },
      {
        id: "non_technical_checklist",
        endpoint: "non_technical_checklist",
        label: "Non-Technical Checklist",
      },
      {
        id: "top_ten_checklist",
        endpoint: "top_ten_checklist",
        label: "Top 10 Checklist",
      },
      {
        id: "site_wise_checklist",
        endpoint: "site_wise_checklist",
        label: "Site-wise Checklist",
      },
    ],
  },
  // schedule: {
  //   icon: Calendar,
  //   label: 'Schedule',
  //   color: '#3B82F6',
  //   options: [
  //     { id: 'schedule_overview', endpoint: 'schedule_overview', label: 'Schedule Overview' },
  //     { id: 'schedule_completion', endpoint: 'schedule_completion', label: 'Schedule Completion' },
  //     { id: 'resource_utilization', endpoint: 'resource_utilization', label: 'Resource Utilization' },
  //   ]
  // },
  // inventory: {
  //   icon: Package,
  //   label: 'Inventory',
  //   color: '#F59E0B',
  //   options: [
  //     { id: 'items_status', endpoint: 'items_status', label: 'Items Status' },
  //     { id: 'category_wise', endpoint: 'category_wise', label: 'Category-wise' },
  //     { id: 'green_consumption', endpoint: 'green_consumption', label: 'Green Consumption' },
  //     { id: 'aging_matrix', endpoint: 'aging_matrix', label: 'Aging Matrix' },
  //     { id: 'low_stock', endpoint: 'low_stock', label: 'Low Stock Items' },
  //     { id: 'high_value', endpoint: 'high_value', label: 'High Value Items' },
  //   ]
  // },
  amc: {
    icon: Settings,
    label: "AMC",
    color: "#8B5CF6",
    options: [
      {
        id: "amc_status_overview",
        endpoint: "status_overview",
        label: "Status Overview",
      },
      {
        id: "amc_type_distribution",
        endpoint: "type_distribution",
        label: "Type Distribution",
      },
      {
        id: "amc_unit_resource_wise",
        endpoint: "unit_resource_wise",
        label: "Unit Resource Distribution",
      },
      {
        id: "amc_service_stats",
        endpoint: "service_stats",
        label: "Service Statistics",
      },
      {
        id: "amc_expiry_analysis",
        endpoint: "expiry_analysis",
        label: "Expiry Analysis",
      },
      // { id: 'amc_service_tracking', endpoint: 'service_tracking', label: 'Service Tracking' },
      {
        id: "amc_coverage_by_location",
        endpoint: "coverage_by_location",
        label: "Coverage by Location",
      },
      // { id: 'amc_vendor_performance', endpoint: 'vendor_performance', label: 'Vendor Performance' },
    ],
  },
  meeting_room: {
    icon: BarChart3,
    label: "Meeting Room",
    color: "#C4B89D",
    options: [
      {
        id: "mr_revenue_overview",
        endpoint: "revenue_generation_overview",
        label: "Revenue Generation Overview",
      },
      {
        id: "mr_center_performance",
        endpoint: "center_performance_overview",
        label: "Center Wise - Performance Overview",
      },
      {
        id: "mr_center_wise_utilization",
        endpoint: "center_wise_meeting_room_utilization",
        label: "Center Wise - Meeting Room Utilization",
      },
      {
        id: "mr_response_tat_quarterly",
        endpoint: "response_tat_performance_quarterly",
        label: "Response TAT Performance",
      },
      {
        id: "mr_resolution_tat_quarterly",
        endpoint: "resolution_tat_performance_quarterly",
        label: "Resolution TAT Performance",
      },
    ],
  },
} as const;

// Analytics for executive dashboard (/dashboard-executive)
export const executiveAnalyticsOptions = {
  // assets: {
  //   icon: Package,
  //   label: "Assets",
  //   color: "#06B6D4",
  //   options: [
  //     {
  //       id: "assets_status",
  //       endpoint: "asset_status",
  //       label: "Asset Status Distribution",
  //     },
  //     {
  //       id: "assets_statistics",
  //       endpoint: "asset_statistics",
  //       label: "Asset Statistics Overview",
  //     },
  //     {
  //       id: "assets_group_wise",
  //       endpoint: "group_wise",
  //       label: "Assets Group-Wise",
  //     },
  //     {
  //       id: "assets_category_wise",
  //       endpoint: "category_wise",
  //       label: "Category Wise Assets",
  //     },
  //   ],
  // },
  community: {
    icon: BarChart3,
    label: "Community Programs",
    color: "#DAD6C9",
    options: [
      {
        id: "community_engagement_metrics",
        endpoint: "engagement_metrics",
        label: "Community Engagement Metrics",
      },
      {
        id: "community_site_adoption",
        endpoint: "site_wise_adoption_rate",
        label: "Site Wise Adoption Rate",
      },
    ],
  },
  helpdesk: {
    icon: BarChart3,
    label: "Helpdesk Management",
    color: "#DAD6C9",
    options: [
      // { id: "helpdesk_snapshot", endpoint: "snapshot", label: "Snapshot" },
      {
        id: "helpdesk_aging_closure_feedback",
        endpoint: "aging_closure_feedback",
        label: "Ticket Ageing, Closure Efficiency & Feedback by Center",
      },
      {
        id: "helpdesk_ticket_performance_metrics",
        endpoint: "ticket_performance_metrics",
        label:
          "Ticket Performance Metrics by Category – Volume, Closure Rate & Ageing",
      },
      {
        id: "helpdesk_customer_experience_feedback",
        endpoint: "customer_experience_feedback",
        label: "Customer Experience Feedback",
      },
      {
        id: "helpdesk_customer_rating_overview",
        endpoint: "customer_rating_overview",
        label: "Site Performance: Customer Rating Overview",
      },
      {
        id: "helpdesk_response_tat_quarterly",
        endpoint: "response_tat_performance_quarterly",
        label: "Response TAT Performance",
      },
      {
        id: "helpdesk_resolution_tat_quarterly",
        endpoint: "resolution_tat_performance_quarterly",
        label: "Resolution TAT Performance",
      },
      // {
      //   id: "helpdesk_unit_categorywise_proactive",
      //   endpoint: "unit_categorywise_proactive",
      //   label: "Unit Category-wise Tickets (Proactive)",
      // },
      // {
      //   id: "helpdesk_common_area_categorywise",
      //   endpoint: "common_area_categorywise",
      //   label: "Common Area Category-wise Tickets",
      // },
      // {
      //   id: "helpdesk_common_area_categorywise_proactive",
      //   endpoint: "common_area_categorywise_proactive",
      //   label: "Common Area Category-wise Tickets (Proactive)",
      // },
      {
        id: "tickets_categorywise",
        endpoint: "tickets_categorywise",
        label: "Category-wise Tickets",
        module: "tickets",
      },
      {
        id: "ticket_status",
        endpoint: "ticket_status",
        label: "Ticket Status Overview",
        module: "tickets",
      },
      {
        id: "tickets_proactive_reactive",
        endpoint: "tickets_proactive_reactive",
        label: "Proactive/Reactive Tickets",
        module: "tickets",
      },
      {
        id: "ticket_aging_matrix",
        endpoint: "ticket_aging_matrix",
        label: "Ticket Aging Matrix",
        module: "tickets",
      },
      {
        id: "response_tat",
        endpoint: "response_tat",
        label: "Response TAT Report",
        module: "tickets",
      },
      {
        id: "resolution_tat",
        endpoint: "resolution_tat",
        label: "Resolution TAT Report",
        module: "tickets",
      },
    ],
  },

  asset_management: {
    icon: Package,
    label: "Asset Management",
    color: "#06B6D4",
    options: [
      {
        id: "am_company_asset_overview",
        endpoint: "company_asset_overview",
        label: "Company Wise Asset Overview",
      },
      {
        id: "am_center_assets_downtime",
        endpoint: "center_assets_downtime",
        label: "Center Wise – Assets And Downtime Metrics",
      },
      {
        id: "am_highest_maintenance_assets",
        endpoint: "highest_maintenance_assets",
        label: "Assets With Highest Maintenance Spend",
      },
      {
        id: "assets_status",
        module: "assets",
        endpoint: "asset_status",
        label: "Asset Status Distribution",
      },
      {
        id: "assets_statistics",
        module: "assets",
        endpoint: "asset_statistics",
        label: "Asset Statistics Overview",
      },
      {
        id: "assets_group_wise",
        module: "assets",
        endpoint: "group_wise",
        label: "Assets Group-Wise",
      },
      {
        id: "assets_category_wise",
        module: "assets",
        endpoint: "category_wise",
        label: "Category Wise Assets",
      },
      // {
      //   id: "am_amc_contract_summary",
      //   endpoint: "amc_contract_summary",
      //   label: "AMC Contract Summary",
      // },
      // {
      //   id: "am_amc_contract_expiry_90",
      //   endpoint: "amc_contract_expiry_90",
      //   label: "AMC Contract Summary – Expiry in Days",
      // },
    ],
  },

  inventory_management: {
    icon: Package,
    label: "Inventory Management",
    color: "#F59E0B",
    options: [
      {
        id: "inv_overview_summary",
        endpoint: "inventory_overview_summary",
        label: "Overview Summary",
      },
      // {
      //   id: "inv_overstock_top10",
      //   endpoint: "inventory_overstock_top10",
      //   label: "Overstock Analysis – Top 10 Items",
      // },
      {
        id: "consumables_top_center",
        endpoint: "top_consumables_center",
        label: "Top Consumables – Centre-wise Overview",
      },
      {
        id: "consumables_value_quarterly",
        endpoint: "consumable_inventory_value_quarterly",
        label: "Consumable Inventory Value – Comparison",
      },
      {
        id: "inv_consumption_report_green",
        endpoint: "consumption_report_green",
        label: "Consumption Report – Green",
      },
      {
        id: "inv_consumption_report_non_green",
        endpoint: "consumption_report_non_green",
        label: "Consumption Report – Non-Green",
      },
    ],
  },


  checklist_management: {
    icon: CheckSquare,
    label: "Checklist Management",
    color: "#C4B89D",
    options: [
      {
        id: "technical_checklist",
        endpoint: "technical_checklist",
        label: "Technical Checklist",
        module: "tasks",
      },
      {
        id: "non_technical_checklist",
        endpoint: "non_technical_checklist",
        label: "Non-Technical Checklist",
        module: "tasks",
      },
      {
        id: "top_ten_checklist",
        endpoint: "top_ten_checklist",
        label: "Top 10 Checklist",
        module: "tasks",
      },
      {
        id: "site_wise_checklist",
        endpoint: "site_wise_checklist",
        label: "Site-wise Checklist",
        module: "tasks",
      },
      // {
      //   id: "cm_progress_quarterly",
      //   endpoint: "cm_progress_quarterly",
      //   label: "Checklist Progress Status – Center-Wise Comparison",
      // },
      // {
      //   id: "cm_overdue_centerwise",
      //   endpoint: "cm_overdue_centerwise",
      //   label:
      //     "Top 10 Overdue Checklists – Center-wise Contribution Comparison",
      // },
    ],
  },

  permit_to_work: {
    icon: BarChart3,
    label: "Permit To Work",
    color: "#C72030",
    options: [
      {
        id: "permit_site_wise",
        endpoint: "site_wise_permits_report",
        label: "Permit Site Wise Report",
      },
      {
        id: "permit_status",
        endpoint: "permits_status_data",
        label: "Permit Status",
      },
    ],
  },

  incident_management: {
    icon: BarChart3,
    label: "Incident Management",
    color: "#C72030",
    options: [
      {
        id: "incident_top_categories",
        endpoint: "top_categories",
        label: "Top 5 Category-wise Incidents",
      },
      {
        id: "incident_status_summary",
        endpoint: "status_summary",
        label: "Incident Status Distribution",
      },
      {
        id: "incident_level_wise",
        endpoint: "level_wise",
        label: "Level Wise Incidents",
      },
      {
        id: "incident_rca_data",
        endpoint: "rca_data",
        label: "RCA Data Table",
      },
      {
        id: "incident_body_injury",
        endpoint: "body_injury_chart",
        label: "Body Injury Chart",
      },
      {
        id: "incident_safety_metrics",
        endpoint: "safety_metrics",
        label: "Incident Summary",
      },
      {
        id: "incident_cause_wise",
        endpoint: "cause_wise_incidents",
        label: "Primary Root Cause Category",
      },
    ],
  },

  parking_management: {
    icon: BarChart3,
    label: "Parking Management",
    color: "#A0B5C1",
    options: [
      {
        id: "parking_statistics",
        endpoint: "parking_statistics",
        label: "Parking Statistics Overview",
      },
    ],
  },

   patrolling: {
    icon: Footprints,
    label: "Patrolling",
    color: "#DAD6C9",
    options: [
      { id: "patrolling_overview", endpoint: "patrolling_overview", label: "Patrolling Overview" },
      { id: "patrolling_status_distribution", endpoint: "patrolling_status_distribution", label: "Status Distribution" },
      { id: "patrolling_trend", endpoint: "patrolling_trend", label: "Patrolling Trend" },
      { id: "patrolling_guard_performance", endpoint: "patrolling_guard_performance", label: "Guard Performance" },
      { id: "patrolling_location_analysis", endpoint: "patrolling_location_analysis", label: "Location Analysis" },
      { id: "patrolling_tickets_by_category", endpoint: "patrolling_tickets_by_category", label: "Tickets by Category" },
      { id: "patrolling_ticket_link_and_staff", endpoint: "patrolling_ticket_link_and_staff", label: "Ticket Link & Staff" },
      { id: "patrolling_completion_by_shift", endpoint: "patrolling_completion_by_shift", label: "Completion by Shift" },
    ],
  },

  amount_management: {
    icon: BarChart3,
    label: "Amount",
    color: "#6B5EA8",
    options: [
      {
        id: "amount_overview",
        endpoint: "top_management_total_amount",
        label: "Amount Overview",
      },
      {
        id: "amount_client_wise",
        endpoint: "total_outstanding_amount_client_wise",
        label: "Site-wise Outstanding",
      },
    ],
  },

  quickgate_management: {
    icon: CheckSquare,
    label: "Quick Gate",
    color: "#D97655",
    options: [
      {
        id: "quickgate_overview",
        endpoint: "visitor_summary",
        label: "Gate Pass Overview",
      },
      {
        id: "quickgate_site_wise_visitors",
        endpoint: "site_wise_visitors",
        label: "Site-wise Visitor Count",
      },
      {
        id: "quickgate_site_wise_goods_inward",
        endpoint: "site_wise_goods_inward",
        label: "Site-wise Goods Inward",
      },
      // {
      //   id: "quickgate_delivery_visitors",
      //   endpoint: "delivery_visitor_data",
      //   label: "Delivery Visitors",
      // },
      {
        id: "quickgate_goods_staff_overview",
        endpoint: "goods_staff_overview",
        label: "Goods & Staff Overview",
      },
    ],
  },

  escalation_management: {
    icon: BarChart3,
    label: "Escalation",
    color: "#E7848E",
    options: [
      {
        id: "escalation_kpis",
        endpoint: "escalation_kpis",
        label: "Escalation Overview",
      },
      {
        id: "escalation_zone_wise",
        endpoint: "zone_wise",
        label: "Zone Escalations",
      },
      {
        id: "escalation_category_wise",
        endpoint: "category_wise",
        label: "Category Wise Executive Escalations",
      },
      {
        id: "escalation_service_partner_evaluation",
        endpoint: "service_partner_evaluation",
        label: "Service Partner Evaluation",
      },
    ],
  },

  // renewable_energy: {
  //   icon: Leaf,
  //   label: "Renewable Energy",
  //   color: "#798C5E",
  //   options: [
  //     {
  //       id: "renewable_energy_breakdown",
  //       endpoint: "renewable_energy_breakdown",
  //       label: "Total Renewable Energy Breakdown",
  //     },
  //     {
  //       id: "renewable_energy_comparison",
  //       endpoint: "renewable_energy_comparison",
  //       label: "Energy Consumption vs. RE Power Purchased & Obligations",
  //     },
  //     {
  //       id: "renewable_energy_breakdown_over_time",
  //       endpoint: "renewable_energy_breakdown_over_time",
  //       label: "Total Renewable Energy Breakdown Over Time",
  //     },
  //   ],
  // },

  occupancy_management: {
    icon: BarChart3,
    label: "Occupancy Summary",
    color: "#9EC8BA",
    options: [
      {
        id: "occupancy_summary",
        endpoint: "occupancy_summary",
        label: "Occupancy Summary",
      },
    ],
  },

  utility: {
    icon: Zap,
    label: "Utility Consumption",
    color: "#10B981",
    options: [
      // {
      //   id: "utility_energy_kpis",
      //   endpoint: "energy_kpis",
      //   label: "Energy KPIs",
      // },
      {
        id: "utility_sub_meter_sources",
        endpoint: "sub_meter_sources",
        label: "Sub Meter Sources",
      },
      {
        id: "utility_site_wise_power",
        endpoint: "site_wise_power",
        label: "Site Wise Power",
      },
      {
        id: "utility_water_kpis",
        endpoint: "water_kpis",
        label: "Water KPIs",
      },
      {
        id: "utility_source_breakdown",
        endpoint: "source_breakdown",
        label: "Source Breakdown",
      },
      {
        id: "utility_site_wise_water",
        endpoint: "site_wise_water",
        label: "Site Wise Water",
      },
      {
        id: "utility_water_time_series",
        endpoint: "water_time_series",
        label: "Water Consumption Time Series",
      },
      {
        id: "utility_carbon_emission",
        endpoint: "carbon_emission",
        label: "Carbon Emission Scopes",
      },
      {
        id: "utility_energy_intensity",
        endpoint: "energy_intensity",
        label: "Energy Intensity",
      },
      {
        id: "utility_site_wise_ev_consumption",
        endpoint: "site_wise_ev_consumption",
        label: "Site Wise EV Consumption",
      },
      {
        id: "utility_site_wise_dry_waste_segregation",
        endpoint: "site_wise_dry_waste_segregation",
        label: "Site Wise Waste Segregation",
      },
      {
        id: "utility_card_fuel_consumption",
        endpoint: "card_fuel_consumption",
        label: "Fuel Consumption",
      },
      {
        id: "utility_power_consumption_top_management",
        endpoint: "power_consumption_top_management",
        label: "Power Consumption Top Management",
      },
      {
        id: "utility_water_consumption_top_management",
        endpoint: "water_consumption_top_management",
        label: "Water Consumption Top Management",
      },
    ],
  },

  // visitor_management: {
  //   icon: BarChart3,
  //   label: "Visitor Management",
  //   color: "#B8C4D9",
  //   options: [
  //     {
  //       id: "visitor_trend_analysis",
  //       endpoint: "visitor_trend_analysis",
  //       label: "Visitor Trend Analysis",
  //     },
  //   ],
  // },

  // surveys: {
  //   icon: BarChart3,
  //   label: 'Surveys',
  //   color: '#8B5CF6',
  //   options: [
  //     { id: 'survey_summary', endpoint: 'survey_summary', label: 'Survey Summary' },
  //     { id: 'survey_status_distribution', endpoint: 'survey_status_distribution', label: '' },
  //     { id: 'top_surveys', endpoint: 'top_surveys', label: 'Top Surveys' },
  //   ]
  // },
} as const;

// Regular dashboard (/dashboard): the base modules plus the modules shared with the
// executive catalog. Utility Consumption leaves out the two "Top Management" cards.
const EXCLUDED_REGULAR_UTILITY_IDS = new Set([
  "utility_power_consumption_top_management",
  "utility_water_consumption_top_management",
]);

export const dashboardAnalyticsOptions = {
  ...baseDashboardAnalyticsOptions,
  incident_management: executiveAnalyticsOptions.incident_management,
  quickgate_management: executiveAnalyticsOptions.quickgate_management,
  utility: {
    ...executiveAnalyticsOptions.utility,
    options: executiveAnalyticsOptions.utility.options.filter(
      (option) => !EXCLUDED_REGULAR_UTILITY_IDS.has(option.id)
    ),
  },
  permit_to_work: executiveAnalyticsOptions.permit_to_work,
} as const;

/**
 * "Ticket Type Wise Distribution" is not a selectable option: it's a companion card that shows
 * automatically while at least one Helpdesk Management chart is selected (executive dashboard)
 * and disappears once none are.
 */
export const TICKET_TYPE_WISE_ID = "helpdesk_ticket_type_wise";
export const TICKET_TYPE_WISE_ANALYTIC = {
  id: TICKET_TYPE_WISE_ID,
  module: "helpdesk" as const,
  endpoint: "chart_ticket_type_wise",
  title: "Ticket Type Wise Distribution",
};

const HELPDESK_OPTION_IDS = new Set<string>(
  executiveAnalyticsOptions.helpdesk.options.map((option) => option.id)
);

/**
 * Adds or removes the derived Ticket Type Wise card so it tracks the Helpdesk selection.
 * Returns the same array reference when nothing needs to change.
 */
export function syncTicketTypeWiseCard<T extends { id: string }>(analytics: T[]): T[] {
  const hasHelpdeskChart = analytics.some(
    (analytic) => analytic.id !== TICKET_TYPE_WISE_ID && HELPDESK_OPTION_IDS.has(analytic.id)
  );
  const hasCard = analytics.some((analytic) => analytic.id === TICKET_TYPE_WISE_ID);
  const card = TICKET_TYPE_WISE_ANALYTIC as unknown as T;
  // It leads the Helpdesk charts, so it goes first rather than being appended to the end.
  if (hasHelpdeskChart && !hasCard) return [card, ...analytics];
  if (!hasHelpdeskChart && hasCard) return analytics.filter((analytic) => analytic.id !== TICKET_TYPE_WISE_ID);
  if (hasHelpdeskChart && analytics[0]?.id !== TICKET_TYPE_WISE_ID) {
    return [analytics.find((analytic) => analytic.id === TICKET_TYPE_WISE_ID) as T, ...analytics.filter((analytic) => analytic.id !== TICKET_TYPE_WISE_ID)];
  }
  return analytics;
}

export const UnifiedAnalyticsSelector: React.FC<
  UnifiedAnalyticsSelectorProps
> = ({ selectedAnalytics, onSelectionChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  // Determine which analytics options to use based on the current path
  const analyticsOptions = location.pathname.includes('/dashboard-executive')
    ? executiveAnalyticsOptions
    : dashboardAnalyticsOptions;

  const isAnalyticSelected = (moduleKey: string, optionId: string): boolean => {
    return selectedAnalytics.some((analytic) => analytic.id === optionId);
  };

  const toggleAnalytic = (moduleKey: string, option: any) => {
    const analyticId = option.id;
    const isSelected = isAnalyticSelected(moduleKey, analyticId);

    if (isSelected) {
      // Remove from selection
      onSelectionChange(
        selectedAnalytics.filter((analytic) => analytic.id !== analyticId)
      );
    } else {
      // Add to selection
      const newAnalytic: SelectedAnalytic = {
        id: analyticId,
        module: (option.module ?? moduleKey) as any,
        endpoint: option.endpoint,
        title: option.label,
      };
      onSelectionChange([...selectedAnalytics, newAnalytic]);
    }
  };

  const selectAllForModule = (moduleKey: string, selected: boolean) => {
    const module = analyticsOptions[moduleKey as keyof typeof analyticsOptions] as any;
    if (!module) return;

    const moduleOptions = module.options;
    // Match by option id, not analytic.module: a group can hold options from another module
    const optionIds = new Set(moduleOptions.map((option: any) => option.id));
    const filteredAnalytics = selectedAnalytics.filter(
      (analytic) => !optionIds.has(analytic.id)
    );

    if (selected) {
      const newAnalytics = moduleOptions.map((option: any) => ({
        id: option.id,
        module: (option.module ?? moduleKey) as any,
        endpoint: option.endpoint,
        title: option.label,
      }));
      onSelectionChange([...filteredAnalytics, ...newAnalytics]);
    } else {
      onSelectionChange(filteredAnalytics);
    }
  };

  const getModuleSelectionState = (moduleKey: string) => {
    const module = analyticsOptions[moduleKey as keyof typeof analyticsOptions] as any;
    if (!module) return "none";

    const moduleOptions = module.options;
    const selectedCount = moduleOptions.filter((option: any) =>
      isAnalyticSelected(moduleKey, option.id)
    ).length;

    if (selectedCount === 0) return "none";
    if (selectedCount === moduleOptions.length) return "all";
    return "partial";
  };

  // The derived Ticket Type Wise card isn't something the user picked, so don't count it.
  const getTotalSelectedCount = () =>
    selectedAnalytics.filter((analytic) => analytic.id !== TICKET_TYPE_WISE_ID).length;

  const selectAllAnalytics = () => {
    const allAnalytics: SelectedAnalytic[] = Object.entries(analyticsOptions).flatMap(
      ([moduleKey, module]) =>
        (module as any).options.map((option: any) => ({
          id: option.id,
          module: (option.module ?? moduleKey) as any,
          endpoint: option.endpoint,
          title: option.label,
        }))
    );
    onSelectionChange(allAnalytics);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="flex h-10 items-center gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2] [&_svg]:text-[rgba(26,26,24,0.68)]"
          data-analytics-selector
        >
          <SlidersHorizontal className="h-4 w-4" />
          Analytics ({getTotalSelectedCount()})
          <ChevronDown className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 rounded-xl border border-[rgba(26,26,24,0.08)] bg-white p-0 shadow-[0_8px_28px_rgba(26,26,24,0.12)]"
        align="end"
      >
        <div className="border-b border-[rgba(26,26,24,0.08)] p-4">
          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[rgba(26,26,24,0.48)]">Select Analytics</h4>
          <p className="mt-1 text-[12px] text-[rgba(26,26,24,0.48)]">
            Choose analytics from different modules
          </p>
        </div>

        <div className="max-h-72 overflow-y-auto">
          {Object.entries(analyticsOptions).map(
            ([moduleKey, module], index) => {
              const Icon = module.icon;
              const selectionState = getModuleSelectionState(moduleKey);

              return (
                <div key={moduleKey}>
                  <div className="p-4">
                    {/* Module Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
                        <span className="text-[12.5px] font-semibold text-[#1A1A18]">
                          {module.label}
                        </span>
                      </div>
                      <Checkbox
                        checked={selectionState === "all"}
                        onCheckedChange={(checked) =>
                          selectAllForModule(moduleKey, checked as boolean)
                        }
                        className="data-[state=checked]:border-[#1A1A18] data-[state=checked]:bg-[#1A1A18]"
                      />
                    </div>

                    {/* Module Options */}
                    <div className="space-y-2 ml-6">
                      {module.options.map((option) => (
                        <div
                          key={option.id}
                          className="flex items-center gap-2"
                        >
                          <Checkbox
                            checked={isAnalyticSelected(moduleKey, option.id)}
                            onCheckedChange={() =>
                              toggleAnalytic(moduleKey, option)
                            }
                            id={option.id}
                            className="data-[state=checked]:border-[#1A1A18] data-[state=checked]:bg-[#1A1A18]"
                          />
                          <Label
                            htmlFor={option.id}
                            className="flex-1 cursor-pointer text-[12.5px] font-medium text-[rgba(26,26,24,0.68)] hover:text-[#1A1A18]"
                          >
                            {option.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {index < Object.entries(analyticsOptions).length - 1 && (
                    <Separator className="bg-[rgba(26,26,24,0.08)]" />
                  )}
                </div>
              );
            }
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[rgba(26,26,24,0.08)] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[rgba(26,26,24,0.48)]">
              {getTotalSelectedCount()} analytics selected
            </span>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={selectAllAnalytics}
                className="h-8 px-2 text-[12px] font-medium text-[rgba(26,26,24,0.68)] hover:bg-[#F7F6F2] hover:text-[#1A1A18]"
              >
                Select All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSelectionChange([])}
                className="h-8 px-2 text-[12px] font-medium text-[rgba(26,26,24,0.68)] hover:bg-[#F7F6F2] hover:text-[#1A1A18]"
              >
                Clear All
              </Button>
              <Button
                size="sm"
                onClick={() => setIsOpen(false)}
                className="h-8 rounded-lg bg-[#1A1A18] px-3 text-[12px] font-medium text-white hover:bg-[#1A1A18]/90 hover:text-white"
                variant="ghost"
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

