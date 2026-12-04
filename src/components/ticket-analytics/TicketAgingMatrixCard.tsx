import React from 'react';

import { TicketAgingMatrix } from '@/services/ticketAnalyticsAPI';
import { ticketAnalyticsDownloadAPI } from '@/services/ticketAnalyticsDownloadAPI';
import { useToast } from '@/hooks/use-toast';
import { AnalyticsCard, AnalyticsTable } from '@/components/analytics-ui';
import './ticket-analytics.css';

interface TicketAgingMatrixCardProps {
  data: TicketAgingMatrix | null;
  agingMatrixData: Array<{
    priority: string;
    T1: number;
    T2: number;
    T3: number;
    T4: number;
    T5: number;
  }>;
  dateRange: {
    startDate: Date;
    endDate: Date;
  };
  className?: string;
}

export const TicketAgingMatrixCard: React.FC<TicketAgingMatrixCardProps> = ({
  data,
  agingMatrixData,
  dateRange,
  className = ""
}) => {
  const { toast } = useToast();

  const handleDownload = async () => {
    try {
      await ticketAnalyticsDownloadAPI.downloadTicketAgingMatrixData(dateRange.startDate, dateRange.endDate);
      toast({
        title: "Success",
        description: "Ticket aging matrix data downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading aging matrix data:', error);
      toast({
        title: "Error",
        description: "Failed to download aging matrix data",
        variant: "destructive"
      });
    }
  };

  return (
    <AnalyticsCard
      title="Tickets Ageing Matrix"
      subtitle={`Average ${data?.average_days || 0} days to resolve a ticket`}
      onDownload={handleDownload}
      className={className}
    >
      <AnalyticsTable
        storageKey="ticket-ageing-matrix"
        data={agingMatrixData.map((r) => ({ ...r, id: r.priority }))}
        columns={[
          { key: 'priority', label: 'Priority' },
          { key: 'T1', label: '0-10' },
          { key: 'T2', label: '11-20' },
          { key: 'T3', label: '21-30' },
          { key: 'T4', label: '31-40' },
          { key: 'T5', label: '41-50' },
        ]}
        columnGroups={[{ label: 'No. of Days', columnKeys: ['T1', 'T2', 'T3', 'T4', 'T5'] }]}
        renderCell={(row, key) => (key === 'priority' ? <span className="font-semibold">{row.priority}</span> : (row as any)[key])}
      />
      <div style={{ marginTop: 16, padding: '16px 20px', borderRadius: 16, background: '#F5F4F0' }}>
        <div style={{ fontSize: 24, fontWeight: 600, lineHeight: 1, color: '#1A1A18' }}>{data?.average_days || 0} Days</div>
        <div style={{ fontSize: 11, fontWeight: 500, marginTop: 6, color: 'rgba(26,26,24,.68)' }}>Average Time Taken To Resolve A Ticket</div>
      </div>
    </AnalyticsCard>
  );
};
