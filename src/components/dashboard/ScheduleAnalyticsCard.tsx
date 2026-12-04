// new comment //
import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { GripVertical } from 'lucide-react';
import { AnalyticsCard, AnalyticsDonut, AnalyticsBarList } from '@/components/analytics-ui';

interface ScheduleAnalyticsCardProps {
  title: string;
  data: any;
  type: 'schedule_overview' | 'schedule_completion' | 'resource_utilization';
}

const TICK = { fill: 'rgba(26,26,24,.48)', fontSize: 11 };
const TOOLTIP_STYLE = { borderRadius: 10, border: '1px solid rgba(26,26,24,.09)', boxShadow: 'none', fontSize: 12 };
const GRID = 'rgba(26,26,24,.08)';
const EMPTY = <div className="an-empty">No data available for the selected period</div>;
const SubHead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(26,26,24,.68)', marginBottom: 8 }}>{children}</div>
);

export const ScheduleAnalyticsCard: React.FC<ScheduleAnalyticsCardProps> = ({ title, data, type }) => {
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
      case 'schedule_overview':
        if (data.total_schedules !== undefined) {
          const overviewData = [
            { name: 'Completed', value: data.completed_schedules || 0 },
            { name: 'Pending', value: data.pending_schedules || 0 },
            { name: 'Overdue', value: data.overdue_schedules || 0 },
          ];

          const scheduleBreakdown = data.schedule_breakdown ? [
            { name: 'Daily', value: data.schedule_breakdown.daily || 0 },
            { name: 'Weekly', value: data.schedule_breakdown.weekly || 0 },
            { name: 'Monthly', value: data.schedule_breakdown.monthly || 0 },
            { name: 'Yearly', value: data.schedule_breakdown.yearly || 0 },
          ] : [];

          return (
            <div className="space-y-4">
              <AnalyticsDonut data={overviewData} totalLabel="Total" />
              <div style={{ fontSize: 12, color: 'rgba(26,26,24,.68)' }}>
                Completion rate: <span style={{ fontWeight: 600, color: '#1A1A18' }}>{Math.round(data.completion_rate || 0)}%</span>
              </div>
              {scheduleBreakdown.some((d) => d.value > 0) && (
                <div>
                  <SubHead>Schedule Frequency</SubHead>
                  <ResponsiveContainer width="100%" height={150}>
                    <BarChart data={scheduleBreakdown} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                      <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="value" fill="#5A4BE0" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          );
        }
        break;

      case 'schedule_completion':
        if (data.completion_trend || data.monthly_completion) {
          const trendData = data.completion_trend || [];
          const monthlyData = data.monthly_completion || [];
          if (!trendData.length && !monthlyData.length) return EMPTY;

          return (
            <div className="space-y-4">
              {trendData.length > 0 && (
                <div>
                  <SubHead>Completion Trend</SubHead>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                      <XAxis dataKey="date" tick={TICK} axisLine={false} tickLine={false} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Line type="monotone" dataKey="completed" stroke="#5A4BE0" strokeWidth={2} dot={false} name="Completed" />
                      <Line type="monotone" dataKey="pending" stroke="#2F6FE0" strokeWidth={2} dot={false} name="Pending" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {monthlyData.length > 0 && (
                <div>
                  <SubHead>Monthly Performance</SubHead>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={monthlyData} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                      <XAxis dataKey="month" tick={TICK} axisLine={false} tickLine={false} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="completion_rate" fill="#5A4BE0" name="Completion %" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          );
        }
        break;

      case 'resource_utilization':
        if (data.resource_allocation || data.department_wise) {
          const resourceData = data.resource_allocation || [];
          const departmentData = data.department_wise || [];
          if (!resourceData.length && !departmentData.length) return EMPTY;

          return (
            <div className="space-y-4">
              {resourceData.length > 0 && (
                <div>
                  <SubHead>Resource Allocation (utilization %)</SubHead>
                  <AnalyticsBarList
                    data={resourceData.slice(0, 5).map((resource: any) => ({
                      name: resource.resource_name || 'Unknown Resource',
                      value: Math.round(resource.utilization_rate || 0),
                    }))}
                    unit="%"
                  />
                </div>
              )}

              {departmentData.length > 0 && (
                <div>
                  <SubHead>Department Efficiency</SubHead>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={departmentData} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                      <XAxis dataKey="department" tick={TICK} axisLine={false} tickLine={false} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: 'rgba(26,26,24,.04)' }} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="efficiency_rate" fill="#2F6FE0" name="Efficiency %" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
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
