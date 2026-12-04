import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ticketAnalyticsDownloadAPI } from '@/services/ticketAnalyticsDownloadAPI';
import { useToast } from '@/hooks/use-toast';
import { AnalyticsCard, topRoundedShape } from '@/components/analytics-ui';

// Color palette
const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };

const CHART_COLORS = {
  openAchieved: '#5A4BE0',
  openBreached: '#2F6FE0',
  closeAchieved: '#5A4BE0',
  closeBreached: '#2F6FE0',
};

interface ResponseTATData {
  success: number;
  message: string;
  response: {
    response_tat: {
      open: {
        breached: number;
        achieved: number;
      };
      close: {
        breached: number;
        achieved: number;
      };
    };
    resolution_tat: {
      open: {
        breached: number;
        achieved: number;
      };
      close: {
        breached: number;
        achieved: number;
      };
    };
  };
  info: string;
}

interface ResponseTATCardProps {
  data: ResponseTATData | null;
  className?: string;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

export const ResponseTATCard: React.FC<ResponseTATCardProps> = ({ data, className = "", dateRange }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!dateRange) return;
    
    setIsDownloading(true);
    try {
      await ticketAnalyticsDownloadAPI.downloadResponseTATData(dateRange.startDate, dateRange.endDate);
      toast({
        title: "Success",
        description: "Response TAT data downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading response TAT data:', error);
      toast({
        title: "Error",
        description: "Failed to download response TAT data",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };
  if (!data || !data.response) {
    return (
      <AnalyticsCard title="Response & Resolution TAT" onDownload={handleDownload} className={className}>
        <div className="an-empty">No data available</div>
      </AnalyticsCard>
    );
  }

  // Prepare data for Response TAT bar chart - Two categories: Open and Close
  const responseTATChartData = [
    {
      name: 'Open',
      achieved: data.response.response_tat.open.achieved,
      breached: data.response.response_tat.open.breached,
    },
    {
      name: 'Close',
      achieved: data.response.response_tat.close.achieved,
      breached: data.response.response_tat.close.breached,
    }
  ];

  // Prepare data for Resolution TAT bar chart - Two categories: Open and Close
  const resolutionTATChartData = [
    {
      name: 'Open',
      achieved: data.response.resolution_tat.open.achieved,
      breached: data.response.resolution_tat.open.breached,
    },
    {
      name: 'Close',
      achieved: data.response.resolution_tat.close.achieved,
      breached: data.response.resolution_tat.close.breached,
    }
  ];

  // Calculate totals for display
  const responseTotalValue = 
    data.response.response_tat.open.achieved +
    data.response.response_tat.open.breached +
    data.response.response_tat.close.achieved +
    data.response.response_tat.close.breached;

  const resolutionTotalValue = 
    data.response.resolution_tat.open.achieved +
    data.response.resolution_tat.open.breached +
    data.response.resolution_tat.close.achieved +
    data.response.resolution_tat.close.breached;

  const respAchieved = data.response.response_tat.open.achieved + data.response.response_tat.close.achieved;
  const resAchieved = data.response.resolution_tat.open.achieved + data.response.resolution_tat.close.achieved;
  const pctOf = (v: number, t: number) => (t > 0 ? Math.round((v / t) * 100) : 0);

  const renderChart = (chartData: typeof responseTATChartData, totalValue: number) => (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }} barSize={44}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
          <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
          <YAxis
            tick={TICK}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            domain={[0, Math.max(3, Math.ceil(totalValue * 0.6))]}
          />
          <Tooltip
            cursor={{ fill: 'rgba(26,26,24,.04)' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const d = payload[0].payload;
                const total = d.achieved + d.breached;
                return (
                  <div style={{ background: '#fff', border: '1px solid rgba(26,26,24,.09)', borderRadius: 10, padding: '8px 12px', fontSize: 12 }}>
                    <p style={{ fontWeight: 600, marginBottom: 4 }}>{d.name}</p>
                    <div className="flex justify-between gap-4"><span style={{ color: CHART_COLORS.openAchieved, fontWeight: 500 }}>Achieved</span><span>{d.achieved}</span></div>
                    <div className="flex justify-between gap-4"><span style={{ color: CHART_COLORS.openBreached, fontWeight: 500 }}>Breached</span><span>{d.breached}</span></div>
                    <div className="flex justify-between gap-4" style={{ fontWeight: 600, borderTop: '1px solid rgba(26,26,24,.08)', marginTop: 4, paddingTop: 4 }}><span>Total</span><span>{total}</span></div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar dataKey="achieved" stackId="a" fill={CHART_COLORS.openAchieved} name="Achieved" shape={topRoundedShape(['breached'])} />
          <Bar dataKey="breached" stackId="a" fill={CHART_COLORS.openBreached} name="Breached" shape={topRoundedShape([])} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <AnalyticsCard
      title="Response & Resolution TAT"
      subtitle={`${respAchieved.toLocaleString()} of ${responseTotalValue.toLocaleString()} responses (${pctOf(respAchieved, responseTotalValue)}%) and ${resAchieved.toLocaleString()} of ${resolutionTotalValue.toLocaleString()} resolutions (${pctOf(resAchieved, resolutionTotalValue)}%) achieved`}
      onDownload={handleDownload}
      className={className}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Response TAT</div>
          {renderChart(responseTATChartData, responseTotalValue)}
        </div>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Resolution TAT</div>
          {renderChart(resolutionTATChartData, resolutionTotalValue)}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-8 gap-y-1 mt-4">
        {[['Achieved', CHART_COLORS.openAchieved], ['Breached', CHART_COLORS.openBreached]].map(([label, color]) => (
          <div key={label} className="flex items-center gap-1.5" style={{ fontSize: 12, color: 'rgba(26,26,24,.68)' }}>
            <div className="w-2.5 h-2.5 rounded-[3px] flex-shrink-0" style={{ backgroundColor: color }} />
            {label}
          </div>
        ))}
      </div>
    </AnalyticsCard>
  );
};
