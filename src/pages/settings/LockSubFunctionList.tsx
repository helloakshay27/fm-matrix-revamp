import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Eye, Edit, Trash2, Key } from 'lucide-react';
import { useNavigate,useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EnhancedTable } from '@/components/enhanced-table/EnhancedTable';
import { ColumnConfig } from '@/hooks/useEnhancedTable';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/useDebounce';
import { CreateLockSubFunctionDialog } from './LockSubFunctionCreate';
import { EditLockSubFunctionDialog } from './EditLockSubFunctionDialog';
import { CreateSubFunctionDialog } from './CreateSubFunctionDialog';
import { lockSubFunctionService, LockSubFunction as ApiLockSubFunctionItem } from '@/services/lockSubFunctionService';
import { lockFunctionService } from '@/services/lockFunctionService';
import { moduleService } from '@/services/moduleService';
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";
import { ListPagination } from '@/components/settings/ListPagination';
import { ActiveToggle } from '@/components/settings/ActiveToggle';
import { MatrixNoticeBanner } from '@/components/settings/MatrixNoticeBanner';
// Only fields the API actually returns.
//
// Priority and Conditions used to sit here with no source behind them - every
// row was given 'MEDIUM' and the single condition 'Active', and Created By was
// the literal 'System'. All three are gone, as are the mock rows the screen
// silently substituted when the request failed.
//
// Parent Function was read from a nested `lock_function` object that
// `/lock_sub_functions.json` does not return, so it showed 'Unknown' on every
// row. It is now resolved from `lock_function_id` against the sub-package list.
interface LockSubFunctionItem {
  id: number;
  subFunctionName: string;
  /** The display name, which the API calls `name`. */
  displayName: string;
  parentFunction: string;
  parentPackage: string;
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
    key: 'subFunctionName',
    label: 'Activity Action',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'displayName',
    label: 'Display Name',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'parentFunction',
    label: 'Sub-package',
    sortable: true,
    hideable: true,
    draggable: true
  },
  {
    key: 'parentPackage',
    label: 'Package',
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

const transformLockSubFunctionData = (
  apiData: ApiLockSubFunctionItem[],
  parents: Map<number, { functionName: string; packageName: string }>
): LockSubFunctionItem[] =>
  apiData.map((item) => {
    const parent = parents.get(Number(item.lock_function_id));
    return {
      id: item.id,
      subFunctionName: item.sub_function_name || item.name || '-',
      displayName: item.name || '-',
      parentFunction: parent?.functionName || '-',
      parentPackage: parent?.packageName || '-',
      createdOn: item.created_at
        ? new Date(item.created_at).toLocaleDateString('en-GB')
        : '-',
      active: Boolean(item.active)
    };
  });

export const LockSubFunctionList = () => {
  const navigate = useNavigate();
  const { shouldShow } = useDynamicPermissions();
  const location = useLocation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingLockSubFunctionId, setEditingLockSubFunctionId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Number(params.get('page')) || 1;
  });
  const itemsPerPage = ITEMS_PER_PAGE;
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchQuery = useDebounce(searchTerm, 1000);
  const [allLockSubFunctionData, setAllLockSubFunctionData] = useState<LockSubFunctionItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Two extra requests buy the two levels above this one: the sub-package list
  // gives the parent name, the package list gives the grandparent. Either
  // failing only costs that column.
  const fetchLockSubFunctionData = async () => {
    setLoading(true);
    try {
      const [apiData, lockFunctions, packages] = await Promise.all([
        lockSubFunctionService.fetchLockSubFunctions(),
        lockFunctionService.fetchLockFunctions().catch(() => []),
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

      type Parent = { functionName: string; packageName: string };
      const parents = new Map<number, Parent>(
        lockFunctions.map((item): [number, Parent] => [
          Number(item.id),
          {
            functionName: item.name || item.action_name || '-',
            packageName: packageNames.get(String(item.module_id)) || '-',
          },
        ])
      );

      setAllLockSubFunctionData(
        transformLockSubFunctionData(apiData, parents)
      );
    } catch (error: any) {
      console.error('Error fetching lock sub function data:', error);
      setAllLockSubFunctionData([]);
      toast.error(`Failed to load lock sub function data: ${error.message}`, {
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchLockSubFunctionData();
  }, []);

  // Open edit popup when redirected from legacy /edit/:id route
  useEffect(() => {
    const editId = (location.state as { editLockSubFunctionId?: number } | null)?.editLockSubFunctionId;
    if (editId) {
      setEditingLockSubFunctionId(editId);
      setIsEditDialogOpen(true);
      navigate(location.pathname + location.search, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, location.search, navigate]);

useEffect(() => {
    navigate(`${location.pathname}?page=${currentPage}`, { replace: true });
  }, [currentPage]);

  const prevSearchRef = React.useRef('');
  useEffect(() => {
    if (debouncedSearchQuery !== prevSearchRef.current) {
      prevSearchRef.current = debouncedSearchQuery;
      setCurrentPage(1);
    }
  }, [debouncedSearchQuery]);

  // Filter and paginate data
  const filteredLockSubFunctionData = useMemo(() => {
    if (!allLockSubFunctionData || !Array.isArray(allLockSubFunctionData)) return [];
    
    return allLockSubFunctionData.filter(item => {
      if (!debouncedSearchQuery.trim()) return true;
      
      const searchLower = debouncedSearchQuery.toLowerCase();
      return (
        item.subFunctionName.toLowerCase().includes(searchLower) ||
        item.displayName.toLowerCase().includes(searchLower) ||
        item.parentFunction.toLowerCase().includes(searchLower) ||
        item.parentPackage.toLowerCase().includes(searchLower) ||
        item.createdOn.includes(debouncedSearchQuery)
      );
    });
  }, [allLockSubFunctionData, debouncedSearchQuery]);

  // Pagination calculations
  const totalItems = filteredLockSubFunctionData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentLockSubFunctionData = filteredLockSubFunctionData.slice(startIndex, endIndex);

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
  const renderRow = (lockSubFunction: LockSubFunctionItem) => ({
    actions: (
      <div className="flex items-center gap-2">
        {shouldShow("Lock Sub Function","update")&&(
        <button 
          onClick={() => handleEdit(lockSubFunction.id)} 
          className="p-1 text-blue-600 hover:bg-blue-50 rounded" 
          title="Edit"
        >
          <Edit className="w-4 h-4" />
        </button>)}
        {shouldShow("Lock Sub Function","show")&&(
        <button 
          onClick={() => handleView(lockSubFunction.id)} 
          className="p-1 text-green-600 hover:bg-green-50 rounded" 
          title="View"
        >
          <Eye className="w-4 h-4" />
        </button>
        )}
        {shouldShow("Lock Sub Function","destroy")&&(
        <button 
          onClick={() => handleDelete(lockSubFunction.id)} 
          className="p-1 text-black hover:bg-gray-100 rounded" 
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>)}
      </div>
    ),
    subFunctionName: (
      <div className="font-medium text-gray-900">{lockSubFunction.subFunctionName}</div>
    ),
    displayName: (
      <span className="text-sm text-gray-600">{lockSubFunction.displayName}</span>
    ),
    parentFunction: (
      <div className="text-sm font-medium text-gray-600">
        {lockSubFunction.parentFunction}
      </div>
    ),
    parentPackage: (
      <span className="text-sm text-gray-600">{lockSubFunction.parentPackage}</span>
    ),
    createdOn: (
      <span className="text-sm text-gray-600">{lockSubFunction.createdOn}</span>
    ),
    active: (
      <ActiveToggle
        active={lockSubFunction.active}
        disabled={!shouldShow("Lock Sub Function", "update")}
        label={lockSubFunction.subFunctionName}
        onToggle={async (next) => {
          await moduleService.setSubFunctionActive(lockSubFunction.id, next);
          setAllLockSubFunctionData((previous) =>
            previous.map((item) =>
              item.id === lockSubFunction.id ? { ...item, active: next } : item
            )
          );
        }}
      />
    )
  });

  const handleView = (id: number) => {
    console.log('View lock sub function:', id);
    navigate(`/settings/account/lock-sub-function/view/${id}`);
  };

  const handleEdit = (id: number) => {
    setEditingLockSubFunctionId(id);
    setIsEditDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this lock sub function?')) {
      try {
        await lockSubFunctionService.deleteLockSubFunction(id);
        setAllLockSubFunctionData(prev => prev.filter(item => item.id !== id));
        toast.success('Lock sub function deleted successfully!');
      } catch (error: any) {
        console.error('Error deleting lock sub function:', error);
        toast.error(`Failed to delete lock sub function: ${error.message}`);
      }
    }
  };

  const handleAdd = () => {
    setIsCreateDialogOpen(true);
  };

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#E5E0D3] text-brand flex items-center justify-center">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide uppercase">Lock Sub Function Management</h1>
            <p className="text-gray-600">Manage system lock sub functions and conditions</p>
          </div>
        </div>
      </header>

      <MatrixNoticeBanner level="Action" />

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
                      style={{ border: "2px solid #000000", borderTopColor: "transparent" }}
                    />
                    <span className="text-sm text-black">Loading ...</span>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="">
          <EnhancedTable
            data={currentLockSubFunctionData}
            columns={columns}
            renderRow={renderRow}
            storageKey="lock-sub-function-table"
            enableSearch={true}
            searchPlaceholder="Search lock sub functions..."
            onSearchChange={handleSearch}
            enableExport={false}
            exportFileName="lock-sub-function-data"
            leftActions={
              shouldShow("Lock Sub Function","create")&&(
              <Button 
                onClick={handleAdd} 
                className="fm-button-fix fm-button-brand px-4 py-2"
                variant="ghost"
              >
                <Plus className="w-4 h-4" />
                Add
              </Button>
       )}
            pagination={false}
            emptyMessage={
              debouncedSearchQuery
                ? `No activity actions match "${debouncedSearchQuery}"`
                : "No activity actions found for this organization"
            }
          />

          <ListPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            startIndex={startIndex}
            endIndex={endIndex}
            itemLabel="activity actions"
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Create Lock Sub Function Dialog */}
      <CreateLockSubFunctionDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onLockSubFunctionCreated={() => {
          setIsCreateDialogOpen(false);
          fetchLockSubFunctionData();
        }}
      />

      {/* Edit Lock Sub Function Dialog */}
      <EditLockSubFunctionDialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setEditingLockSubFunctionId(null);
        }}
        lockSubFunctionId={editingLockSubFunctionId}
        onLockSubFunctionUpdated={() => {
          setIsEditDialogOpen(false);
          setEditingLockSubFunctionId(null);
          fetchLockSubFunctionData();
        }}
      />
    </div>
  );
};
