import {
  StatHeroCard,
  AreaTrendChartCard,
  PieChartCard,
  BarChartCard,
  StatListCard,
  ProgressListCard,
  DataTableCard,
  TableBadge,
  HighlightStatCard,
  type DataTableColumn,
} from "@/components/charts";
import { VEDA_COLORS, VEDA_PIE_PROPS } from "@/styles/vedaTheme";
import { gridItem, ModuleSection, useSectionScroll } from "@/components/dashboard/moduleGrid";
import { EmptyStateCard } from "@/components/dashboard/FinancePanel";
import { makeEmptyMessage, type EndpointData } from "@/components/dashboard/securityData";
import type { VasDashboardData, VasDashboardErrors } from "@/hooks/useFmDashboardData";
import type { VasEndpoint } from "@/services/fmDashboardAPI";

const { purple, blue, growth, warning, danger, olive } = VEDA_COLORS;

interface OsrRow {
  id: string;
  schedule: string;
  category: string;
  sub: string;
  client: string;
  flat: string;
  status: string;
  payment: string;
}

const OSR_COLUMNS: DataTableColumn<OsrRow>[] = [
  { key: "id", header: "ID", render: (r) => <span className="font-semibold text-brand-text">{r.id}</span> },
  { key: "schedule", header: "Schedule", render: (r) => r.schedule },
  { key: "category", header: "Category", render: (r) => r.category },
  { key: "sub", header: "Sub Category", render: (r) => r.sub },
  { key: "client", header: "Client", render: (r) => r.client },
  { key: "flat", header: "Flat", render: (r) => r.flat },
  { key: "status", header: "Status", render: (r) => <TableBadge tone={r.status === "Work Pending" ? "amber" : "red"}>{r.status}</TableBadge> },
  { key: "payment", header: "Payment", render: (r) => <TableBadge tone="red">{r.payment}</TableBadge> },
];

const OSR_ROWS: OsrRow[] = [
  { id: "1244", schedule: "24/06/2025 17:00–18:00", category: "Mosquito Mesh", sub: "Residential Apt", client: "Godrej Living", flat: "FM - Office", status: "Work Pending", payment: "Payment Pending" },
  { id: "1243", schedule: "24/06/2025 10:00–13:00", category: "Invisible Grill", sub: "Residential Apt", client: "Godrej Living", flat: "FM - Office", status: "Payment Pending", payment: "Payment Pending" },
  { id: "1242", schedule: "23/06/2025 15:00–16:00", category: "Pest Control", sub: "4D Cockroach", client: "Godrej Living", flat: "FM - Office", status: "Payment Pending", payment: "Payment Pending" },
  { id: "1238", schedule: "06/03/2025 06:00–08:00", category: "Pest Control", sub: "Residential Apt", client: "Deepak Gupta", flat: "—", status: "Payment Pending", payment: "Payment Pending" },
  { id: "1236", schedule: "26/02/2025 10:00–12:00", category: "Bathroom Cleaning", sub: "Sofa Cleaning", client: "Godrej Living", flat: "FM - Office", status: "Payment Pending", payment: "Payment Pending" },
];

interface VasPanelProps {
  activeSection: string;
  visibleKeys?: Set<string>;
  data?: VasDashboardData;
  errors?: VasDashboardErrors;
  loading?: boolean;
}

