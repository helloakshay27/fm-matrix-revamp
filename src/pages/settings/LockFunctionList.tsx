import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Upload, Eye, Edit, Trash2, Loader2, Lock } from 'lucide-react';
import { useNavigate,useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EnhancedTable } from '@/components/enhanced-table/EnhancedTable';
import { ColumnConfig } from '@/hooks/useEnhancedTable';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/useDebounce';
import { CreateLockFunctionDialog } from './CreateLockFunctionDialog';
import { EditLockFunctionDialog } from './EditLockFunctionDialog';
import { CreateFunctionDialog } from './CreateFunctionDialog';
import { lockFunctionService, LockFunction as ApiLockFunctionItem } from '@/services/lockFunctionService';
import { moduleService } from '@/services/moduleService';
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";
import { ListPagination } from '@/components/settings/ListPagination';
import { ActiveToggle } from '@/components/settings/ActiveToggle';
import { MatrixNoticeBanner } from '@/components/settings/MatrixNoticeBanner';

// Only fields the API actually returns.
//
// The three columns that used to sit here - Lock Type, Duration and Created By -
// had no source: `lockType` was the unrelated `parent_function` string upcased
// into a four-value enum, while `duration` and `createdBy` were the literals
// 'N/A' and 'System' on every row. They have been dropped rather than carried
// across, along with the mock rows the screen silently fell back to when the
// request failed.
interface LockFunctionItem {
  id: number;
  functionName: string;
  /** The key `permissions_hash` is stored under. */
  actionName: string;
  /** Resolved from `module_id` against the package list. */
  packageName: string;
  actionCount: number;
  createdOn: string;
  active: boolean;
}

const columns: ColumnConfig[] = [
  {
    key: 'actions',
    label: 'Actions',
    sortable: false,
    hideable: false,
    draggable: false
  },
  {
    key: 'functionName',
    label: 'Sub-package',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'actionName',
    label: 'Action Key',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'packageName',
    label: 'Package',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'actionCount',
    label: 'Activity Actions',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'createdOn',
    label: 'Created On',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'active',
    label: 'Enable / discard',
    sortable: true,
    hideable: true,
    draggable: true
  }
];

const ITEMS_PER_PAGE = 15;

const transformLockFunctionData = (
  apiData: ApiLockFunctionItem[],
  packageNames: Map<string, string>
): LockFunctionItem[] =>
  apiData.map((item) => ({
    id: item.id,
    functionName: item.name,
    actionName: item.action_name || '-',
    packageName: packageNames.get(String(item.module_id)) || '-',
    actionCount: item.lock_sub_functions?.length ?? 0,
    createdOn: item.created_at
      ? new Date(item.created_at).toLocaleDateString('en-GB')
      : '-',
    active: Boolean(item.active)
  }));

