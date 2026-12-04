import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '@/components/analytics-ui/analytics-ui.css';
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';
import { ticketManagementAPI } from '../services/ticketManagementAPI';
import { toast } from 'sonner';

interface SurveyResponse {
    // option_id: number;
    question_id: number;
    question_name: string;
    option_id: number;
    option_name: string;
    option_type: string;
    created_at: string;
    complaints: Array<{
        complaint_id: number;
        ticket_number: string;
        heading: string;
        assigned_to: number;
        assignee: string;
        created_at: string;
    }>;
}

interface SurveyMapping {
    id: number;
    survey_id: number;
    site_id: number;
    building_id: number;
    wing_id: number;
    floor_id: number;
    area_id: number;
    room_id: number;
    site_name: string;
    building_name: string;
    wing_name: string;
    floor_name: string;
    area_name: string;
    room_name: string;
    responded_questions_count: number;
    responses: SurveyResponse[];
}

interface RecentSurvey {
    survey_id: number;
    survey_name: string;
    survey_mappings: SurveyMapping[];
}

export const RecentSurveysSidebar: React.FC = () => {
    const navigate = useNavigate();
    const [recentSurveys, setRecentSurveys] = useState<RecentSurvey[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
        try { return localStorage.getItem("sidebarCollapsed") === "true"; } catch { return false; }
    });


    const fetchRecentSurveys = async () => {
        setIsLoading(true);
        try {
            console.log('Fetching recent surveys...');
            const response = await ticketManagementAPI.getRecentSurveys();
            console.log('Recent surveys response:', response);
            
            if (response && response.surveys && Array.isArray(response.surveys)) {
                setRecentSurveys(response.surveys);
            } else {
                console.error('Invalid response format:', response);
                setRecentSurveys([]);
            }
        } catch (error) {
            console.error('Error fetching recent surveys:', error);
            toast.error('Failed to load recent surveys. Please try again.');
            setRecentSurveys([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchRecentSurveys();
    }, []);

    const getResponseCount = (survey: RecentSurvey) => {
        if (!survey.survey_mappings || !Array.isArray(survey.survey_mappings)) {
            return 0;
        }
        return survey.survey_mappings.reduce((total, mapping) => {
            return total + (mapping.responded_questions_count || 0);
        }, 0);
    };

    const getTotalMappings = (survey: RecentSurvey) => {
        if (!survey.survey_mappings || !Array.isArray(survey.survey_mappings)) {
            return 0;
        }
        return survey.survey_mappings.length;
    };

    const getStatusColor = (responseCount: number, totalMappings: number) => {
        if (responseCount === 0) {
            return 'bg-orange-100 text-orange-700 border-orange-200'; // No responses
        } else if (responseCount < totalMappings) {
            return 'bg-blue-100 text-blue-700 border-blue-200'; // Partial responses
        } else {
            return 'bg-green-100 text-green-700 border-green-200'; // All responded
        }
    };

    const getStatusText = (responseCount: number, totalMappings: number) => {
        if (responseCount === 0) {
            return 'No Responses';
        } else if (responseCount < totalMappings) {
            return 'In Progress';
        } else {
            return 'Completed';
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffInDays === 0) return 'Today';
        if (diffInDays === 1) return 'Yesterday';
        if (diffInDays < 7) return `${diffInDays} days ago`;
        return date.toLocaleDateString();
    };

    const getLastResponseDate = (survey: RecentSurvey) => {
        if (!survey.survey_mappings || !Array.isArray(survey.survey_mappings)) {
            return 'No responses yet';
        }
        
        let latestDate = null;
        
        survey.survey_mappings.forEach(mapping => {
            if (mapping.responses && Array.isArray(mapping.responses)) {
                mapping.responses.forEach(response => {
                    if (response.created_at) {
                        const responseDate = new Date(response.created_at);
                        if (!latestDate || responseDate > latestDate) {
                            latestDate = responseDate;
                        }
                    }
                });
            }
        });
        
        return latestDate ? latestDate.toLocaleDateString() : 'No responses yet';
    };

    const handleViewDetails = (surveyId: number) => {
        navigate(`/maintenance/survey/response/details/${surveyId}`);
    };

    const pill = (responseCount: number, totalMappings: number): React.CSSProperties => {
        if (responseCount === 0) return { background: 'rgba(242,163,18,.14)', color: '#9A6400' };
        if (responseCount < totalMappings) return { background: '#E8EFFE', color: '#2447A8' };
        return { background: 'rgba(18,161,80,.1)', color: '#0E7A3C' };
    };

    return (
        <div
            ref={stickyRailRef} className="an-card an-rail"
            style={{
                width: isCollapsed ? 48 : 350,
                minWidth: isCollapsed ? 48 : 350,
                maxWidth: isCollapsed ? 48 : 350,
                padding: isCollapsed ? '12px 8px' : '18px 18px 8px',
                alignSelf: 'flex-start',
                transition: 'width .2s',
            }}
        >
            <div className="flex items-center justify-between" style={{ marginBottom: 4, flexDirection: isCollapsed ? 'column' : 'row', gap: 8 }}>
                {!isCollapsed && <div className="an-title">Recent Responses</div>}
                <button
                    onClick={() => setIsCollapsed((v) => {
                        const next = !v;
                        try { localStorage.setItem("sidebarCollapsed", String(next)); } catch {}
                        return next;
                    })}
                    title={isCollapsed ? "Expand" : "Collapse"}
                    className="an-gbtn"
                >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
            </div>

            {isCollapsed && (
                <div className="flex items-center justify-center" style={{ minHeight: 120 }}>
                    <span
                        className="text-xs font-semibold tracking-widest"
                        style={{ writingMode: "vertical-rl", color: "rgba(26,26,24,.48)", transform: "rotate(180deg)" }}
                    >
                        Recent Responses
                    </span>
                </div>
            )}

            {!isCollapsed && (
                <div>
                    {isLoading ? (
                        <div className="an-empty">Loading recent responses...</div>
                    ) : recentSurveys.length === 0 ? (
                        <div className="an-empty">No recent surveys found</div>
                    ) : (
                        recentSurveys.map((survey, i) => {
                            const responseCount = getResponseCount(survey);
                            const totalMappings = getTotalMappings(survey);
                            const latestResponseDate = getLastResponseDate(survey);

                            return (
                                <div
                                    key={survey.survey_id}
                                    className="cursor-pointer"
                                    style={{
                                        padding: '14px 4px',
                                        borderBottom: i === recentSurveys.length - 1 ? 'none' : '1px solid rgba(26,26,24,.08)',
                                    }}
                                    onClick={() => handleViewDetails(survey.survey_id)}
                                >
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '4px 12px' }}>
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: 11, color: 'rgba(26,26,24,.48)', fontVariantNumeric: 'tabular-nums' }}>
                                                Survey ID: {survey.survey_id}
                                            </div>
                                            <div className="line-clamp-2" style={{ fontSize: 13, fontWeight: 500, margin: '2px 0 6px' }}>
                                                {survey.survey_name}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: 'rgba(26,26,24,.68)' }}>
                                                {responseCount} responses from {totalMappings} locations
                                            </div>
                                            {latestResponseDate && (
                                                <div style={{ fontSize: 11.5, color: 'rgba(26,26,24,.48)', marginTop: 2 }}>
                                                    Last response {formatDate(latestResponseDate)}
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <span style={{ ...pill(responseCount, totalMappings), fontSize: 11.5, fontWeight: 500, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                                                {getStatusText(responseCount, totalMappings)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex justify-end" style={{ marginTop: 6 }}>
                                        <button
                                            className="text-[12px] font-medium hover:underline"
                                            style={{ color: '#2F6FE0' }}
                                            onClick={(e) => { e.stopPropagation(); handleViewDetails(survey.survey_id); }}
                                        >
                                            View Details
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};
