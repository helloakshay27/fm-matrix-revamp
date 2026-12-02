import React, { useEffect, useMemo, useState } from "react";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { moduleService, LockModule } from "@/services/moduleService";
import { CreateModuleDialog } from "./CreateModuleDialog";
import { EditModuleDialog } from "./EditModuleDialog";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";
import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import { ColumnConfig } from "@/hooks/useEnhancedTable";
import {
  LockModuleFilterDialog,
  type LockModuleFilters,
} from "@/components/LockModuleFilterDialog";
import { ListPagination } from "@/components/settings/ListPagination";
import { ActiveToggle } from "@/components/settings/ActiveToggle";
import { MatrixNoticeBanner } from "@/components/settings/MatrixNoticeBanner";

const columns: ColumnConfig[] = [
  { key: "name", label: "Name", sortable: true, defaultVisible: true },
  {
    key: "show_name",
    label: "Display Name",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "abbreviation",
    label: "Abbreviation",
    sortable: true,
    defaultVisible: true,
  },
  { key: "phase", label: "Phase", sortable: true, defaultVisible: true },
  {
    key: "module_type",
    label: "Module Type",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "sub_packages",
    label: "Sub-packages",
    sortable: true,
    defaultVisible: true,
  },
  { key: "rate", label: "Rate", sortable: true, defaultVisible: true },
  { key: "status", label: "Enable / discard", sortable: true, defaultVisible: true },
];

const ITEMS_PER_PAGE = 15;

const emptyFilters: LockModuleFilters = {
  name: "",
  displayName: "",
  abbreviation: "",
  moduleType: "",
  status: "",
};

