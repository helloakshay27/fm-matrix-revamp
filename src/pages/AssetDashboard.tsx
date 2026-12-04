import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PostHogAssetActivity } from '@/components/PostHogAssetActivity';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/store/store';
import { fetchAssetsData, setFilters as setReduxFilters } from '@/store/slices/assetsSlice';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Plus,
  Eye,
  Filter,
  Package,
  BarChart3,
  TrendingUp,
  Download,
  Zap,
  Wrench,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { BulkUploadDialog } from '@/components/BulkUploadDialog';
import { AssetFilterDialog } from '@/components/AssetFilterDialog';
import { AssetStats } from '@/components/AssetStats';
import { AssetActions } from '@/components/AssetActions';
import { AssetDataTable } from '@/components/AssetDataTable';
import { AssetSelectionPanel } from '@/components/AssetSelectionPanel';
import { AssetSelector } from '@/components/AssetSelector';
import { RecentAssetsSidebar } from '@/components/RecentAssetsSidebar';
import { DonutChartGrid } from '@/components/DonutChartGrid';
import { AssetAnalyticsComponents } from '@/components/AssetAnalyticsComponents';
import { AssetAnalyticsFilterDialog } from '@/components/AssetAnalyticsFilterDialog';
import { assetAnalyticsDownloadAPI } from '@/services/assetAnalyticsDownloadAPI';
import { DashboardAIAssistant } from '@/components/DashboardAIAssistant';
import { useAssetSearch } from '@/hooks/useAssetSearch';
import {
  API_CONFIG,
  getFullUrl,
  getAuthHeader,
  ENDPOINTS,
} from '@/config/apiConfig';
import { toast } from 'sonner';
import { getUser, isAssetRestrictedUser } from '@/utils/auth';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AssetStatisticsSelector from '@/components/AssetStatisticsSelector';
import { AssetAnalyticsSelector } from '@/components/AssetAnalyticsSelector';
import type { Asset as TableAsset } from '@/hooks/useAssets';
import { DataArray } from '@mui/icons-material';
import { buildReturnToPath } from '@/utils/listBackNavigation';
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";


// Sortable Chart Item Component
const SortableChartItem = ({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) => {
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
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('[data-download]') ||
      target.closest('svg') ||
      target.tagName === 'BUTTON' ||
      target.tagName === 'SVG' ||
      target.closest('.download-btn')
    ) {
      e.stopPropagation();
      return;
    }
    if (listeners?.onPointerDown) {
      listeners.onPointerDown(e);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onPointerDown={handlePointerDown}
      className="cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md"
    >
      {children}
    </div>
  );
};

