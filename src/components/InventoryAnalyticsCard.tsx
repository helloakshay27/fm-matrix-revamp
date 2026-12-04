import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LabelList, LineChart, Line, Legend } from 'recharts';
import { AnalyticsDonut, AnalyticsBarList, AnalyticsTable, AnalyticsKpiCard, AnalyticsKpiGrid, WrappedAxisTick } from '@/components/analytics-ui';
import { Download, Loader2, Info, RefreshCw } from 'lucide-react';
import { inventoryAnalyticsDownloadAPI } from '@/services/inventoryAnalyticsDownloadAPI';
import { toast } from 'sonner';

const isInventoryAnalyticsTotalRow = (row: Record<string, unknown>) =>
  row.is_total === true || Object.values(row).some(
    (value) => typeof value === 'string' && value.trim().toLowerCase() === 'total'
  );

const INVENTORY_CONSUMPTION_COLUMNS = [
  { key: 'date', label: 'Date' },
  { key: 'product', label: 'Product' },
  { key: 'unit', label: 'Unit' },
  { key: 'opening', label: 'Opening' },
  { key: 'addition', label: 'Addition' },
  { key: 'consumption', label: 'Consumption' },
  { key: 'current_stock', label: 'Current Stock' },
  { key: 'cost_per_unit', label: 'Cost/Unit' },
  { key: 'cost', label: 'Total Cost' },
];

const renderInventoryConsumptionCell = (row: Record<string, any>, key: string) => {
  const v = row[key];
  const bold = isInventoryAnalyticsTotalRow(row) || key === 'date' || key === 'product';
  return bold ? <span className="font-semibold">{v}</span> : v;
};

