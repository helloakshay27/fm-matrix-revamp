import React, { useState, useEffect } from 'react';
import { AnalyticsCard } from '@/components/analytics-ui';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Download, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG, getFullUrl, getAuthenticatedFetchOptions } from '@/config/apiConfig';
import { toast as sonnerToast } from 'sonner';

// Color palette matching ResolutionTATCard
const CHART_COLORS = {
  lastYearOccupied: '#C9C4F3',    // Secondary color from ResolutionTATCard
  lastYearVacant: '#E4E2DC',      // Secondary Light shade
  thisYearOccupied: '#5A4BE0',    // Primary color from ResolutionTATCard
  thisYearVacant: '#12A150',      // Primary Light shade
};

interface OccupancyData {
  category: string;
  lastYearOccupied: number;
  lastYearVacant: number;
  thisYearOccupied: number;
  thisYearVacant: number;
}

interface ParkingOccupancyChartProps {
  data?: OccupancyData[];
  className?: string;
  onDownload?: () => Promise<void>;
  startDate?: string;
  endDate?: string;
}

export const ParkingOccupancyChart: React.FC<ParkingOccupancyChartProps> = ({ 
  data: propData, 
  className = "",
  onDownload,
  startDate,
  endDate
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiData, setApiData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [occupancyView, setOccupancyView] = useState<'current' | 'yoy'>('current');
  const { toast } = useToast();

  // Fetch data from API
  useEffect(() => {
    const fetchOccupancyData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Calculate dates if not provided
        const endDateStr = endDate || new Date().toISOString().split('T')[0];
        const startDateStr = startDate || endDateStr;

        const previousStartDate = (() => {
          const date = new Date(startDateStr);
          date.setDate(date.getDate() - 1);
          return date.toISOString().split('T')[0];
        })();

        const previousEndDate = (() => {
          const date = new Date(endDateStr);
          date.setDate(date.getDate() - 1);
          return date.toISOString().split('T')[0];
        })();

        const url = getFullUrl('/parking_dashboard/two_wheeler_four_wheeler_stacked_counts');
        const options = getAuthenticatedFetchOptions();
        
        const params = new URLSearchParams({
          start_date: startDateStr,
          end_date: endDateStr,
          previous_start_date: previousStartDate,
          previous_end_date: previousEndDate,
          compare_yoy: 'true',
        });

        const fullUrl = `${url}?${params.toString()}`;
        console.log('🔍 Fetching 2W/4W occupancy from:', fullUrl);

        const response = await fetch(fullUrl, options);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch occupancy data: ${response.statusText}`);
        }

        const result = await response.json();
        console.log('✅ 2W/4W occupancy data:', result);
        setApiData(result);
      } catch (err) {
        console.error('Error fetching occupancy data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load data');
        sonnerToast.error('Failed to load occupancy data');
      } finally {
        setLoading(false);
      }
    };

    fetchOccupancyData();
  }, [startDate, endDate]);

  const handleDownload = async () => {
    if (!onDownload) return;
    
    setIsDownloading(true);
    try {
      await onDownload();
      toast({
        title: "Success",
        description: "Parking occupancy data downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading parking occupancy data:', error);
      toast({
        title: "Error",
        description: "Failed to download parking occupancy data",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      // Calculate dates if not provided
      const endDateStr = endDate || new Date().toISOString().split('T')[0];
      const startDateStr = startDate || endDateStr;

      const previousStartDate = (() => {
        const date = new Date(startDateStr);
        date.setDate(date.getDate() - 1);
        return date.toISOString().split('T')[0];
      })();

      const previousEndDate = (() => {
        const date = new Date(endDateStr);
        date.setDate(date.getDate() - 1);
        return date.toISOString().split('T')[0];
      })();

      const url = getFullUrl('/parking_dashboard/two_wheeler_four_wheeler_stacked_counts');
      const options = getAuthenticatedFetchOptions();
      
      const params = new URLSearchParams({
        start_date: startDateStr,
        end_date: endDateStr,
        previous_start_date: previousStartDate,
        previous_end_date: previousEndDate,
        compare_yoy: 'true',
      });

      const fullUrl = `${url}?${params.toString()}`;
      const response = await fetch(fullUrl, options);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch occupancy data: ${response.statusText}`);
      }

      const result = await response.json();
      setApiData(result);
      sonnerToast.success('Occupancy data refreshed');
    } catch (err) {
      console.error('Error refreshing occupancy data:', err);
      sonnerToast.error('Failed to refresh occupancy data');
    } finally {
      setLoading(false);
    }
  };

  // Transform API data to chart format
  const getChartData = (): OccupancyData[] => {
    const currentDate = apiData?.data?.current_date;
    if (currentDate) {
      const currentOccupied = currentDate.occupied || {};
      const currentVacant = currentDate.vacancy || {};
      // If yoy missing, fall back to zeros so compare view still renders both series
      const previousDate = apiData?.data?.yoy?.previous_date;
      const prevOccupied = previousDate?.occupied || {};
      const prevVacant = previousDate?.vacancy || {};

      return [
        {
          category: '2W',
          lastYearOccupied: prevOccupied['2w'] || 0,
          lastYearVacant: prevVacant['2w'] || 0,
          thisYearOccupied: currentOccupied['2w'] || 0,
          thisYearVacant: currentVacant['2w'] || 0,
        },
        {
          category: '4W',
          lastYearOccupied: prevOccupied['4w'] || 0,
          lastYearVacant: prevVacant['4w'] || 0,
          thisYearOccupied: currentOccupied['4w'] || 0,
          thisYearVacant: currentVacant['4w'] || 0,
        },
        {
          category: 'EV',
          lastYearOccupied: prevOccupied['electric_vehicle'] || 0,
          lastYearVacant: prevVacant['electric_vehicle'] || 0,
          thisYearOccupied: currentOccupied['electric_vehicle'] || 0,
          thisYearVacant: currentVacant['electric_vehicle'] || 0,
        },
      ];
    }

    // Use prop data if available, otherwise use default
    if (propData) return propData;

    // Default fallback data
    return [
      {
        category: '2W',
        lastYearOccupied: 38,
        lastYearVacant: 12,
        thisYearOccupied: 42,
        thisYearVacant: 10,
      },
      {
        category: '4W',
        lastYearOccupied: 44,
        lastYearVacant: 22,
        thisYearOccupied: 46,
        thisYearVacant: 24,
      },
      {
        category: 'EV',
        lastYearOccupied: 8,
        lastYearVacant: 4,
        thisYearOccupied: 12,
        thisYearVacant: 6,
      },
    ];
  };

  const chartData = getChartData();
  const hasYoy = Boolean(apiData?.data?.yoy?.previous_date);

  // Compute Y axis ticks dynamically based on data so labels are meaningful and visible
  const computeYAxisTicks = (data: OccupancyData[]) => {
    if (!data || data.length === 0) return [0, 15, 30, 45, 60];
    const values: number[] = [];
    data.forEach(d => {
      values.push(d.thisYearOccupied, d.thisYearVacant, d.lastYearOccupied, d.lastYearVacant);
    });
    const maxVal = Math.max(...values, 60);
    // Create 4 steps (5 ticks including 0)
    const steps = 4;
    const rawStep = Math.ceil(maxVal / steps);
    // Round step to nearest 5 for cleaner labels
    const step = Math.max(5, Math.ceil(rawStep / 5) * 5);
    const ticks = Array.from({ length: steps + 1 }, (_, i) => i * step);
    return ticks;
  };

  const yTicks = computeYAxisTicks(chartData);

  // Derive friendly compare label from selected date range (same logic used elsewhere)
  const getCompareLabel = (start?: string, end?: string) => {
    if (!start || !end) return 'Comparison';
    try {
      const startDateObj = new Date(start);
      const endDateObj = new Date(end);
      if (Number.isNaN(startDateObj.getTime()) || Number.isNaN(endDateObj.getTime())) return 'Comparison';
      const diffMs = endDateObj.getTime() - startDateObj.getTime();
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
      if (days >= 1 && days <= 3) return 'Day Comparison';
      if (days >= 6 && days <= 8) return 'Week Comparison';
      if (days >= 28 && days <= 31) return 'Month Comparison';
      if (days >= 360 && days <= 400) return 'Year Comparison';
      if (days > 400) return 'Multi-year Comparison';
      return 'Date Range Comparison';
    } catch (err) {
      return 'Comparison';
    }
  };

  const mapLabel = (label: string) => {
    switch (label) {
      case 'Day Comparison': return { current: 'This Day', compare: 'Last Day' };
      case 'Week Comparison': return { current: 'This Week', compare: 'Last Week' };
      case 'Month Comparison': return { current: 'This Month', compare: 'Last Month' };
      case 'Year Comparison': return { current: 'This Year', compare: 'Last Year' };
      case 'Multi-year Comparison': return { current: 'This Period', compare: 'Previous Period' };
      default: return { current: 'This Period', compare: 'Previous Period' };
    }
  };

  const compareLabel = getCompareLabel(startDate, endDate);
  const seriesLabels = mapLabel(compareLabel);

  // Custom tooltip to show detailed information
  const CustomTooltip = ({ active, payload, label }: {
    active?: boolean;
    payload?: Array<{
      color: string;
      name: string;
      value: number;
      dataKey?: string;
    }>;
    label?: string;
  }) => {
    if (!active || !payload || payload.length === 0) return null;

    const hovered = payload[0];
    const dataKey = hovered?.dataKey || hovered?.name;
    const category = typeof label === 'string' ? label : '';
    const datum = chartData.find(d => d.category === category);

    const labelMap: Record<string, { text: string; color: string; value: number | string }> = {
      lastYearOccupied: {
        text: `${seriesLabels.compare} Occupied`,
        color: CHART_COLORS.lastYearOccupied,
        value: hasYoy ? datum?.lastYearOccupied ?? 0 : 'N/A',
      },
      lastYearVacant: {
        text: `${seriesLabels.compare} Vacant`,
        color: CHART_COLORS.lastYearVacant,
        value: hasYoy ? datum?.lastYearVacant ?? 0 : 'N/A',
      },
      thisYearOccupied: {
        text: `${seriesLabels.current} Occupied`,
        color: CHART_COLORS.thisYearOccupied,
        value: datum?.thisYearOccupied ?? 0,
      },
      thisYearVacant: {
        text: `${seriesLabels.current} Vacant`,
        color: CHART_COLORS.thisYearVacant,
        value: datum?.thisYearVacant ?? 0,
      },
    };

    const item = typeof dataKey === 'string' ? labelMap[dataKey] : undefined;
    const displayText = item?.text || hovered?.name || '';
    const displayColor = item?.color || hovered?.color || '#111827';
    const displayValue = item?.value ?? hovered?.value;

    return (
      <div className="bg-white p-3 border border-[rgba(26,26,24,.09)] rounded-xl text-[12px]">
        <p className="font-bold text-gray-800 mb-2">{category || label}</p>
        <div className="text-sm flex justify-between gap-6">
          <span style={{ color: displayColor }}>{displayText}</span>
          <span className="font-semibold">{displayValue}</span>
        </div>
      </div>
    );
  };

  return (
    <AnalyticsCard
      title="2W / 4W / EV Occupancy"
      subtitle={chartData.length ? `Occupied vs vacant slots across ${chartData.length} vehicle categories` : undefined}
      loading={loading}
      className={className}
    >
      <button
        type="button"
        className="an-gbtn"
        style={{ position: 'absolute', top: 18, right: 20 }}
        title="Refresh"
        aria-label="Refresh"
        onClick={handleRefresh}
      >
        <RefreshCw size={16} className={loading ? 'animate-spin opacity-50' : ''} />
      </button>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#E5484D]/10 text-[#E5484D] text-[12.5px]">
            {error}
          </div>
        )}
        {chartData.length > 0 ? (
          <>
            {/* Toggle Buttons */}
            <div className="flex gap-2 mb-4">
              <button
                  onClick={() => setOccupancyView('current')}
                  className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
                    occupancyView === 'current'
                      ? 'bg-[#F5F4F0] text-[#1A1A18] border border-[rgba(26,26,24,.09)]'
                      : 'bg-white text-[rgba(26,26,24,.68)] border border-[rgba(26,26,24,.09)] hover:bg-[#F7F6F2]'
                  }`}
                >
                  {seriesLabels.current}
                </button>
                <button
                  onClick={() => setOccupancyView('yoy')}
                  className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
                    occupancyView === 'yoy'
                      ? 'bg-[#F5F4F0] text-[#1A1A18] border border-[rgba(26,26,24,.09)]'
                      : 'bg-white text-[rgba(26,26,24,.68)] border border-[rgba(26,26,24,.09)] hover:bg-[#F7F6F2]'
                  }`}
                >
                  {seriesLabels.compare}
                </button>
            </div>

            <div className="w-full overflow-x-auto">
            <ResponsiveContainer width="100%" height={400} className="min-w-[600px]">
              <BarChart 
                data={chartData} 
                margin={{ top: 20, right: 50, left: 20, bottom: 80 }}
                barCategoryGap="20%"
              >
                <CartesianGrid vertical={false} stroke="rgba(26,26,24,.08)" />
                <XAxis 
                  dataKey="category" 
                  tick={{ fill: 'rgba(26,26,24,.48)', fontSize: 11 }} axisLine={false} tickLine={false}
                />
                <YAxis 
                  tick={{ fill: 'rgba(26,26,24,.48)', fontSize: 11 }} axisLine={false} tickLine={false}
                  domain={[0, yTicks[yTicks.length - 1]]}
                  ticks={yTicks}
                  interval={0}
                />
                <Tooltip content={<CustomTooltip />} cursor={false} shared={false} />
                <Legend 
                  wrapperStyle={{ paddingTop: '20px', paddingBottom: '10px' }}
                  iconType="circle"
                  formatter={(value) => {
                    const labels: { [key: string]: string } = {
                      'lastYearOccupied': `${seriesLabels.compare} Occupied`,
                      'lastYearVacant': `${seriesLabels.compare} Vacant`,
                      'thisYearOccupied': `${seriesLabels.current} Occupied`,
                      'thisYearVacant': `${seriesLabels.current} Vacant`
                    };
                    return <span style={{ color: 'rgba(26,26,24,.68)', fontSize: '12px' }}>{labels[value] || value}</span>;
                  }}
                />
                {occupancyView === 'current' ? (
                  <>
                    <Bar 
                      dataKey="thisYearOccupied" 
                      fill={CHART_COLORS.thisYearOccupied}
                      name="thisYearOccupied"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar 
                      dataKey="thisYearVacant" 
                      fill={CHART_COLORS.thisYearVacant}
                      name="thisYearVacant"
                      radius={[4, 4, 0, 0]}
                    />
                  </>
                ) : (
                  <>
                    <Bar 
                      dataKey="lastYearOccupied" 
                      fill={CHART_COLORS.lastYearOccupied}
                      name="lastYearOccupied"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar 
                      dataKey="lastYearVacant" 
                      fill={CHART_COLORS.lastYearVacant}
                      name="lastYearVacant"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar 
                      dataKey="thisYearOccupied" 
                      fill={CHART_COLORS.thisYearOccupied}
                      name="thisYearOccupied"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar 
                      dataKey="thisYearVacant" 
                      fill={CHART_COLORS.thisYearVacant}
                      name="thisYearVacant"
                      radius={[4, 4, 0, 0]}
                    />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
          </>
        ) : (
          <div className="an-empty">
            <p>No occupancy data available</p>
          </div>
        )}
    </AnalyticsCard>
  );
};
