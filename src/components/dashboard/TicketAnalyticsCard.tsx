// new comment //
import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { GripVertical } from 'lucide-react';
import { AnalyticsCard, AnalyticsDonut, AnalyticsBarList } from '@/components/analytics-ui';

interface TicketAnalyticsCardProps {
  title: string;
  data: any;
  type: 'tickets_categorywise' | 'ticket_status' | 'ticket_aging_matrix' | 'unit_categorywise' | 'response_tat' | 'resolution_tat';
}

const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };
const TOOLTIP_STYLE = { borderRadius: 10, border: '1px solid rgba(26,26,24,.09)', boxShadow: 'none', fontSize: 12 };
const EMPTY = <div className="an-empty">No data available for the selected period</div>;
const titleCase = (k: string) => k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

export const TicketAnalyticsCard: React.FC<TicketAnalyticsCardProps> = ({ title, data, type }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: title });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const renderContent = () => {
    if (!data) return EMPTY;

    switch (type) {
      case 'tickets_categorywise':
        if (Array.isArray(data)) {
          const chartData = data.map(item => ({
            name: item.category || 'Unknown',
            proactive: item.proactive_count || 0,
            reactive: item.reactive_count || 0,
            total: (item.proactive_count || 0) + (item.reactive_count || 0)
          }));
          if (!chartData.some(d => d.total > 0)) return EMPTY;
          return (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
                <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
                <YAxis tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="proactive" fill="#5A4BE0" name="Proactive" radius={[4, 4, 0, 0]} />
                <Bar dataKey="reactive" fill="#2F6FE0" name="Reactive" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          );
        }
        break;

      case 'ticket_status':
        if (typeof data === 'object' && data !== null) {
          // Filter out non-numeric values and 'info' keys
          const statusData = Object.entries(data)
            .filter(([key, value]) => key !== 'info' && typeof value === 'number')
            .map(([key, value]) => ({ name: titleCase(key), value: value as number }));
          return <AnalyticsDonut data={statusData} totalLabel="Total" />;
        }
        break;

      case 'ticket_aging_matrix':
        if (data && typeof data === 'object') {
          const agingData = Object.entries(data)
            .filter(([, count]) => typeof count === 'number')
            .map(([range, count]) => ({ name: titleCase(range), value: count as number }));
          return <AnalyticsBarList data={agingData} unit="tickets" />;
        }
        break;

      case 'response_tat':
      case 'resolution_tat':
        if (data && typeof data === 'object') {
          // Filter out non-numeric values and extract only valid TAT data
          const tatData = Object.entries(data)
            .filter(([, value]) => typeof value === 'number')
            .map(([key, value]) => ({ category: titleCase(key), time: value as number }));
          if (!tatData.some(d => d.time > 0)) return EMPTY;
          return (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={tatData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,26,24,.08)" vertical={false} />
                <XAxis dataKey="category" tick={TICK} axisLine={false} tickLine={false} />
                <YAxis tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="time" fill="#5A4BE0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          );
        }
        break;

      default:
        return EMPTY;
    }

    return EMPTY;
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="h-full">
      <AnalyticsCard
        title={title}
        className="h-full"
        actions={
          <div {...listeners} className="an-gbtn cursor-grab hover:cursor-grabbing">
            <GripVertical className="w-4 h-4" />
          </div>
        }
      >
        {renderContent()}
      </AnalyticsCard>
    </div>
  );
};