interface InventoryAnalyticsCardProps {
  title: string;
  data: any;
  type?: 'itemsStatus' | 'categoryWise' | 'greenConsumption' | 'consumptionReportGreen' | 'consumptionReportNonGreen' | 'inventoryConsumptionNonGreen' | 'currentMinimumStockNonGreen' | 'currentMinimumStockGreen' | 'inventoryCostOverMonth' | 'inventoryConsumptionOverSite';
  className?: string;
  titleColor?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

export const InventoryAnalyticsCard: React.FC<InventoryAnalyticsCardProps> = ({
  title,
  data,
  type = 'itemsStatus',
  className = '',
  titleColor,
  dateRange
}) => {
  if (type === 'consumptionReportNonGreen') {
    console.log('[DEBUG] InventoryAnalyticsCard data for consumptionReportNonGreen:', data);
  }
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [refreshLoading, setRefreshLoading] = useState(false);
  const [localData, setLocalData] = useState<any>(data);

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  // Helper to format date as YYYY-MM-DD (using local date components to avoid timezone issues)
  const formatDate = (date: Date) => {
    if (!(date instanceof Date) || isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleDownload = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (!dateRange) {
      toast.error('Date range is required for download');
      return;
    }

    if (downloadLoading) return;
    
    setDownloadLoading(true);
    try {
      switch (type) {
        case 'greenConsumption':
          await inventoryAnalyticsDownloadAPI.downloadGreenConsumptionExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Green Consumption Excel downloaded successfully');
          break;
        case 'consumptionReportGreen':
          await inventoryAnalyticsDownloadAPI.downloadConsumptionReportGreenExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Consumption Report Green Excel downloaded successfully');
          break;
        case 'consumptionReportNonGreen':
          await inventoryAnalyticsDownloadAPI.downloadConsumptionReportNonGreenExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Consumption Report Non-Green Excel downloaded successfully');
          break;
        case 'itemsStatus':
          await inventoryAnalyticsDownloadAPI.downloadItemsStatusData(dateRange.startDate, dateRange.endDate);
          toast.success('Items status data downloaded successfully');
          break;
        case 'categoryWise':
          await inventoryAnalyticsDownloadAPI.downloadCategoryWiseData(dateRange.startDate, dateRange.endDate);
          toast.success('Category wise data downloaded successfully');
          break;
        case 'inventoryCostOverMonth':
          await inventoryAnalyticsDownloadAPI.downloadInventoryCostOverMonthExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Inventory Cost Over Month Excel downloaded successfully');
          break;
        case 'inventoryConsumptionOverSite':
          await inventoryAnalyticsDownloadAPI.downloadInventoryConsumptionOverSiteExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Inventory Consumption Over Site Excel downloaded successfully');
          break;
        case 'currentMinimumStockGreen':
          await inventoryAnalyticsDownloadAPI.downloadCurrentMinimumStockGreenExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Current Minimum Stock Green Excel downloaded successfully');
          break;
        case 'currentMinimumStockNonGreen':
          await inventoryAnalyticsDownloadAPI.downloadCurrentMinimumStockNonGreenExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Current Minimum Stock Non-Green Excel downloaded successfully');
          break;
        case 'inventoryConsumptionNonGreen':
          await inventoryAnalyticsDownloadAPI.downloadInventoryConsumptionNonGreenExcel(dateRange.startDate, dateRange.endDate);
          toast.success('Inventory Consumption Non-Green Excel downloaded successfully');
          break;
        default:
          toast.error('Download not available for this data type');
      }
    } catch (error) {
      console.error('Download failed:', error);
      toast.error('Failed to download data');
    } finally {
      setDownloadLoading(false);
    }
  };
  if (!data) {
    const showDownload = !['itemsStatus', 'categoryWise'].includes(type);
    return (
      <div className={`an-card ${className}`}>
        <div className="an-head">
          <div className="an-title">{title}</div>
          {showDownload && (
            <div className="an-acts">
              <div
                className="an-gbtn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDownload(e);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {downloadLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              </div>
            </div>
          )}
        </div>
        <div className="an-empty">No data available</div>
        {downloadLoading && (
          <div className="an-loading">
            <div className="flex flex-col items-center gap-2" style={{ color: 'rgba(26,26,24,.68)' }}>
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-medium">Exporting...</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  const getSubtitle = (): string | undefined => {
    const d = localData ?? data;
    if (!d) return undefined;
    switch (type) {
      case 'itemsStatus': {
        const critical = Number(d.count_of_critical_items) || 0;
        const totalItems = Number(d.total_items) || (Number(d.count_of_active_items) || 0) + (Number(d.count_of_inactive_items) || 0);
        return totalItems > 0 ? `${critical} of ${totalItems} items are critical` : undefined;
      }

      case 'categoryWise': {
        const rows = Array.isArray(d.category_counts) ? d.category_counts : [];
        if (!rows.length) return undefined;
        const top = [...rows].sort((a: any, b: any) => (Number(b.item_count) || 0) - (Number(a.item_count) || 0))[0];
        return `${top.group_name} is the largest category (${top.item_count})`;
      }
      case 'consumptionReportGreen': {
        if (!d.response || typeof d.response !== 'object') return undefined;
        const rows = Object.entries(d.response).map(([k, v]) => [k, Number(v) || 0] as [string, number]).sort((a, b) => b[1] - a[1]);
        return rows.length && rows[0][1] > 0 ? `${rows[0][0]} has the highest consumption (${rows[0][1]})` : undefined;
      }
      case 'inventoryConsumptionOverSite': {
        if (!d.response || typeof d.response !== 'object') return undefined;
        const rows = Object.entries(d.response).map(([k, v]) => [k, Number(v) || 0] as [string, number]).sort((a, b) => b[1] - a[1]);
        return rows.length && rows[0][1] > 0 ? `${rows[0][0]} consumed the most (${rows[0][1]})` : undefined;
      }
      case 'inventoryCostOverMonth':
        return 'Monthly inventory cost for the selected period';
      case 'currentMinimumStockGreen':
      case 'currentMinimumStockNonGreen': {
        if (!Array.isArray(d.response)) return undefined;
        const low = d.response.filter((item: any) => {
          const st: any = Object.values(item)[0];
          return st && Number(st.Current_Stock) < Number(st.Minimum_Stock);
        }).length;
        return `${low} of ${d.response.length} products are below minimum stock`;
      }
      default:
        return undefined;
    }
  };

  const renderContent = () => {
    switch (type) {
      case 'inventoryConsumptionOverSite': {
        if (!data.response || typeof data.response !== 'object') {
          return <div className="an-empty">No site consumption data available</div>;
        }
        const siteRows = Object.entries(data.response).map(([site, value]: [string, any]) => ({ name: site, value: Number(value) || 0 }));
        return <AnalyticsBarList data={[...siteRows].sort((x, y) => y.value - x.value)} unit="units" />;
      }
      case 'inventoryCostOverMonth': {
        // Bar chart view (improved UI)
        if (!data.response || typeof data.response !== 'object') return <div className="an-empty">No cost data available</div>;

        const monthOrder = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const raw = Object.entries(data.response).map(([month, value]: [string, any]) => ({
          month,
          cost: Number(typeof value === 'object' && value ? (value.trend_over_month ?? value.cost ?? 0) : value) || 0
        })).sort((a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month));

        const hasNonZero = raw.some(r => r.cost > 0);
        const dataPoints = hasNonZero ? raw.filter(r => r.cost > 0) : raw; // if all zero keep all for context
        const currency = localStorage.getItem('currency') || '₹';
        const total = dataPoints.reduce((s, d) => s + d.cost, 0);
        const max = Math.max(...dataPoints.map(d => d.cost), 0);
        const yDomain = [0, max === 0 ? 10 : max * 1.15];
        const short = dataPoints.length > 6; // use short month names if many
        const chartData = dataPoints.map(d => ({ ...d, label: short ? d.month.slice(0, 3) : d.month }));

        const formatNumber = (v: number) => {
          if (v >= 1_000_000) return (v / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
          if (v >= 1_000) return (v / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
          return v.toString();
        };

        const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
          if (active && payload && payload.length) {
            return (
              <div className="bg-white rounded-lg px-3 py-2 text-xs" style={{ border: '1px solid rgba(26,26,24,.09)' }}>
                <div className="font-semibold mb-1" style={{ color: '#1A1A18' }}>{label}</div>
                <div style={{ color: 'rgba(26,26,24,.68)' }}>Cost: <span className="font-medium" style={{ color: '#1A1A18' }}>{currency}{payload[0].value}</span></div>
              </div>
            );
          }
          return null;
        };

        return (
          <div className="w-full space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-gray-600 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: '#5A4BE0' }}></span>
                <span className="font-medium" style={{ color: 'rgba(26,26,24,.68)' }}>Monthly Cost</span>
              </div>
              <div className="text-sm font-semibold" style={{ color: '#1A1A18' }}>Total: {currency}{total}</div>
            </div>
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 48 }} barCategoryGap={20}>
                  <CartesianGrid stroke="rgba(26,26,24,.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }}
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: 'Month', position: 'bottom', offset: 10, fill: 'rgba(26,26,24,.48)', fontSize: 11 }}
                  />
                  <YAxis
                    domain={yDomain}
                    tickFormatter={(v) => `${currency}${formatNumber(v)}`}
                    tick={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }}
                    tickLine={false}
                    axisLine={false}
                    width={70}
                    label={{ value: `Cost (${currency})`, angle: -90, position: 'insideLeft', offset: 8, fill: 'rgba(26,26,24,.48)', fontSize: 11 }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="cost" fill="#5A4BE0" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    <LabelList dataKey="cost" position="top" formatter={(v: number) => v ? `${currency}${formatNumber(v)}` : ''} style={{ fontSize: 11, fill: '#1A1A18', fontWeight: 500 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {!hasNonZero && (
              <div className="text-xs italic" style={{ color: 'rgba(26,26,24,.48)' }}>No cost recorded in the selected period.</div>
            )}
          </div>
        );
      }
      case 'inventoryConsumptionNonGreen': {
        if (!data.response || !Array.isArray(data.response)) {
          return <div className="an-empty">No consumption data available</div>;
        }
        return (
          <div className="overflow-x-auto">
            <AnalyticsTable
              storageKey="inventory-consumption-non-green"
              data={(data.response as any[]).map((row, index) => ({ ...row, id: `${index}` }))}
              columns={INVENTORY_CONSUMPTION_COLUMNS}
              renderCell={(row, key) => renderInventoryConsumptionCell(row, key)}
            />
            {data.info?.info && (
              <div className="mt-4 text-xs" style={{ color: 'rgba(26,26,24,.48)' }}>{data.info.info}</div>
            )}
          </div>
        );
      }
      case 'consumptionReportNonGreen': {
        if (!localData?.response || !Array.isArray(localData.response)) {
          return <div className="an-empty">No consumption data available</div>;
        }
        // Responsive rendering: cards on small screens, table on >=sm
        return (
          <div className="w-full">
            {/* Mobile: Stacked cards */}
            <div className="block sm:hidden space-y-2">
              {localData.response.map((row: any, index: number) => (
                <div
                  key={index}
                  className={`rounded-lg p-3 border border-[rgba(26,26,24,0.09)] ${isInventoryAnalyticsTotalRow(row) ? 'bg-[var(--color-surface)] [&_*]:font-semibold [&_*]:text-[var(--color-text)]' : 'bg-white'}`}
                >
                  {/* <div className="flex items-center justify-between text-[13px]">
                    <span className="text-gray-500">Date</span>
                    <span className="font-medium text-gray-900">{row.date}</span>
                  </div> */}
                  <div className="mt-1 text-[13px]">
                    <div className="text-gray-500">Product</div>
                    <div className="font-medium text-gray-900 break-words">{row.product}</div>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-[13px]">
                    <div>
                      <div className="text-gray-500">Unit</div>
                      <div className="font-medium text-gray-900">{row.unit}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Current Stock</div>
                      <div className="font-medium text-gray-900">{row.current_stock}</div>
                    </div>
                  </div>
                  <div className="mt-1 grid grid-cols-3 gap-2 text-[13px]">
                    <div>
                      <div className="text-gray-500">Opening</div>
                      <div className="font-medium text-gray-900">{row.opening}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Addition</div>
                      <div className="font-medium text-gray-900">{row.addition}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Consumption</div>
                      <div className="font-medium text-gray-900">{row.consumption}</div>
                    </div>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-[13px]">
                    <div>
                      <div className="text-gray-500">Cost/Unit</div>
                      <div className="font-medium text-gray-900">{row.cost_per_unit}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Total Cost</div>
                      <div className="font-medium text-gray-900">{row.cost}</div>
                    </div>
                  </div>
                </div>
              ))}
              {/* {localData?.info?.info && (
                <div className="mt-2 text-xs text-gray-500">{localData.info.info}</div>
              )} */}
            </div>

            {/* Tablet/Desktop: Scrollable table */}
            <div className="overflow-x-auto -mx-3 sm:mx-0">
              <div className="min-w-[900px] px-3 sm:px-0">
                <div className="overflow-hidden">
                  <AnalyticsTable
              storageKey="inventory-consumption-report-non-green"
              data={(localData.response as any[]).map((row, index) => ({ ...row, id: `${index}` }))}
              columns={INVENTORY_CONSUMPTION_COLUMNS}
              renderCell={(row, key) => renderInventoryConsumptionCell(row, key)}
            />
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'itemsStatus': {
        // The donut shows one exclusive split (active vs inactive) so slices add up to the total.
        // Critical / non-critical / eco-friendly overlap with it, so they are shown as separate figures.
        const active = Number(data?.count_of_active_items) || 0;
        const inactive = Number(data?.count_of_inactive_items) || 0;
        const total = Number(data?.total_items) || active + inactive;
        const extras = [
          { label: 'Critical', value: Number(data?.count_of_critical_items) || 0 },
          { label: 'Non-Critical', value: Number(data?.count_of_non_critical_items) || 0 },
          { label: 'Eco-friendly', value: Number(data?.eco_friendly) || 0 },
        ];

        return (
          <div className="flex flex-col gap-4">
            <AnalyticsDonut
              data={[
                { name: 'Active', value: active, color: '#5A4BE0' },
                { name: 'Inactive', value: inactive, color: '#2F6FE0' },
              ]}
              total={total}
              totalLabel="Total Items"
              emphasis="Active"
            />
            <AnalyticsKpiGrid columns={3} flush>
              {extras.map((e, i) => (
                <AnalyticsKpiCard
                  key={e.label}
                  label={e.label}
                  value={e.value.toLocaleString()}
                  detail={total > 0 ? `${Math.round((e.value / total) * 100)}% of total` : undefined}
                  delay={i}
                />
              ))}
            </AnalyticsKpiGrid>
          </div>
        );
      }

      case 'categoryWise': {
        // Show a bar chart for category_wise using category_counts
        const categoryData = Array.isArray(localData?.category_counts) ? localData.category_counts : [];
        return (
          <AnalyticsBarList
            data={categoryData
              .map((c: any) => ({ name: String(c.group_name ?? ''), value: Number(c.item_count) || 0 }))
              .sort((x: any, y: any) => y.value - x.value)}
            unit="items"
          />
        );
      }

      case 'greenConsumption': {
        // Show a table for green_consumption using the API response
        if (!localData?.response || !Array.isArray(localData.response)) {
          return <div className="an-empty">No consumption data available</div>;
        }
        // Responsive rendering: cards on small screens, table on >=sm
        return (
          <div className="w-full">
            {/* Mobile: Stacked cards */}
            <div className="block sm:hidden space-y-2">
              {localData.response.map((row: any, index: number) => (
                <div
                  key={index}
                  className={`rounded-lg p-3 border border-[rgba(26,26,24,0.09)] ${isInventoryAnalyticsTotalRow(row) ? 'bg-[var(--color-surface)] [&_*]:font-semibold [&_*]:text-[var(--color-text)]' : 'bg-white'}`}
                >
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-gray-500">Date</span>
                    <span className="font-medium text-gray-900">{row.date}</span>
                  </div>
                  <div className="mt-1 text-[13px]">
                    <div className="text-gray-500">Product</div>
                    <div className="font-medium text-gray-900 break-words">{row.product}</div>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-[13px]">
                    <div>
                      <div className="text-gray-500">Unit</div>
                      <div className="font-medium text-gray-900">{row.unit}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Current Stock</div>
                      <div className="font-medium text-gray-900">{row.current_stock}</div>
                    </div>
                  </div>
                  <div className="mt-1 grid grid-cols-3 gap-2 text-[13px]">
                    <div>
                      <div className="text-gray-500">Opening</div>
                      <div className="font-medium text-gray-900">{row.opening}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Addition</div>
                      <div className="font-medium text-gray-900">{row.addition}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Consumption</div>
                      <div className="font-medium text-gray-900">{row.consumption}</div>
                    </div>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-[13px]">
                    <div>
                      <div className="text-gray-500">Cost/Unit</div>
                      <div className="font-medium text-gray-900">{row.cost_per_unit}</div>
                    </div>
                    <div>
                      <div className="text-gray-500">Total Cost</div>
                      <div className="font-medium text-gray-900">{row.cost}</div>
                    </div>
                  </div>
                </div>
              ))}
              {localData?.info?.info && (
                <div className="mt-2 text-xs text-gray-500">{localData.info.info}</div>
              )}
            </div>

            {/* Tablet/Desktop: Scrollable table */}
            <div className="overflow-x-auto -mx-3 sm:mx-0">
              <div className="min-w-[900px] px-3 sm:px-0">
                <div className="overflow-hidden">
                  <AnalyticsTable
              storageKey="inventory-consumption-green"
              data={(localData.response as any[]).map((row, index) => ({ ...row, id: `${index}` }))}
              columns={INVENTORY_CONSUMPTION_COLUMNS}
              renderCell={(row, key) => renderInventoryConsumptionCell(row, key)}
            />
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'consumptionReportGreen': {
        // Show a bar chart and info for consumption_report_green using the API response
        if (!localData?.response || typeof localData.response !== 'object') {
          return <div className="an-empty">No consumption report data available</div>;
        }
        const consumptionData = Object.entries(localData.response).map(([product, value]) => ({
          name: product,
          value: value
        }));
        return (
          <div className="space-y-3">
            <AnalyticsBarList
              data={consumptionData
                .map((d) => ({ name: d.name, value: Number(d.value) || 0 }))
                .sort((x, y) => y.value - x.value)}
              unit="units"
            />
            {localData?.info?.info && (
              <div className="mt-2 text-xs" style={{ color: 'rgba(26,26,24,.48)' }}>{localData.info.info}</div>
            )}
          </div>
        );
      }

      case 'currentMinimumStockNonGreen': {
        if (!data.response || !Array.isArray(data.response)) {
          return <div className="an-empty">No minimum stock data available</div>;
        }
        const chartRows = data.response.map((item: any) => {
          const product = Object.keys(item)[0];
          const stock = item[product];
          return {
            product,
            current: Number(stock.Current_Stock) || 0,
            minimum: Number(stock.Minimum_Stock) || 0
          };
        });
        const hasValues = chartRows.some(r => r.current || r.minimum);
        const maxValNG = Math.max(0, ...chartRows.map(r => Math.max(r.current, r.minimum)));
        const yDomainNG = [0, maxValNG === 0 ? 10 : Math.ceil(maxValNG * 1.1)];

        const renderValueLabelNG = (props: any) => {
          const { x, y, value } = props;
          if (value == null) return null;
          if (chartRows.length > 25) return null;
            return <text x={x} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="#1A1A18">{value}</text>;
        };

        return (
          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartRows} margin={{ top: 10, right: 30, left: 50, bottom: 50 }}>
                <CartesianGrid stroke="rgba(26,26,24,.08)" vertical={false} />
                <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="product" axisLine={false} tickLine={false} />
                <YAxis width={80} domain={yDomainNG} allowDecimals={false} tick={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} axisLine={false} tickLine={false} label={{ value: 'Stock', angle: -90, position: 'insideLeft', offset: 8, fill: 'rgba(26,26,24,.48)', fontSize: 11 }} />
                <Tooltip formatter={(v:number) => v} cursor={{ stroke: 'rgba(26,26,24,.28)', strokeDasharray: '4 4' }} contentStyle={{ border: '1px solid rgba(26,26,24,.09)', borderRadius: 10, boxShadow: 'none', fontSize: 12 }} />
                <Legend verticalAlign="bottom" align="center" height={32} iconType="circle" iconSize={8} wrapperStyle={{ paddingTop: 12, fontSize: 12, color: 'rgba(26,26,24,.68)' }} />
                <Line type="monotone" dataKey="minimum" name="Minimum Stock" stroke={"#5A4BE0"} strokeWidth={2} dot={{ r: 3, fill: "#5A4BE0", stroke: '#ffffff', strokeWidth: 1 }} activeDot={{ r: 6 }} strokeDasharray="4 2" label={renderValueLabelNG} />
                <Line type="monotone" dataKey="current" name="Current Stock" stroke={"#2F6FE0"} strokeWidth={2} dot={{ r: 5, fill: "#2F6FE0", stroke: '#ffffff', strokeWidth: 1 }} activeDot={{ r: 7 }} label={renderValueLabelNG} />
              </LineChart>
            </ResponsiveContainer>
            {!hasValues && (
              <div className="text-xs text-center mt-2" style={{ color: 'rgba(26,26,24,.48)' }}>All values are zero for the selected range.</div>
            )}
            {data.info?.info && (
              <div className="mt-2 text-xs" style={{ color: 'rgba(26,26,24,.48)' }}>{data.info.info}</div>
            )}
          </div>
        );
      }
      case 'currentMinimumStockGreen': {
        if (!data.response || !Array.isArray(data.response)) {
          return <div className="an-empty">No minimum stock data available</div>;
        }
        // Transform into chart-friendly dataset
        const chartRows = data.response.map((item: any) => {
          const product = Object.keys(item)[0];
          const stock = item[product];
          return {
            product,
            current: Number(stock.Current_Stock) || 0,
            minimum: Number(stock.Minimum_Stock) || 0
          };
        });
        const hasValues = chartRows.some(r => r.current || r.minimum);
        const maxVal = Math.max(0, ...chartRows.map(r => Math.max(r.current, r.minimum)));
        const yDomain = [0, maxVal === 0 ? 10 : Math.ceil(maxVal * 1.1)];

        // Custom label renderer (avoid clutter if many points)
        const renderValueLabel = (props: any) => {
          const { x, y, value, index } = props;
          if (value == null) return null;
            // Skip labels if too many points
          if (chartRows.length > 25) return null;
          return (
            <text x={x} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="#1A1A18">{value}</text>
          );
        };

        return (
          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartRows} margin={{ top: 10, right: 30, left: 50, bottom: 50 }}>
                <CartesianGrid stroke="rgba(26,26,24,.08)" vertical={false} />
                <XAxis tick={<WrappedAxisTick />} interval={0} height={60} dataKey="product" axisLine={false} tickLine={false} />
                <YAxis width={80} domain={yDomain} allowDecimals={false} tick={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} axisLine={false} tickLine={false} label={{ value: 'Stock', angle: -90, position: 'insideLeft', offset: 8, fill: 'rgba(26,26,24,.48)', fontSize: 11 }} />
                <Tooltip formatter={(v:number) => v} cursor={{ stroke: 'rgba(26,26,24,.28)', strokeDasharray: '4 4' }} contentStyle={{ border: '1px solid rgba(26,26,24,.09)', borderRadius: 10, boxShadow: 'none', fontSize: 12 }} />
                <Legend verticalAlign="bottom" align="center" height={32} iconType="circle" iconSize={8} wrapperStyle={{ paddingTop: 12, fontSize: 12, color: 'rgba(26,26,24,.68)' }} />
                <Line type="monotone" dataKey="minimum" name="Minimum Stock" stroke={"#5A4BE0"} strokeWidth={2} dot={{ r: 3, fill: "#5A4BE0", stroke: '#ffffff', strokeWidth: 1 }} activeDot={{ r: 6 }} strokeDasharray="4 2" label={renderValueLabel} />
                <Line type="monotone" dataKey="current" name="Current Stock" stroke={"#2F6FE0"} strokeWidth={2} dot={{ r: 5, fill: "#2F6FE0", stroke: '#ffffff', strokeWidth: 1 }} activeDot={{ r: 7 }} label={renderValueLabel} />
              </LineChart>
            </ResponsiveContainer>
            {!hasValues && (
              <div className="text-xs text-center mt-2" style={{ color: 'rgba(26,26,24,.48)' }}>All values are zero for the selected range.</div>
            )}
            {data.info?.info && (
              <div className="mt-2 text-xs" style={{ color: 'rgba(26,26,24,.48)' }}>{data.info.info}</div>
            )}
          </div>
        );
      }

      default:
        return <div className="an-empty">Chart type not supported</div>;
    }
  };

  return (
  <div className={`an-card min-h-[420px] flex flex-col ${className}`}>
      <div className="an-head shrink-0">
        <div>
          <div className="an-title">{title}</div>
          {getSubtitle() ? <div className="an-sub">{getSubtitle()}</div> : null}
        </div>
        <div className="an-acts">
          {type === 'greenConsumption' && (
            <>
              {/* Info tooltip icon */}
              <div
                className="an-gbtn"
                title={localData?.info?.info || ''}
              >
                <Info className="w-4 h-4" />
              </div>
              {/* Refresh icon */}
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/inventory_consumption_green.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Green Consumption refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'categoryWise' && (
            <>
              {/* Info tooltip icon */}
              <div
                className="an-gbtn"
                title={localData?.info || ''}
              >
                <Info className="w-4 h-4" />
              </div>
              {/* Refresh icon */}
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/category_wise_items.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Category Wise Items refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'inventoryCostOverMonth' && (
            <>
              <div
                className="an-gbtn"
                title={localData?.info?.info || ''}
              >
                <Info className="w-4 h-4" />
              </div>
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/card_inventory_cost_over_month.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Inventory Cost Over Month refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'consumptionReportGreen' && (
            <>
              <div
                className="an-gbtn"
                title={localData?.info?.info || ''}
              >
                <Info className="w-4 h-4" />
              </div>
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/consumption_report_green.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Consumption Report (Green) refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'consumptionReportNonGreen' && (
            <>
              <div
                className="an-gbtn"
                title={localData?.info?.info || ''}
              >
                <Info className="w-4 h-4" />
              </div>
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/consumption_report_non_green.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Consumption Report (Non-Green) refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'currentMinimumStockGreen' && (
            <>
              <div
                className="an-gbtn"
                title={`${localData?.info?.current_stock_info || ''} ${localData?.info?.minimum_stock_info || ''}`.trim()}
              >
                <Info className="w-4 h-4" />
              </div>
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/current_minimum_stock_green.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Current Minimum Stock (Green) refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'currentMinimumStockNonGreen' && (
            <>
              <div
                className="an-gbtn"
                title={`${localData?.info?.current_stock_info || ''} ${localData?.info?.minimum_stock_info || ''}`.trim()}
              >
                <Info className="w-4 h-4" />
              </div>
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/current_minimum_stock_non_green.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Current Minimum Stock (Non-Green) refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {type === 'itemsStatus' && (
            <>
              <div
                className="an-gbtn"
                title={localData?.info || ''}
              >
                <Info className="w-4 h-4" />
              </div>
              <div
                className={`an-gbtn ${refreshLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (refreshLoading) return;
                  try {
                    if (!dateRange) {
                      toast.error('Date range is required to refresh');
                      return;
                    }
                    const baseUrl = localStorage.getItem('baseUrl');
                    const token = localStorage.getItem('token');
                    const siteId = localStorage.getItem('selectedSiteId') || '0';
                    if (!baseUrl || !token) {
                      toast.error('Missing base URL or token');
                      return;
                    }
                    const from = formatDate(dateRange.startDate);
                    const to = formatDate(dateRange.endDate);
                    const url = `https://${baseUrl}/pms/inventories/items_status.json?site_id=${siteId}&from_date=${from}&to_date=${to}`;
                    setRefreshLoading(true);
                    const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                    if (!resp.ok) throw new Error('Failed to refresh data');
                    const json = await resp.json();
                    setLocalData(json);
                    toast.success('Items Status refreshed');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to refresh');
                  } finally {
                    setRefreshLoading(false);
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Refresh"
              >
                {refreshLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </div>
            </>
          )}
          {!['itemsStatus', 'categoryWise'].includes(type) && (
            <div
              className="an-gbtn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleDownload(e);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {downloadLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-hidden relative">
        {refreshLoading ? (
          <div className="absolute inset-0 bg-white flex items-center justify-center z-30 rounded-lg">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'rgba(26,26,24,.48)' }} />
              <span className="text-sm font-medium" style={{ color: 'rgba(26,26,24,.68)' }}>Refreshing data...</span>
            </div>
          </div>
        ) : null}
        {!refreshLoading && (
          <div className="h-full overflow-auto pr-1 custom-scrollbar">
            {renderContent()}
          </div>
        )}
      </div>
      {downloadLoading && (
        <div className="an-loading">
          <div className="flex flex-col items-center gap-2" style={{ color: 'rgba(26,26,24,.68)' }}>
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-xs font-medium">Exporting...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryAnalyticsCard;
