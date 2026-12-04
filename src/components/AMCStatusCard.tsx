import React from 'react';
import { FileText, CheckCircle2, XCircle, ShieldAlert, CalendarX, ShieldCheck, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

interface AMCStatusCardProps {
  data: {
    totalAMCs: number;
    activeAMCs: number;
    inactiveAMCs: number;
    criticalAssetsUnderAMC: number;
    missingAMC: number;
    comprehensiveAMCs: number;
    nonComprehensiveAMCs: number;
  } | null;
  className?: string;
  onDownload?: () => Promise<void>;
  colorPalette?: {
    primary: string;
    secondary: string;
    tertiary: string;
    primaryLight: string;
    secondaryLight: string;
    tertiaryLight: string;
  };
  headerClassName?: string;
}

export const AMCStatusCard: React.FC<AMCStatusCardProps> = ({ data, className, onDownload }) => {
  const { toast } = useToast();

  const cards = data
    ? [
        { key: 'total', label: 'Total AMCs', value: data.totalAMCs, icon: FileText },
        { key: 'active', label: 'Active', value: data.activeAMCs, icon: CheckCircle2 },
        { key: 'inactive', label: 'Inactive', value: data.inactiveAMCs, icon: XCircle },
        { key: 'critical', label: 'Critical Assets Under AMC', value: data.criticalAssetsUnderAMC, icon: ShieldAlert },
        { key: 'missing', label: 'Missed Visit', value: data.missingAMC, icon: CalendarX },
        { key: 'comp', label: 'Comprehensive', value: data.comprehensiveAMCs, icon: ShieldCheck },
        { key: 'noncomp', label: 'Non-Comprehensive', value: data.nonComprehensiveAMCs, icon: Shield },
      ]
    : [];

  const handleDownload = async () => {
    if (!onDownload) return;
    try {
      await onDownload();
      toast({ title: 'Success', description: 'AMC status data downloaded successfully' });
    } catch (error) {
      console.error('Error downloading AMC status data:', error);
      toast({ title: 'Error', description: 'Failed to download AMC status data', variant: 'destructive' });
    }
  };

  return (
    <AnalyticsCard
      title="AMC Status Overview"
      subtitle={data ? `${data.activeAMCs} of ${data.totalAMCs} AMCs are active` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className ?? ''}`}
    >
      {data ? (
        <AnalyticsKpiGrid columns={3}>
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <AnalyticsKpiCard
                key={c.key}
                label={c.label}
                value={c.value.toLocaleString()}
                icon={<Icon className="w-[18px] h-[18px]" />}
                delay={i}
              />
            );
          })}
        </AnalyticsKpiGrid>
      ) : (
        <div className="an-empty">No AMC status data available for the selected date range</div>
      )}
    </AnalyticsCard>
  );
};
