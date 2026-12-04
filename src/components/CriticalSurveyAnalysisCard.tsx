import React from 'react';
import { AlertTriangle, BarChart3 } from 'lucide-react';
import { ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { AnalyticsCard, AnalyticsDonut, AnalyticsKpiCard, AnalyticsKpiGrid, AnalyticsTable, WrappedAxisTick } from '@/components/analytics-ui';

interface CriticalQuestion {
  question_id?: number;
  question?: string;
  question_text?: string;
  survey_id?: number;
  survey_name?: string;
  critical_score?: number;
  response_count?: number;
  [key: string]: any; // Allow additional properties from API
}

interface CriticalSurveyCardProps {
  criticalQuestions?: CriticalQuestion[];
  loading?: boolean;
  error?: string | null;
  onDownload?: () => void;
  className?: string;
}

export const CriticalSurveyAnalysisCard: React.FC<CriticalSurveyCardProps> = ({
  criticalQuestions = [],
  loading = false,
  error = null,
  onDownload,
  className = '',
}) => {
  const handleDownload = () => {
    if (onDownload) onDownload();
  };

  // Prepare chart data
  const chartData = criticalQuestions.map((question, index) => ({
    name: question.survey_name || `Survey ${question.survey_id || index + 1}`,
    responses: question.response_count || 0,
    options: question.option_selection_count || 0,
    critical_score: question.critical_score || 0,
    color: `hsl(${(index * 45) % 360}, 70%, 50%)` // Generate different colors
  }));

  const COLORS = ['#5A4BE0', '#2F6FE0', '#12A150', 'rgba(90,75,224,.5)', 'rgba(47,111,224,.5)', 'rgba(18,161,80,.5)', 'rgba(26,26,24,.28)'];

  const pieChartData = chartData.map((item, index) => ({
    name: item.name,
    value: item.responses,
    color: COLORS[index % COLORS.length]
  }));

  const totalResponses = criticalQuestions.reduce((sum, q) => sum + (q.response_count || 0), 0);

  return (
    <AnalyticsCard
      title="Critical Survey Analysis"
      subtitle={!loading && !error && criticalQuestions.length ? `${criticalQuestions.length} critical surveys with ${totalResponses} responses` : undefined}
      onDownload={onDownload ? handleDownload : undefined}
      className={`h-full ${className}`}
    >
      {loading ? (
        <div className="an-empty">Loading critical questions...</div>
      ) : error ? (
        <div className="an-empty" style={{ color: '#A32126' }}>{error}</div>
      ) : criticalQuestions && criticalQuestions.length > 0 ? (
        <div className="space-y-6">
          <AnalyticsKpiGrid columns={2}>
            <AnalyticsKpiCard label="Total Critical Surveys" value={criticalQuestions.length} icon={<AlertTriangle className="w-[18px] h-[18px]" style={{ color: '#E5484D' }} />} delay={0} />
            <AnalyticsKpiCard label="Total Responses" value={totalResponses} icon={<BarChart3 className="w-[18px] h-[18px]" />} delay={1} />
          </AnalyticsKpiGrid>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <div className="text-[13px] font-semibold mb-3">Response Distribution</div>
              <AnalyticsDonut data={pieChartData} />
            </div>
            <div>
              <div className="text-[13px] font-semibold mb-3">Critical Survey Metrics</div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 50 }}>
                    <CartesianGrid vertical={false} stroke="rgba(26,26,24,.08)" />
                    <XAxis tick={<WrappedAxisTick />} interval={0} height={60}
                      dataKey="name"
                     
                      axisLine={false}
                      tickLine={false}
                     
                     
                     
                     
                    />
                    <YAxis tick={{ fill: 'rgba(26,26,24,.48)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(26,26,24,.04)' }}
                      contentStyle={{ background: '#fff', border: '1px solid rgba(26,26,24,.09)', borderRadius: 10, boxShadow: 'none', fontSize: 12 }}
                      labelStyle={{ color: '#1A1A18', fontWeight: 600 }}
                    />
                    <Bar dataKey="responses" fill="#5A4BE0" name="Responses" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div>
            <div className="text-[13px] font-semibold mb-2">Critical Survey Details</div>
            <AnalyticsTable
              storageKey="critical-survey-details"
              data={criticalQuestions.map((q, index) => ({ ...q, id: `${q.survey_id ?? 'survey'}-${index}` }))}
              columns={[
                { key: 'survey_name', label: 'Survey Name' },
                { key: 'response_count', label: 'Responses' },
                { key: 'critical_score', label: 'Critical Score' },
              ]}
              renderCell={(q, key) =>
                key === 'survey_name' ? (
                  <span className="font-medium">{q.survey_name}</span>
                ) : (
                  <span className="tabular-nums">{(q as any)[key] || 0}</span>
                )
              }
            />
          </div>
        </div>
      ) : (
        <div className="an-empty">No critical surveys found requiring attention</div>
      )}
    </AnalyticsCard>
  );
};

export default CriticalSurveyAnalysisCard;
