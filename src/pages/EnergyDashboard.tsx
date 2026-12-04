import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssetStats } from "@/components/AssetStats";
import {
  Zap,
  Zap as ZapIcon,
  BarChart3,
  Droplets,
  Flame,
  Wind,
  Calendar,
} from "lucide-react";
import { TicketAnalyticsFilterDialog } from "@/components/TicketAnalyticsFilterDialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
} from "@/components/ui/pagination";

// Page list for the pager: first, last, and current ±1, with ellipses for gaps.
const getPageNumbers = (
  current: number,
  total: number
): (number | "ellipsis")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
};
import { AssetDataTable } from "@/components/AssetDataTable";
import type { Asset } from "@/hooks/useAssets";
import { AnalyticsCard, AnalyticsDonut, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";
import { EnergyChartSelector, EnergySiteWiseChart } from "@/components/EnergyAnalyticsParts";
import { API_CONFIG } from "@/config/apiConfig";
import { useUtilityEvents } from '@/components/PostHogUtilityEvents';

// ── dnd-kit — same imports as TicketDashboard ─────────────────────────────────
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// ─── Types ────────────────────────────────────────────────────────────────────

type ChartKey = "cumulative" | "siteWise";

// ─── SortableChartItem — exact same component as in TicketDashboard ───────────

const SortableChartItem = ({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // Prevent drag from triggering on button / icon clicks
  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest("[data-download]") ||
      target.closest("svg") ||
      target.tagName === "BUTTON" ||
      target.tagName === "SVG" ||
      target.closest(".download-btn") ||
      target.closest("[data-download-button]")
    ) {
      e.stopPropagation();
      return;
    }
    if (listeners?.onPointerDown) {
      listeners.onPointerDown(e);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onPointerDown={handlePointerDown}
      className="cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md group"
    >
      {children}
    </div>
  );
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const transformEnergyAsset = (
  asset: any,
  index: number,
  currentPage: number
): Asset => ({
  id: asset.id?.toString() || "",
  name: asset.name || asset.location || "",
  serialNumber: (currentPage - 1) * 15 + index + 1,
  assetNumber: asset.asset_number || asset.id || "",
  status: ((): "in_use" | "breakdown" | "disposed" | "in_storage" => {
    if (asset.status === "in_use" || asset.status === "in use") return "in_use";
    if (asset.status === "breakdown") return "breakdown";
    if (asset.status === "disposed") return "disposed";
    return "in_storage";
  })(),
  siteName: asset.site_name || asset.location?.split(" - ")[0] || "",
  building:
    typeof asset.building === "string"
      ? { name: asset.building }
      : asset.building || null,
  wing:
    typeof asset.wing === "string" ? { name: asset.wing } : asset.wing || null,
  area:
    typeof asset.area === "string" ? { name: asset.area } : asset.area || null,
  pmsRoom:
    typeof asset.room === "string" ? { name: asset.room } : asset.room || null,
  assetGroup: asset.meter_type || asset.meterType || "",
  assetSubGroup: asset.asset_type || "",
  assetType: false,
  purchaseCost: asset.purchase_cost || asset.cost,
  currentBookValue: asset.current_book_value || null,
  floor:
    typeof asset.floor === "string"
      ? { name: asset.floor }
      : asset.floor || null,
  category: asset.meter_type || asset.meterType || "Energy Asset",
});

const calculateStats = (energyData: any[] = []) => ({
  totalConsumption: energyData.reduce(
    (sum, e) => sum + (e.consumption || 0),
    0
  ),
  totalCost: energyData.reduce((sum, e) => sum + (e.cost || 0), 0),
  avgEfficiency: energyData.length
    ? energyData.reduce((sum, e) => sum + (e.efficiency || 0), 0) /
      energyData.length
    : 0,
  highUsageAlerts: energyData.filter(
    (e) => e.status === "High" || e.status === "breakdown"
  ).length,
  normalUsage: energyData.filter(
    (e) =>
      e.status === "Normal" || e.status === "in_use" || e.status === "in use"
  ).length,
  totalMeters: energyData.length,
  peakConsumption: energyData.length
    ? Math.max(...energyData.map((e) => e.consumption || 0))
    : 0,
});

// ─── Chart label map ──────────────────────────────────────────────────────────

const CHART_LABELS: Record<ChartKey, string> = {
  cumulative: "Sub Meter Sources",
  siteWise: "Site Wise Power",
};

const ALL_CHART_KEYS: ChartKey[] = ["cumulative", "siteWise"];

// ─── Main Component ───────────────────────────────────────────────────────────

export const EnergyDashboard = () => {
  const navigate = useNavigate();
  const { onUtilityAnalyticsViewed } = useUtilityEvents();

  // List tab
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [energyAssets, setEnergyAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // Current page lives in the URL (?page=N) so refresh / Back / shared links keep it.
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = parseInt(searchParams.get("page") || "1", 10);
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const setCurrentPage = useCallback(
    (page: number, replace = false) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (page > 1) next.set("page", String(page));
          else next.delete("page");
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isAnalyticsFilterOpen, setIsAnalyticsFilterOpen] = useState(false);

  // Analytics tab
  const [isChartSelectorOpen, setIsChartSelectorOpen] = useState(false);
  const [selectedCharts, setSelectedCharts] = useState<
    Record<ChartKey, boolean>
  >({ cumulative: true, siteWise: true });

  // KPI card data from API
  const [kpiData, setKpiData] = useState<{
    power_consumption: number;
    dg_total: number;
    renewable_total: number;
    ev_total: number;
    solar: number;
    wind: number;
    hydro: number;
    percentage: { Solar: number; Wind: number; Hydro: number };
    pie: { Solar: number; Wind: number; Hydro: number };
    sub_meter_sources?: { name: string; value: number; color?: string }[];
  } | null>(null);
  const [kpiLoading, setKpiLoading] = useState(false);

  // Site-wise power consumption data from API
  const [sitePowerData, setSitePowerData] = useState<any[]>([]);
  const [sitePowerLoading, setSitePowerLoading] = useState(false);

  // ── Drag & drop state ─────────────────────────────────────────────────────
  const [chartOrder, setChartOrder] = useState<ChartKey[]>([...ALL_CHART_KEYS]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Exact same handler as TicketDashboard
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setChartOrder((items) => {
        const oldIndex = items.indexOf(active.id as ChartKey);
        const newIndex = items.indexOf(over?.id as ChartKey);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  // ── Date range ────────────────────────────────────────────────────────────
  const getDefaultDateRange = () => {
    const today = new Date();
    const lastYear = new Date(today);
    lastYear.setFullYear(today.getFullYear() - 1);
    const fmt = (d: Date) =>
      `${String(d.getDate()).padStart(2, "0")}/${String(
        d.getMonth() + 1
      ).padStart(2, "0")}/${d.getFullYear()}`;
    return { startDate: fmt(lastYear), endDate: fmt(today) };
  };
  const [analyticsDateRange, setAnalyticsDateRange] =
    useState(getDefaultDateRange);

  // ── Helper: convert DD/MM/YYYY to YYYY-MM-DD for API ─────────────────────
  const toApiDate = (ddmmyyyy: string): string => {
    const parts = ddmmyyyy.split("/");
    if (parts.length !== 3) return ddmmyyyy;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  // ── Helper: get site_id from localStorage ─────────────────────────────────
  const getSiteId = () => localStorage.getItem("selectedSiteId") || "";

  // ── Fetch assets (list tab) ───────────────────────────────────────────────
  useEffect(() => {
    const fetchAssets = async () => {
      setLoading(true);
      setError("");
      try {
        let baseUrl = localStorage.getItem("baseUrl");
        const token = localStorage.getItem("token");
        if (!baseUrl || !token)
          throw new Error("Base URL or token not set in localStorage");
        if (!/^https?:\/\//i.test(baseUrl)) baseUrl = `https://${baseUrl}`;
        let url = `${baseUrl}/pms/assets.json?page=${currentPage}&type=Energy`;
        if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        if (!response.ok) throw new Error("Failed to fetch energy assets");
        const data = await response.json();
        setEnergyAssets(data.assets || []);
        setTotalCount(data.pagination?.total_count || 0);
        const pages = data.pagination?.total_pages || 1;
        setTotalPages(pages);
        // Page from the URL is past the end (e.g. ?page=99) — snap to the last page.
        if (currentPage > pages) setCurrentPage(pages, true);
      } catch (err: any) {
        setError(err.message || "Error fetching energy assets");
        setEnergyAssets([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, [currentPage, searchTerm]);

  // ── Fetch KPI cards + Site-wise power data (analytics tab) ────────────────
  const fetchAnalyticsData = useCallback(async () => {
    const siteId = getSiteId();
    const fromDate = toApiDate(analyticsDateRange.startDate);
    const toDate = toApiDate(analyticsDateRange.endDate);
    const baseUrl = API_CONFIG.BASE_URL;
    const token = API_CONFIG.TOKEN;

    if (!baseUrl || !token) return;

    // Fetch KPI data
    setKpiLoading(true);
    try {
      const kpiUrl = `${baseUrl}/utility_dashboard/energy_kpis.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}`;
      const kpiRes = await fetch(kpiUrl, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (kpiRes.ok) {
        const kpiJson = await kpiRes.json();
        if (kpiJson.success === 1 && kpiJson.response) {
          setKpiData(kpiJson.response);
        }
      }
    } catch (err) {
      console.error("Error fetching energy KPIs:", err);
    } finally {
      setKpiLoading(false);
    }

    // Fetch site-wise power consumption
    setSitePowerLoading(true);
    try {
      const siteUrl = `${baseUrl}/utility_dashboard/card_site_wise_power_consumption.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}`;
      const siteRes = await fetch(siteUrl, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (siteRes.ok) {
        const siteJson = await siteRes.json();
        if (siteJson.success === 1 && siteJson.response) {
          // Transform API response object into array for chart
          const transformed = Object.entries(siteJson.response).map(([siteName, values]: [string, any]) => ({
            site: siteName,
            mains: values.main || 0,
            dg: values.dg || 0,
            solar: values.solar || 0,
            consumptionPerSqFt: values.consumption_per_sq_feet || 0,
          }));
          setSitePowerData(transformed);
        }
      }
    } catch (err) {
      console.error("Error fetching site-wise power data:", err);
    } finally {
      setSitePowerLoading(false);
    }
  }, [analyticsDateRange]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData]);

  // ── Download handlers for charts ──────────────────────────────────────────
  const handleSubMeterDownload = async () => {
    const siteId = getSiteId();
    const fromDate = toApiDate(analyticsDateRange.startDate);
    const toDate = toApiDate(analyticsDateRange.endDate);
    const baseUrl = API_CONFIG.BASE_URL;
    const token = API_CONFIG.TOKEN;

    try {
      const url = `${baseUrl}/utility_dashboard/energy_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=renewable`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) {
        const blob = await res.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = `sub_meter_sources_${fromDate}_to_${toDate}.xlsx`;
        a.click();
        URL.revokeObjectURL(downloadUrl);
      }
    } catch (err) {
      console.error("Error downloading sub meter data:", err);
    }
  };

  const handleSiteWiseDownload = async () => {
    const siteId = getSiteId();
    const fromDate = toApiDate(analyticsDateRange.startDate);
    const toDate = toApiDate(analyticsDateRange.endDate);
    const baseUrl = API_CONFIG.BASE_URL;
    const token = API_CONFIG.TOKEN;

    try {
      const url = `${baseUrl}/utility_dashboard/energy_download.json?site_id=${siteId}&from_date=${fromDate}&to_date=${toDate}&type=sitewise_consumption`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) {
        const blob = await res.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = `site_wise_power_consumption_${fromDate}_to_${toDate}.xlsx`;
        a.click();
        URL.revokeObjectURL(downloadUrl);
      }
    } catch (err) {
      console.error("Error downloading site-wise data:", err);
    }
  };

  const filteredEnergyAssets = energyAssets.filter(
    (asset: any) =>
      (asset.location || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (asset.id?.toString() || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );
  const displayAssets = filteredEnergyAssets.map((asset, idx) =>
    transformEnergyAsset(asset, idx, currentPage)
  );
  const calculatedStats = calculateStats(filteredEnergyAssets);

  const stats = {
    total_count: totalCount,
    total_value: 0,
    non_it_assets: calculatedStats.normalUsage,
    it_assets: 0,
    in_use_count: calculatedStats.normalUsage,
    breakdown_count: calculatedStats.highUsageAlerts,
    in_store: 0,
    allocated_count: calculatedStats.totalMeters,
    dispose_assets: 0,
  };

  const visibleColumns = {
    actions: true,
    serialNumber: true,
    assetName: true,
    assetId: true,
    assetNo: true,
    assetStatus: true,
    site: true,
    building: false,
    wing: false,
    floor: false,
    area: false,
    room: false,
    meterType: true,
    assetType: true,
    category: true,
  };

  const handleAddReading = () =>
    navigate("/utility/energy/add-asset?type=energy");
  const handleViewAsset = (assetId: string) =>
    navigate(`/maintenance/asset/details/${assetId}?type=Energy`);
  const handleSelectAll = (checked: boolean) =>
    checked
      ? setSelectedAssets(displayAssets.map((a) => a.id))
      : setSelectedAssets([]);
  const handleSelectAsset = (assetId: string, checked: boolean) =>
    checked
      ? setSelectedAssets((p) => [...p, assetId])
      : setSelectedAssets((p) => p.filter((id) => id !== assetId));
  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1, true);
  };

  // Only render charts that are both selected and in order
  const orderedVisibleCharts = chartOrder.filter((key) => selectedCharts[key]);

  const handleTabChange = (value: string) => {
    if (value === 'analytics') {
      const d1 = new Date(toApiDate(analyticsDateRange.startDate));
      const d2 = new Date(toApiDate(analyticsDateRange.endDate));
      const days = (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) ? Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24)) : 0;
      
      onUtilityAnalyticsViewed({
        module: 'energy',
        date_range_days: days,
        kwh_total_shown: kpiData?.power_consumption != null
      });
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <Tabs defaultValue="list" className="w-full" onValueChange={handleTabChange}>
        <TabsList className="inline-flex h-auto w-fit gap-0.5 rounded-xl border-0 bg-[rgba(26,26,24,0.055)] p-[3px]">
          <TabsTrigger
            value="list"
            className="flex items-center gap-2 rounded-[10px] border-none px-4 py-2 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#1A1A18] data-[state=active]:shadow-[0_1px_2px_rgba(26,26,24,0.12)] data-[state=inactive]:bg-transparent data-[state=inactive]:text-[rgba(26,26,24,0.55)]"
          >
            <Zap className="w-4 h-4" />
            List
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="flex items-center gap-2 rounded-[10px] border-none px-4 py-2 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#1A1A18] data-[state=active]:shadow-[0_1px_2px_rgba(26,26,24,0.12)] data-[state=inactive]:bg-transparent data-[state=inactive]:text-[rgba(26,26,24,0.55)]"
          >
            <BarChart3 className="w-4 h-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* ── List Tab ──────────────────────────────────────────────────────── */}
        <TabsContent value="list" className="mt-6">
          <AssetStats stats={stats} />
          <div>
            <AssetDataTable
              assets={displayAssets}
              selectedAssets={selectedAssets}
              visibleColumns={visibleColumns}
              onSelectAll={handleSelectAll}
              onSelectAsset={handleSelectAsset}
              onViewAsset={handleViewAsset}
              handleAddAsset={handleAddReading}
              handleAddSchedule={() => {}}
              handleImport={() => {}}
              onFilterOpen={() => {}}
              onSearch={handleSearch}
              loading={loading}
            />
          </div>

          <div className="mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() =>
                      currentPage > 1 && setCurrentPage(currentPage - 1)
                    }
                    className={
                      currentPage === 1 ? "pointer-events-none opacity-50" : ""
                    }
                  />
                </PaginationItem>
                {getPageNumbers(currentPage, totalPages).map((page, idx) =>
                  page === "ellipsis" ? (
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={page}>
                      <PaginationLink
                        className="cursor-pointer"
                        onClick={() => setCurrentPage(page)}
                        isActive={currentPage === page}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  )
                )}
                <PaginationItem>
                  <PaginationNext
                    onClick={() =>
                      currentPage < totalPages &&
                      setCurrentPage(currentPage + 1)
                    }
                    className={
                      currentPage === totalPages
                        ? "pointer-events-none opacity-50"
                        : ""
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </TabsContent>

        {/* ── Analytics Tab ─────────────────────────────────────────────────── */}
        <TabsContent value="analytics" className="space-y-6 mt-5">

          {/* Toolbar */}
          <div className="mb-4 flex flex-col items-start justify-end gap-4 sm:flex-row sm:items-center">
            <Button
              onClick={() => setIsAnalyticsFilterOpen(true)}
              variant="ghost"
              className="flex h-10 items-center gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
            >
              <Calendar className="h-4 w-4 text-[rgba(26,26,24,0.68)]" />
              <span className="text-[13px] font-medium text-[#1A1A18]">
                {analyticsDateRange.startDate} - {analyticsDateRange.endDate}
              </span>
            </Button>
            <EnergyChartSelector
              options={ALL_CHART_KEYS.map((k) => ({ id: k, label: CHART_LABELS[k] }))}
              selected={selectedCharts}
              onToggle={(id) =>
                setSelectedCharts((prev) => ({ ...prev, [id as ChartKey]: !prev[id as ChartKey] }))
              }
            />
          </div>

          {/* Metric cards */}
          <AnalyticsKpiGrid>
            {[
              { label: "Power Consumption", v: kpiData?.power_consumption, icon: <ZapIcon size={18} /> },
              { label: "DG Total", v: kpiData?.dg_total, icon: <Flame size={18} /> },
              { label: "Solar", v: kpiData?.solar, icon: <Wind size={18} /> },
              { label: "Renewable Total", v: kpiData?.renewable_total, icon: <Droplets size={18} /> },
            ].map((item, i) => (
              <AnalyticsKpiCard
                key={item.label}
                label={item.label}
                delay={i}
                icon={item.icon}
                value={
                  kpiLoading ? (
                    "..."
                  ) : (
                    <>
                      {item.v ? Number(item.v).toLocaleString() : "0"}
                      <span className="ml-1 text-[13px] font-medium text-[rgba(26,26,24,0.48)]">kWh</span>
                    </>
                  )
                }
              />
            ))}
          </AnalyticsKpiGrid>

          {/* ── DndContext — same structure as TicketDashboard ─────────────── */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={chartOrder} strategy={rectSortingStrategy}>
              <div
                className={`grid grid-cols-1 gap-6 mt-6 ${
                  orderedVisibleCharts.length > 1 ? "md:grid-cols-2" : ""
                }`}
              >
                {orderedVisibleCharts.map((key) => {
                  if (key === "cumulative") {
                    // Build sources from KPI data for pie chart
                    let pieSources: { name: string; value: number; color: string }[] | undefined;
                    if (kpiData?.sub_meter_sources && kpiData.sub_meter_sources.length > 0) {
                      pieSources = kpiData.sub_meter_sources.map((s, idx) => ({
                        name: s.name,
                        value: s.value,
                        color: s.color || ["#A89078", "#D8DCDD", "#6B4C3A", "#8B7355", "#C4A882"][idx % 5],
                      }));
                    } else if (kpiData?.pie) {
                      // Fallback: construct from pie object
                      const pieColors: Record<string, string> = { Solar: "#A89078", Wind: "#D8DCDD", Hydro: "#6B4C3A" };
                      pieSources = Object.entries(kpiData.pie).map(([name, value]) => ({
                        name,
                        value: Number(value),
                        color: pieColors[name] || "#8B7355",
                      }));
                    }
                    return (
                      <SortableChartItem key={key} id={key}>
                        <AnalyticsCard
                          title="Sub Meter Sources"
                          subtitle="Share of renewable generation by source"
                          onDownload={handleSubMeterDownload}
                          loading={kpiLoading}
                          className="h-full"
                        >
                          <AnalyticsDonut
                            data={(pieSources ?? []).map(({ name, value }) => ({ name, value }))}
                            totalLabel="kWh"
                          />
                        </AnalyticsCard>
                      </SortableChartItem>
                    );
                  }
                  if (key === "siteWise") {
                    return (
                      <SortableChartItem key={key} id={key}>
                        <AnalyticsCard
                          title="Site Wise Power Consumption"
                          subtitle="Mains, DG and solar by site, with consumption per sq. ft."
                          onDownload={handleSiteWiseDownload}
                          loading={sitePowerLoading}
                          className="h-full"
                        >
                          <EnergySiteWiseChart
                            data={sitePowerData}
                            bars={[
                              { dataKey: "mains", name: "Mains" },
                              { dataKey: "dg", name: "DG" },
                              { dataKey: "solar", name: "Solar" },
                            ]}
                            lines={[{ dataKey: "consumptionPerSqFt", name: "Consumption / Sq. Ft." }]}
                            xAxisKey="site"
                          />
                        </AnalyticsCard>
                      </SortableChartItem>
                    );
                  }
                  return null;
                })}

                {/* Empty state */}
                {orderedVisibleCharts.length === 0 && (
                  <div className="col-span-full py-12 text-center text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                    <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-20" />
                    <p>
                      No charts selected. Please select a chart from the
                      dropdown above.
                    </p>
                  </div>
                )}
              </div>
            </SortableContext>
          </DndContext>
        </TabsContent>
      </Tabs>

      <TicketAnalyticsFilterDialog
        isOpen={isAnalyticsFilterOpen}
        title="Energy"
        onClose={() => setIsAnalyticsFilterOpen(false)}
        onApplyFilters={(filters) => setAnalyticsDateRange(filters)}
        currentStartDate={analyticsDateRange.startDate}
        currentEndDate={analyticsDateRange.endDate}
      />
    </div>
  );
};