export const LockFunctionList = () => {
  const navigate = useNavigate();
  const { shouldShow } = useDynamicPermissions();
  const location = useLocation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingLockFunctionId, setEditingLockFunctionId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Number(params.get('page')) || 1;
  });
  const itemsPerPage = ITEMS_PER_PAGE;
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchQuery = useDebounce(searchTerm, 1000);
  const [allLockFunctionData, setAllLockFunctionData] = useState<LockFunctionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // The sub-function list is keyed on a string `module_id` with no package name
  // in the response, so the package list is fetched alongside it and the names
  // resolved here. Failing to load packages only costs the Package column.
  const fetchLockFunctionData = async () => {
    setLoading(true);
    try {
      const [apiData, packages] = await Promise.all([
        lockFunctionService.fetchLockFunctions(),
        moduleService.fetchModules().catch(() => []),
      ]);

      const packageNames = new Map<string, string>(
        packages
          .filter((item) => item.id != null)
          .map((item): [string, string] => [
            String(item.id),
            item.show_name || item.name || String(item.id),
          ])
      );

      setAllLockFunctionData(transformLockFunctionData(apiData, packageNames));
    } catch (error: any) {
      console.error('Error fetching lock function data:', error);
      setAllLockFunctionData([]);
      toast.error(`Failed to load lock function data: ${error.message}`, {
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchLockFunctionData();
  }, []);

  // Open edit popup when redirected from legacy /edit/:id route
  useEffect(() => {
    const editId = (location.state as { editLockFunctionId?: number } | null)?.editLockFunctionId;
    if (editId) {
      setEditingLockFunctionId(editId);
      setIsEditDialogOpen(true);
      navigate(location.pathname + location.search, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, location.search, navigate]);

 // Reset to page 1 only when search changes
  const prevSearchRef = useRef('');
  useEffect(() => {
    if (debouncedSearchQuery !== prevSearchRef.current) {
      prevSearchRef.current = debouncedSearchQuery;
      setCurrentPage(1);
    }
  }, [debouncedSearchQuery]);

  // Filter and paginate data
  const filteredLockFunctionData = useMemo(() => {
    if (!allLockFunctionData || !Array.isArray(allLockFunctionData)) return [];
    
    return allLockFunctionData.filter(item => {
      if (!debouncedSearchQuery.trim()) return true;
      
      const searchLower = debouncedSearchQuery.toLowerCase();
      return (
        item.functionName.toLowerCase().includes(searchLower) ||
        item.actionName.toLowerCase().includes(searchLower) ||
        item.packageName.toLowerCase().includes(searchLower) ||
        item.createdOn.includes(debouncedSearchQuery)
      );
    });
  }, [allLockFunctionData, debouncedSearchQuery]);

  // Pagination calculations
  const totalItems = filteredLockFunctionData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentLockFunctionData = filteredLockFunctionData.slice(startIndex, endIndex);

  useEffect(() => {
    navigate(`${location.pathname}?page=${currentPage}`, { replace: true });
  }, [currentPage]);

  const goToPage = (page: number) => {
    const clamped = Math.min(Math.max(page, 1), Math.max(totalPages, 1));
    setCurrentPage(clamped);
    navigate(`${location.pathname}?page=${clamped}`, { replace: true });
  };

  // Handle search
  const handleSearch = (term: string) => {
    setSearchTerm(term);
  };

  // Render row function for enhanced table
  const renderRow = (lockFunction: LockFunctionItem) => ({
    actions: (
      <div className="flex items-center justify-center gap-1">
        {shouldShow("Lock Function","update")&&(
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleEdit(lockFunction.id)}
          className="h-8 w-8 p-0 hover:bg-gray-100"
          title="Edit"
        >
          <Edit className="w-4 h-4" />
        </Button>)}
        {shouldShow("Lock Function","show")&&(
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleView(lockFunction.id)}
          className="h-8 w-8 p-0 hover:bg-gray-100"
          title="View"
        >
          <Eye className="w-4 h-4" />
        </Button>)}
        {shouldShow("Lock Function","destroy")&&(
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleDelete(lockFunction.id)}
          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </Button>)}
      </div>
    ),
    functionName: (
      <div className="font-medium text-gray-900">{lockFunction.functionName}</div>
    ),
    actionName: (
      <span className="font-mono text-[11.5px] text-gray-600">
        {lockFunction.actionName}
      </span>
    ),
    packageName: (
      <span className="text-sm text-gray-600">{lockFunction.packageName}</span>
    ),
    actionCount: (
      <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#ece8dd] px-2 py-0.5 text-[11.5px] font-medium text-[#55554e]">
        {lockFunction.actionCount}
      </span>
    ),
    createdOn: (
      <span className="text-sm text-gray-600">{lockFunction.createdOn}</span>
    ),
    active: (
      <ActiveToggle
        active={lockFunction.active}
        disabled={!shouldShow("Lock Function", "update")}
        label={lockFunction.functionName}
        onToggle={async (next) => {
          await moduleService.setFunctionActive(lockFunction.id, next);
          setAllLockFunctionData((previous) =>
            previous.map((item) =>
              item.id === lockFunction.id ? { ...item, active: next } : item
            )
          );
        }}
      />
    )
  });

  const handleView = (id: number) => {
    console.log('View lock function:', id);
    navigate(`/settings/account/lock-function/view/${id}`);
  };

  const handleEdit = (id: number) => {
    setEditingLockFunctionId(id);
    setIsEditDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this lock function?')) {
      try {
        await lockFunctionService.deleteLockFunction(id);
        setAllLockFunctionData(prev => prev.filter(item => item.id !== id));
        toast.success('Lock function deleted successfully!');
      } catch (error: any) {
        console.error('Error deleting lock function:', error);
        toast.error(`Failed to delete lock function: ${error.message}`);
      }
    }
  };

  const handleAdd = () => {
    setIsCreateDialogOpen(true);
  };

  // Handle Excel file import
  const handleImportExcel = async (file: File) => {
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('excel_file', file);

      // Using fetch with dynamic base URL from API_CONFIG
      const { API_CONFIG, getAuthHeader } = await import('@/config/apiConfig');
      const baseUrl = API_CONFIG.BASE_URL;
      const apiUrl = `${baseUrl}/lock_modules/import_from_excel`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': getAuthHeader(),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Import failed' }));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const result = await response.json();
      
      toast.success('Excel file imported successfully!', {
        description: `Imported ${result.count || 'data'} from Excel file`,
        duration: 4000,
      });

      // Refresh the data after successful import
      await fetchLockFunctionData();
      
    } catch (error: any) {
      console.error('Error importing Excel file:', error);
      toast.error('Failed to import Excel file', {
        description: error.message || 'Please check your file format and try again',
        duration: 5000,
      });
    } finally {
      setImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle file input change
  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/vnd.ms-excel', // .xls
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Invalid file type', {
          description: 'Please select an Excel file (.xlsx or .xls)',
          duration: 4000,
        });
        return;
      }

      // Check file size (limit to 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toast.error('File too large', {
          description: 'Please select a file smaller than 10MB',
          duration: 4000,
        });
        return;
      }

      handleImportExcel(file);
    }
  };

  // Trigger file input click
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#E5E0D3] text-brand flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide uppercase">Lock Function Management</h1>
            <p className="text-gray-600">Manage system lock functions and restrictions</p>
          </div>
        </div>
      </header>

      <MatrixNoticeBanner level="Sub-package" />

      {loading ? (
        <div className="bg-white rounded-lg border border-gray-200">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#f6f4ee]">
                {columns.map((column) => (
                  <TableHead key={column.key} className="font-medium">
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            
      
            <TableBody>
              <TableRow>
                <TableCell colSpan={columns.length} className="pt-4 pb-16">
                  <div className="w-full flex items-center justify-start gap-3 pl-4">
                    <div
                      className="h-5 w-5 rounded-full animate-spin"
                      style={{
                        border: "2px solid #000000",
                        borderTopColor: "transparent",
                      }}
                    />
                    <span className="text-sm text-black">
                      Loading ...
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="">
          <EnhancedTable
            data={currentLockFunctionData}
            columns={columns}
            renderRow={renderRow}
            storageKey="lock-function-table"
            enableSearch={true}
            searchPlaceholder="Search lock functions..."
            onSearchChange={handleSearch}
            enableExport={false}
            exportFileName="lock-function-data"
            leftActions={
              shouldShow("Lock Function","create") ? (
                <Button
                  onClick={handleAdd}
                  className="bg-[#1a1a18] hover:bg-[#12100e] text-white h-9 px-4 text-sm font-medium"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add
                </Button>
              ) : null
            }
            filterAdjacentActions={
              <>
                <Button
                  onClick={handleImportClick}
                  variant="outline"
                  size="icon"
                  title={importing ? "Importing..." : "Import Excel"}
                  disabled={importing}
                  className="!rounded-lg border border-brand text-brand hover:bg-brand-selected"
                >
                  {importing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                </Button>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleFileInputChange}
                  ref={fileInputRef}
                  className="hidden"
                />
              </>
            }
            pagination={false}
            emptyMessage={
              debouncedSearchQuery
                ? `No sub-packages match "${debouncedSearchQuery}"`
                : "No sub-packages found for this organization"
            }
          />

          <ListPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            startIndex={startIndex}
            endIndex={endIndex}
            itemLabel="sub-packages"
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Create Lock Function Dialog */}
      <CreateLockFunctionDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onLockFunctionCreated={() => {
          setIsCreateDialogOpen(false);
          fetchLockFunctionData();
        }}
      />

      {/* Edit Lock Function Dialog */}
      <EditLockFunctionDialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setEditingLockFunctionId(null);
        }}
        lockFunctionId={editingLockFunctionId}
        onLockFunctionUpdated={() => {
          setIsEditDialogOpen(false);
          setEditingLockFunctionId(null);
          fetchLockFunctionData();
        }}
      />
    </div>
  );
};
