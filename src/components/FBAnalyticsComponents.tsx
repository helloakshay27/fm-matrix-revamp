import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Filter, Calendar as CalendarIcon, Download, Info, Package, Utensils, Loader2, ChevronRight, ChevronDown } from 'lucide-react';
import { FBAnalyticsSelector } from '@/components/FBAnalyticsSelector';
import { FBAnalyticsFilterDialog } from '@/components/FBAnalyticsFilterDialog';
import { RecentOrdersSidebar } from '@/components/RecentOrdersSidebar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AnalyticsCard, AnalyticsBarList, AnalyticsKpiCard, AnalyticsKpiGrid, WrappedAxisTick } from '@/components/analytics-ui';
import { XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  arrayMove,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toast } from 'sonner';
import { fbAnalyticsAPI, PopularRestaurant } from '@/services/fbAnalyticsAPI';

interface FBAnalyticsProps {
  defaultDateRange?: {
    fromDate: Date;
    toDate: Date;
  };
  selectedAnalyticsTypes?: string[];
  onAnalyticsChange?: (data: any) => void;
  showFilter?: boolean;
  showSelector?: boolean;
  showRecentOrders?: boolean;
  layout?: 'grid' | 'vertical' | 'horizontal';
  className?: string;
  totalOrdersCount?: number;
  onTotalOrdersExport?: () => void;
}