export const AssetDashboard = () => {
  const navigate = useNavigate();
    const { shouldShow } = useDynamicPermissions();
  
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const user = getUser();
  const isRestrictedUser = user?.email === 'karan.balsara@zycus.com';
  const isAssetRestricted = isAssetRestrictedUser(user);

  useEffect(() => {
    if (isAssetRestricted) {
      navigate('/maintenance/ticket');
    }
  }, [isAssetRestricted, navigate]);

  // Redux state
  const {
    data,
    items: assets,
    loading,
    error,
    totalCount,
    totalPages,
    filters,
    totalValue,
    available_custom_fields: reduxCustomFields,
    asset_ids: allAssetIds,
  } = useSelector((state: RootState) => state.assets);

  // Local state
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState<'import' | 'update'>('import');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [availableCustomFields, setAvailableCustomFields] = useState<
    Array<{ key: string; title: string }>
  >([
    { key: 'asset_category', title: 'Asset Category' },
    { key: 'asset_number', title: 'Asset Number' },
    { key: 'building_type', title: 'Building Type' },
    { key: 'location', title: 'Location' },
    { key: 'ownership_type', title: 'Ownership Type' },
  ]);
  const [selectedAnalyticsItems, setSelectedAnalyticsItems] = useState<string[]>([
    'total-available',
    'assets-in-use',
    'asset-breakdown',
    'critical-breakdown',
  ]);
  const [analyticsDateRange, setAnalyticsDateRange] = useState(() => {
    // Default date range: last 7 days from today
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    // Reset time to start of day
    sevenDaysAgo.setHours(0, 0, 0, 0);
    today.setHours(23, 59, 59, 999);
    return { fromDate: sevenDaysAgo, toDate: today };
  });
  const [isAnalyticsFilterOpen, setIsAnalyticsFilterOpen] = useState(false);
  const [selectedAnalyticsTypes, setSelectedAnalyticsTypes] = useState<string[]>([
    'groupWise',
    'categoryWise',
    'statusDistribution',
    'assetDistributions',
  ]);
  const [visibleColumns, setVisibleColumns] = useState({
    actions: true,
    serialNumber: true,
    assetName: true,
    assetId: true,
    assetNo: true,
    assetStatus: true,
    site: true,
    building: true,
    wing: true,
    floor: true,
    area: true,
    room: true,
    group: true,
    subGroup: true,
    assetType: true,
    allocationType: true,
    allocatedTo: true,
  });
  const [chartOrder, setChartOrder] = useState<string[]>([
    'statusDistribution',
    'assetDistributions',
    'categoryWise',
    'groupWise',
  ]);
  const [activeTab, setActiveTab] = useState('list');
  const [assetEvent, setAssetEvent] = useState<{ key: number; event: "Asset Analytics Viewed" | "Asset Analytics Widget Configured" | "Asset Export Clicked" | "Asset Filter Applied" | "Asset Columns Changed"; properties?: Record<string, unknown> } | null>(null);
  const assetEventKeyRef = useRef(0);

  const captureAssetEvent = (
    event: "Asset Analytics Viewed" | "Asset Analytics Widget Configured" | "Asset Export Clicked" | "Asset Filter Applied" | "Asset Columns Changed",
    properties?: Record<string, unknown>
  ) => {
    assetEventKeyRef.current += 1;
    setAssetEvent({ key: assetEventKeyRef.current, event, properties });
  };

  // Use search hook
  const { assets: searchedAssets, loading: searchLoading, error: searchError, pagination: searchPagination, searchAssets } =
    useAssetSearch();

  useEffect(() => {
    const refreshFlag = (location.state as { refreshAssets?: boolean } | null)?.refreshAssets;
    if (refreshFlag) {
      setCurrentPage(1);
      dispatch(fetchAssetsData({ page: 1 }));
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, dispatch, navigate]);

  // Function to format date for API
  const formatDateForAPI = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  // Analytics handlers
  const handleAnalyticsFilterApply = (startDateStr: string, endDateStr: string) => {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    // Set time to start of day for startDate and end of day for endDate
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    setAnalyticsDateRange({ fromDate: startDate, toDate: endDate });
  };

  const handleAnalyticsSelectionChange = (selectedTypes: string[]) => {
    setSelectedAnalyticsTypes(selectedTypes);
    captureAssetEvent("Asset Analytics Widget Configured", { selected_types: selectedTypes, count: selectedTypes.length });
  };

  const handleAnalyticsDownload = async (type: string) => {
    captureAssetEvent("Asset Export Clicked", { export_type: type });
    try {
      const fromDate = analyticsDateRange.fromDate;
      const toDate = analyticsDateRange.toDate;
      toast.info('Preparing download...');
      switch (type) {
        case 'groupWise':
          await assetAnalyticsDownloadAPI.downloadGroupWiseAssetsData(fromDate, toDate);
          toast.success('Group-wise assets data downloaded successfully!');
          break;
        case 'categoryWise':
          await assetAnalyticsDownloadAPI.downloadCategoryWiseAssetsData(fromDate, toDate);
          toast.success('Category-wise assets data downloaded successfully!');
          break;
        case 'assetDistribution':
          await assetAnalyticsDownloadAPI.downloadAssetDistributionsData(fromDate, toDate);
          toast.success('Asset distribution data downloaded successfully!');
          break;
        case 'assetsInUse':
          await assetAnalyticsDownloadAPI.downloadAssetsInUseData(fromDate, toDate);
          toast.success('Assets in use data downloaded successfully!');
          break;
        default:
          console.warn('Unknown analytics download type:', type);
          toast.error('Unknown analytics download type.');
      }
    } catch (error) {
      console.error('Error downloading analytics:', error);
      toast.error('Failed to download analytics data. Please try again.');
    }
  };

  // Fetch initial assets data on mount
  useEffect(() => {
    if (Object.keys(filters).length === 0 && assets.length === 0 && !searchTerm.trim()) {
      dispatch(fetchAssetsData({ page: currentPage }));
    }
  }, [dispatch]);

  // Handle page changes with filters
  useEffect(() => {
    if (Object.keys(filters).length > 0 && !searchTerm.trim()) {
      dispatch(fetchAssetsData({ page: currentPage, filters }));
    }
  }, [currentPage, filters, dispatch, searchTerm]);

  // Update custom fields
  useEffect(() => {
    if (reduxCustomFields && Array.isArray(reduxCustomFields) && reduxCustomFields.length > 0) {
      setAvailableCustomFields(reduxCustomFields);
    }
  }, [reduxCustomFields]);

  // Transform assets
  const transformedAssets: TableAsset[] = assets.map((asset, index) => ({
    id: asset.id?.toString() || '',
    name: asset.name || '',
    serialNumber: asset.serial_number || '-',
    assetNumber: asset.asset_number || '',
    status: asset.status as 'in_use' | 'in_storage' | 'breakdown' | 'disposed',
    siteName: asset.site_name || '',
    building: asset.building || null,
    wing: asset.wing || null,
    area:
      (asset.area && typeof asset.area === 'object')
        ? asset.area
        : (asset.pms_area && typeof asset.pms_area === 'object')
          ? asset.pms_area
          : (typeof asset.area === 'string')
            ? { name: asset.area }
            : (asset.area_name ? { name: asset.area_name } : null),
    pmsRoom: asset.pms_room || null,
    assetGroup: asset.pms_asset_group || asset.asset_group || '',
    assetSubGroup: asset.sub_group || asset.asset_sub_group || '',
    assetType: Boolean(asset.asset_type),
    purchaseCost: asset.purchase_cost || 0,
    currentBookValue: asset.current_book_value || 0,
    floor: asset.pms_floor || null,
    category: asset.asset_type_category || '',
    purchased_on: asset.purchased_on || '',
    supplier_name: asset.supplier_name || '',
    purchase_cost: asset.purchase_cost || 0,
    allocation_type: asset.allocation_type || '',
    allocated_to: asset.allocated_to || '',
    useful_life: asset.useful_life || 0,
    depreciation_method: asset.depreciation_method || '',
    accumulated_depreciation: asset.accumulated_depreciation || 0,
    current_book_value: asset.current_book_value || 0,
    disposal_date: asset.disposal_date || '',
    model_number: asset.model_number || '',
    manufacturer: asset.manufacturer || '',
    critical: asset.critical || false,
    commisioning_date: asset.commisioning_date || '',
    warranty: asset.warranty || '',
    amc: asset.amc || '',
    disabled: !!asset.disabled,
    ...availableCustomFields.reduce((acc, field) => {
      const coreKeysToSkip = new Set([
        'id', 'name', 'asset_number', 'status', 'site_name',
        'building', 'wing', 'floor', 'area', 'pms_room',
        'asset_group', 'sub_group', 'asset_type', 'asset_type_category',
        'purchase_cost', 'current_book_value', 'purchased_on', 'supplier_name',
        'allocation_type', 'allocated_to', 'useful_life', 'depreciation_method',
        'accumulated_depreciation', 'current_book_value', 'disposal_date',
        'model_number', 'manufacturer', 'critical', 'commisioning_date',
        'warranty', 'amc'
      ]);
      if (coreKeysToSkip.has(field.key)) return acc;
      const sanitizedKey = field.key.replace(/\s+/g, '_');
      if (asset.custom_fields && asset.custom_fields[field.key]) {
        const customFieldObj = asset.custom_fields[field.key];
        acc[`custom_${sanitizedKey}`] =
          customFieldObj.field_value !== null && customFieldObj.field_value !== undefined
            ? customFieldObj.field_value
            : '';
      } else {
        acc[`custom_${sanitizedKey}`] = asset[field.key] || '';
      }
      return acc;
    }, {} as Record<string, any>),
  })) as unknown as TableAsset[];

  const transformedSearchedAssets: TableAsset[] = searchedAssets.map((asset, index) => ({
    id: asset.id?.toString() || '',
    name: asset.name || '',
    serialNumber: asset.serialNumber || '-',
    assetNumber: asset.assetNumber || '',
    status: asset.status as 'in_use' | 'in_storage' | 'breakdown' | 'disposed',
    siteName: asset.siteName || '',
    building: asset.building || null,
    wing: asset.wing || null,
    area:
      (asset.area && typeof asset.area === 'object')
        ? asset.area
        : (asset.pms_area && typeof asset.pms_area === 'object')
          ? asset.pms_area
          : (typeof asset.area === 'string')
            ? { name: asset.area }
            : (asset.area_name ? { name: asset.area_name } : null),
    pmsRoom: asset.pmsRoom || null,
    assetGroup: asset.assetGroup || '',
    assetSubGroup: asset.assetSubGroup || '',
    assetType: asset.assetType,
    floor: asset.pmsFloor || asset.pms_floor || asset.floor || null,
    category: asset.category || asset.asset_type_category || '',
    purchased_on: asset.purchased_on || '',
    supplier_name: asset.supplier_name || '',
    purchase_cost: asset.purchase_cost || 0,
    allocation_type: asset.allocation_type || '',
    allocated_to: asset.allocated_to || '',
    useful_life: asset.useful_life || 0,
    depreciation_method: asset.depreciation_method || '',
    accumulated_depreciation: asset.accumulated_depreciation || 0,
    current_book_value: asset.current_book_value || 0,
    disposal_date: asset.disposal_date || '',
    model_number: asset.model_number || '',
    manufacturer: asset.manufacturer || '',
    critical: asset.critical || false,
    commisioning_date: asset.commisioning_date || '',
    warranty: asset.warranty || '',
    amc: asset.amc || '',
    disabled: !!asset.disabled,
    ...availableCustomFields.reduce((acc, field) => {
      const coreKeysToSkip = new Set([
        'id', 'name', 'asset_number', 'status', 'site_name',
        'building', 'wing', 'floor', 'area', 'pms_room', 'pms_floor', 'pms_area',
        'asset_group', 'sub_group', 'asset_type', 'asset_type_category', 'pms_asset_group',
        'purchase_cost', 'current_book_value', 'purchased_on', 'supplier_name',
        'allocation_type', 'allocated_to', 'useful_life', 'depreciation_method',
        'accumulated_depreciation', 'current_book_value', 'disposal_date',
        'model_number', 'manufacturer', 'critical', 'commisioning_date',
        'warranty', 'amc'
      ]);
      if (coreKeysToSkip.has(field.key)) return acc;
      const sanitizedKey = field.key.replace(/\s+/g, '_');
      if (asset.custom_fields && asset.custom_fields[field.key]) {
        const customFieldObj = asset.custom_fields[field.key];
        acc[`custom_${sanitizedKey}`] =
          customFieldObj.field_value !== null && customFieldObj.field_value !== undefined
            ? customFieldObj.field_value
            : '';
      } else {
        acc[`custom_${sanitizedKey}`] = asset[field.key] || '';
      }
      return acc;
    }, {} as Record<string, any>),
  })) as unknown as TableAsset[];

  // Use search results if search term exists
  const displayAssets: TableAsset[] = searchTerm.trim() ? transformedSearchedAssets : transformedAssets;
  const isSearchMode = searchTerm.trim().length > 0;

  // Use search pagination when in search mode
  const pagination = isSearchMode
    ? {
      currentPage: searchPagination.current_page,
      totalPages: searchPagination.total_pages,
      totalCount: searchPagination.total_count,
    }
    : {
      currentPage,
      totalPages: totalPages || 1,
      totalCount: totalCount || 0,
    };

  const calculateStats = (assetList: any[]) => {
    const totalAssets = assetList.length;
    const inUseAssets = assetList.filter((asset) => {
      const status = asset.status?.toLowerCase();
      return status === 'in_use' || status === 'in use' || status === 'active' || status === 'in-use';
    }).length;
    const breakdownAssets = assetList.filter((asset) => {
      const status = asset.status?.toLowerCase();
      return status === 'breakdown' || status === 'broken' || status === 'faulty';
    }).length;
    const inStoreAssets = assetList.filter((asset) => {
      const status = asset.status?.toLowerCase();
      return (
        status === 'in_storage' ||
        status === 'in_store' ||
        status === 'in store' ||
        status === 'storage' ||
        status === 'stored'
      );
    }).length;
    const disposeAssets = assetList.filter((asset) => {
      const status = asset.status?.toLowerCase();
      return status === 'disposed' || status === 'dispose' || status === 'discarded';
    }).length;

    return {
      total: totalCount || totalAssets,
      total_value: `${localStorage.getItem('currency')}0.00`,
      nonItAssets: Math.floor((totalCount || totalAssets) * 0.6),
      itAssets: Math.floor((totalCount || totalAssets) * 0.4),
      inUse: inUseAssets,
      breakdown: breakdownAssets,
      in_store: inStoreAssets,
      dispose: disposeAssets,
    };
  };

  const stats = {
    ...calculateStats(displayAssets),
    total_value:
      totalValue !== undefined && totalValue !== null
        ? String(totalValue)
        : `${localStorage.getItem('currency')}0.00`,
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // const handleStatCardClick = (filterType: string) => {
  //   let filters: any = {};
  //   switch (filterType) {
  //     case 'total':
  //       filters = {};
  //       break;
  //     case 'non_it':
  //       filters = { it_asset_eq: false };
  //       break;
  //     case 'it':
  //       filters = { it_asset_eq: true };
  //       break;
  //     case 'in_use':
  //       filters = { breakdown_eq: false, status_eq: 'in_use' };
  //       break;
  //     case 'breakdown':
  //       filters = { breakdown_eq: true };
  //       break;
  //     case 'in_store':
  //       filters = { status_eq: 'in_storage' };
  //       break;
  //     case 'allocated':
  //       filters = { allocated: true };
  //       break;
  //     case 'dispose':
  //       filters = { status_eq: 'disposed' };
  //       break;
  //     default:
  //       filters = {};
  //   }
  //   setSearchTerm('');
  //   dispatch(fetchAssetsData({ page: 1, filters }));
  //   setCurrentPage(1);
  // };


  // Remove a single filter by key (component scope)
  const handleRemoveFilter = (key: string) => {
    const newFilters = { ...filters } as Record<string, any>;
    if (key in newFilters) {
      delete newFilters[key];
    }
    // Update redux filters and refetch
    dispatch(setReduxFilters(newFilters));
    setCurrentPage(1);
    dispatch(fetchAssetsData({ page: 1, filters: newFilters }));
  };

  // Clear all filters (component scope)
  const handleClearAllFilters = () => {
    // Clear redux filters so dialog and other components see empty filters
    dispatch(setReduxFilters({}));
    // Reset search and pagination
    setSearchTerm('');
    setCurrentPage(1);
    // Fetch unfiltered assets
    dispatch(fetchAssetsData({ page: 1, filters: {} }));
  };

  const handleStatCardClick = (filterType: string) => {
    let newFilter: any = {};

    switch (filterType) {
      case 'total':
        newFilter = {};
        break;
      case 'non_it':
        newFilter = { it_asset_eq: false };
        break;
      case 'it':
        newFilter = { it_asset_eq: true };
        break;
      case 'in_use':
        newFilter = { status_eq: 'in_use', breakdown_eq: false };
        break;
      case 'breakdown':
        newFilter = { breakdown_eq: true };
        break;
      case 'in_store':
        newFilter = { status_eq: 'in_storage' };
        break;
      case 'allocated':
        newFilter = { allocated_to: true };
        break;
      case 'dispose':
        newFilter = { status_eq: 'disposed' };
        break;
      default:
        newFilter = {};
    }

    // ✅ MERGE existing filters with new card filter
    const mergedFilters = {
      ...filters,
      ...newFilter,
    };


    setSearchTerm('');
    dispatch(fetchAssetsData({ page: 1, filters: mergedFilters }));
    setCurrentPage(1);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.trim()) {
      setCurrentPage(1); // Reset to page 1 when searching
      searchAssets(term, 1);
    } else {
      setCurrentPage(1); // Reset to page 1 when clearing search
    }
  };

  const handleRefresh = () => {
    if (searchTerm.trim()) {
      searchAssets(searchTerm, currentPage);
    } else {
      dispatch(fetchAssetsData({ page: currentPage, filters }));
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (searchTerm.trim()) {
      searchAssets(searchTerm, page);
    } else {
      dispatch(fetchAssetsData({ page, filters }));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // If we have allAssetIds from API, use those
      if (allAssetIds && allAssetIds.length > 0) {
        setSelectedAssets(
          allAssetIds
            .filter((id) => id !== null && id !== undefined)
            .map((id) => id.toString())
        );
        return;
      }

      // Fallback to visible assets if for some reason API didn't return IDs
      const enabledAssetIds = displayAssets
        .filter((asset) => !asset.disabled)
        .map((asset) => asset.id);
      setSelectedAssets(enabledAssetIds);
      return;
    }
    setSelectedAssets([]);
  };

  const handleSelectAsset = (assetId: string, checked: boolean) => {
    const targetAsset = displayAssets.find((asset) => asset.id === assetId);
    if (targetAsset?.disabled) {
      return;
    }
    if (checked) {
      setSelectedAssets((prev) => [...prev, assetId]);
    } else {
      setSelectedAssets((prev) => prev.filter((id) => id !== assetId));
    }
  };

  const selectedAssetObjects = displayAssets
    .filter((asset) => selectedAssets.includes(asset.id))
    .map((asset) => ({
      id: asset.id,
      name: asset.name,
    }));

  const handleAddAsset = () => {
    navigate('/maintenance/asset/add');    
  };

  const handleAddSchedule = () => {
    navigate('/maintenance/schedule/add?type=Asset');
  };

  const handleImport = () => {
    setUploadType('import');
    setIsBulkUploadOpen(true);
  };

  const handleUpdate = () => {
    setUploadType('update');
    setIsBulkUploadOpen(true);
  };

  const handleViewAsset = (assetId: string) => {
    navigate(`/maintenance/asset/details/${assetId}`, {
      state: { returnTo: buildReturnToPath(location.pathname, location.search, location.hash) },
    });
  };

  const handleColumnChange = (columns: typeof visibleColumns) => {
    setVisibleColumns(columns);
    captureAssetEvent("Asset Columns Changed");
  };

  const handleMoveAsset = () => {
    const selectedAssetObjects = displayAssets.filter((asset) => selectedAssets.includes(asset.id));
    navigate('/maintenance/asset/move', {
      state: { selectedAssets: selectedAssetObjects },
    });
    handleSelectAll(false);
  };

  const handleDisposeAsset = () => {
    const selectedAssetObjects = displayAssets.filter((asset) => selectedAssets.includes(asset.id));
    navigate('/maintenance/asset/dispose', {
      state: { selectedAssets: selectedAssetObjects },
    });
    handleSelectAll(false);
  };

  const handlePrintQRCode = () => {
    console.log('Print QR code clicked for', selectedAssets.length, 'assets');
  };

  const handleCheckIn = () => {
    console.log('Check in clicked for', selectedAssets.length, 'assets');
  };

  const handleClearSelection = () => {
    handleSelectAll(false);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setChartOrder((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };
  const hasActiveFilter = Object.keys(filters || {}).length > 0 || !!searchTerm;


  // Analytics data (simplified)
  const statusData = [
    { name: 'In Use', value: stats.inUse, color: 'hsl(120, 70%, 50%)' },
    { name: 'Breakdown', value: stats.breakdown, color: 'hsl(0, 70%, 50%)' },
  ];

  const assetTypeData = [
    { name: 'IT Equipment', value: stats.itAssets, color: 'hsl(35, 35%, 75%)' },
    { name: 'Non-IT Equipment', value: stats.nonItAssets, color: 'hsl(25, 45%, 55%)' },
  ];

  const processAssetStatusForCharts = () => {
    const chartStatusData = [
      { name: 'In Use', value: stats.inUse, color: '#c6b692' },
      { name: 'Breakdown', value: stats.breakdown, color: '#d8dcdd' },
    ];
    const chartTypeData = [
      { name: 'IT Equipment', value: stats.itAssets, color: '#d8dcdd' },
      { name: 'Non-IT Equipment', value: stats.nonItAssets, color: '#c6b692' },
    ];
    return { chartStatusData, chartTypeData };
  };

  const { chartStatusData, chartTypeData } = processAssetStatusForCharts();

  return (
    <>
      <PostHogAssetActivity event="Asset List Viewed" />
      {assetEvent && (
        <PostHogAssetActivity key={assetEvent.key} event={assetEvent.event} properties={assetEvent.properties} />
      )}
      <div className="p-4 sm:p-6">
        <Tabs defaultValue="list" className="w-full" onValueChange={(tab) => {
            setActiveTab(tab);
            if (tab === 'analytics') captureAssetEvent("Asset Analytics Viewed");
          }}>
          <TabsList className="inline-flex h-auto w-fit gap-0.5 rounded-xl border-0 bg-[rgba(26,26,24,0.055)] p-[3px]">
            <TabsTrigger
              value="list"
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
              Asset List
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

          <TabsContent value="analytics" className="space-y-6 mt-5">
            <AssetAnalyticsComponents
              defaultDateRange={analyticsDateRange}
              selectedAnalyticsTypes={selectedAnalyticsTypes}
              onAnalyticsChange={(data) => {
                console.log('Analytics data updated:', data);
              }}
              showFilter={true}
              showSelector={true}
              layout="grid"
            />

            <DashboardAIAssistant moduleId="1" />


          </TabsContent>

          <TabsContent value="list" className="space-y-6 mt-6">
            {/* Active filters chips */}
            {hasActiveFilter && (
              <div className="flex items-start justify-between mb-4 flex-col sm:flex-row gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {Object.entries(filters || {}).map(([key, value]) => {
                    if (value === undefined || value === null || value === '') return null;
                    const labelMap: Record<string, string> = {
                      assetName: 'Name',
                      assetId: 'ID',
                      extra_fields_field_value_in: 'Category',
                      critical_eq: 'Critical',
                      groupId: 'Group',
                      subgroupId: 'Subgroup',
                      siteId: 'Site',
                      buildingId: 'Building',
                      wingId: 'Wing',
                      areaId: 'Area',
                      floorId: 'Floor',
                      roomId: 'Room',
                      status_eq: 'Status',
                      breakdown_eq: 'Breakdown',
                      it_asset_eq: 'IT Asset',
                      allocation_type_eq: 'Allocation Type',
                      allocation_ids_cont: 'Allocated To',
                      allocated_to: 'Allocated',
                    };
                    const displayKey = labelMap[key] || key;
                    const displayValue = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleRemoveFilter(key)}
                        title={`Remove ${displayKey} filter`}
                        className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-sm text-gray-800 px-3 py-1 rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand"
                      >
                        <span className="font-bold text-xs text-gray-600">{displayKey}</span>
                        <span className="text-gray-900 text-sm">{displayValue}</span>
                        <svg className="w-3 h-3 text-gray-400 hover:text-gray-700" viewBox="0 0 10 10" fill="none" aria-hidden>
                          <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleClearAllFilters}
                    className="text-sm text-brand hover:underline px-2 py-1"
                  >
                    Clear all
                  </button>
                  <button
                    onClick={() => setIsFilterOpen(true)}
                    className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 text-sm text-gray-700 px-3 py-1 rounded-full hover:bg-gray-100"
                    title="Open filter dialog"
                  >
                    <svg className="w-4 h-4 text-gray-600" viewBox="0 0 20 20" fill="none" aria-hidden>
                      <path d="M3 5h14M6 10h8M8 15h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Edit filters
                  </button>
                </div>
              </div>
            )}
            {error || searchError ? (
              <div className="flex justify-center items-center py-8">
                <div className="text-red-500">Error: {error || searchError}</div>
              </div>
            ) : (
              <>
                {/* @ts-ignore - API stats object uses snake_case fields */}
                <AssetStats stats={data} onCardClick={handleStatCardClick}
                />

                <div className="relative">
                  <AssetDataTable
                    assets={displayAssets}
                    selectedAssets={selectedAssets}
                    visibleColumns={visibleColumns}
                    onSelectAll={handleSelectAll}
                    onSelectAsset={handleSelectAsset}
                    onViewAsset={handleViewAsset}
                    handleAddAsset={handleAddAsset}
                    handleImport={handleImport}
                    onFilterOpen={() => setIsFilterOpen(true)}
                    onSearch={handleSearch}
                    onRefreshData={handleRefresh}
                    handleAddSchedule={handleAddSchedule}
                    loading={loading || searchLoading}
                    availableCustomFields={availableCustomFields}
                  />

                  {!loading &&
                    !searchLoading &&
                    displayAssets.length === 0 &&
                    (Object.keys(filters).length > 0 || searchTerm.trim()) && (
                      <div className="text-center py-8">
                        <div className="text-gray-500 text-lg mb-2">No assets found</div>
                        <div className="text-gray-400 text-sm">
                          Try adjusting your filters or search term to see more results
                        </div>
                      </div>
                    )}

                  {selectedAssets.length > 0 && (
                    <AssetSelectionPanel
                      selectedCount={selectedAssets.length}
                      selectedAssets={selectedAssetObjects}
                      selectedAssetIds={selectedAssets}
                      onMoveAsset={handleMoveAsset}
                      onDisposeAsset={handleDisposeAsset}
                      onPrintQRCode={handlePrintQRCode}
                      onCheckIn={handleCheckIn}
                      onClearSelection={handleClearSelection}
                    />
                  )}
                </div>

                <div className="mt-6">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => {
                            if (pagination.currentPage > 1) {
                              handlePageChange(pagination.currentPage - 1);
                            }
                          }}
                          className={pagination.currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                        />
                      </PaginationItem>

                      <PaginationItem>
                        <PaginationLink
                          onClick={() => handlePageChange(1)}
                          isActive={pagination.currentPage === 1}
                        >
                          1
                        </PaginationLink>
                      </PaginationItem>

                      {pagination.currentPage > 4 && (
                        <PaginationItem>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )}

                      {Array.from({ length: 3 }, (_, i) => pagination.currentPage - 1 + i)
                        .filter((page) => page > 1 && page < pagination.totalPages)
                        .map((page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => handlePageChange(page)}
                              isActive={pagination.currentPage === page}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        ))}

                      {pagination.currentPage < pagination.totalPages - 3 && (
                        <PaginationItem>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )}

                      {pagination.totalPages > 1 && (
                        <PaginationItem>
                          <PaginationLink
                            onClick={() => handlePageChange(pagination.totalPages)}
                            isActive={pagination.currentPage === pagination.totalPages}
                          >
                            {pagination.totalPages}
                          </PaginationLink>
                        </PaginationItem>
                      )}

                      <PaginationItem>
                        <PaginationNext
                          onClick={() => {
                            if (pagination.currentPage < pagination.totalPages) {
                              handlePageChange(pagination.currentPage + 1);
                            }
                          }}
                          className={
                            pagination.currentPage === pagination.totalPages ? 'pointer-events-none opacity-50' : ''
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>

                  <div className="text-center mt-2 text-sm text-gray-600">
                    Showing page {pagination.currentPage} of {pagination.totalPages} (
                    {pagination.totalCount} total assets)
                  </div>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>

        <BulkUploadDialog
          open={isBulkUploadOpen}
          onOpenChange={setIsBulkUploadOpen}
          title={uploadType === 'import' ? 'Import Assets' : 'Update Assets'}
        />

        <AssetFilterDialog
          isOpen={isFilterOpen}
          onClose={() => {
            setIsFilterOpen(false);
            if (Object.keys(filters || {}).length > 0) {
              captureAssetEvent("Asset Filter Applied", { filter_count: Object.keys(filters || {}).length });
            }
          }}
        />

        <AssetAnalyticsFilterDialog
          isOpen={isAnalyticsFilterOpen}
          onClose={() => setIsAnalyticsFilterOpen(false)}
          currentStartDate={analyticsDateRange.fromDate}
          currentEndDate={analyticsDateRange.toDate}
          onApplyFilters={handleAnalyticsFilterApply}
        />
      </div>

    </>
  );
};