import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { RefreshCw, Plus, Search, RotateCcw, Eye, Edit, Trash2, Filter, Flag } from 'lucide-react';
import { useNavigate,useLocation } from 'react-router-dom';
import { NewVisitorDialog } from '@/components/NewVisitorDialog';
import { UpdateNumberDialog } from '@/components/UpdateNumberDialog';
import { VisitorFilterDialog, VisitorFilters } from '@/components/VisitorFilterDialog';
import { EnhancedTable } from '@/components/enhanced-table/EnhancedTable';
import { ColumnConfig } from '@/hooks/useEnhancedTable';

import { VisitorSelectionPanel } from '@/components/VisitorSelectionPanel';
import { ActionSelectionPanel } from '@/components/ActionSelectionPanel';
import {
  Pagination,
  PaginationEllipsis,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { API_CONFIG, getFullUrl, getAuthenticatedFetchOptions, getAuthHeader, ENDPOINTS } from '@/config/apiConfig';
import { toast } from 'sonner';
import { useDynamicPermissions } from '@/hooks/useDynamicPermissions';
import { useVisitorEvents } from '@/components/PostHogVisitorEvents';
import { useGaFunnelEvents } from "@/components/PostHogGaFunnelEvents";
import { useViWorkflowEvents } from "@/components/PostHogViWorkflowEvents";
import { useFlowEvents } from '@/components/PostHogFlowEvents';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { CommonImportModal } from '@/components/CommonImportModal';

// Get current site ID dynamically from localStorage
const getCurrentSiteId = (): number => {
  const siteId = localStorage.getItem('selectedSiteId') ||
    localStorage.getItem('currentSiteId') ||
    localStorage.getItem('site_id') ||
    localStorage.getItem('siteId');

  if (!siteId) {
    const urlParams = new URLSearchParams(window.location.search);
    const urlSiteId = urlParams.get('site_id');
    if (urlSiteId) return parseInt(urlSiteId);

    console.warn('Site ID not found in localStorage or URL, using default: 2189');
    return 2189;
  }

  return parseInt(siteId);
};

// The list API sends `is_flagged` as a boolean, but depending on the serializer
// it can also arrive as 1/0 or "true"/"false" — normalise it to a real boolean
// so the flag icon on/off state and the flag/unflag action always agree.
const isVisitorFlagged = (visitor: any): boolean => {
  const value = visitor?.is_flagged;
  return value === true || value === 1 || value === '1' || value === 'true';
};



// API Service using apiConfig
const getUnexpectedVisitors = async (siteId: number, page: number = 1, perPage: number = 20, filters?: VisitorFilters, searchTerm?: string) => {
  try {
    const url = getFullUrl(API_CONFIG.ENDPOINTS.UNEXPECTED_VISITORS);
    const options = getAuthenticatedFetchOptions();

    const urlWithParams = new URL(url);
    urlWithParams.searchParams.append('site_id', siteId.toString());
    urlWithParams.searchParams.append('page', page.toString());
    urlWithParams.searchParams.append('per_page', perPage.toString());

    if (filters?.hostId) urlWithParams.searchParams.append('host_id', filters.hostId);
    if (filters?.visitorName) urlWithParams.searchParams.append('q[guest_name_cont]', filters.visitorName);
    if (filters?.purpose) urlWithParams.searchParams.append('q[visit_purpose_cont]', filters.purpose);
    if (filters?.visitorType) urlWithParams.searchParams.append('visitor_type', filters.visitorType);
    if (filters?.status) urlWithParams.searchParams.append('status', filters.status);
    if (filters?.startDate) urlWithParams.searchParams.append('q[created_at_gteq]', filters.startDate);
    if (filters?.endDate) urlWithParams.searchParams.append('q[created_at_lteq]', filters.endDate);

    if (searchTerm?.trim()) {
      urlWithParams.searchParams.append('q[guest_name_or_guest_number_or_guest_from_or_guest_type_or_person_to_meet_firstname_or_person_to_meet_lastname_or_visit_purpose_or_guest_type_cont]', searchTerm.trim());
    }

    const response = await fetch(urlWithParams.toString(), options);
    if (!response.ok) throw new Error(`Failed to fetch unexpected visitors: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('❌ Error fetching unexpected visitors:', error);
    throw error;
  }
};

const getVisitorHistory = async (siteId: number, page: number = 1, perPage: number = 20, filters?: VisitorFilters, searchTerm?: string) => {
  try {
    const url = getFullUrl(API_CONFIG.ENDPOINTS.VISITOR_HISTORY);
    const options = getAuthenticatedFetchOptions();

    const urlWithParams = new URL(url);
    urlWithParams.searchParams.append('site_id', siteId.toString());
    urlWithParams.searchParams.append('page', page.toString());
    urlWithParams.searchParams.append('per_page', perPage.toString());

    if (filters?.hostId) urlWithParams.searchParams.append('host_id', filters.hostId);
    if (filters?.visitorName) urlWithParams.searchParams.append('q[guest_name_cont]', filters.visitorName);
    if (filters?.purpose) urlWithParams.searchParams.append('q[visit_purpose_cont]', filters.purpose);
    if (filters?.visitorType) urlWithParams.searchParams.append('visitor_type', filters.visitorType);
    if (filters?.status) urlWithParams.searchParams.append('status', filters.status);
    if (filters?.startDate) urlWithParams.searchParams.append('q[created_at_gteq]', filters.startDate);
    if (filters?.endDate) urlWithParams.searchParams.append('q[created_at_lteq]', filters.endDate);

    if (searchTerm?.trim()) {
      urlWithParams.searchParams.append('q[guest_name_or_guest_number_or_guest_from_or_guest_type_or_person_to_meet_firstname_or_person_to_meet_lastname_or_visit_purpose_or_guest_type_cont]', searchTerm.trim());
    }

    const response = await fetch(urlWithParams.toString(), options);
    if (!response.ok) throw new Error(`Failed to fetch visitor history: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('❌ Error fetching visitor history:', error);
    throw error;
  }
};

const getExpectedVisitors = async (siteId: number, page: number = 1, perPage: number = 20, filters?: VisitorFilters, searchTerm?: string) => {
  try {
    const url = getFullUrl(API_CONFIG.ENDPOINTS.EXPECTED_VISITORS);
    const options = getAuthenticatedFetchOptions();

    const urlWithParams = new URL(url);
    urlWithParams.searchParams.append('site_id', siteId.toString());
    urlWithParams.searchParams.append('page', page.toString());
    urlWithParams.searchParams.append('per_page', perPage.toString());

    if (filters?.hostId) urlWithParams.searchParams.append('host_id', filters.hostId);
    if (filters?.visitorName) urlWithParams.searchParams.append('q[guest_name_cont]', filters.visitorName);
    if (filters?.purpose) urlWithParams.searchParams.append('q[visit_purpose_cont]', filters.purpose);
    if (filters?.visitorType) urlWithParams.searchParams.append('visitor_type', filters.visitorType);
    if (filters?.status) urlWithParams.searchParams.append('status', filters.status);
    if (filters?.startDate) urlWithParams.searchParams.append('q[created_at_gteq]', filters.startDate);
    if (filters?.endDate) urlWithParams.searchParams.append('q[created_at_lteq]', filters.endDate);

    if (searchTerm?.trim()) {
      urlWithParams.searchParams.append('q[guest_name_or_guest_number_or_guest_from_or_guest_type_or_person_to_meet_firstname_or_person_to_meet_lastname_or_visit_purpose_or_guest_type_cont]', searchTerm.trim());
    }

    const response = await fetch(urlWithParams.toString(), options);
    if (!response.ok) throw new Error(`Failed to fetch expected visitors: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('❌ Error fetching expected visitors:', error);
    throw error;
  }
};
import { VisitorAnalyticsContent } from '@/components/VisitorAnalyticsContent';

const getVisitorsOut = async (siteId: number, page: number = 1, perPage: number = 20, searchTerm?: string) => {
  try {
    const url = getFullUrl('/pms/admin/visitors/visitors_out.json');
    const options = getAuthenticatedFetchOptions();

    // Add query parameters
    const urlWithParams = new URL(url);
    urlWithParams.searchParams.append('site_id', siteId.toString());
    urlWithParams.searchParams.append('page', page.toString());
    urlWithParams.searchParams.append('per_page', perPage.toString());

    // Add dynamic search filter if provided
    if (searchTerm && searchTerm.trim() !== '') {
      urlWithParams.searchParams.append('q[guest_name_or_guest_number_or_guest_from_or_guest_type_or_person_to_meet_firstname_or_person_to_meet_lastname_or_visit_purpose_or_guest_type_cont]', searchTerm.trim());
      console.log('✅ Added search filter to visitors out:', searchTerm);
    }

    console.log('🚀 Fetching visitors out from:', urlWithParams.toString());

    const response = await fetch(urlWithParams.toString(), options);

    if (!response.ok) {
      throw new Error(`Failed to fetch visitors out: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Visitors out response received:', data);
    return data;
  } catch (error) {
    console.error('❌ Error fetching visitors out:', error);
    throw error;
  }
};

export const VisitorsDashboard = () => {
  const { shouldShow } = useDynamicPermissions();
  const visitorEvents = useVisitorEvents();
  const gaEvents = useGaFunnelEvents();
  // Vi catalogue name for the same entry point. No-op off the Vi deployment.
  const viEvents = useViWorkflowEvents();
  const flowEvents = useFlowEvents();

  // GA parity: the visitor register was opened. Mount-only, so paging and tab
  // switches inside the page do not each count as a fresh page view.
  useEffect(() => {
    gaEvents.onVisitorsPageClicked("admin");
    viEvents.onVisitorAddClicked();
    flowEvents.onFlowStarted('visitorCreate');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [selectedPerson, setSelectedPerson] = useState('');
  const [isNewVisitorDialogOpen, setIsNewVisitorDialogOpen] = useState(false);
  const [isUpdateNumberDialogOpen, setIsUpdateNumberDialogOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [visitorFilters, setVisitorFilters] = useState<VisitorFilters>({});
  const [currentVisitorNumber, setCurrentVisitorNumber] = useState('');
  const [activeVisitorType, setActiveVisitorType] = useState('unexpected');
  const [mainTab, setMainTab] = useState('visitor');
  const [visitorSubTab, setVisitorSubTab] = useState('history');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVisitors, setSelectedVisitors] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [isActionPanelOpen, setIsActionPanelOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedImportFile, setSelectedImportFile] = useState<File | null>(null);
  const [isImportUploading, setIsImportUploading] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFromDate, setExportFromDate] = useState('');
  const [exportToDate, setExportToDate] = useState('');

  // exportFromDate/exportToDate are YYYY-MM-DD strings from native date inputs
  const toDDMMYYYY = (value: string): string => {
    const [yyyy, mm, dd] = value.split('-');
    return `${dd}/${mm}/${yyyy}`;
  };

  const parseDDMMYYYY = (value: string): Date | null => {
    const parts = value.split('-');
    if (parts.length !== 3) return null;
    const [yyyy, mm, dd] = parts.map(Number);
    const date = new Date(yyyy, mm - 1, dd);
    return isNaN(date.getTime()) ? null : date;
  };

  const getExportDateRangeError = (from: string, to: string): string => {
    if (!from || !to) return '';
    const fromDate = parseDDMMYYYY(from);
    const toDate = parseDDMMYYYY(to);
    if (!fromDate || !toDate) return 'Invalid date format';
    if (fromDate > toDate) return '"From" date cannot be later than "To" date';
    return '';
  };

  const exportDateRangeError = getExportDateRangeError(exportFromDate, exportToDate);
  const navigate = useNavigate();
  const location = useLocation();

  // API State
  const [unexpectedVisitors, setUnexpectedVisitors] = useState<any[]>([]);
  const [expectedVisitors, setExpectedVisitors] = useState<any[]>([]);
  const [visitorsOutData, setVisitorsOutData] = useState<any[]>([]);
  const [visitorHistoryData, setVisitorHistoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expectedLoading, setExpectedLoading] = useState(false);
  const [visitorsOutLoading, setVisitorsOutLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [disabledOTPButtons, setDisabledOTPButtons] = useState<Record<number, boolean>>({});
  // Visitor ids with an in-flight flag/unflag request (blocks double clicks)
  const [flagTogglingIds, setFlagTogglingIds] = useState<Set<number>>(new Set());
  const [currentFilters, setCurrentFilters] = useState<VisitorFilters>({});
  const [unexpectedFilters, setUnexpectedFilters] = useState<VisitorFilters>({});
  const [expectedFilters, setExpectedFilters] = useState<VisitorFilters>({});
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalEntries: 0,
    perPage: 20
  });
  const [expectedPagination, setExpectedPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalEntries: 0,
    perPage: 20
  });
  const [visitorsOutPagination, setVisitorsOutPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalEntries: 0,
    perPage: 20
  });
 const [historyPagination, setHistoryPagination] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      currentPage: Number(params.get('page')) || 1,
      totalPages: 1,
      totalEntries: 0,
      perPage: 20
    };
  });

  // Mock visitor data for expected visitors
  const expectedVisitorData = [
    {
      id: "1",
      visitorName: "Expected Visitor",
      details: "Meeting Host",
      purpose: "Business Meeting",
      status: "Confirmed",
      avatar: "/placeholder.svg"
    }
  ];

  // Mock visitor out data
  const visitorOutData = [
    {
      id: 1,
      name: 'Test visitor',
      visitorName: 'Test visitor',
      host: 'Sohail Ansari',
      purpose: 'Meeting',
      checkedInAt: '21/02/25, 10:56 AM',
      status: 'Approved',
      avatar: '/placeholder.svg'
    },
    {
      id: 2,
      name: 'SY',
      visitorName: 'SY',
      host: 'Saumir Yadav',
      purpose: 'Personal',
      checkedInAt: '18/02/25, 2:29 PM',
      status: 'Approved',
      avatar: '/placeholder.svg'
    }
  ];

  // Fetch unexpected visitors
  const fetchUnexpectedVisitors = useCallback(async (page: number = 1, searchTerm?: string) => {
    setLoading(true);
    try {
      const siteId = getCurrentSiteId();
      const data = await getUnexpectedVisitors(siteId, page, 20, unexpectedFilters, searchTerm);
      setUnexpectedVisitors(data.unexpected_visitors);
      setPagination({
        currentPage: data.pagination.current_page,
        totalPages: data.pagination.total_pages,
        totalEntries: data.pagination.total_entries,
        perPage: data.pagination.per_page
      });
    } catch (error) {
      console.error('Error fetching unexpected visitors:', error);
    } finally {
      setLoading(false);
    }
  }, [unexpectedFilters]);

  // Fetch unexpected visitors with explicit filters
  const fetchUnexpectedVisitorsWithFilters = async (page: number = 1, filters?: VisitorFilters, searchTerm?: string) => {
    setLoading(true);
    try {
      const siteId = getCurrentSiteId();
      const data = await getUnexpectedVisitors(siteId, page, 20, filters, searchTerm);
      setUnexpectedVisitors(data.unexpected_visitors);
      setPagination({
        currentPage: data.pagination.current_page,
        totalPages: data.pagination.total_pages,
        totalEntries: data.pagination.total_entries,
        perPage: data.pagination.per_page
      });
    } catch (error) {
      console.error('Error fetching unexpected visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch expected visitors
  const fetchExpectedVisitors = useCallback(async (page: number = 1, searchTerm?: string) => {
    setExpectedLoading(true);
    try {
      const siteId = getCurrentSiteId();
      const data = await getExpectedVisitors(siteId, page, 20, expectedFilters, searchTerm);
      setExpectedVisitors(data.expected_visitors);
      setExpectedPagination({
        currentPage: data.pagination.current_page,
        totalPages: data.pagination.total_pages,
        totalEntries: data.pagination.total_entries,
        perPage: data.pagination.per_page
      });
    } catch (error) {
      console.error('Error fetching expected visitors:', error);
    } finally {
      setExpectedLoading(false);
    }
  }, [expectedFilters]);

  // Fetch expected visitors with explicit filters
  const fetchExpectedVisitorsWithFilters = async (page: number = 1, filters?: VisitorFilters, searchTerm?: string) => {
    setExpectedLoading(true);
    try {
      const siteId = getCurrentSiteId();
      const data = await getExpectedVisitors(siteId, page, 20, filters, searchTerm);
      setExpectedVisitors(data.expected_visitors);
      setExpectedPagination({
        currentPage: data.pagination.current_page,
        totalPages: data.pagination.total_pages,
        totalEntries: data.pagination.total_entries,
        perPage: data.pagination.per_page
      });
    } catch (error) {
      console.error('Error fetching expected visitors:', error);
    } finally {
      setExpectedLoading(false);
    }
  };

  // Fetch visitor history
  const fetchVisitorHistory = useCallback(async (page: number = 1, filters?: VisitorFilters, searchTerm?: string) => {
    setHistoryLoading(true);
    try {
      const siteId = getCurrentSiteId();
      const data = await getVisitorHistory(siteId, page, 20, filters, searchTerm);
      setVisitorHistoryData(data.visitors || []);
      setHistoryPagination(prev => ({
        ...prev,
        totalPages: data.pagination?.total_pages || 1,
        totalEntries: data.pagination?.total_entries || data.visitors?.length || 0,
        perPage: data.pagination?.per_page || 20
      }));
      // F3 · Visitor List Viewed
      visitorEvents.onVisitorListViewed(page);
      // F3 · Visitor Search Performed — a search term produced this result set
      if (searchTerm?.trim()) {
        visitorEvents.onVisitorSearchPerformed('name', (data.visitors?.length || 0) === 0);
      }
    } catch (error) {
      console.error('Error fetching visitor history:', error);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Fetch visitors out
  const fetchVisitorsOut = useCallback(async (page: number = 1, searchTerm?: string) => {
    setVisitorsOutLoading(true);
    try {
      const siteId = getCurrentSiteId();
      console.log('🔍 Using site ID for visitors out:', siteId);
      console.log('🔍 SearchTerm being passed to visitors out:', searchTerm);
      const data = await getVisitorsOut(siteId, page, 20, searchTerm);
      // Flatten checked_in_at to checked_in_at.formatted for table display
      const mapped = (data.visitors || []).map((v: any) => ({
        ...v,
        checked_in_at: v.checked_in_at?.formatted || '',
      }));
      setVisitorsOutData(mapped);
      setVisitorsOutPagination({
        currentPage: data.pagination?.current_page || 1,
        totalPages: data.pagination?.total_pages || 1,
        totalEntries: data.pagination?.total_entries || data.visitors?.length || 0,
        perPage: data.pagination?.per_page || 20
      });
    } catch (error) {
      console.error('Error fetching visitors out:', error);
    } finally {
      setVisitorsOutLoading(false);
    }
  }, []);

  useEffect(() => {
    // Load visitor history when visitor tab is selected
    if (mainTab === 'visitor') {
      fetchVisitorHistory();
    }

    // Keep the original conditions for other tabs if they exist (for future use)
    if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
      fetchUnexpectedVisitors();
    } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
      fetchExpectedVisitors();
    } else if (visitorSubTab === 'visitor-out') {
      fetchVisitorsOut();
    } else if (visitorSubTab === 'history') {
      fetchVisitorHistory();
    }
  }, [visitorSubTab, activeVisitorType, mainTab, fetchExpectedVisitors, fetchUnexpectedVisitors, fetchVisitorHistory, fetchVisitorsOut]);

  // Filter handlers
  const handleFilterOpen = () => {
    setIsFilterOpen(true);
  };

  const handleFilterApply = (filters: VisitorFilters) => {
    setVisitorFilters(filters);
    setIsFilterOpen(false);

    if (mainTab === 'visitor') {
      fetchVisitorHistory(1, filters, searchTerm || undefined);
    } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
      setUnexpectedFilters(filters);
      fetchUnexpectedVisitorsWithFilters(1, filters);
    } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
      setExpectedFilters(filters);
      fetchExpectedVisitorsWithFilters(1, filters);
    } else if (visitorSubTab === 'visitor-out') {
      fetchVisitorsOut();
    } else if (visitorSubTab === 'history') {
      fetchVisitorHistory(1, filters, searchTerm || undefined);
    }
  };

  const handleFilterReset = () => {
    setVisitorFilters({});
    setIsFilterOpen(false);

    if (mainTab === 'visitor') {
      fetchVisitorHistory(1, {}, searchTerm || undefined);
    } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
      setUnexpectedFilters({});
      fetchUnexpectedVisitorsWithFilters(1, {});
    } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
      setExpectedFilters({});
      fetchExpectedVisitorsWithFilters(1, {});
    } else if (visitorSubTab === 'visitor-out') {
      fetchVisitorsOut();
    } else if (visitorSubTab === 'history') {
      fetchVisitorHistory(1, {}, searchTerm || undefined);
    }
  };

  // Column configuration for unexpected visitors table
  const unexpectedVisitorColumns: ColumnConfig[] = [
    // { key: 'actions', label: 'Actions', sortable: false, hideable: false, draggable: false },
    // { key: 'id', label: 'ID', sortable: true, hideable: true, draggable: true },
    // { key: 'sNo', label: 'S No.', sortable: false, hideable: false, draggable: false },
    { key: 'visitor_image', label: 'Visitor Image', sortable: false, hideable: true, draggable: true },
    { key: 'guest_name', label: 'Visitor Name', sortable: true, hideable: true, draggable: true },
    { key: 'guest_number', label: 'Mobile Number', sortable: true, hideable: true, draggable: true },
    { key: 'primary_host', label: 'Host', sortable: true, hideable: true, draggable: true },
    { key: 'visit_purpose', label: 'Purpose', sortable: true, hideable: true, draggable: true },
    { key: 'guest_from', label: 'Location', sortable: true, hideable: true, draggable: true },
    { key: 'status', label: 'Status', sortable: true, hideable: true, draggable: true },
    { key: 'created_at_formatted', label: 'Check-in Time', sortable: true, hideable: true, draggable: true },
    { key: 'tableActions', label: 'Actions', sortable: false, hideable: false, draggable: false }
  ];


  const expectedVisitorColumns: ColumnConfig[] = [
    { key: 'visitor_image', label: 'Visitor Image', sortable: false, hideable: true, draggable: true },
    { key: 'guest_name', label: 'Visitor Name', sortable: true, hideable: true, draggable: true },
    { key: 'guest_number', label: 'Mobile Number', sortable: true, hideable: true, draggable: true },
    { key: 'primary_host', label: 'Host', sortable: true, hideable: true, draggable: true },
    { key: 'visit_purpose', label: 'Purpose', sortable: true, hideable: true, draggable: true },
    { key: 'guest_from', label: 'Location', sortable: true, hideable: true, draggable: true },
    { key: 'status', label: 'Status', sortable: true, hideable: true, draggable: true },
    { key: 'created_at_formatted', label: 'Check-in Time', sortable: true, hideable: true, draggable: true },
    { key: 'expected_at_formatted', label: 'Expected At', sortable: true, hideable: true, draggable: true },
    { key: 'tableActions', label: 'Actions', sortable: false, hideable: false, draggable: false }
  ];


  const visitorOutColumns: ColumnConfig[] = [
    { key: 'visitor_image', label: 'Visitor Image', sortable: false, hideable: true, draggable: true },
    { key: 'guest_name', label: 'Visitor Name', sortable: true, hideable: true, draggable: true },
    { key: 'guest_number', label: 'Mobile Number', sortable: true, hideable: true, draggable: true },
    { key: 'primary_host', label: 'Host', sortable: true, hideable: true, draggable: true },
    { key: 'visit_purpose', label: 'Purpose', sortable: true, hideable: true, draggable: true },
    { key: 'guest_from', label: 'Location', sortable: true, hideable: true, draggable: true },
    { key: 'checked_in_at', label: 'Checked In At', sortable: true, hideable: true, draggable: true },
    { key: 'status', label: 'Status', sortable: true, hideable: true, draggable: true },
    { key: 'checkOut', label: 'Check Out', sortable: false, hideable: false, draggable: false }
  ];

  // Column configuration for visitor history table
  const visitorHistoryColumns: ColumnConfig[] = [
    { key: 'action', label: 'Action', sortable: false, hideable: false, draggable: false },
    // { key: 'id', label: 'ID', sortable: true, hideable: true, draggable: true },
    { key: 'visitor_image', label: 'Visitor Image', sortable: false, hideable: true, draggable: true },
    { key: 'guest_name', label: 'Visitor Name', sortable: true, hideable: true, draggable: true },
    { key: 'guest_number', label: 'Mobile Number', sortable: true, hideable: true, draggable: true },
    { key: 'primary_host', label: 'Host', sortable: true, hideable: true, draggable: true },
    { key: 'visit_purpose', label: 'Purpose', sortable: true, hideable: true, draggable: true },
    { key: 'guest_from', label: 'Location', sortable: true, hideable: true, draggable: true },
    { key: 'visitor_type', label: 'Visitor Type', sortable: true, hideable: true, draggable: true },
    { key: 'status', label: 'Status', sortable: true, hideable: true, draggable: true },
    { key: 'check_in_time', label: 'Check-in Time', sortable: true, hideable: true, draggable: true },
    { key: 'check_out_time', label: 'Check-Out Time', sortable: true, hideable: true, draggable: true },
    { key: 'created_by', label: 'Created By', sortable: true, hideable: true, draggable: true },
    { key: 'created_at', label: 'Created On', sortable: true, hideable: true, draggable: true },

    // { key: 'pass_number', label: 'Pass Number', sortable: true, hideable: true, draggable: true }
  ];

  // Filter visitors based on search term
  const filteredVisitors = (visitorHistoryData || []).filter(visitor =>
    visitor.guest_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    visitor.pass_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    visitor.primary_host?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Render functions for enhanced tables
  const renderUnexpectedVisitorCell = (visitor: any, columnKey: string) => {
    switch (columnKey) {
      case 'sNo':
        return visitor.sNo;
      case 'actions':
        return (
          <div className="flex gap-2">
            {shouldShow("Visitor", "update") && (
              <button
                className="w-4 h-4 text-black hover:text-gray-700"
                onClick={() => handleEditClick(visitor.guest_number)}
              >
                <svg className="w-full h-full" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"></path>
                </svg>
              </button>
            )}
          </div>
        );
      case 'id':
        return visitor.id;
      case 'visitor_image':
        return (
          <div className="flex justify-center">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EDEAE3] flex items-center justify-center">
              {visitor.visitor_image && visitor.visitor_image !== 'person.png' ? (
                <img
                  src={visitor.visitor_image.startsWith('http') ? visitor.visitor_image : '/placeholder.svg'}
                  alt={visitor.guest_name || 'Visitor'}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = '/placeholder.svg';
                  }}
                />
              ) : (
                <div className="w-full h-full bg-[#EDEAE3] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#DA7756]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        );
      case 'guest_name':
        return visitor.guest_name || '--';
      case 'guest_from':
        return visitor.guest_from || '--';
      case 'primary_host': {
        let host = '--';
        console.log(visitor)
        if (visitor.visitor_host_name && visitor.visitor_host_name.trim() !== "" && visitor.visitor_host_name !== 'null') {
          host = visitor.visitor_host_name;
        } else if (visitor.primary_host && visitor.primary_host.trim() !== "" && visitor.primary_host !== 'null') {
          host = visitor.primary_host;
        }

        return host;
      }
      case 'visit_purpose':
        return visitor.visit_purpose || '--';
      case 'created_at_formatted':
        return visitor.created_at_formatted || '--';
      case 'status':
        return (
          <Badge className={`${visitor.status === 'Approved' ? 'bg-green-100 text-green-800' :
            visitor.status === 'Pending' ? 'bg-orange-100 text-orange-800' :
              'bg-red-100 text-red-800'
            }`}>
            {visitor.status}
          </Badge>
        );
      case 'tableActions':
        return (
          <div className="flex gap-2">
            <Button
              className={`px-3 py-1 text-xs rounded ${disabledOTPButtons[visitor.id]
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-orange-500 hover:bg-orange-600'
                } text-white`}
              onClick={() => handleResendOTP(visitor.id)}
              disabled={disabledOTPButtons[visitor.id]}
            >
              {disabledOTPButtons[visitor.id] ? 'Disabled for 1 min' : 'Resend OTP'}
            </Button>
            <Button
              className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 text-xs rounded"
              onClick={() => handleSkipApproval(visitor.id)}
            >
              Skip Host Approval
            </Button>
          </div>
        );
      default:
        const value = visitor[columnKey as keyof typeof visitor];
        return value ? String(value) : '--';
    }
  };

  const renderExpectedVisitorCell = (visitor: any, columnKey: string) => {
    switch (columnKey) {
      case 'id':
        return visitor.id;
      case 'visitor_image':
        return (
          <div className="flex justify-center">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EDEAE3] flex items-center justify-center">
              {visitor.visitor_image ? (
                <img
                  src={visitor.visitor_image}
                  alt="Visitor"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[#DA7756] text-xs">No Photo</span>
              )}
            </div>
          </div>
        );
      case 'guest_name':
        return <span className="font-medium">{visitor.guest_name || '--'}</span>;
      case 'guest_from':
        return visitor.guest_from || '--';
      case 'primary_host': {
        let host = '--';
        console.log(visitor)
        if (visitor.visitor_host_name && visitor.visitor_host_name.trim() !== "" && visitor.visitor_host_name !== 'null') {
          host = visitor.visitor_host_name;
        } else if (visitor.primary_host && visitor.primary_host.trim() !== "" && visitor.primary_host !== 'null') {
          host = visitor.primary_host;
        }

        return host;
      }
      case 'visit_purpose':
        return visitor.visit_purpose || '--';
      case 'status':
        return (
          <span
            className={`px-2 py-1 text-xs rounded-full font-medium ${visitor.status === 'Expected'
              ? 'bg-yellow-100 text-yellow-800'
              : visitor.status === 'Checked In'
                ? 'bg-green-100 text-green-800'
                : visitor.status === 'Checked Out'
                  ? 'bg-gray-100 text-gray-800'
                  : 'bg-blue-100 text-blue-800'
              }`}
          >
            {visitor.status || 'Unknown'}
          </span>
        );
      case 'expected_at_formatted':
        return visitor.expected_at_formatted || '--';
      case 'tableActions':
        return (
          <div className="flex space-x-2">
            {shouldShow("Visitor", "show") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleViewVisitor(visitor.id)}
              >
                View
              </Button>
            )}
            {visitor.check_in_available && (
              <Button
                size="sm"
                className="bg-green-500 hover:bg-green-600 text-white"
                onClick={() => handleCheckIn(visitor.id)}
              >
                Check In
              </Button>
            )}
          </div>
        );
      default:
        const value = visitor[columnKey as keyof typeof visitor];
        return value ? String(value) : '--';
    }
  };

  const renderVisitorOutCell = (visitor: any, columnKey: string) => {
    switch (columnKey) {
      case 'visitor_image':
        return (
          <div className="flex justify-center">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EDEAE3] flex items-center justify-center">
              {visitor.visitor_image && visitor.visitor_image !== 'person.png' ? (
                <img
                  src={visitor.visitor_image.startsWith('http') ? visitor.visitor_image : '/placeholder.svg'}
                  alt={visitor.guest_name || 'Visitor'}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = '/placeholder.svg';
                  }}
                />
              ) : (
                <div className="w-full h-full bg-[#EDEAE3] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#DA7756]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        );
      case 'guest_name':
        return visitor.guest_name || '--';
      case 'primary_host':
        return visitor.primary_host || '--';
      case 'visit_purpose':
        return visitor.visit_purpose || '--';
      case 'guest_from':
        return visitor.guest_from || '--';
      case 'checked_in_at':
        return visitor.checked_in_at || '--';
      case 'status':
        return (
          <Badge className={`${visitor.status === 'Approved' ? 'bg-green-100 text-green-800' :
            visitor.status === 'Pending' ? 'bg-orange-100 text-orange-800' :
              'bg-red-100 text-red-800'
            }`}>
            {visitor.status}
          </Badge>
        );
      case 'checkOut':
        return (
          <Button
            onClick={() => handleCheckOut(visitor.id)}
            className="bg-[#F97316] hover:bg-[#F97316]/90 text-white px-3 py-1 text-sm rounded"
          >
            Check Out
          </Button>
        );
      default:
        const value = visitor[columnKey as keyof typeof visitor];
        return value ? String(value) : '--';
    }
  };

  const renderVisitorHistoryCell = (visitor: any, columnKey: string) => {
    switch (columnKey) {
      case 'id':
        return visitor.id;
      case 'visitor_image':
        return (
          <div className="flex justify-center">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EDEAE3] flex items-center justify-center">
              {visitor.visitor_image && visitor.visitor_image !== 'person.png' ? (
                <img
                  src={visitor.visitor_image.startsWith('http') ? visitor.visitor_image : '/placeholder.svg'}
                  alt={visitor.guest_name || 'Visitor'}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = '/placeholder.svg';
                  }}
                />
              ) : (
                <div className="w-full h-full bg-[#EDEAE3] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#DA7756]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        );
      case 'guest_name':
        return visitor.guest_name || '--';
      case 'primary_host': {
        let host = '--';
        if (visitor.visitor_host_name && visitor.visitor_host_name.trim() !== "" && visitor.visitor_host_name !== 'null') {
          host = visitor.visitor_host_name;
        } else if (visitor.primary_host && visitor.primary_host.trim() !== "" && visitor.primary_host !== 'null') {
          host = visitor.primary_host;
        }

        return host;
      }
      case 'guest_from':
        return visitor.guest_from || '--';
      case 'visit_purpose':
        return visitor.visit_purpose || '--';
      case 'visitor_type':
        return (
          <Badge className={`${visitor.visitor_type === 'unexpected' ? 'bg-red-100 text-red-800' :
            visitor.visitor_type === 'expected' ? 'bg-green-100 text-green-800' :
              'bg-gray-100 text-gray-800'
            }`}>
            {visitor.visitor_type ? visitor.visitor_type.charAt(0).toUpperCase() + visitor.visitor_type.slice(1) : '--'}
          </Badge>
        );
      case 'check_in_time':
        return visitor.check_in_time || '--';
      case 'check_out_time':
        return visitor.check_out_time || '--';
      case 'created_by':
        return visitor.created_by || '--';
      case 'created_at':
        return visitor.created_at || '--';
      case 'pass_number':
        return visitor.pass_number || '--';
      case 'status':
        return (
          <Badge className={`${visitor.status === 'Approved' ? 'bg-green-100 text-green-800' :
            visitor.status === 'Pending' ? 'bg-orange-100 text-orange-800' :
              'bg-red-100 text-red-800'
            }`}>
            {visitor.status}
          </Badge>
        );
      case 'action': {
        const isFlagToggling = flagTogglingIds.has(visitor.id);
        // on/off state comes straight from the list API's is_flagged parameter
        const isFlagged = isVisitorFlagged(visitor);
        return (
          <div className="flex items-center justify-center gap-1">
            {shouldShow("visitor", "show") && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-[#C72030] hover:bg-[#C72030]/10 hover:text-[#C72030]"
                title="View visitor details"
                onClick={(e) => {
                  e.stopPropagation();
                  handleVisitorDetails(visitor.id);
                }}
              >
                <Eye className="w-4 h-4" />
              </Button>
            )}
            <div
              title={
                isFlagToggling
                  ? 'Updating flag...'
                  : `${isFlagged ? 'Unflag' : 'Flag'} visitor`
              }
              className={`p-1 rounded transition-colors ${isFlagToggling ? 'opacity-50 cursor-wait' : 'hover:bg-gray-100'}`}
            >
              <Flag
                className={`w-4 h-4 transition-all duration-200 ${isFlagToggling
                  ? 'animate-pulse cursor-wait'
                  : 'cursor-pointer hover:scale-110'
                  } ${isFlagged
                    ? 'text-red-500 fill-red-500'
                    : 'text-gray-600'
                  }`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isFlagToggling) return;
                  handleSingleVisitorFlag(visitor.id, isFlagged);
                }}
              />
            </div>
          </div>
        );
      }
      default: {
        const value = visitor[columnKey as keyof typeof visitor];
        return value ? String(value) : '--';
      }
    }
  };

  const renderExpectedVisitorRow = (visitor: any) => {
    const row: { [key: string]: any } = {};
    expectedVisitorColumns.forEach((column) => {
      row[column.key] = renderExpectedVisitorCell(visitor, column.key);
    });
    return row;
  };

  const renderVisitorOutRow = (visitor: any) => ({
    sNo: visitor.sNo,
    visitorName: visitor.visitorName,
    host: visitor.host,
    purpose: visitor.purpose,
    location: visitor.location || '--',
    checkedInAt: visitor.checkedInAt,
    status: (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
        {visitor.status}
      </Badge>
    ),
    checkOut: (
      <Button
        onClick={() => handleCheckOut(visitor.id)}
        className="bg-[#F97316] hover:bg-[#F97316]/90 text-white px-3 py-1 text-sm rounded"
      >
        Check Out
      </Button>
    )
  });

  // Add index to data for S No.
  const unexpectedVisitorDataWithIndex = unexpectedVisitors; // Use API data directly since we have ID

  const expectedVisitorDataWithIndex = expectedVisitorData.map((visitor, index) => ({
    ...visitor,
    sNo: index + 1
  }));

  const visitorOutDataWithIndex = visitorOutData.map((visitor, index) => ({
    ...visitor,
    sNo: index + 1
  }));

  const visitorHistoryDataWithIndex = visitorHistoryData.map((visitor, index) => ({
    ...visitor,
    sNo: index + 1
  }));

  // Event handlers
  const handleRefresh = () => {
    if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
      fetchUnexpectedVisitors(pagination.currentPage);
    } else if (visitorSubTab === 'visitor-out') {
      fetchVisitorsOut(visitorsOutPagination.currentPage);
    } else if (visitorSubTab === 'history') {
      fetchVisitorHistory(historyPagination.currentPage);
    }
    console.log('Refreshing data...');
  };

  const handleEditClick = (currentNumber: string) => {
    setCurrentVisitorNumber(currentNumber);
    setIsUpdateNumberDialogOpen(true);
  };

  const handleNumberUpdate = (newNumber: string) => {
    console.log('Updating number from', currentVisitorNumber, 'to', newNumber);
    // Handle number update logic here
  };

  // Debounced search effect - this triggers API calls when search term changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (mainTab === 'visitor') {
        if (visitorSubTab === 'history') {
          fetchVisitorHistory(1, visitorFilters, searchTerm || undefined);
        } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
          fetchUnexpectedVisitors(1, searchTerm);
        } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
          fetchExpectedVisitors(1, searchTerm);
        } else if (visitorSubTab === 'visitor-out') {
          fetchVisitorsOut(1, searchTerm);
        }
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, mainTab, visitorSubTab, activeVisitorType, visitorFilters, fetchExpectedVisitors, fetchUnexpectedVisitors, fetchVisitorHistory, fetchVisitorsOut]);

  const handleSearch = () => {
    if (mainTab === 'visitor') {
      if (visitorSubTab === 'history') {
        fetchVisitorHistory(1, visitorFilters, searchTerm || undefined);
      } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
        fetchUnexpectedVisitors(1, searchTerm);
      } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
        fetchExpectedVisitors(1, searchTerm);
      } else if (visitorSubTab === 'visitor-out') {
        fetchVisitorsOut(1, searchTerm);
      }
    }
  };

  const handleReset = () => {
    setSearchTerm('');
    if (mainTab === 'visitor') {
      if (visitorSubTab === 'history') {
        fetchVisitorHistory(1, visitorFilters, undefined);
      } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
        fetchUnexpectedVisitors(1, '');
      } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
        fetchExpectedVisitors(1, '');
      } else if (visitorSubTab === 'visitor-out') {
        fetchVisitorsOut(1, '');
      }
    }
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedVisitors(visitorOutData.map(visitor => visitor.id));
    } else {
      setSelectedVisitors([]);
    }
  };

  const handleSelectVisitor = (visitorId: number, checked: boolean) => {
    if (checked) {
      setSelectedVisitors(prev => [...prev, visitorId]);
    } else {
      setSelectedVisitors(prev => prev.filter(id => id !== visitorId));
      setSelectAll(false);
    }
  };

  // Bulk operation handlers for VisitorSelectionPanel
  const handleBulkCheckOut = async () => {
    console.log('Bulk checking out visitors:', selectedVisitors);
    // Implement bulk checkout logic here
    for (const visitorId of selectedVisitors) {
      await handleCheckOut(visitorId);
    }
    // Clear selection after successful operation
    setSelectedVisitors([]);
  };

  const handleBulkApprove = async () => {
    console.log('Bulk approving visitors:', selectedVisitors);
    // Implement bulk approve logic here
    for (const visitorId of selectedVisitors) {
      await handleSkipApproval(visitorId);
    }
    // Clear selection after successful operation
    setSelectedVisitors([]);
  };

  const handleBulkExport = async () => {
    console.log('Bulk exporting visitors:', selectedVisitors);
    // This will be handled by the VisitorSelectionPanel component
  };

  const handleClearSelection = () => {
    setSelectedVisitors([]);
    setSelectAll(false);
  };

  // Get selected visitor objects for the selection panel
  const selectedVisitorObjects = visitorHistoryData.filter(visitor =>
    selectedVisitors.includes(visitor.id)
  );

  const handleCheckOut = async (visitorId: number) => {
    try {
      // Construct the API URL using the visitor ID
      const url = getFullUrl(`/pms/admin/visitors/marked_out_visitors.json`);
      const options = getAuthenticatedFetchOptions();

      // Create request body for checkout with current timestamp
      const requestBody = {
        gatekeeper: {
          guest_exit_time: new Date().toISOString().slice(0, 19) + "+05:30", // Format: 2025-08-22T19:07:37+05:30
          exit_gate_id: "",
          status: "checked_out",
          gatekeeper_ids: visitorId
        }
      };

      // Set the request method to PUT and add the request body
      const requestOptions = {
        ...options,
        method: 'PUT',
        headers: {
          ...options.headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      };

      const response = await fetch(url, requestOptions);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`Failed to checkout visitor: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Visitor checked out successfully:', data);

      visitorEvents.onVisitorCheckedOut(visitorId);

      // Show success toast
      toast.success('Visitor checked out successfully!');

      // Refresh the visitors out data to reflect the checkout
      if (visitorSubTab === 'visitor-out') {
        fetchVisitorsOut(visitorsOutPagination.currentPage);
      }

    } catch (error) {
      console.error('❌ Error checking out visitor:', error);
      toast.error('Failed to checkout visitor. Please try again.');
    }
  };

  const handleViewVisitor = (visitorId: number) => {
    console.log('Viewing visitor:', visitorId);
    // Handle view visitor logic here
  };

  const handleVisitorDetails = (visitorId: number) => {
    gaEvents.onVisitorListItemClicked("admin", visitorId);
    console.log('Navigating to visitor details:', visitorId);
    navigate(`/security/visitor/details/${visitorId}`);
  };

  const handleEditVisitor = (visitorId: number) => {
    console.log('Editing visitor:', visitorId);
    // Handle edit visitor logic here
  };

  const handleDeleteVisitor = (visitorId: number) => {
    console.log('Deleting visitor:', visitorId);
    // Handle delete visitor logic here
  };

  const handleResendOTP = async (visitorId: number) => {
    try {
      console.log('Resending OTP for visitor:', visitorId);

      // Show loading toast
      toast.info('Sending OTP...');

      // Disable the button
      setDisabledOTPButtons(prev => ({ ...prev, [visitorId]: true }));

      // Construct the API URL using the new endpoint
      const url = getFullUrl(API_CONFIG.ENDPOINTS.RESEND_OTP);
      const options = getAuthenticatedFetchOptions();

      // Add query parameter for visitor ID
      const urlWithParams = new URL(url);
      urlWithParams.searchParams.append('id', visitorId.toString());

      console.log('🚀 Calling resend OTP API:', urlWithParams.toString());

      const response = await fetch(urlWithParams.toString(), options);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`Failed to resend OTP: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ OTP sent successfully:', data);

      // Show success toast
      toast.success('OTP sent successfully!');

      // Re-enable the button after 1 minute (60000ms)
      setTimeout(() => {
        setDisabledOTPButtons(prev => ({ ...prev, [visitorId]: false }));
      }, 60000);

      // Optionally refresh the unexpected visitors data
      if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
        fetchUnexpectedVisitors(pagination.currentPage);
      }

    } catch (error) {
      console.error('❌ Error sending OTP:', error);
      toast.error('Failed to send OTP. Please try again.');

      // Re-enable the button on error
      setDisabledOTPButtons(prev => ({ ...prev, [visitorId]: false }));
    }
  };

  const handleSkipApproval = async (visitorId: number) => {
    try {
      console.log('Skipping approval for visitor:', visitorId);

      // Show loading toast
      toast.info('Processing approval...');

      // Construct the API URL
      const url = getFullUrl(`/pms/visitors/${visitorId}.json`);
      const options = getAuthenticatedFetchOptions();

      // Set the request method to PUT and add the request body
      const requestOptions = {
        ...options,
        method: 'PUT',
        headers: {
          ...options.headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: API_CONFIG.TOKEN,
          approval: "true",
          gatekeeper: {
            approve: "1"
          }
        })
      };

      console.log('🚀 Calling skip approval API:', url);
      console.log('📋 Request body:', requestOptions.body);

      const response = await fetch(url, requestOptions);

      if (!response.ok) {
        throw new Error(`Failed to skip approval: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Approval skipped successfully:', data);

      // Show success toast
      toast.success('Host approval skipped successfully!');

      // Optionally refresh the data
      if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
        fetchUnexpectedVisitors(pagination.currentPage);
      }

    } catch (error) {
      console.error('❌ Error skipping approval:', error);
      toast.error('Failed to skip approval. Please try again.');
    }
  };

  const handleCheckIn = (visitorId: number) => {
    console.log('Checking in visitor:', visitorId);
    // Handle check in logic here
  };

  // Shared caller for the visitor flag/unflag endpoints.
  // Flag   -> POST /pms/admin/visitors/mark_as_flagged.json   { ids: [...] }
  // Unflag -> POST /pms/admin/visitors/:id/remove_flagged.json
  const postFlagApi = async (endpoint: string, body?: Record<string, unknown>) => {
    const options = getAuthenticatedFetchOptions('POST');
    const response = await fetch(getFullUrl(endpoint), {
      ...options,
      body: body ? JSON.stringify(body) : null,
    });

    const data = await response.json().catch(() => ({}));
    const apiCode = typeof data?.code === 'number' ? data.code : null;

    if (!response.ok || (apiCode !== null && apiCode >= 400)) {
      throw new Error(data?.message || `Failed to update flag status (${response.status})`);
    }

    return data;
  };

  const handleSingleVisitorFlag = async (visitorId: number, currentFlagStatus: boolean) => {
    if (flagTogglingIds.has(visitorId)) return;

    console.log('VisitorsDashboard - Single flag action for visitor:', visitorId);
    setFlagTogglingIds(prev => new Set(prev).add(visitorId));
    try {
      const data = currentFlagStatus
        ? await postFlagApi(`/pms/admin/visitors/${visitorId}/remove_flagged.json`)
        : await postFlagApi('/pms/admin/visitors/mark_as_flagged.json', { ids: [visitorId] });

      // Update the visitor locally
      setVisitorHistoryData(prevVisitors => {
        const updatedVisitors = prevVisitors.map(visitor =>
          visitor.id === visitorId
            ? { ...visitor, is_flagged: !currentFlagStatus }
            : visitor
        );

        // If flagging a visitor, move it to the top
        if (!currentFlagStatus) {
          const newlyFlaggedVisitor = updatedVisitors.find(visitor => visitor.id === visitorId);
          const otherVisitors = updatedVisitors.filter(visitor => visitor.id !== visitorId);
          return newlyFlaggedVisitor ? [newlyFlaggedVisitor, ...otherVisitors] : updatedVisitors;
        }

        return updatedVisitors;
      });

      // If unflagging, refresh from API to get proper positioning
      if (currentFlagStatus) {
        await fetchVisitorHistory(historyPagination.currentPage, visitorFilters, searchTerm);
      }

      toast.success(data?.message || `Visitor ${!currentFlagStatus ? 'flagged' : 'unflagged'} successfully`);
      // F3 · Visitor Flag Toggled
      visitorEvents.onVisitorFlagToggled(visitorId, !currentFlagStatus);
    } catch (error) {
      console.error('Single flag action failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to flag visitor');
    } finally {
      setFlagTogglingIds(prev => {
        const next = new Set(prev);
        next.delete(visitorId);
        return next;
      });
    }
  };

  const handleBulkFlag = async () => {
    console.log('VisitorsDashboard - Bulk flag action for visitors:', selectedVisitors);
    if (selectedVisitors.length === 0) {
      // The selection panel shows its own success toast on resolve, so reject
      // instead of returning silently (which would report a false success).
      throw new Error('Please select visitors to flag');
    }

    try {
      await postFlagApi('/pms/admin/visitors/mark_as_flagged.json', { ids: selectedVisitors });

      // Update selected visitors locally
      setVisitorHistoryData(prevVisitors => {
        return prevVisitors.map(visitor =>
          selectedVisitors.includes(visitor.id)
            ? { ...visitor, is_flagged: true }
            : visitor
        );
      });

      setSelectedVisitors([]);
      setSelectAll(false);
    } catch (error) {
      console.error('Bulk flag action failed:', error);
      // VisitorSelectionPanel surfaces the failure toast to the user
      throw error;
    }
  };

  const handleBulkBlacklist = async (reason: string) => {
    console.log('VisitorsDashboard - Bulk blacklist action for visitors:', selectedVisitors, 'reason:', reason);
    if (selectedVisitors.length === 0) {
      toast.error("Please select visitors to blacklist");
      return;
    }

    let successCount = 0;
    let errorCount = 0;
    let lastErrorMessage = "";

    for (const visitorId of selectedVisitors) {
      try {
        const url = getFullUrl(`/visitors/${visitorId}/update_status`);
        const options = getAuthenticatedFetchOptions();
        const requestOptions: RequestInit = {
          ...options,
          method: 'POST',
          headers: {
            ...options.headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'blacklisted', reason }),
        };

        const response = await fetch(url, requestOptions);
        const data = await response.json().catch(() => ({}));

        if (response.ok && data.code === 200) {
          successCount++;
        } else {
          errorCount++;
          lastErrorMessage = data.message || `Failed to blacklist visitor ${visitorId}`;
          console.error('Failed to blacklist visitor', visitorId, data);
        }
      } catch (error) {
        errorCount++;
        lastErrorMessage = error instanceof Error ? error.message : "Failed to blacklist visitor";
        console.error('Error blacklisting visitor', visitorId, error);
      }
    }

    if (successCount > 0) {
      toast.success(
        successCount === 1
          ? "Visitor blacklisted successfully"
          : `Successfully blacklisted ${successCount} visitor(s).`
      );
      setSelectedVisitors([]);
      await fetchVisitorHistory();
    }

    if (errorCount > 0) {
      if (successCount === 0) {
        // No visitor succeeded - surface the specific backend message
        // (e.g. reason required, invalid status, visitor not found) and let
        // the caller keep the modal open for retry.
        throw new Error(lastErrorMessage || "Failed to blacklist visitor(s).");
      }
      toast.error(lastErrorMessage || `Failed to blacklist ${errorCount} visitor(s).`);
    }
  };

  const handleBulkCancel = async () => {
    console.log('VisitorsDashboard - Bulk cancel action for visitors:', selectedVisitors);
    if (selectedVisitors.length === 0) {
      toast.error("Please select visitors to cancel");
      return;
    }

    

    let successCount = 0;
    let errorCount = 0;
    let lastErrorMessage = "";

    for (const visitorId of selectedVisitors) {
      try {
        const url = getFullUrl(`/visitors/${visitorId}/update_status`);
        const options = getAuthenticatedFetchOptions();
        const requestOptions: RequestInit = {
          ...options,
          method: 'POST',
          headers: {
            ...options.headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'cancelled' }),
        };

        const response = await fetch(url, requestOptions);
        const data = await response.json().catch(() => ({}));

        if (response.ok && data.code === 200) {
          successCount++;
        } else {
          errorCount++;
          lastErrorMessage = data.message || `Failed to cancel visitor ${visitorId}`;
          console.error('Failed to cancel visitor', visitorId, data);
        }
      } catch (error) {
        errorCount++;
        lastErrorMessage = error instanceof Error ? error.message : "Failed to cancel visitor";
        console.error('Error cancelling visitor', visitorId, error);
      }
    }

    if (successCount > 0) {
      toast.success(
        successCount === 1
          ? "Visitor cancelled successfully"
          : `Successfully cancelled ${successCount} visitor(s).`
      );
      setSelectedVisitors([]);
      await fetchVisitorHistory();
    }

    if (errorCount > 0) {
      if (successCount === 0) {
        // No visitor succeeded - surface the specific backend message
        // (e.g. invalid status, visitor not found) and let the caller
        // keep the modal open for retry.
        throw new Error(lastErrorMessage || "Failed to cancel visitor(s).");
      }
      toast.error(lastErrorMessage || `Failed to cancel ${errorCount} visitor(s).`);
    }
  };

  const handleImportVisitors = () => {
    console.log('Import visitors functionality');
    setIsImportModalOpen(true);
  };

  const handleImportSubmit = async () => {
    if (!selectedImportFile) {
      toast.error('Please select a file to import');
      return;
    }

    setIsImportUploading(true);
    try {
      const formData = new FormData();
      formData.append('visitor_file', selectedImportFile);
      formData.append('skip_approval', 'true');

      const url = getFullUrl('/pms/admin/visitors/bulk_upload_visitors');
      const response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: getAuthHeader() },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message ||
          `Failed to import visitors: ${response.status} ${response.statusText}`
        );
      }

      if (data?.failed && data.failed.length > 0) {
        data.failed.forEach((item: { row: number; errors: string[] }) => {
          toast.error(`Row ${item.row}: ${item.errors.join(', ')}`);
        });
      } else {
        toast.success('Visitors imported successfully');
        setIsImportModalOpen(false);
        setSelectedImportFile(null);
        await fetchVisitorHistory();
      }
    } catch (error) {
      console.error('Failed to import visitors:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to import visitors'
      );
    } finally {
      setIsImportUploading(false);
    }
  };

  const handleExport = async () => {
    if (visitorFilters.startDate && !exportFromDate) {
      setExportFromDate(visitorFilters.startDate);
    }
    if (visitorFilters.endDate && !exportToDate) {
      setExportToDate(visitorFilters.endDate);
    }
    setExportDialogOpen(true);
  };

  const handleExportWithDateRange = async () => {
    const rangeError = getExportDateRangeError(exportFromDate, exportToDate);
    if (rangeError) {
      toast.error(rangeError);
      return;
    }

    setExportDialogOpen(false);
    const loadingToastId = toast.loading("Preparing export file...", {
      duration: Infinity,
    });

    try {
      // Step 1: kick off the background export job.
      // API expects "DD/MM/YYYY - DD/MM/YYYY"; inputs hold YYYY-MM-DD.
      const startUrl = new URL(getFullUrl(ENDPOINTS.VISITOR_HISTORY_EXPORT_START));
      startUrl.searchParams.set('q[date_range]', `${toDDMMYYYY(exportFromDate)} - ${toDDMMYYYY(exportToDate)}`);

      const startResponse = await fetch(startUrl.toString(), {
        method: 'GET',
        headers: { Authorization: getAuthHeader() },
      });

      if (!startResponse.ok) {
        if (startResponse.status === 401) {
          throw new Error('Authentication failed. Please login again.');
        }
        throw new Error(`Export failed: ${startResponse.status} ${startResponse.statusText}`);
      }

      const { export_key: exportKey } = await startResponse.json();
      if (!exportKey) {
        throw new Error('Export did not return a valid export key.');
      }

      // Step 2: poll until the export job is done (or failed).
      const statusUrl = new URL(getFullUrl(ENDPOINTS.VISITOR_EXPORT_STATUS));
      statusUrl.searchParams.set('key', exportKey);

      const POLL_INTERVAL_MS = 2000;
      const MAX_POLL_ATTEMPTS = 60; // ~2 minutes
      let exportStatus: 'processing' | 'done' | 'failed' = 'processing';
      let statusError: string | undefined;

      for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
        const statusResponse = await fetch(statusUrl.toString(), {
          method: 'GET',
          headers: { Authorization: getAuthHeader() },
        });

        if (!statusResponse.ok) {
          throw new Error(
            `Failed to check export status: ${statusResponse.status} ${statusResponse.statusText}`
          );
        }

        const statusData = await statusResponse.json();
        exportStatus = statusData.status;

        if (exportStatus === 'done') break;
        if (exportStatus === 'failed') {
          statusError = statusData.error;
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      }

      if (exportStatus === 'failed') {
        throw new Error(statusError || 'Export failed. Please try again.');
      }
      if (exportStatus !== 'done') {
        throw new Error('Export is taking longer than expected. Please try again shortly.');
      }

      // Step 3: download the finished file.
      const downloadUrl = new URL(getFullUrl(ENDPOINTS.VISITOR_DOWNLOAD_EXPORT));
      downloadUrl.searchParams.set('key', exportKey);

      const downloadResponse = await fetch(downloadUrl.toString(), {
        method: 'GET',
        headers: { Authorization: getAuthHeader() },
      });

      if (!downloadResponse.ok) {
        throw new Error(
          `Failed to download export: ${downloadResponse.status} ${downloadResponse.statusText}`
        );
      }

      const blob = await downloadResponse.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      const timestamp = new Date().toISOString().slice(0, 10);
      link.download = `visitor_history_${timestamp}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(objectUrl);

      toast.dismiss(loadingToastId);
      toast.success('Visitor history exported successfully!');
      // F3 · Visitor Register Exported
      visitorEvents.onVisitorRegisterExported(historyPagination.totalEntries, 'xlsx');
    } catch (error) {
      console.error('Export failed:', error);
      toast.dismiss(loadingToastId);
      if (error instanceof Error && error.message.includes('Authentication failed')) {
        toast.error("Your session has expired. Please login again.");
        return;
      }
      toast.error(`Failed to export visitor history: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const renderPaginationItems = () => {
    const items = [];
    const totalPages = historyPagination.totalPages;
    const currentPage = historyPagination.currentPage;
    const showEllipsis = totalPages > 7;

    if (showEllipsis) {
      // Always show first page
      items.push(
        <PaginationItem key={1}>
          <PaginationLink
            className='cursor-pointer'
            onClick={() => handlePageChange(1)}
            isActive={currentPage === 1}
          >
            1
          </PaginationLink>
        </PaginationItem>
      );

      // Show pages 2, 3, 4 if currentPage is 1, 2, or 3
      if (currentPage <= 3) {
        for (let i = 2; i <= 4 && i < totalPages; i++) {
          items.push(
            <PaginationItem key={i}>
              <PaginationLink
                className='cursor-pointer'
                onClick={() => handlePageChange(i)}
                isActive={currentPage === i}
              >
                {i}
              </PaginationLink>
            </PaginationItem>
          );
        }
        if (totalPages > 5) {
          items.push(
            <PaginationItem key="ellipsis1">
              <PaginationEllipsis />
            </PaginationItem>
          );
        }
      } else if (currentPage >= totalPages - 2) {
        // Show ellipsis before last 4 pages
        items.push(
          <PaginationItem key="ellipsis1">
            <PaginationEllipsis />
          </PaginationItem>
        );
        for (let i = totalPages - 3; i < totalPages; i++) {
          if (i > 1) {
            items.push(
              <PaginationItem key={i}>
                <PaginationLink
                  className='cursor-pointer'
                  onClick={() => handlePageChange(i)}
                  isActive={currentPage === i}
                >
                  {i}
                </PaginationLink>
              </PaginationItem>
            );
          }
        }
      } else {
        // Show ellipsis, currentPage-1, currentPage, currentPage+1, ellipsis
        items.push(
          <PaginationItem key="ellipsis1">
            <PaginationEllipsis />
          </PaginationItem>
        );
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          items.push(
            <PaginationItem key={i}>
              <PaginationLink
                className='cursor-pointer'
                onClick={() => handlePageChange(i)}
                isActive={currentPage === i}
              >
                {i}
              </PaginationLink>
            </PaginationItem>
          );
        }
        items.push(
          <PaginationItem key="ellipsis2">
            <PaginationEllipsis />
          </PaginationItem>
        );
      }

      // Always show last page if more than 1 page
      if (totalPages > 1) {
        items.push(
          <PaginationItem key={totalPages}>
            <PaginationLink
              className='cursor-pointer'
              onClick={() => handlePageChange(totalPages)}
              isActive={currentPage === totalPages}
            >
              {totalPages}
            </PaginationLink>
          </PaginationItem>
        );
      }
    } else {
      for (let i = 1; i <= totalPages; i++) {
        items.push(
          <PaginationItem key={i}>
            <PaginationLink
              className='cursor-pointer'
              onClick={() => handlePageChange(i)}
              isActive={currentPage === i}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }
    }

    return items;
  };
  useEffect(() => {
    navigate(`${location.pathname}?page=${historyPagination.currentPage}`, { replace: true });
  }, [historyPagination.currentPage]);

const handlePageChange = (page: number) => {
    navigate(`${location.pathname}?page=${page}`, { replace: true });
    setHistoryPagination(prev => ({ ...prev, currentPage: page }));
    if (mainTab === 'visitor') {
      if (visitorSubTab === 'history') {
        fetchVisitorHistory(page, visitorFilters, searchTerm || undefined);
      } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'unexpected') {
        fetchUnexpectedVisitors(page, searchTerm);
      } else if (visitorSubTab === 'visitor-in' && activeVisitorType === 'expected') {
        fetchExpectedVisitors(page, searchTerm);
      } else if (visitorSubTab === 'visitor-out') {
        fetchVisitorsOut(page, searchTerm);
      }
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <Tabs value={mainTab} onValueChange={setMainTab} className="w-full">
          <div className="mb-4">
            <TabsList className="inline-flex h-auto w-fit gap-0.5 rounded-xl border-0 bg-[rgba(26,26,24,0.055)] p-[3px]">
              <TabsTrigger
                value="visitor"
                className="flex items-center gap-2 rounded-[10px] border-none px-4 py-2 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#1A1A18] data-[state=active]:shadow-[0_1px_2px_rgba(26,26,24,0.12)] data-[state=inactive]:bg-transparent data-[state=inactive]:text-[rgba(26,26,24,0.55)]"
              >
                <svg
                  width="18"
                  height="19"
                  viewBox="0 0 18 19"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M1.875 4.25L3 5.375L5.25 3.125M1.875 9.5L3 10.625L5.25 8.375M1.875 14.75L3 15.875L5.25 13.625M7.875 9.5H16.125M7.875 14.75H16.125M7.875 4.25H16.125"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Visitors
              </TabsTrigger>
              <TabsTrigger
                value="analytics"
                className="flex items-center gap-2 rounded-[10px] border-none px-4 py-2 text-[13px] font-medium data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#1A1A18] data-[state=active]:shadow-[0_1px_2px_rgba(26,26,24,0.12)] data-[state=inactive]:bg-transparent data-[state=inactive]:text-[rgba(26,26,24,0.55)]"
              >
                <svg
                  width="16"
                  height="15"
                  viewBox="0 0 16 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4"
                >
                  <path
                    d="M7.66681 11.6106C6.59669 11.5192 5.69719 11.0831 4.96831 10.3024C4.23944 9.52162 3.875 8.5875 3.875 7.5C3.875 6.35413 4.27606 5.38019 5.07819 4.57819C5.88019 3.77606 6.85413 3.375 8 3.375C9.0875 3.375 10.0216 3.73825 10.8024 4.46475C11.5831 5.19112 12.0192 6.08944 12.1106 7.15969L10.9179 6.80625C10.7557 6.13125 10.4066 5.57812 9.87031 5.14688C9.33419 4.71563 8.71075 4.5 8 4.5C7.175 4.5 6.46875 4.79375 5.88125 5.38125C5.29375 5.96875 5 6.675 5 7.5C5 8.2125 5.21681 8.8375 5.65044 9.375C6.08406 9.9125 6.636 10.2625 7.30625 10.425L7.66681 11.6106ZM8.56681 14.5946C8.47231 14.6149 8.37788 14.625 8.2835 14.625H8C7.01438 14.625 6.08812 14.438 5.22125 14.064C4.35437 13.69 3.60031 13.1824 2.95906 12.5413C2.31781 11.9002 1.81019 11.1463 1.43619 10.2795C1.06206 9.41275 0.875 8.48669 0.875 7.50131C0.875 6.51581 1.062 5.5895 1.436 4.72237C1.81 3.85525 2.31756 3.101 2.95869 2.45962C3.59981 1.81825 4.35375 1.31044 5.2205 0.936187C6.08725 0.562062 7.01331 0.375 7.99869 0.375C8.98419 0.375 9.9105 0.562062 10.7776 0.936187C11.6448 1.31019 12.399 1.81781 13.0404 2.45906C13.6818 3.10031 14.1896 3.85437 14.5638 4.72125C14.9379 5.58812 15.125 6.51438 15.125 7.5V7.77975C15.125 7.873 15.1149 7.96631 15.0946 8.05969L14 7.725V7.5C14 5.825 13.4187 4.40625 12.2563 3.24375C11.0938 2.08125 9.675 1.5 8 1.5C6.325 1.5 4.90625 2.08125 3.74375 3.24375C2.58125 4.40625 2 5.825 2 7.5C2 9.175 2.58125 10.5938 3.74375 11.7563C4.90625 12.9187 6.325 13.5 8 13.5H8.225L8.56681 14.5946ZM14.1052 14.7332L10.7043 11.325L9.88944 13.7884L8 7.5L14.2884 9.38944L11.825 10.2043L15.2332 13.6052L14.1052 14.7332Z"
                    fill="currentColor"
                  />
                </svg>
                Analytics
              </TabsTrigger>
            </TabsList>
          </div>

          {/* <TabsContent value="visitor" className="bg-white rounded-lg border border-gray-200">
            <Tabs value={visitorSubTab} onValueChange={setVisitorSubTab} className="w-full">
              <div className="p-4 pb-0">
                <TabsList className="grid w-full grid-cols-3 bg-white border border-gray-200">
                  <TabsTrigger
                    value="visitor-in"
                    className="flex items-center gap-2 data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none font-semibold"
                  >
                    Visitor In
                  </TabsTrigger>
                  <TabsTrigger
                    value="visitor-out"
                    className="flex items-center gap-2 data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none font-semibold"
                  >
                    Visitor Out
                  </TabsTrigger>
                  <TabsTrigger
                    value="history"
                    className="flex items-center gap-2 data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none font-semibold"
                  >
                    History
                  </TabsTrigger>
                </TabsList>
              </div>

            
              <TabsContent value="visitor-in" className="p-4">
               
                <div className="flex bg-white p-1 rounded-lg mb-6">
                  <Button 
                    onClick={() => setActiveVisitorType('unexpected')}
                    className={`px-6 py-2 text-sm font-medium transition-colors rounded-md border-none ${
                      activeVisitorType === 'unexpected' 
                        ? 'bg-[#EDEAE3] text-[#C72030] shadow-sm' 
                        : 'bg-transparent text-gray-600 hover:bg-white/50'
                    }`}
                    variant="ghost"
                  >
                    Unexpected Visitor
                  </Button>
                  <Button 
                    onClick={() => setActiveVisitorType('expected')}
                    className={`px-6 py-2 text-sm font-medium transition-colors rounded-md border-none ${
                      activeVisitorType === 'expected' 
                        ? 'bg-[#EDEAE3] text-[#C72030] shadow-sm' 
                        : 'bg-transparent text-gray-600 hover:bg-white/50'
                    }`}
                    variant="ghost"
                  >
                    Expected Visitor
                  </Button>
                </div>

               
                <div className="min-h-[400px]">
                  {activeVisitorType === 'unexpected' && (
                    <EnhancedTable
                   data={unexpectedVisitors}
                   columns={unexpectedVisitorColumns}
                   renderCell={renderUnexpectedVisitorCell}
                      enableSearch={true}
                      enableSelection={false}
                      // enableExport={true}
                      enablePagination={true}
                      pagination={pagination}
                      onPageChange={fetchUnexpectedVisitors}
                      loading={loading}
                      storageKey="unexpected-visitors-table"
                      emptyMessage="No unexpected visitors available"
                      exportFileName="unexpected-visitors"
                      searchPlaceholder="Search..."
                      hideTableExport={false}
                      hideColumnsButton={false}
                      onFilterClick={handleFilterOpen}
                      leftActions={
                        <div className="flex gap-3">
                          <Button
                            onClick={() => setIsNewVisitorDialogOpen(true)}
                            className="bg-[#C72030] text-white hover:bg-[#C72030]/90 h-9 px-4 text-sm font-medium"
                          >
                            <Plus className="w-4 h-4 mr-2" /> Add
                          </Button>
                        </div>
                      }
                    />
                  )}
                  
                  {activeVisitorType === 'expected' && (
                    <EnhancedTable
                      data={expectedVisitors}
                      columns={expectedVisitorColumns}
                      renderRow={renderExpectedVisitorRow}
                      enableSearch={true}
                      enableSelection={false}
                      // enableExport={true}
                      storageKey="expected-visitors-table"
                      emptyMessage="No expected visitors available"
                      exportFileName="expected-visitors"
                      searchPlaceholder="Search..."
                      hideTableExport={false}
                      hideColumnsButton={false}
                      onFilterClick={handleFilterOpen}
                      leftActions={
                        <div className="flex gap-3">
                          <Button
                            onClick={() => setIsNewVisitorDialogOpen(true)}
                            className="bg-[#C72030] text-white hover:bg-[#C72030]/90 h-9 px-4 text-sm font-medium"
                          >
                            <Plus className="w-4 h-4 mr-2" /> Add
                          </Button>
                        </div>
                      }
                    />
                  )}
                </div>
              </TabsContent>

             
              <TabsContent value="visitor-out" className="p-4 min-h-[400px]">
                <EnhancedTable
                  data={visitorsOutData}
                  columns={visitorOutColumns}
                  renderCell={renderVisitorOutCell}
                  enableSearch={true}
                  enableSelection={false}
                  enableExport={true}
                  enablePagination={true}
                  pagination={visitorsOutPagination}
                  onPageChange={fetchVisitorsOut}
                  loading={visitorsOutLoading}
                  storageKey="visitor-out-table"
                  emptyMessage="No visitors to check out"
                  exportFileName="visitor-out"
                  searchPlaceholder="Search..."
                  hideTableExport={false}
                  hideColumnsButton={false}
                  // onFilterClick={handleFilterOpen}
                  leftActions={
                    <div className="flex gap-3">
                      <Button
                        onClick={() => setIsNewVisitorDialogOpen(true)}
                        className="bg-[#C72030] text-white hover:bg-[#C72030]/90 h-9 px-4 text-sm font-medium"
                      >
                        <Plus className="w-4 h-4 mr-2" /> Add
                      </Button>
                    </div>
                  }
                />
              </TabsContent> */}


          <TabsContent value="visitor" className="pt-4 min-h-[400px]">
            {/* Visitor History Table - Direct display without sub-tabs */}
            <EnhancedTable
              data={visitorHistoryData}
              columns={visitorHistoryColumns}
              selectable={true}
              renderCell={renderVisitorHistoryCell}
              enableSearch={true}
              enableGlobalSearch={true}
              onGlobalSearch={(searchTerm: string) => {
                console.log('🔍 EnhancedTable search triggered with:', searchTerm);
                setSearchTerm(searchTerm);
              }}
              enableSelection={true}
              selectedItems={selectedVisitors.map(id => id.toString())}
              onSelectItem={(visitorIdString: string, checked: boolean) =>
                handleSelectVisitor(parseInt(visitorIdString), checked)
              }
              onSelectAll={handleSelectAll}
              getItemId={visitor => visitor.id.toString()}
              enableExport={true}
              hideTableExport={false}
              handleExport={handleExport}
              exportFileName="visitor-history"
              pagination={false}
               loading={historyLoading}
              storageKey="visitor-history-table"
              emptyMessage="No visitor history available"
              searchPlaceholder="Search visitors..."
              onFilterClick={handleFilterOpen}
              leftActions={
                <div className="flex gap-3">
                  {shouldShow("visitor", "create") && (
                    <Button
                      size="sm"
                      onClick={() => setIsActionPanelOpen(true)}
                      className="fm-button-fix fm-button-brand px-4 py-2"
                      variant="ghost"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Action
                    </Button>
                  )}
                </div>
              }
              rightActions={null}
            />

            {/* Pagination */}
            {historyPagination.totalPages > 1 && (
              <div className="flex justify-center mt-6">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => handlePageChange(Math.max(1, historyPagination.currentPage - 1))}
                        className={historyPagination.currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                      />
                    </PaginationItem>
                    {renderPaginationItems()}
                    <PaginationItem>
                      <PaginationNext
                        onClick={() => handlePageChange(Math.min(historyPagination.totalPages, historyPagination.currentPage + 1))}
                        className={historyPagination.currentPage === historyPagination.totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="mt-4">
            <VisitorAnalyticsContent />
          </TabsContent>
        </Tabs>
      </div>

      <NewVisitorDialog
        isOpen={isNewVisitorDialogOpen}
        onClose={() => setIsNewVisitorDialogOpen(false)}
      />

      <UpdateNumberDialog
        isOpen={isUpdateNumberDialogOpen}
        onClose={() => setIsUpdateNumberDialogOpen(false)}
        currentNumber={currentVisitorNumber}
        onUpdate={handleNumberUpdate}
      />

      <VisitorFilterDialog
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApplyFilters={handleFilterApply}
        onResetFilters={handleFilterReset}
        currentFilters={mainTab === 'visitor' ? visitorFilters : (activeVisitorType === 'unexpected' ? unexpectedFilters : expectedFilters)}
      />

      {/* Visitor Selection Panel */}
      <VisitorSelectionPanel
        fetchVisitorHistory={fetchVisitorHistory}
        selectedVisitors={selectedVisitors}
        selectedVisitorObjects={selectedVisitorObjects}
        onCheckOut={handleBulkCheckOut}
        onApprove={handleBulkApprove}
        onFlag={handleBulkFlag}
        onBlacklist={handleBulkBlacklist}
        onCancel={handleBulkCancel}
        onExport={handleBulkExport}
        onClearSelection={handleClearSelection}
      />

      {/* Action Selection Panel */}
      <ActionSelectionPanel
        isOpen={isActionPanelOpen}
        onClose={() => setIsActionPanelOpen(false)}
        onAddVisitor={() => {
          setIsNewVisitorDialogOpen(true);
          setIsActionPanelOpen(false);
        }}
        onImportVisitors={() => {
          handleImportVisitors();
          setIsActionPanelOpen(false);
        }}
      />

      <CommonImportModal
        selectedFile={selectedImportFile}
        setSelectedFile={setSelectedImportFile}
        open={isImportModalOpen}
        onOpenChange={setIsImportModalOpen}
        title="Import Visitors"
        entityType="visitors"
        onImport={handleImportSubmit}
        isUploading={isImportUploading}
      />

      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Export Visitor History</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>From</Label>
              <Input
                type="date"
                value={exportFromDate}
                max={exportToDate || undefined}
                onChange={(e) => setExportFromDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>To</Label>
              <Input
                type="date"
                value={exportToDate}
                min={exportFromDate || undefined}
                onChange={(e) => setExportToDate(e.target.value)}
                className="mt-1"
              />
            </div>
            {exportDateRangeError && (
              <p className="text-sm text-red-600">{exportDateRangeError}</p>
            )}
            <div className="flex justify-end pt-4">
              <Button
                style={{ backgroundColor: '#F2EEE9', color: '#BF213E' }}
                className="hover:bg-[#F2EEE9]/90 px-8"
                onClick={handleExportWithDateRange}
                disabled={!exportFromDate || !exportToDate || !!exportDateRangeError}
              >
                Export
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