export const LockModuleList = () => {
  const { shouldShow } = useDynamicPermissions();
  const [modules, setModules] = useState<LockModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<LockModuleFilters>(emptyFilters);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedModule, setSelectedModule] = useState<LockModule | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchModules = async () => {
    try {
      setLoading(true);
      const data = await moduleService.fetchModules();
      setModules(data);
    } catch (error) {
      console.error("Error fetching modules:", error);
      toast.error("Failed to load modules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  const filteredModules = useMemo(() => {
    return modules.filter((module) => {
      const name = String(module.name || "").toLowerCase();
      const showName = String(module.show_name || "").toLowerCase();
      const abbreviation = String(module.abbreviation || "").toLowerCase();
      const moduleType = String(module.module_type || "").toLowerCase();
      const status = module.active ? "active" : "inactive";

      if (filters.name && !name.includes(filters.name.toLowerCase())) {
        return false;
      }
      if (
        filters.displayName &&
        !showName.includes(filters.displayName.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.abbreviation &&
        !abbreviation.includes(filters.abbreviation.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.moduleType &&
        !moduleType.includes(filters.moduleType.toLowerCase())
      ) {
        return false;
      }
      if (filters.status && status !== filters.status.toLowerCase()) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          name.includes(q) ||
          showName.includes(q) ||
          abbreviation.includes(q) ||
          moduleType.includes(q) ||
          status.includes(q) ||
          String(module.rate || "")
            .toLowerCase()
            .includes(q)
        );
      }

      return true;
    });
  }, [modules, filters, searchTerm]);

  // Page 1 whenever the result set changes underneath the pager.
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filters]);

  const totalItems = filteredModules.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const pagedModules = useMemo(
    () => filteredModules.slice(startIndex, endIndex),
    [filteredModules, startIndex, endIndex]
  );

  const handleToggleActive = async (module: LockModule, next: boolean) => {
    if (!module.id) throw new Error("This package has no id");
    await moduleService.setModuleActive(module.id, next);
    setModules((previous) =>
      previous.map((candidate) =>
        candidate.id === module.id ? { ...candidate, active: next } : candidate
      )
    );
  };

  const handleEditModule = (module: LockModule) => {
    setSelectedModule(module);
    setEditDialogOpen(true);
  };

  const handleDeleteModule = async (module: LockModule) => {
    if (!module.id) return;

    if (
      !confirm(`Are you sure you want to delete the module "${module.name}"?`)
    ) {
      return;
    }

    try {
      await moduleService.deleteModule(module.id);
      toast.success("Module deleted successfully");
      fetchModules();
    } catch (error) {
      console.error("Error deleting module:", error);
      toast.error("Failed to delete module");
    }
  };

  const handleModuleCreated = () => {
    fetchModules();
    setCreateDialogOpen(false);
  };

  const handleModuleUpdated = () => {
    fetchModules();
    setEditDialogOpen(false);
    setSelectedModule(null);
  };

  const handleApplyFilters = (nextFilters: LockModuleFilters) => {
    setFilters(nextFilters);
  };

  const handleResetFilters = () => {
    setFilters(emptyFilters);
  };

  const renderActions = (module: LockModule) => (
    <div className="flex items-center justify-center gap-2">
      {shouldShow("Lock Module", "update") && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleEditModule(module)}
          className="h-8 w-8 p-0 hover:bg-gray-100"
        >
          <Edit className="h-4 w-4" />
        </Button>
      )}
      {shouldShow("Lock Module", "destroy") && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleDeleteModule(module)}
          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );

  const renderCell = (module: LockModule, columnKey: string) => {
    switch (columnKey) {
      case "name":
        return <span className="font-medium">{module.name}</span>;
      case "show_name":
        return module.show_name || "-";
      case "abbreviation":
        return (
          <Badge variant="outline" className="text-xs">
            {module.abbreviation || "-"}
          </Badge>
        );
      case "phase":
        return module.lock_phase?.name || "-";
      case "module_type":
        return module.module_type || "-";
      case "sub_packages":
        return module.lock_functions?.length ?? 0;
      case "status":
        return (
          <ActiveToggle
            active={Boolean(module.active)}
            disabled={!shouldShow("Lock Module", "update")}
            label={module.show_name || module.name || "Package"}
            onToggle={(next) => handleToggleActive(module, next)}
          />
        );
      case "rate":
        return module.rate
          ? `${module.rate}${module.rate_type ? ` (${module.rate_type})` : ""}`
          : "-";
      default:
        return (module as unknown as Record<string, unknown>)[columnKey] != null
          ? String((module as unknown as Record<string, unknown>)[columnKey])
          : "-";
    }
  };

  const leftActions = shouldShow("Lock Module", "create") ? (
    <Button
      onClick={() => setCreateDialogOpen(true)}
      className="bg-[#1a1a18] hover:bg-[#12100e] text-white h-9 px-4 text-sm font-medium"
    >
      <Plus className="w-4 h-4 mr-2" />
      Add Module
    </Button>
  ) : null;

  return (
    <div className="space-y-6 p-4 lg:p-6">
      <h1 className="text-xl lg:text-2xl font-bold text-[#1a1a1a]">
        Lock Modules
      </h1>

      <MatrixNoticeBanner level="Package" />

      <EnhancedTable
        data={pagedModules}
        columns={columns}
        renderCell={renderCell}
        renderActions={renderActions}
        leftActions={leftActions}
        storageKey="lock-modules-table"
        emptyMessage={
          searchTerm || Object.values(filters).some(Boolean)
            ? "No modules found matching your search"
            : "No modules found"
        }
        loading={loading}
        loadingMessage="Loading modules..."
        enableSearch
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search modules by name, abbreviation, or display name..."
        disableClientSearch
        onFilterClick={() => setShowFilters(true)}
        hideTableExport={true}
        getItemId={(module) => String(module.id)}
      />

      <ListPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        startIndex={startIndex}
        endIndex={endIndex}
        itemLabel="packages"
        onPageChange={setCurrentPage}
      />

      <LockModuleFilterDialog
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onApplyFilters={handleApplyFilters}
        onResetFilters={handleResetFilters}
      />

      <CreateModuleDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onModuleCreated={handleModuleCreated}
      />

      {selectedModule && (
        <EditModuleDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          module={selectedModule}
          onModuleUpdated={handleModuleUpdated}
        />
      )}
    </div>
  );
};
