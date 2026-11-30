import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import { Button } from "@/components/ui/button";
import { ColumnConfig } from "@/hooks/useEnhancedTable";
import { Switch } from "@/components/ui/switch";
import { Edit, Plus, X, ChevronDown, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store/store";
import {
  fetchProjectsTags,
  createProjectsTags,
  updateProjectsTags,
  deleteProjectsTags,
} from "@/store/slices/projectTagSlice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";

const columns: ColumnConfig[] = [
    {
    key: "tagName",
    label: "Tag Name",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
    key: "tagType",
    label: "Tag Type",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
    key: "createdOn",
    label: "Created On",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
    key: "status",
    label: "Status",
        sortable: false,
        draggable: true,
        defaultVisible: true,
    },
];

const tagTypeOptions = [
  { id: 1, name: "Product Tag" },
  { id: 2, name: "Client Tag" },
];

const ProjectTags = () => {
    const { shouldShow } = useDynamicPermissions();
    const dispatch = useDispatch<AppDispatch>();
    // @ts-ignore - store typing might lag slightly in IDE but slice is updated
  const { projectTags, loading } = useSelector(
    (state: RootState) => state.projectTags
  );

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
  const [tagName, setTagName] = useState("");
  const [selectedTagType, setSelectedTagType] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [showTagTypeDropdown, setShowTagTypeDropdown] = useState(false);
    const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
    dispatch(fetchProjectsTags({}));
    }, [dispatch]);

    const openAddDialog = () => {
        setIsEditMode(false);
    setTagName("");
    setSelectedTagType("");
        setEditingId(null);
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: any) => {
        setIsEditMode(true);
        setTagName(item.name || item.tagName);
        setSelectedTagType(item.tag_type || item.tagType);
        setEditingId(item.id);
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
    setTagName("");
    setSelectedTagType("");
        setEditingId(null);
        setShowTagTypeDropdown(false);
    };

    const handleSubmit = async () => {
        const trimmedName = tagName.trim();
        if (!trimmedName) {
      toast.error("Please enter tag name");
            return;
        }
        if (!selectedTagType) {
      toast.error("Please select tag type");
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                company_tag: {
                    name: trimmedName,
                    tag_type: selectedTagType,
          // Keep the existing status when editing; new tags start active
          active: isEditMode
            ? (projectTags.find((t: any) => t.id === editingId)?.active ?? true)
            : true,
        },
            };

            if (isEditMode && editingId) {
        await dispatch(
          updateProjectsTags({ id: editingId, data: payload })
        ).unwrap();
        dispatch(fetchProjectsTags({}));
        toast.success("Tag updated successfully");
            } else {
                await dispatch(createProjectsTags(payload)).unwrap();
        dispatch(fetchProjectsTags({}));
        toast.success("Tag created successfully");
            }

            closeDialog();
        } catch (error) {
      toast.error("Failed to create tag");
        } finally {
            setSubmitting(false);
        }
    };

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteProjectsTags(deleteId)).unwrap();
      toast.success("Tag deleted successfully");
      setDeleteId(null);
    } catch (error) {
      toast.error("Failed to delete tag");
    } finally {
      setIsDeleting(false);
        }
    };

    const handleToggleStatus = async (id: number) => {
        const item = projectTags.find((t: any) => t.id === id);
        if (!item) return;

    const currentActive =
      item.active !== undefined ? item.active : (item as any).isActive;
        const newActive = !currentActive;

        const payload = {
            company_tag: {
                name: item.name,
                tag_type: item.tag_type,
                active: newActive,
      },
        };

        try {
      // The slice updates this tag's state from the API response
            await dispatch(updateProjectsTags({ id, data: payload })).unwrap();
        } catch (error) {
            console.error("Failed to toggle status", error);
      toast.error("Failed to update status");
        }
    };

    const renderActions = (item: any) => {
        return (
            <div className="flex gap-2">
        {shouldShow("Project Tags", "update") && (
                <Button
                    size="sm"
                    variant="ghost"
                    className="p-1"
                    onClick={() => openEditDialog(item)}
                >
                    <Edit className="w-4 h-4" />
          </Button>
        )}
        <Button
                    size="sm"
                    variant="ghost"
                    className="p-1 text-red-500 hover:text-red-700"
                    onClick={() => handleDelete(item.id)}
                >
                    <Trash2 className="w-4 h-4" />
        </Button>
            </div>
    );
    };

    const renderCell = (item: any, columnKey: string) => {
        switch (columnKey) {
      case "tagName":
        return item.name || item.tagName || "-";
      case "tagType":
        return item.tag_type || item.tagType || "-";
      case "createdOn":
        return item.created_at
          ? new Date(item.created_at).toLocaleDateString()
          : item.createdOn || "-";
      case "status":
        const isActive =
          item.active !== undefined ? item.active : item.isActive;
                return (
                    <div className="flex items-center gap-2">
                        <Switch
                            checked={isActive}
                            onCheckedChange={() => handleToggleStatus(item.id)}
                        />
            <span className="text-sm">{isActive ? "Active" : "Inactive"}</span>
                    </div>
                );
            default:
                return item[columnKey] || "-";
        }
  };

    const leftActions = (
        <>
      {shouldShow("Project Tags", "create") && (
            <Button
                className="bg-[#C72030] hover:bg-[#A01020] text-white"
                onClick={openAddDialog}
            >
                <Plus className="w-4 h-4 mr-2" />
                Add
        </Button>
      )}
        </>
  );

    return (
        <div className="p-6">
            <EnhancedTable
                data={projectTags}
                columns={columns}
                renderActions={renderActions}
                renderCell={renderCell}
                leftActions={leftActions}
                pagination={true}
                pageSize={10}
                loading={loading}
            />

            {/* Dialog Modal */}
            {isDialogOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-8">
                        {/* Header */}
                        <div className="flex justify-between items-center mb-8">
                            <h2 className="text-2xl font-semibold">
                {isEditMode ? "Edit Tag" : "New Tag"}{" "}
                <span className="text-red-500">*</span>
                            </h2>
                            <button
                                onClick={closeDialog}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Form */}
                        <div className="space-y-6">
                            {/* Tag Name */}
                            <div>
                                <label className="block text-sm font-medium mb-2">
                                    Tag Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={tagName}
                                    onChange={(e) => setTagName(e.target.value)}
                                    placeholder="Tag Name"
                                    className="w-full px-4 py-3 border-2 border-gray-300 rounded focus:outline-none focus:border-blue-500 placeholder-gray-400"
                                    autoFocus
                                    onKeyPress={(e) => {
                    if (e.key === "Enter") {
                                            handleSubmit();
                                        }
                                    }}
                                />
                            </div>

                            {/* Tag Type Dropdown */}
                            <div>
                                <label className="block text-sm font-medium mb-2">
                                    Tag Type <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <button
                                        onClick={() => setShowTagTypeDropdown(!showTagTypeDropdown)}
                                        className="w-full px-4 py-3 border-2 border-gray-300 rounded text-left flex items-center justify-between hover:border-gray-400 focus:outline-none focus:border-blue-500"
                                    >
                                        <span className={selectedTagType ? 'text-base' : 'text-gray-400'}>
                                            {selectedTagType || 'Tag Type'}
                                        </span>
                                        <ChevronDown size={20} className="text-gray-400" />
                                    </button>
                                    {showTagTypeDropdown && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-gray-300 rounded shadow-lg z-10">
                                            {tagTypeOptions.map(type => (
                                                <button
                                                    key={type.id}
                                                    onClick={() => {
                                                        setSelectedTagType(type.name);
                                                        setShowTagTypeDropdown(false);
                                                    }}
                                                    className={`w-full text-left px-4 py-3 border-b last:border-b-0 ${selectedTagType === type.name
                                                        ? 'bg-red-600 text-white'
                                                        : 'hover:bg-gray-100'
                                                        }`}
                                                >
                                                    {type.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 justify-end pt-4">
                <Button variant="outline" onClick={closeDialog}>
                                    Cancel
                                </Button>
                                <Button
                                    className="bg-[#C72030] hover:bg-[#A01020] text-white"
                                    onClick={handleSubmit}
                                >
                  {isEditMode ? "Update" : "Save"}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tag</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this tag? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-brand hover:bg-brand-hover text-white"
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProjectTags;