export const FBAnalyticsComponents: React.FC<FBAnalyticsProps> = ({
  defaultDateRange,
  selectedAnalyticsTypes = ['totalOrders', 'popularRestaurants', 'ordersOverTime', 'peakOrdering'],
  onAnalyticsChange,
  showFilter = true,
  showSelector = true,
  showRecentOrders = true,
  layout = 'grid',
  className = '',
  totalOrdersCount = 0,
  onTotalOrdersExport,
}) => {
  // Default date range (last 7 days to today)
  const getDefaultDateRange = () => {
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    today.setHours(23, 59, 59, 999);
    return { fromDate: sevenDaysAgo, toDate: today };
  };

  // Format date for display (DD/MM/YYYY)
  const formatDateForDisplay = (date: Date) => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Get formatted date range for display
  const getFormattedDateRange = () => {
    return `${formatDateForDisplay(analyticsDateRange.fromDate)} - ${formatDateForDisplay(analyticsDateRange.toDate)}`;
  };

  // State management
  const [analyticsDateRange, setAnalyticsDateRange] = useState(
    defaultDateRange || getDefaultDateRange()
  );
  const [isAnalyticsFilterOpen, setIsAnalyticsFilterOpen] = useState(false);
  const [currentSelectedTypes, setCurrentSelectedTypes] = useState<string[]>(selectedAnalyticsTypes);
  
  // Order stats data state
  const [popularRestaurants, setPopularRestaurants] = useState<PopularRestaurant[]>([]);
  const [orderStatsLoading, setOrderStatsLoading] = useState(false);
  const [orderStatsError, setOrderStatsError] = useState<string | null>(null);
  const [ordersOverTime, setOrdersOverTime] = useState<any>(null);
  const [ordersOverTimeView, setOrdersOverTimeView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [peakOrdering, setPeakOrdering] = useState<any>(null);
  const [showPeakSlots, setShowPeakSlots] = useState(false);
  // Drag & Drop: card order (persist across sessions)
  const [cardOrder, setCardOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem('fb_analytics_card_order');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    // default order
    return ['totalOrders', 'popularRestaurants', 'ordersOverTime', 'peakOrdering'];
  });

  // Sync cardOrder with selected types (keep order, drop deselected, append newly selected at end)
  useEffect(() => {
    const selected = new Set(currentSelectedTypes);
    // Only consider known ids
    const knownIds = ['totalOrders', 'popularRestaurants', 'ordersOverTime', 'peakOrdering'];
    const filtered = cardOrder.filter((id) => selected.has(id) && knownIds.includes(id));
    const missing = currentSelectedTypes.filter((id) => knownIds.includes(id) && !filtered.includes(id));
    const next = [...filtered, ...missing];
    if (JSON.stringify(next) !== JSON.stringify(cardOrder)) {
      setCardOrder(next);
      localStorage.setItem('fb_analytics_card_order', JSON.stringify(next));
    }
  }, [currentSelectedTypes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist cardOrder when it changes
  useEffect(() => {
    localStorage.setItem('fb_analytics_card_order', JSON.stringify(cardOrder));
  }, [cardOrder]);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  // Sortable item wrapper
  const SortableItem: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
    const style: React.CSSProperties = {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: isDragging ? 0.9 : 1,
      cursor: 'grab',
    };
    return (
      <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
        {children}
      </div>
    );
  };

  // Handle analytics filter apply
  const handleAnalyticsFilterApply = (startDateStr: string, endDateStr: string) => {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    setAnalyticsDateRange({ fromDate: startDate, toDate: endDate });
  };

  // Handle analytics selection change
  const handleAnalyticsSelectionChange = (selectedTypes: string[]) => {
    setCurrentSelectedTypes(selectedTypes);
  };

  // Fetch order stats data
  const fetchOrderStats = async () => {
    if (!currentSelectedTypes.includes('popularRestaurants') && !currentSelectedTypes.includes('ordersOverTime') && !currentSelectedTypes.includes('peakOrdering')) {
      return;
    }

    setOrderStatsLoading(true);
    setOrderStatsError(null);
    
    try {
      const data = await fbAnalyticsAPI.getOrderStats(
        analyticsDateRange.fromDate,
        analyticsDateRange.toDate
      );
      
      const restaurants = data?.food_and_booking_statistics?.order_stats?.popular_restaurants || [];
      setPopularRestaurants(restaurants);
      
      // Store orders over time data
      const overTimeData = data?.food_and_booking_statistics?.orders_over_time || null;
      setOrdersOverTime(overTimeData);
      
      // Store peak ordering data
      const peakData = data?.food_and_booking_statistics?.peak_ordering || null;
      setPeakOrdering(peakData);
    } catch (error) {
      console.error('Error fetching order stats:', error);
      setOrderStatsError(error instanceof Error ? error.message : 'Failed to fetch order stats');
      toast.error('Failed to fetch popular restaurants data');
    } finally {
      setOrderStatsLoading(false);
    }
  };

  // Handle Peak Ordering export
  const handlePeakOrderingExport = async () => {
    try {
      const siteId = localStorage.getItem('selectedSiteId') || '0';
      const accessToken = localStorage.getItem('token') || '';
      const baseUrl = localStorage.getItem('baseUrl') || '';

      // Format dates for API
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const fromDate = formatDate(analyticsDateRange.fromDate);
      const toDate = formatDate(analyticsDateRange.toDate);

      const exportUrl = `https://${baseUrl}/pms/admin/food_orders/food_and_booking.json?site_id=${siteId}&true=order_stats&from_date=${fromDate}&to_date=${toDate}&export=peak_hour_orders`;

      const response = await fetch(exportUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to export peak ordering');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "peak_hour_orders.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Peak ordering exported successfully!');
    } catch (error) {
      console.error('Error exporting peak ordering:', error);
      toast.error('Failed to export peak ordering');
    }
  };

  // Handle Orders Over Time export
  const handleOrdersOverTimeExport = async () => {
    try {
      const siteId = localStorage.getItem('selectedSiteId') || '0';
      const accessToken = localStorage.getItem('token') || '';
      const baseUrl = localStorage.getItem('baseUrl') || '';

      // Format dates for API
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const fromDate = formatDate(analyticsDateRange.fromDate);
      const toDate = formatDate(analyticsDateRange.toDate);

      const exportUrl = `https://${baseUrl}/pms/admin/food_orders/food_and_booking.json?site_id=${siteId}&true=order_stats&from_date=${fromDate}&to_date=${toDate}&export=order_overtime`;

      const response = await fetch(exportUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to export orders over time');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "orders_over_time.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Orders over time exported successfully!');
    } catch (error) {
      console.error('Error exporting orders over time:', error);
      toast.error('Failed to export orders over time');
    }
  };

  // Handle Popular Restaurants export
  const handlePopularRestaurantsExport = async () => {
    try {
      const siteId = localStorage.getItem('selectedSiteId') || '0';
      const accessToken = localStorage.getItem('token') || '';
      const baseUrl = localStorage.getItem('baseUrl') || '';

      // Format dates for API
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const fromDate = formatDate(analyticsDateRange.fromDate);
      const toDate = formatDate(analyticsDateRange.toDate);

      const exportUrl = `https://${baseUrl}/pms/admin/food_orders/food_and_booking.json?site_id=${siteId}&true=order_stats&from_date=${fromDate}&to_date=${toDate}&export=popular_restaurnats`;

      const response = await fetch(exportUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to export popular restaurants');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "popular_restaurants.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Popular restaurants exported successfully!');
    } catch (error) {
      console.error('Error exporting popular restaurants:', error);
      toast.error('Failed to export popular restaurants');
    }
  };

  // Watch for prop changes to defaultDateRange
  useEffect(() => {
    if (defaultDateRange &&
      (defaultDateRange.fromDate !== analyticsDateRange.fromDate ||
        defaultDateRange.toDate !== analyticsDateRange.toDate)) {
      setAnalyticsDateRange(defaultDateRange);
    }
  }, [defaultDateRange]);

  useEffect(() => {
    if (onAnalyticsChange) {
      onAnalyticsChange({
        dateRange: analyticsDateRange,
        selectedTypes: currentSelectedTypes,
      });
    }
  }, [analyticsDateRange, currentSelectedTypes, onAnalyticsChange]);

  // Fetch order stats when date range changes or popularRestaurants/ordersOverTime/peakOrdering is selected
  useEffect(() => {
    if (currentSelectedTypes.includes('popularRestaurants') || currentSelectedTypes.includes('ordersOverTime') || currentSelectedTypes.includes('peakOrdering')) {
      fetchOrderStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analyticsDateRange.fromDate, analyticsDateRange.toDate, currentSelectedTypes]);

  // Render Popular Restaurants Card
  const renderPopularRestaurantsCard = () => {
    const chartData = popularRestaurants.map((restaurant) => ({
      name: restaurant.name.length > 20 ? restaurant.name.substring(0, 20) + '...' : restaurant.name,
      fullName: restaurant.name,
      value: restaurant.orders,
    }));
    const topRestaurant = [...popularRestaurants].sort((a, b) => b.orders - a.orders)[0];

    return (
      <AnalyticsCard
        title="Popular Restaurants"
        subtitle={topRestaurant ? `${topRestaurant.name} delivered the most orders (${topRestaurant.orders.toLocaleString()})` : undefined}
        info={`Those Restaurants who had delivered out most orders associated to this ${localStorage.getItem('selectedSiteName') || 'site'}`}
        onDownload={popularRestaurants.length === 0 ? undefined : handlePopularRestaurantsExport}
        className="w-full"
      >
        {orderStatsLoading ? (
          <div className="an-empty">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-brand" />
                <span>Loading popular restaurants...</span>
              </div>
            </div>
        ) : orderStatsError ? (
          <div className="an-empty">
              <div className="text-center">
                <p className="text-sm text-[#E5484D] mb-2">{orderStatsError}</p>
                <Button variant="outline" size="sm" onClick={fetchOrderStats} className="text-xs">
                  Retry
                </Button>
              </div>
            </div>
        ) : chartData.length > 0 ? (
          <AnalyticsBarList data={chartData.map((d) => ({ name: d.fullName, value: d.value }))} unit="orders" />
        ) : (
          <div className="an-empty">No popular restaurants data available for the selected period</div>
        )}
      </AnalyticsCard>
    );
  };

  // Render Orders Over Time Card
  const renderOrdersOverTimeCard = () => {
    // Get data based on selected view
    let chartData: any[] = [];
    let xAxisKey = 'period';
    let xAxisLabel = 'Period';

    if (ordersOverTime) {
      switch (ordersOverTimeView) {
        case 'daily':
          chartData = (ordersOverTime.daily || []).map((item: any) => ({
            period: item.period,
            label: `${item.period} (${item.day_name})`,
            count: item.count,
          }));
          xAxisKey = 'period';
          xAxisLabel = 'Date';
          break;
        case 'weekly':
          chartData = (ordersOverTime.weekly || []).map((item: any) => ({
            period: item.period,
            label: item.period,
            count: item.count,
          }));
          xAxisKey = 'period';
          xAxisLabel = 'Week';
          break;
        case 'monthly':
          chartData = (ordersOverTime.monthly || []).map((item: any) => ({
            period: item.period,
            label: item.month_name,
            count: item.count,
          }));
          xAxisKey = 'period';
          xAxisLabel = 'Month';
          break;
      }
    }

    return (
      <AnalyticsCard
        title="Orders Over Time"
        subtitle={chartData.length ? `${chartData.reduce((sum: number, d: any) => sum + (Number(d.count) || 0), 0).toLocaleString()} orders across ${chartData.length} ${ordersOverTimeView === 'daily' ? 'days' : ordersOverTimeView === 'weekly' ? 'weeks' : 'months'}` : undefined}
        info={`Order delivered overtime by all the restaurants and cafe associated to ${localStorage.getItem('selectedSiteName') || 'site'}`}
        onDownload={!ordersOverTime || (ordersOverTime.daily?.length === 0 && ordersOverTime.weekly?.length === 0 && ordersOverTime.monthly?.length === 0) ? undefined : handleOrdersOverTimeExport}
        className="w-full"
      >
        <div className="mb-4 inline-flex w-fit gap-0.5 rounded-xl bg-[rgba(26,26,24,0.055)] p-[3px]">
          {(['daily', 'weekly', 'monthly'] as const).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setOrdersOverTimeView(view)}
              className={`rounded-[10px] px-4 py-1.5 text-[12.5px] transition-colors ${
                ordersOverTimeView === view
                  ? 'bg-white font-semibold text-[#1A1A18] shadow-[0_1px_2px_rgba(26,26,24,0.12)]'
                  : 'font-medium text-[rgba(26,26,24,0.55)] hover:text-[#1A1A18]'
              }`}
            >
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
        {orderStatsLoading ? (
          <div className="an-empty">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-brand" />
                <span>Loading orders over time...</span>
              </div>
            </div>
        ) : orderStatsError ? (
          <div className="an-empty">
              <div className="text-center">
                <p className="text-sm text-[#E5484D] mb-2">{orderStatsError}</p>
                <Button variant="outline" size="sm" onClick={fetchOrderStats} className="text-xs">
                  Retry
                </Button>
              </div>
            </div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
              <CartesianGrid vertical={false} stroke="rgba(26,26,24,.08)" />
              <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
                dataKey={xAxisKey}
               
               
               
               
                axisLine={false}
                tickLine={false}
                label={{ value: xAxisLabel, position: 'bottom', offset: 0, fill: 'rgba(26,26,24,.48)', fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11, fill: 'rgba(26,26,24,.48)' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <RechartsTooltip
                formatter={(value: number) => [value, 'Orders']}
                labelFormatter={(label) => {
                  const item = chartData.find(d => d.period === label);
                  return item?.label || label;
                }}
                labelStyle={{ color: '#1A1A18', fontWeight: 600 }}
                contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid rgba(26,26,24,.09)',
                      borderRadius: '10px',
                      fontSize: 12,
                      boxShadow: 'none'
                    }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#5A4BE0"
                strokeWidth={2}
                dot={{ fill: '#5A4BE0', r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="an-empty">No orders over time data available for the selected period</div>
        )}
      </AnalyticsCard>
    );
  };

  // Render Peak Ordering Heat Map Card
  const renderPeakOrderingCard = () => {
    // Transform data for heat map
    const hourlyData = peakOrdering?.hourly_distribution || [];
    
    // Get unique hours (sorted)
    const allHours = Array.from(new Set(hourlyData.map((item: any) => item.hour as string)))
      .sort((a: string, b: string) => {
        const timeA = a.replace(' AM', '').replace(' PM', '').split(' ')[0];
        const timeB = b.replace(' AM', '').replace(' PM', '').split(' ')[0];
        const periodA = a.includes('AM') ? 0 : 1;
        const periodB = b.includes('AM') ? 0 : 1;
        const numA = parseInt(timeA);
        const numB = parseInt(timeB);
        
        if (periodA !== periodB) return periodA - periodB;
        if (numA === 12) return periodA === 0 ? -1 : 1;
        if (numB === 12) return periodB === 0 ? -1 : 1;
        return numA - numB;
      });
    
    // Get unique dates (sorted)
    const allDates = Array.from(new Set(hourlyData.map((item: any) => item.date as string)))
      .sort((a: string, b: string) => new Date(a).getTime() - new Date(b).getTime());
    
    // Create a map for quick lookup: date_hour -> count
    const dataMap = new Map<string, number>();
    hourlyData.forEach((item: any) => {
      const key = `${item.date}_${item.hour}`;
      dataMap.set(key, item.count);
    });
    
    // Find max count for color scaling
    const maxCount = Math.max(...Array.from(dataMap.values()), 1);
    
    // Greyscale ramp (empty -> light grey, busiest -> near black), per the design: no brand/orange tints.
    const getColor = (count: number) => {
      if (count === 0) return '#F5F4F0';
      const intensity = count / maxCount;
      if (intensity < 0.2) return 'rgba(26,26,24,.10)';
      if (intensity < 0.4) return 'rgba(26,26,24,.22)';
      if (intensity < 0.6) return 'rgba(26,26,24,.40)';
      if (intensity < 0.8) return 'rgba(26,26,24,.65)';
      return '#1A1A18';
    };
    // Counts on the darker cells switch to white so they stay readable.
    const getTextColor = (count: number) => (count / maxCount >= 0.6 ? '#FFFFFF' : '#1A1A18');

    const peakSlots: { name: string; value: number }[] = (peakOrdering?.peak_slots || []).map((slot: any) => ({
      name: `${slot.day_name}, ${new Date(slot.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${slot.hour}`,
      value: slot.count,
    }));
    const topSlot = [...peakSlots].sort((a, b) => b.value - a.value)[0];

    return (
      <AnalyticsCard
        title="Peak Ordering"
        subtitle={topSlot ? `Busiest slot: ${topSlot.name} (${topSlot.value} orders)` : undefined}
        info={`Orders at peak hours of restaurants and cafe associated to ${localStorage.getItem('selectedSiteName') || 'site'}`}
        onDownload={!peakOrdering || !peakOrdering.hourly_distribution || peakOrdering.hourly_distribution.length === 0 ? undefined : handlePeakOrderingExport}
        className="w-full"
      >
        {orderStatsLoading ? (
          <div className="an-empty">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-brand" />
                <span>Loading peak ordering data...</span>
              </div>
            </div>
        ) : orderStatsError ? (
          <div className="an-empty">
              <div className="text-center">
                <p className="text-sm text-[#E5484D] mb-2">{orderStatsError}</p>
                <Button variant="outline" size="sm" onClick={fetchOrderStats} className="text-xs">
                  Retry
                </Button>
              </div>
            </div>
        ) : hourlyData.length > 0 ? (
          <div className="">
              <div className="overflow-x-auto">
                <div className="inline-block min-w-full">
                  {/* Header with hours */}
                  <div className="flex mb-2">
                    <div className="w-24 flex-shrink-0"></div>
                    <div className="flex gap-1 flex-1">
                      {allHours.map((hour: string) => (
                        <div
                          key={hour}
                          className="flex-1 text-[10.5px] font-semibold uppercase text-[rgba(26,26,24,.48)] text-center min-w-[60px]"
                        >
                          {hour}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Heat map grid */}
                  <div className="space-y-1">
                    {allDates.map((date: string) => {
                      const dateObj = new Date(date);
                      const dayName = hourlyData.find((item: any) => item.date === date)?.day_name || '';
                      const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                      
                      return (
                        <div key={date} className="flex items-center gap-2">
                          <div className="w-24 flex-shrink-0 text-xs text-[rgba(26,26,24,.68)]">
                            <div className="font-medium">{dayName}</div>
                            <div className="text-[rgba(26,26,24,.48)]">{formattedDate}</div>
                          </div>
                          <div className="flex gap-1 flex-1">
                            {allHours.map((hour: string) => {
                              const key = `${date}_${hour}`;
                              const count = dataMap.get(key) || 0;
                              const color = getColor(count);
                              
                              return (
                                <TooltipProvider key={hour}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div
                                        className="flex-1 h-8 rounded-md cursor-pointer hover:opacity-80 transition-opacity min-w-[60px] flex items-center justify-center"
                                        style={{ backgroundColor: color }}
                                      >
                                        {count > 0 && (
                                          <span className="text-[11px] font-semibold" style={{ color: getTextColor(count) }}>
                                            {count}
                                          </span>
                                        )}
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent className="bg-gray-900 text-white border-gray-700">
                                      <p className="text-sm">
                                        {dayName}, {formattedDate} at {hour}: {count} {count === 1 ? 'order' : 'orders'}
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Legend */}
                  <div className="mt-4 flex items-center justify-center gap-4">
                    <span className="text-xs text-[rgba(26,26,24,.48)]">Less</span>
                    <div className="flex gap-1">
                      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((intensity) => {
                        const count = Math.round(intensity * maxCount);
                        return (
                          <div
                            key={intensity}
                            className="w-6 h-4 rounded-md"
                            style={{ backgroundColor: getColor(count) }}
                            title={`${count} orders`}
                          />
                        );
                      })}
                    </div>
                    <span className="text-xs text-[rgba(26,26,24,.48)]">More</span>
                  </div>
                </div>
              </div>
            </div>
        ) : (
          <div className="an-empty">No peak ordering data available for the selected period</div>
        )}

        {peakSlots.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[rgba(26,26,24,.09)]">
            <button
              type="button"
              onClick={() => setShowPeakSlots(!showPeakSlots)}
              className="flex items-center gap-1 text-[12.5px] font-semibold text-[#1A1A18] mb-3"
              title="Show Peak Slots"
            >
              {showPeakSlots ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              Peak Slots
            </button>
            {showPeakSlots && <AnalyticsBarList data={peakSlots} unit="orders" />}
          </div>
        )}
      </AnalyticsCard>
    );
  };

  // Render Peak Count Card
  const renderPeakCountCard = () => {
    const siteName = localStorage.getItem('selectedSiteName') || 'site';
    const peakCount = peakOrdering?.peak_count || 0;
    return (
      <div title={`Peak order count at the highest ordering hour for restaurants and cafes associated to this ${siteName}`}>
        <AnalyticsKpiCard
          label="Peak Count"
          value={orderStatsLoading ? <Loader2 className="w-6 h-6 animate-spin text-[rgba(26,26,24,.28)]" /> : peakCount.toLocaleString()}
          detail="Orders in the busiest hour"
          icon={<CalendarIcon size={18} />}
          delay={1}
        />
      </div>
    );
  };

  // Render Total Orders Card
  const renderTotalOrdersCard = () => {
    const siteName = localStorage.getItem('selectedSiteName') || 'site';
    return (
      <div className="relative group" title={`Total Number of orders delivered across all the restaurants and cafes associated to this ${siteName}`}>
        <AnalyticsKpiCard
          label="Total Orders"
          value={totalOrdersCount.toLocaleString()}
          detail="Delivered in the selected period"
          icon={<Package size={18} />}
        />
        {onTotalOrdersExport && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTotalOrdersExport();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            disabled={totalOrdersCount === 0}
            title="Download Total Orders data"
            aria-label="Download Total Orders data"
            className="absolute bottom-3 right-3 w-8 h-8 grid place-items-center rounded-lg text-[rgba(26,26,24,.48)] hover:bg-white hover:text-[#1A1A18] disabled:opacity-40 opacity-0 group-hover:opacity-100 transition"
          >
            <Download size={16} />
          </button>
        )}
      </div>
    );
  };

  // Render layout based on layout prop with Drag & Drop support
  const renderLayout = () => {
    // Build card map for currently selected types
    const idToCard: Record<string, React.ReactNode> = {};

    if (currentSelectedTypes.includes('totalOrders')) {
      // Total Orders and Peak Count (small stat cards) grouped together when peakOrdering is present
      if (currentSelectedTypes.includes('peakOrdering') && peakOrdering?.peak_count !== undefined) {
        idToCard['totalOrders'] = (
          <AnalyticsKpiGrid columns={2}>
            {renderTotalOrdersCard()}
            {renderPeakCountCard()}
          </AnalyticsKpiGrid>
        );
      } else {
        idToCard['totalOrders'] = renderTotalOrdersCard();
      }
    }
    if (currentSelectedTypes.includes('popularRestaurants')) {
      idToCard['popularRestaurants'] = renderPopularRestaurantsCard();
    }
    if (currentSelectedTypes.includes('ordersOverTime')) {
      idToCard['ordersOverTime'] = renderOrdersOverTimeCard();
    }
    if (currentSelectedTypes.includes('peakOrdering')) {
      idToCard['peakOrdering'] = renderPeakOrderingCard();
    }

    // Final ordered ids to render
    const orderedIds = cardOrder.filter((id) => idToCard[id] != null);

    const onDragEnd = (event: any) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = orderedIds.indexOf(active.id);
      const newIndex = orderedIds.indexOf(over.id);
      if (oldIndex === -1 || newIndex === -1) return;
      const next = arrayMove(orderedIds, oldIndex, newIndex);
      // Merge back into full order keeping any non-rendered ids in place
      const remaining = cardOrder.filter((id) => !orderedIds.includes(id));
      setCardOrder([...next, ...remaining]);
    };

    const gridWrapper = (children: React.ReactNode) => {
      if (layout === 'horizontal') return <div className="flex flex-wrap gap-4">{children}</div>;
      if (layout === 'vertical') return <div className="space-y-4">{children}</div>;
      return <div className="space-y-4">{children}</div>;
    };

    return (
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={orderedIds} strategy={rectSortingStrategy}>
          {gridWrapper(
            orderedIds.map((id) => (
              <SortableItem key={id} id={id}>
                <div className="col-span-full">{idToCard[id]}</div>
              </SortableItem>
            ))
          )}
        </SortableContext>
      </DndContext>
    );
  };

  return (
    <div>
      <div className='mb-4'>
        {(showFilter || showSelector) && (
          <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-4">
            {showFilter && (
              <Button
                onClick={() => setIsAnalyticsFilterOpen(true)}
                variant="ghost"
                className="flex h-10 items-center gap-2 rounded-xl border border-[rgba(26,26,24,0.09)] bg-white px-4 text-[13px] font-medium text-[#1A1A18] hover:bg-[#F7F6F2]"
              >
                <CalendarIcon className="w-4 h-4 text-[rgba(26,26,24,0.68)]" />
                <span className="text-[13px] font-medium text-[#1A1A18]">
                  {getFormattedDateRange()}
                </span>
              </Button>
            )}

            {showSelector && (
              <FBAnalyticsSelector
                onSelectionChange={handleAnalyticsSelectionChange}
                dateRange={{ startDate: analyticsDateRange.fromDate, endDate: analyticsDateRange.toDate }}
                selectedOptions={currentSelectedTypes}
              />
            )}
          </div>
        )}
      </div>

      {showRecentOrders ? (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_auto] min-h-[calc(100vh-200px)]">
          <div className="min-w-0">
            <div className={`space-y-6 ${className}`}>
              {/* Analytics Cards */}
              {renderLayout()}

              {/* Analytics Filter Dialog */}
              <FBAnalyticsFilterDialog
                isOpen={isAnalyticsFilterOpen}
                onClose={() => setIsAnalyticsFilterOpen(false)}
                onApplyFilters={handleAnalyticsFilterApply}
                currentStartDate={analyticsDateRange.fromDate}
                currentEndDate={analyticsDateRange.toDate}
              />
            </div>
          </div>

          {/* Right Sidebar - Recent Orders */}
          <div className="xl:justify-self-end">
            <RecentOrdersSidebar />
          </div>
        </div>
      ) : (
        <div className={`space-y-6 ${className}`}>
          {/* Analytics Cards */}
          {renderLayout()}

          {/* Analytics Filter Dialog */}
          <FBAnalyticsFilterDialog
            isOpen={isAnalyticsFilterOpen}
            onClose={() => setIsAnalyticsFilterOpen(false)}
            onApplyFilters={handleAnalyticsFilterApply}
            currentStartDate={analyticsDateRange.fromDate}
            currentEndDate={analyticsDateRange.toDate}
          />
        </div>
      )}
    </div>
  );
};

export default FBAnalyticsComponents;