// F&B, Parking, Facility booking, Seat utilisation and Mailroom bind fm_dashboard_vas_frontend_api.md. OSR, the
// site-wise parking bookings card, seat-request rejection and Loyalty have no endpoint in that document and stay
// as they were. A missing value stays "—" (never an invented 0); a real 0 is shown as 0.
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const asObj = (v: unknown): Obj | undefined => (isObj(v) ? v : undefined);
const asArr = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);
const n = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : null;
};
const fmt = (v: number | null, suffix = ""): string => (v == null ? "—" : `${Number(v.toFixed(1)).toLocaleString("en-IN")}${suffix}`);
const dayLabel = (iso: unknown): string => {
  if (typeof iso !== "string") return "";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

export function VasPanel({ activeSection, visibleKeys, data = {}, errors = {}, loading = false }: VasPanelProps) {
  const registerRef = useSectionScroll(activeSection);
  const emptyMessage = makeEmptyMessage(data as EndpointData, errors, loading);
  const empty = (title: string, subtitle: string | undefined, ep: VasEndpoint, message?: string) => (
    <EmptyStateCard title={title} subtitle={subtitle} message={data[ep] === undefined ? emptyMessage(ep) : message ?? emptyMessage(ep)} className="h-full" />
  );
  const heroValue = (v: string, ep: VasEndpoint) => (v !== "—" ? v : data[ep] === undefined && loading ? "Loading…" : "—");

  // ---- F&B -----------------------------------------------------------------
  const fnbRes = data.fnb_overview as Obj | null | undefined;
  const fnbOrders = asObj(fnbRes?.fnb_orders);
  const fnbStatus = asObj(fnbRes?.fnb_order_status);
  const fnbTotal = n(fnbOrders?.total_orders);
  const fnbPending = n(fnbOrders?.pending_orders);
  const fnbRestaurants = n(fnbOrders?.restaurant_count);
  const restaurantRows = asArr(fnbOrders?.restaurant_breakdown);
  const statusRows = asArr(fnbStatus?.status_breakdown).map((r) => ({ name: String(r.status ?? "—"), value: n(r.count) ?? 0 }));
  const statusTotal = n(fnbStatus?.total);

  // ---- Parking -------------------------------------------------------------
  const parkRes = data.parking_overview as Obj | null | undefined;
  const util = asObj(parkRes?.parking_utilisation);
  const totalSlots = n(util?.total_slots);
  const occupiedSlots = n(util?.occupied_slots);
  const vacantSlots = n(util?.vacant_slots);
  const utilPct = n(util?.utilisation_percent);
  const parkingConfigured = totalSlots != null && totalSlots > 0;
  const parkingNotConfigured = "Parking not configured for this site";
  const floorOcc = asObj(parkRes?.floor_occupancy);
  const floors = asArr(floorOcc?.floors);
  const thisLabel = dayLabel(floorOcc?.this_day) || "This day";
  const lastLabel = dayLabel(floorOcc?.last_day) || "Last day";
  const vehicleTypes = asArr(asObj(parkRes?.vehicle_type_split)?.types);
  const cancelled = asObj(parkRes?.cancelled_bookings);
  const cancelThis = asObj(cancelled?.this_day);
  const cancelLast = asObj(cancelled?.last_day);
  const clients = asArr(asObj(parkRes?.client_allocation)?.clients);
  const peak = asObj(parkRes?.peak_hour_trends);
  const peakHours = asArr(peak?.hours);
  const peakDays = n(peak?.days_with_bookings);

  // ---- Facility ------------------------------------------------------------
  const facRes = data.facility_overview as Obj | null | undefined;
  const bookingStatus = asObj(facRes?.booking_status_breakdown);
  const bookingRows = asArr(bookingStatus?.status_breakdown);
  const bookingTotal = n(bookingStatus?.total);
  const activity = asObj(facRes?.facility_booking_activity);
  const facilities = asArr(activity?.facilities);
  const facWindow = asObj(facRes?.filters);
  const facSubtitle = facWindow?.default_window === true ? "Last 30 days" : facWindow?.from_date && facWindow?.to_date ? `${dayLabel(facWindow.from_date)} – ${dayLabel(facWindow.to_date)}` : undefined;
  const seatCats = asArr(asObj(facRes?.seat_utilisation)?.categories);

  // ---- Mailroom ------------------------------------------------------------
  const mailRes = data.mailroom_overview as Obj | null | undefined;
  const mail = asObj(mailRes?.mailroom);

  const fnbItems = [
    gridItem("vas-osr-kpi", 0, 0, 4, 3, <StatHeroCard tone="peach" label="OSR Pending" value="9" accent="error" subtitle="All pending · oldest Feb 2025 (15mo)" className="h-full" />),
    gridItem(
      "vas-fnb-kpi",
      4,
      0,
      4,
      3,
      <StatHeroCard
        tone="purple"
        label="F&B Orders"
        value={heroValue(fmt(fnbTotal), "fnb_overview")}
        accent="neutral"
        subtitle={fnbTotal === 0 ? "No orders in this period" : fnbTotal != null ? `${fmt(fnbRestaurants)} restaurants · ${fmt(fnbPending)} pending` : emptyMessage("fnb_overview")}
        className="h-full"
      />
    ),
    gridItem(
      "vas-parking-kpi",
      8,
      0,
      4,
      3,
      <StatHeroCard
        tone="blue"
        label="Parking Utilisation"
        value={heroValue(utilPct != null ? `${fmt(utilPct)}%` : "—", "parking_overview")}
        accent="warning"
        subtitle={parkRes && !parkingConfigured ? parkingNotConfigured : utilPct != null ? `${fmt(occupiedSlots)} of ${fmt(totalSlots)} slots · ${fmt(vacantSlots)} vacant` : emptyMessage("parking_overview")}
        progress={utilPct ?? undefined}
        className="h-full"
      />
    ),
    gridItem(
      "vas-fnb-status",
      0,
      3,
      7,
      6,
      statusRows.length === 0 || !statusTotal ? (
        empty("F&B Order Status", "Orders by status", "fnb_overview", "No orders")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="F&B Order Status"
          subtitle={`${fmt(statusTotal)} orders · Pending / Confirmed / Completed / Cancelled`}
          data={statusRows}
          centerLabel={fmt(statusTotal)}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-fnb-restaurants",
      7,
      3,
      5,
      6,
      restaurantRows.length === 0 ? (
        empty("Orders by restaurant", "Highest first", "fnb_overview", "No orders in this period")
      ) : (
        <StatListCard
          title="Orders by restaurant"
          subtitle={`${fmt(fnbRestaurants ?? restaurantRows.length)} restaurants with orders`}
          maxRows={9}
          className="h-full overflow-auto"
          rows={restaurantRows.map((r) => ({ label: String(r.restaurant_name ?? "—"), value: fmt(n(r.order_count)) }))}
        />
      )
    ),
  ];

  const osrItems = [
    gridItem(
      "vas-osr-trend",
      0,
      0,
      7,
      6,
      <BarChartCard
        title="OSR Backlog Trend"
        subtitle="Not a backlog — a complete collection failure"
        data={[
          { month: "Feb", pending: 2 },
          { month: "Mar", pending: 3 },
          { month: "Apr", pending: 5 },
          { month: "May", pending: 7 },
          { month: "Jun", pending: 9 },
        ]}
        categoryKey="month"
        series={[{ dataKey: "pending", name: "Pending" }]}
        seriesColors={[danger]}
        insight="100% of records are payment-pending. The oldest is 15 months old."
        insightTone="error"
        className="h-full overflow-auto"
      />
    ),
    gridItem(
      "vas-osr-split",
      7,
      0,
      5,
      6,
      <PieChartCard
        {...VEDA_PIE_PROPS}
        title="Work Pending vs Payment Pending"
        subtitle="Two failures inside one 100% pending number"
        showInfoIcon
        data={[
          { name: "Work never done", value: 3 },
          { name: "Work done, unpaid", value: 6 },
        ]}
        centerLabel="9"
        insight="Operations and finance each own a different slice of this number."
        className="h-full overflow-auto"
      />
    ),
    gridItem(
      "vas-osr-table",
      0,
      6,
      12,
      7,
      <DataTableCard
        title="OSR Records"
        subtitle="Schedule · Amount · Payment · Flat · Category · Status"
        columns={OSR_COLUMNS}
        data={OSR_ROWS}
        getRowKey={(r) => r.id}
        className="h-full overflow-auto"
      />
    ),
  ];

  const parkingItems = [
    gridItem(
      "vas-parking-use",
      0,
      0,
      5,
      5,
      !parkingConfigured ? (
        empty("Parking Utilisation", undefined, "parking_overview", parkingNotConfigured)
      ) : (
        <ProgressListCard
          title="Parking Utilisation"
          subtitle={`${fmt(vacantSlots)} of ${fmt(totalSlots)} slots vacant · ${dayLabel(util?.date)}`}
          className="h-full overflow-auto"
          footnote={n(util?.allocated_slots) != null ? `${fmt(n(util?.allocated_slots))} permanently allocated · ${fmt(n(util?.daily_booked_slots))} booked for the day` : undefined}
          sections={[
            {
              rows: [
                { label: "Occupied", value: fmt(occupiedSlots), percent: utilPct ?? 0, color: warning },
                { label: "Vacant", value: fmt(vacantSlots), percent: Math.max(0, 100 - (utilPct ?? 0)), color: growth },
              ],
            },
          ]}
        />
      )
    ),
    gridItem(
      "vas-parking-free",
      5,
      0,
      7,
      5,
      clients.length === 0 ? (
        empty("Free vs Paid allocation, by client", "Who is holding free space they may not need", "parking_overview", "No client parking allocation")
      ) : (
        <BarChartCard
          title="Free vs Paid allocation, by client"
          subtitle="Who is holding free space they may not need"
          data={clients.map((c) => ({ client: String(c.client_name ?? "—"), free: n(c.free_parking) ?? 0, paid: n(c.paid_parking) ?? 0 }))}
          categoryKey="client"
          stacked
          series={[
            { dataKey: "free", name: "Free" },
            { dataKey: "paid", name: "Paid" },
          ]}
          seriesColors={[olive, purple]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-parking-bookings",
      0,
      5,
      12,
      3,
      <HighlightStatCard
        title="Site-wise Parking Bookings — never used"
        subtitle="76 tracked slots, wired to floors and employees"
        value="0"
        valueCaption="of 76 slots booked"
        tone="error"
        description="This is a feature that has never been used once. That is an adoption failure, not a missing configuration."
        className="h-full overflow-auto"
      />
    ),
    gridItem(
      "vas-parking-floors",
      0,
      8,
      6,
      6,
      floors.length === 0 ? (
        empty("Floor-wise Occupancy", "This day vs last day", "parking_overview", parkingConfigured ? "No floor data for these days" : parkingNotConfigured)
      ) : (
        <BarChartCard
          title="Floor-wise Occupancy"
          subtitle="This day vs last day"
          showInfoIcon
          unit="%"
          data={floors.map((f) => ({ floor: String(f.floor_name ?? "—"), [thisLabel]: n(f.this_day_percent) ?? 0, [lastLabel]: n(f.last_day_percent) ?? 0 }))}
          categoryKey="floor"
          orientation="horizontal"
          series={[
            { dataKey: thisLabel, name: thisLabel },
            { dataKey: lastLabel, name: lastLabel },
          ]}
          seriesColors={[purple, blue]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-parking-2w",
      6,
      8,
      6,
      6,
      vehicleTypes.length === 0 ? (
        empty("2W / 4W Occupancy Split", "Is capacity allocated to match demand?", "parking_overview", parkingConfigured ? "No vehicle-type allocation" : parkingNotConfigured)
      ) : (
        <BarChartCard
          title="2W / 4W Occupancy Split"
          subtitle="Occupied vs vacant slots per vehicle type"
          showInfoIcon
          stacked
          data={vehicleTypes.map((t) => ({ type: String(t.vehicle_type ?? "—"), occupied: n(t.occupied_slots) ?? 0, vacant: n(t.vacant_slots) ?? 0 }))}
          categoryKey="type"
          series={[
            { dataKey: "occupied", name: "Occupied" },
            { dataKey: "vacant", name: "Vacant" },
          ]}
          seriesColors={[danger, growth]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-parking-cancel",
      0,
      14,
      5,
      5,
      !cancelThis && !cancelLast ? (
        empty("Cancelled Bookings", "Cancellation rate, this day vs last day", "parking_overview")
      ) : (n(cancelThis?.total_bookings) ?? 0) === 0 && (n(cancelLast?.total_bookings) ?? 0) === 0 ? (
        empty("Cancelled Bookings", "Cancellation rate, this day vs last day", "parking_overview", "No bookings on these days")
      ) : (
        <BarChartCard
          title="Cancelled Bookings"
          subtitle="Cancellation rate, this day vs last day"
          unit="%"
          data={[
            { day: dayLabel(cancelThis?.date) || "This day", rate: n(cancelThis?.cancellation_rate) ?? 0 },
            { day: dayLabel(cancelLast?.date) || "Last day", rate: n(cancelLast?.cancellation_rate) ?? 0 },
          ]}
          categoryKey="day"
          series={[{ dataKey: "rate", name: "Cancellation rate" }]}
          seriesColors={[danger]}
          insight={`${fmt(n(cancelThis?.cancelled_bookings))} of ${fmt(n(cancelThis?.total_bookings))} cancelled this day · ${fmt(n(cancelLast?.cancelled_bookings))} of ${fmt(n(cancelLast?.total_bookings))} last day`}
          insightVariant="plain"
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-parking-peak",
      5,
      14,
      7,
      5,
      peakHours.length === 0 || !peakDays ? (
        empty("Peak Hour Trends", "When during the day does parking peak?", "parking_overview", "No hourly booking data for this period")
      ) : (
        <AreaTrendChartCard
          title="Peak Hour Trends"
          subtitle={`When during the day does parking peak? · ${dayLabel(peak?.from_date)} – ${dayLabel(peak?.to_date)}`}
          data={peakHours.map((h) => ({ hour: String(h.label ?? h.hour ?? ""), pct: n(h.occupancy_percent) ?? 0 }))}
          categoryKey="hour"
          valueKey="pct"
          unit="%"
          color={blue}
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  const bookingItems = [
    gridItem(
      "vas-booking-charges",
      0,
      0,
      7,
      6,
      facilities.length === 0 ? (
        empty("Facility Booking — real activity", facSubtitle, "facility_overview", "No bookings in this period")
      ) : (
        <BarChartCard
          title="Facility Booking — real activity"
          subtitle={`${fmt(n(activity?.total_bookings))} bookings across ${fmt(n(activity?.facility_count))} facilities${facSubtitle ? ` · ${facSubtitle}` : ""}`}
          data={facilities.map((f) => ({ facility: String(f.facility_name ?? "—"), bookings: n(f.booking_count) ?? 0 }))}
          categoryKey="facility"
          series={[{ dataKey: "bookings", name: "Bookings" }]}
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-booking-status",
      7,
      0,
      5,
      6,
      bookingRows.length === 0 || !bookingTotal ? (
        empty("Booking Status Breakdown", "Facility bookings by status", "facility_overview", "No bookings in this period")
      ) : (
        <PieChartCard
          {...VEDA_PIE_PROPS}
          title="Booking Status Breakdown"
          subtitle={`${fmt(bookingTotal)} bookings`}
          data={bookingRows.map((r) => ({ name: String(r.status ?? "—"), value: n(r.count) ?? 0 }))}
          centerLabel={fmt(bookingTotal)}
          className="h-full overflow-auto"
        />
      )
    ),
  ];

  const spaceItems = [
    gridItem(
      "vas-seat-util",
      0,
      0,
      7,
      6,
      seatCats.length === 0 ? (
        empty("Seat utilisation by category", "Confirmed and occupied vs available", "facility_overview", "No seat categories configured")
      ) : (
        <BarChartCard
          title="Seat utilisation by category"
          subtitle="Distinct seats booked ÷ total active seats"
          showInfoIcon
          unit="%"
          data={seatCats.map((c) => ({ cat: String(c.category_name ?? "—"), pct: n(c.utilisation_percent) ?? 0 }))}
          categoryKey="cat"
          series={[{ dataKey: "pct", name: "Utilisation %" }]}
          insight={seatCats.map((c) => `${String(c.category_name ?? "—")}: ${fmt(n(c.occupied_seats))}/${fmt(n(c.total_seats))}`).join(" · ")}
          insightVariant="plain"
          className="h-full overflow-auto"
        />
      )
    ),
    gridItem(
      "vas-seat-reject",
      7,
      0,
      5,
      6,
      <HighlightStatCard
        title="Seat request rejection rate"
        subtitle="3 of 10 total requests rejected outright"
        value="30%"
        valueCaption="rejection rate"
        tone="warning"
        description="Ask why: a confusing request form, or a real capacity shortage. Those need different fixes."
        className="h-full overflow-auto"
      />
    ),
  ];

  const mailItems = [
    gridItem(
      "vas-mailroom",
      0,
      0,
      7,
      5,
      !mail || mail.configured === false ? (
        empty("Mailroom", "Inbound and outbound", "mailroom_overview", "Mailroom not configured")
      ) : (
        <StatListCard
          title="Mailroom"
          subtitle="Inbound and outbound · pending and overdue are live"
          className="h-full overflow-auto"
          rows={[
            { label: "Inbound Packages", value: fmt(n(mail.inbound_packages)) },
            { label: "Outbound Packages", value: fmt(n(mail.outbound_packages)) },
            { label: "Pending Collection", badge: { tone: (n(mail.pending_collection) ?? 0) > 0 ? "amber" : "grey", label: fmt(n(mail.pending_collection)) } },
            { label: "Overdue (>48h)", badge: { tone: (n(mail.overdue) ?? 0) > 0 ? "red" : "grey", label: fmt(n(mail.overdue)) } },
          ]}
        />
      )
    ),
    gridItem(
      "vas-loyalty",
      7,
      0,
      5,
      5,
      <StatListCard
        title="Loyalty"
        subtitle="Points and tier"
        className="h-full overflow-auto"
        rows={[
          { label: "Tier", badge: { tone: "amber", label: "Silver" } },
          { label: "Points Available", value: "99,500 pts" },
          { label: "Points to Gold", badge: { tone: "amber", label: "500 remaining" } },
        ]}
      />
    ),
  ];

  return (
    <div className="space-y-6">
      <ModuleSection activeSection={activeSection} id="F&B" storageKey="vasFnbGrid-v2" moduleKey="vas" subTab="F&B" items={fnbItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["vas-osr-kpi", "vas-fnb-kpi", "vas-parking-kpi"], ["vas-fnb-status", "vas-fnb-restaurants"]]} />
      <ModuleSection activeSection={activeSection} id="OSR" storageKey="vasOsrGrid" moduleKey="vas" subTab="OSR" items={osrItems} visibleKeys={visibleKeys} registerRef={registerRef} />
      <ModuleSection activeSection={activeSection} id="Parking" storageKey="vasParkingGrid-v2" moduleKey="vas" subTab="Parking" items={parkingItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["vas-parking-use", "vas-parking-free"], ["vas-parking-floors", "vas-parking-2w"], ["vas-parking-cancel", "vas-parking-peak"]]} />
      <ModuleSection activeSection={activeSection} id="Booking" storageKey="vasBookingGrid-v2" moduleKey="vas" subTab="Booking" items={bookingItems} visibleKeys={visibleKeys} registerRef={registerRef} equalGroups={[["vas-booking-charges", "vas-booking-status"]]} />
      <ModuleSection activeSection={activeSection} id="Space Management" storageKey="vasSpaceGrid" moduleKey="vas" subTab="Space Management" items={spaceItems} visibleKeys={visibleKeys} registerRef={registerRef} />
      <ModuleSection activeSection={activeSection} id="Mailroom" storageKey="vasMailGrid-v2" moduleKey="vas" subTab="Mailroom" items={mailItems} visibleKeys={visibleKeys} registerRef={registerRef} />
    </div>
  );
}
