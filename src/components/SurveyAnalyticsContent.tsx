import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Filter, ClipboardList, MessageSquare, Percent, AlertTriangle } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';
import { SurveyAnalyticsCard } from './SurveyAnalyticsCard';
import SatisfactionBreakdownCard, { SatisfactionItem } from '@/components/SatisfactionBreakdownCard';
import { SurveyAnalyticsFilterDialog } from './SurveyAnalyticsFilterDialog';
import { RecentSurveysSidebar }  from './RecentSurveysSidebar';
import { SurveySelector } from './SurveySelector';
import { SurveyStatusOverviewCard } from './SurveyStatusOverviewCard';
import { useToast } from '@/hooks/use-toast';
import { surveyAnalyticsAPI, SurveyAnalyticsResponse } from '@/services/surveyAnalyticsAPI';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Sortable Card Wrapper Component
interface SortableCardProps {
  id: string;
  children: React.ReactNode;
  className?: string;
}

const SortableCard: React.FC<SortableCardProps> = ({ id, children, className }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: isDragging ? 'grabbing' : 'grab',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`touch-none ${className}`}
    >
      {children}
    </div>
  );
};

export const SurveyAnalyticsContent = () => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [visibleSections, setVisibleSections] = useState<string[]>(['overview', 'statusWise', 'typeWise', 'recentSurveys']);
  const [surveyAnalyticsData, setSurveyAnalyticsData] = useState<SurveyAnalyticsResponse | null>(null);
  const [apiLoading, setApiLoading] = useState(true);
  const { toast } = useToast();

  // Function to get default dates
  const getDefaultDates = () => {
    const today = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(today.getFullYear() - 1);
    
    return {
      start: oneYearAgo.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0]
    };
  };

  // Fetch survey analytics data from API
  const fetchSurveyAnalytics = useCallback(async () => {
    setApiLoading(true);
    try {
      const data = await surveyAnalyticsAPI.getRealSurveyAnalytics();
      setSurveyAnalyticsData(data);
      console.log('Survey Analytics Data:', data);
    } catch (error) {
      console.error('Failed to fetch survey analytics:', error);
      toast({
        title: "Error",
        description: "Failed to load survey analytics data",
        variant: "destructive"
      });
    } finally {
      setApiLoading(false);
    }
  }, [toast]);

  // Auto-apply default dates on component mount
  useEffect(() => {
    const defaultDates = getDefaultDates();
    const formattedStartDate = new Date(defaultDates.start).toLocaleDateString('en-GB');
    const formattedEndDate = new Date(defaultDates.end).toLocaleDateString('en-GB');
    
    setDateRange({
      startDate: formattedStartDate,
      endDate: formattedEndDate
    });

    // Fetch survey analytics data
    fetchSurveyAnalytics();
  }, [fetchSurveyAnalytics]);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Card items with unique IDs for drag and drop
  const [cardItems, setCardItems] = useState([
    { id: 'survey-status-overview', type: 'overview' },
    { id: 'status-wise', type: 'statusWise' },
    { id: 'type-wise', type: 'typeWise' },
    { id: 'survey-summary', type: 'summary' }
  ]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setCardItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleFilterApply = (startDate: string, endDate: string) => {
    setDateRange({
      startDate,
      endDate
    });
    // TODO: Fetch survey data with new date range
  };

  const handleSurveySelectionChange = (newVisibleSections: string[]) => {
    setVisibleSections(newVisibleSections);
  };

  // Transform API data for charts
  const getStatusWiseData = () => {
    if (!surveyAnalyticsData?.analytics) return [];
    
    const { positive_responses, negative_responses, neutral_responses } = surveyAnalyticsData.analytics;
    return [
      { name: 'Positive', value: positive_responses, color: '#12A150' },
      { name: 'Negative', value: negative_responses, color: '#E5484D' },
      { name: 'Neutral', value: neutral_responses, color: '#F2A312' }
    ];
  };

  // Build satisfaction breakdown items (5 emojis) using emoji_options when available.
  // Known labels mapped to buckets: Terrible, Bad, Okay, Good, Excellent
  const getSatisfactionItems = (): SatisfactionItem[] => {
    const a = surveyAnalyticsData?.analytics;
    const buckets = [0, 0, 0, 0, 0];

    if (Array.isArray(a?.emoji_options) && a!.emoji_options.length > 0) {
      const mapIndex = (name: string | null | undefined) => {
        if (!name) return -1;
        const n = name.trim().toLowerCase();
        if (n.includes('terrible') || n.includes('worst')) return 0;
        if (n === 'bad' || n.includes('poor') || n.includes('worse')) return 1;
        if (n === 'okay' || n === 'ok' || n.includes('average') || n.includes('neutral')) return 2;
        if (n === 'good') return 3;
        if (n === 'excellent' || n.includes('great') || n.includes('awesome')) return 4;
        return -1;
      };
      for (const opt of a!.emoji_options) {
        const idx = mapIndex(opt.option_name);
        if (idx >= 0) buckets[idx] += opt.count || 0;
      }
    }

    const totalBuckets = buckets.reduce((s, v) => s + v, 0);
    if (totalBuckets === 0) {
      // Fallback to coarse mapping if we couldn't derive from emoji_options
      const positive = a?.positive_responses || 0;
      const negative = a?.negative_responses || 0;
      const neutral = a?.neutral_responses || 0;
      buckets[0] = negative; // 😫 Very Dissatisfied
      buckets[2] = neutral;  // 😐 Neutral
      buckets[4] = positive; // 😍 Very Satisfied
    }

    return [
      { emoji: '😫', label: 'Very Dissatisfied', count: buckets[0] },
      { emoji: '😕', label: 'Dissatisfied', count: buckets[1] },
      { emoji: '😐', label: 'Neutral', count: buckets[2] },
      { emoji: '🙂', label: 'Satisfied', count: buckets[3] },
      { emoji: '😍', label: 'Very Satisfied', count: buckets[4] },
    ];
  };

  const getTypeWiseData = () => {
    const colors = ['#5A4BE0', '#2F6FE0', '#12A150', 'rgba(90,75,224,.5)', 'rgba(47,111,224,.5)', 'rgba(18,161,80,.5)', 'rgba(26,26,24,.28)'];

    const a = surveyAnalyticsData?.analytics;
    if (!a) return [];

    // Prefer new field survey_responses if available
    if (Array.isArray(a.survey_responses) && a.survey_responses.length > 0) {
      return a.survey_responses
        .filter(sr => sr && sr.survey_name)
        .map((sr, index) => ({
          name: sr.survey_name,
          value: sr.total_responses,
          color: colors[index % colors.length],
        }));
    }

    // Fallback to legacy top_surveys
    if (Array.isArray(a.top_surveys) && a.top_surveys.length > 0) {
      return a.top_surveys.map((survey, index) => ({
        name: survey.survey_name,
        value: survey.response_count,
        color: colors[index % colors.length],
      }));
    }

    return [];
  };

  const getSummaryData = () => {
    const a = surveyAnalyticsData?.analytics;
    if (!a) return null;

    // Derive totals when missing
    const derivedTotalSurveys = typeof a.total_surveys === 'number' && a.total_surveys > 0
      ? a.total_surveys
      : (Array.isArray(a.survey_responses) ? a.survey_responses.length : 0);

    const total_surveys = derivedTotalSurveys;
    const total_responses = a.total_responses ?? 0;
    const complaints_count = a.complaints_count ?? 0;

    const response_rate = total_surveys > 0
      ? ((total_responses / total_surveys) * 100).toFixed(1)
      : '0';

    return {
      total_surveys,
      total_responses,
      complaints_count,
      response_rate: `${response_rate}%`,
    };
  };

  // Render card function
  const renderCard = (item: { id: string; type: string }) => {
    // Only render if the card type is visible
    if (!visibleSections.includes(item.type)) {
      return null;
    }

    const commonDateRange = dateRange.startDate ? {
      startDate: new Date(dateRange.startDate.split('/').reverse().join('-')),
      endDate: new Date(dateRange.endDate.split('/').reverse().join('-'))
    } : undefined;

    switch (item.type) {
      case 'overview':
        return (
          <SurveyStatusOverviewCard
            dateRange={commonDateRange}
           
          />
        );
      case 'statusWise':
        return (
          <div className="space-y-4">
            <SurveyAnalyticsCard
              title="Survey Status Distribution"
              data={getStatusWiseData()}
              type="statusDistribution"
              dateRange={commonDateRange}
            />
            <SatisfactionBreakdownCard
              title="Satisfaction Breakdown"
              items={getSatisfactionItems()}
            />
          </div>
        );
      case 'typeWise':
        return (
          <SurveyAnalyticsCard
            title="Top Surveys"
            data={getTypeWiseData()}
            type="surveyDistributions"
            dateRange={commonDateRange}
            // onDownload={() => {
            //   console.log('Download type distribution');
            //   toast({
            //     title: "Success",
            //     description: "Top surveys data downloaded successfully"
            //   });
            // }}
          />
        );
      case 'summary': {
        const summaryData = getSummaryData();
        if (!summaryData) {
          return (
            <AnalyticsCard title="Survey Summary">
              <div className="an-empty">{apiLoading ? 'Loading survey data...' : 'No survey data available'}</div>
            </AnalyticsCard>
          );
        }

        return (
          <AnalyticsCard
            title="Survey Summary"
            subtitle={`${summaryData.total_responses} responses across ${summaryData.total_surveys} surveys`}
          >
            <AnalyticsKpiGrid>
              <AnalyticsKpiCard label="Total Surveys" value={summaryData.total_surveys} icon={<ClipboardList className="w-[18px] h-[18px]" />} delay={0} />
              <AnalyticsKpiCard label="Total Responses" value={summaryData.total_responses} icon={<MessageSquare className="w-[18px] h-[18px]" />} delay={1} />
              <AnalyticsKpiCard label="Response Rate" value={summaryData.response_rate} icon={<Percent className="w-[18px] h-[18px]" />} delay={2} />
              <AnalyticsKpiCard label="Complaints" value={summaryData.complaints_count} icon={<AlertTriangle className="w-[18px] h-[18px]" style={{ color: '#E5484D' }} />} delay={3} />
            </AnalyticsKpiGrid>
          </AnalyticsCard>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
      {/* Header with Filter and Survey Selector */}
      <div className="flex justify-end items-center gap-2">
        <Button
          onClick={() => setIsFilterOpen(true)}
          variant="outline"
          className="flex items-center gap-2 bg-white border-gray-300 hover:bg-gray-50"
          disabled={isLoading}
        >
          <Filter className="w-4 h-4" />
          {isLoading && (
            <span className="text-sm text-gray-500 animate-pulse">Loading...</span>
          )}
        </Button>
        <SurveySelector onSelectionChange={handleSurveySelectionChange} />
      </div>

      {/* Main Analytics Layout with Drag and Drop */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 min-h-[calc(100vh-200px)]">
        {/* Left Section - Sortable Charts */}
        <div className={`${visibleSections.includes('recentSurveys') ? 'xl:col-span-8' : 'xl:col-span-12'}`}>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={cardItems.filter(item => visibleSections.includes(item.type)).map(item => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4 sm:space-y-6">
                {cardItems
                  .filter(item => visibleSections.includes(item.type))
                  .map((item) => {
                    const renderedCard = renderCard(item);
                    return renderedCard ? (
                      <SortableCard
                        key={item.id}
                        id={item.id}
                        className="w-full"
                      >
                        {renderedCard}
                      </SortableCard>
                    ) : null;
                  })}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        {/* Right Sidebar - Recent Surveys - Only show if selected */}
       
        {visibleSections.includes('recentSurveys') && (
           <div className="xl:col-span-4 order-first xl:order-last">
            <RecentSurveysSidebar />
          </div>
        )}
      </div>

      {/* Filter Dialog */}
      <SurveyAnalyticsFilterDialog
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApplyFilters={handleFilterApply}
      />
    </div>
  );
};
