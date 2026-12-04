import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { renderGroupedUserCheckboxList } from "@/components/GroupedUserCheckboxList";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ActiveTimer } from "@/pages/ProjectTaskDetails";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { ColumnConfig } from "@/hooks/useEnhancedTable";
import { useAppDispatch } from "@/store/hooks";
import {
    createProjectTask,
    editProjectTask,
    resetUserAvailability,
    updateTaskStatus,
} from "@/store/slices/projectTasksSlice";
import { updateSprint, fetchSprints } from "@/store/slices/sprintSlice";
import {
    useTasks,
    useChangeTaskStatus,
    useCreateTask,
    useUpdateTaskCompletion,
    useDeleteTask,
    useImportTasks,
} from "@/hooks/useTasks";
import { useDebounce } from "@/hooks/useDebounce";
import {
    ChartNoAxesColumn,
    ChartNoAxesGantt,
    ChevronDown,
    Eye,
    List,
    Plus,
    X,
    Search,
    ChevronRight,
    Play,
    Pause,
    ArrowLeft,
    Calendar as CalendarIcon,
} from "lucide-react";
import {
    useEffect,
    useState,
    useRef,
    forwardRef,
    useCallback,
    type ReactNode,
} from "react";
import { cache } from "@/utils/cacheUtils";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
    Dialog,
    DialogContent,
    MenuItem,
    Select,
    Slide,
    TextField,
    Switch,
    FormControl,
} from "@mui/material";
import { toast } from "sonner";
import ProjectTaskCreateModal from "@/components/ProjectTaskCreateModal";
import TaskManagementKanban from "@/components/TaskManagementKanban";
import { usePATMEvents } from "@/components/PostHogPATMEvents";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { TransitionProps } from "@mui/material/transitions";
import { useLayout } from "@/contexts/LayoutContext";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";
import clsx from "clsx";
import axios from "axios";
import { baseClient } from "@/utils/withoutTokenBase";
import { SelectionPanel } from "@/components/water-asset-details/PannelTab";
import { CommonImportModal } from "@/components/CommonImportModal";
import TasksGanttChart from "@/components/TasksGanttChart";
import { useSearchParams } from "react-router-dom";

const Transition = forwardRef(function Transition(
    props: TransitionProps & { children: React.ReactElement },
    ref: React.Ref<unknown>
) {
    return <Slide direction="left" ref={ref} {...props} />;
});

const columns: ColumnConfig[] = [
    {
        key: "actions",
        label: "Actions",
        sortable: false,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "id",
        label: "Task ID",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "title",
        label: "Task Title",
        sortable: true,
        draggable: true,
        defaultVisible: true,
        width: 320, // shows truncated on first load; user can still drag to resize
    },
    {
        key: "project_management_title",
        label: "Project",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "milestone_title",
        label: "Milestone",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "status",
        label: "Status",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "workflowStatus",
        label: "Workflow Status",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "responsible",
        label: "Responsible Person",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "created_by",
        label: "Created By",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "expected_start_date",
        label: "Start Date",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "target_date",
        label: "End Date",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "duration",
        label: "Time Left",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "subtasks",
        label: "Subtasks",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "issues",
        label: "Issues",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "priority",
        label: "Priority",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "predecessor",
        label: "Predecessor",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "successor",
        label: "Successor",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "completion_percentage",
        label: "Completion Percentage",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
];

const STATUS_OPTIONS = [
    {
        value: "all",
        label: "All",
    },
    {
        value: "open",
        label: "Open",
        color: "bg-[#c85e68]",
    },
    {
        value: "in_progress",
        label: "In Progress",
        color: "bg-yellow-500",
    },
    {
        value: "completed",
        label: "Completed",
        color: "bg-green-400",
    },
    {
        value: "on_hold",
        label: "On Hold",
        color: "bg-grey-500",
    },
    {
        value: "overdue",
        label: "Overdue",
        color: "bg-red-500",
    },
];

// Map frontend column keys to backend field names
const COLUMN_TO_BACKEND_MAP: Record<string, string> = {
    id: "id",
    title: "title",
    status: "status",
    workflowStatus: "project_status_id",
    responsible: "responsible_person_id",
    created_by: "created_by",
    expected_start_date: "expected_start_date",
    target_date: "target_date",
    duration: "target_date",
    subtasks: "total_sub_tasks",
    issues: "total_issues",
    priority: "priority",
    predecessor: "predecessor_task",
    successor: "successor_task",
    completion_percentage: "completion_percent",
};

// Matches the priority options in ProjectTaskCreateModal.tsx/ProjectTaskEditModal.tsx
const PRIORITY_LABELS: Record<string, string> = {
    P1: "Q1: Urgent & Important",
    P2: "Q2: Important, Not Urgent",
    P3: "Q3: Urgent, Not Important",
    P4: "Q4: Not Urgent or Important",
};

// Utility function to calculate duration between two dates (matching task_management)
const calculateDuration = (
    start: string | undefined,
    end: string | undefined
): { text: string; isOverdue: boolean } => {
    // If end date is missing, return N/A
    if (!end) return { text: "N/A", isOverdue: false };

    const now = new Date();
    // Use provided start date or today if not provided
    const startDate = start ? new Date(start) : now;
    const endDate = new Date(end);

    // Set end date to end of the day
    endDate.setHours(23, 59, 59, 999);

    // Check if task hasn't started yet
    if (now < startDate) {
        return { text: "Not started", isOverdue: false };
    }

    // Calculate time differences (use absolute value to show overdue time)
    const diffMs = endDate.getTime() - now.getTime();
    const absDiffMs = Math.abs(diffMs);
    const isOverdue = diffMs <= 0;

    // Calculate time differences
    const seconds = Math.floor(absDiffMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    const remainingHours = hours % 24;
    const remainingMinutes = minutes % 60;
    const remainingSeconds = seconds % 60;

    const timeStr = `${days > 0 ? days + "d " : "0d "}${remainingHours > 0 ? remainingHours + "h " : "0h "}${remainingMinutes > 0 ? remainingMinutes + "m " : "0m"}`;
    return {
        text: isOverdue ? `${timeStr}` : timeStr,
        isOverdue: isOverdue,
    };
};

// Countdown timer component with real-time updates
const CountdownTimer = ({
    startDate,
    targetDate,
}: {
    startDate?: string;
    targetDate?: string;
}) => {
    const [countdown, setCountdown] = useState(
        calculateDuration(startDate, targetDate)
    );

    useEffect(() => {
        const interval = setInterval(() => {
            setCountdown(calculateDuration(startDate, targetDate));
        }, 1000);

        return () => clearInterval(interval);
    }, [targetDate, startDate]);

    const textColor = countdown.isOverdue ? "text-red-600" : "text-[#029464]";
    return (
        <div className={`text-left ${textColor} text-[12px]`}>{countdown.text}</div>
    );
};

// Validation helper for date ranges
const validateDateRange = (
    startDate: string,
    endDate: string
): { valid: boolean; error?: string } => {
    if (!startDate) return { valid: false, error: "Start date is required" };
    if (!endDate) return { valid: false, error: "End date is required" };

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
        return { valid: false, error: "End date must be after start date" };
    }

    return { valid: true };
};

// Date <-> "YYYY-MM-DD" helpers for the date range filter
const formatDateToYMD = (date: Date): string => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const parseYMDToDate = (value: string): Date | null => {
    if (!value) return null;
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
};

// "yyyy-MM-dd" -> "MM/DD/YYYY" for the date range input display
const formatYMDToDisplay = (value: string): string => {
    if (!value) return "";
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
};

const statusOptions = [
    { value: "open", label: "Open" },
    { value: "in_progress", label: "In Progress" },
    { value: "on_hold", label: "On Hold" },
    { value: "completed", label: "Completed" },
    { value: "overdue", label: "Overdue" },
];

// Pause Reason Modal Component
const PauseReasonModal = ({
    isOpen,
    onClose,
    onSubmit,
    onEndTask,
    isLoading,
    taskId,
}) => {
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setReason("");
        }
    }, [isOpen]);

    const handleSubmit = () => {
        if (!reason.trim()) {
            toast.error("Please enter a reason for pausing the task");
            return;
        }
        onSubmit(reason, taskId);
    };

    const handleEndTask = () => {
        if (!reason.trim()) {
            toast.error("Please enter a reason for ending the task");
            return;
        }
        onEndTask(reason, taskId);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 w-full max-w-[30rem] mx-4">
                <h2 className="fm-button-fix fm-button-brand px-4 py-2">
                    Reason for Pause/End
                </h2>

                <div className="mb-6">
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Enter reason..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                        rows={4}
                        disabled={isLoading}
                    />
                </div>

                <div className="flex gap-3 justify-between">
                    <Button
                        onClick={handleEndTask}
                        disabled={isLoading}
                        className="fm-button-fix fm-button-brand px-4 py-2"
                    >
                        {isLoading ? "Submitting..." : "End Task"}
                    </Button>
                    <div className="flex items-center gap-3">
                        <Button variant="outline" onClick={onClose} disabled={isLoading}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={isLoading}
                            className="fm-button-fix fm-button-brand px-4 py-2"
                        >
                            {isLoading ? "Submitting..." : "Pause Task"}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Responsible Person Change Modal Component
const ResponsiblePersonReasonModal = ({
    isOpen,
    onClose,
    onSubmit,
    isLoading,
    taskId,
    pendingResponsiblePersonId = null,
    users = [],
}: any) => {
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setReason("");
        }
    }, [isOpen]);

    const handleSubmit = () => {
        if (!reason.trim()) {
            toast.error("Please enter a reason for changing the responsible person");
            return;
        }
        if (taskId && pendingResponsiblePersonId) {
            onSubmit(reason, taskId, pendingResponsiblePersonId);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 w-full max-w-[30rem] mx-4">
                <h2 className="text-lg font-semibold mb-4 text-gray-800">
                    Reason for Responsible Person Change
                </h2>

                <div className="mb-6">
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Enter reason for changing responsible person..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        rows={4}
                        disabled={isLoading}
                    />
                </div>

                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isLoading}
                    >
                        {isLoading ? "Submitting..." : "Change Responsible Person"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

// Hold Reason Modal Component
const HoldReasonModal = ({ isOpen, onClose, onSubmit, isLoading, taskId }) => {
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setReason("");
        }
    }, [isOpen]);

    const handleSubmit = () => {
        if (!reason.trim()) {
            toast.error("Please enter a reason for putting the task on hold");
            return;
        }
        onSubmit(reason, taskId);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 w-full max-w-[30rem] mx-4">
                <h2 className="text-lg font-semibold mb-4 text-gray-800">
                    Reason for Hold
                </h2>

                <div className="mb-6">
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Enter reason for putting task on hold..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                        rows={4}
                        disabled={isLoading}
                    />
                </div>

                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isLoading}
                    >
                        {isLoading ? "Submitting..." : "Put on Hold"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

// Overdue Reason Modal Component
const OverdueReasonModal = ({ isOpen, onClose, onSubmit, isLoading }) => {
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setReason("");
        }
    }, [isOpen]);

    const handleSubmit = () => {
        if (!reason.trim()) {
            toast.error("Please enter a reason for the overdue task");
            return;
        }
        onSubmit(reason);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 w-full max-w-[30rem] mx-4">
                <h2 className="text-lg font-semibold mb-4 text-gray-800">
                    Reason for Overdue
                </h2>

                <div className="mb-6">
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Enter reason for overdue..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                        rows={4}
                        disabled={isLoading}
                    />
                </div>

                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className="fm-button-fix fm-button-brand px-4 py-2"
                    >
                        {isLoading ? "Submitting..." : "Submit"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

// Generic Confirmation Modal Component (status changes, starting a task, etc.)
const ConfirmationModal = ({
    isOpen,
    onClose,
    onConfirm,
    isLoading,
    title,
    message,
    loadingLabel = "Updating...",
}: {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isLoading: boolean;
    title: string;
    message: ReactNode;
    loadingLabel?: string;
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 w-full max-w-[30rem] mx-4">
                <h2 className="text-lg font-semibold mb-4 text-gray-800">{title}</h2>

                <p className="text-sm text-gray-600 mb-6">{message}</p>

                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="fm-button-fix fm-button-brand px-4 py-2"
                    >
                        {isLoading ? loadingLabel : "Confirm"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

const AddToSprintModal = ({
    isOpen,
    onClose,
    sprints,
    selectedSprintId,
    setSelectedSprintId,
    onSubmit,
    isLoading,
}: any) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 w-full max-w-[30rem] mx-4">
                <h2 className="text-lg font-semibold mb-4 text-gray-800">
                    Add to Sprint
                </h2>
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Sprint
                    </label>
                    <Select
                        value={selectedSprintId}
                        onChange={(e) => setSelectedSprintId(e.target.value as string)}
                        displayEmpty
                        fullWidth
                        size="small"
                        variant="outlined"
                    >
                        <MenuItem value="">
                            <em>Select a sprint</em>
                        </MenuItem>
                        {sprints.map((sprint: any) => (
                            <MenuItem key={sprint.id} value={String(sprint.id)}>
                                {sprint.name || sprint.title}
                            </MenuItem>
                        ))}
                    </Select>
                </div>
                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={onSubmit}
                        disabled={isLoading}
                        className="bg-[#C72030] text-white hover:bg-[#A01020] disabled:opacity-50"
                    >
                        {isLoading ? "Adding..." : "Add to Sprint"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

const ProjectTasksPage = () => {
    const { setCurrentSection } = useLayout();
    const [searchParams, setSearchParams] = useSearchParams();
    const { shouldShow } = useDynamicPermissions();
    const patmEvents = usePATMEvents();

    useEffect(() => {
        patmEvents.onTaskListViewed();
    }, [patmEvents]);

    const view = localStorage.getItem("selectedView");
    const urlToken = searchParams.get("token");
    const urlOrgId = searchParams.get("org_id");
    const urlUserId = searchParams.get("user_id");

    useEffect(() => {
        const type = searchParams.get("type");

        if (type === "create") {
            setOpenTaskModal(true);

            // âœ… Remove only "type" param
            const newParams = new URLSearchParams(searchParams);
            newParams.delete("type");

            setSearchParams(newParams, { replace: true }); // ðŸ”¥ important
        }
    }, [searchParams, setSearchParams]);

    // Initialize mobile token, org_id, and user_id from URL if available
    useEffect(() => {
        if (urlToken) {
            sessionStorage.setItem("mobile_token", urlToken);
            localStorage.setItem("token", urlToken);
        }
        if (urlOrgId) {
            sessionStorage.setItem("org_id", urlOrgId);
        }
        if (urlUserId) {
            sessionStorage.setItem("user_id", urlUserId);
        }
    }, [urlToken, urlOrgId, urlUserId]);

    // Determine token source: prefer sessionStorage (mobile) over localStorage (web)
    const token =
        sessionStorage.getItem("mobile_token") || localStorage.getItem("token");

    // For baseUrl: use localStorage for web, or will be resolved by baseClient for mobile
    let baseUrl = localStorage.getItem("baseUrl");

    // If mobile flow and no baseUrl, will be resolved by baseClient interceptor
    if (!baseUrl && urlToken) {
        console.log(
            "ðŸ“± Mobile flow detected - baseUrl will be resolved by baseClient interceptor"
        );
    }

    useEffect(() => {
        setCurrentSection(
            view === "admin" ? "Value Added Services" : "Project Task"
        );
    }, [setCurrentSection]);

    const { id: projectId, mid } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();

    const [users, setUsers] = useState([]);
    const [projectName, setProjectName] = useState<string>("");
    const [milestoneName, setMilestoneName] = useState<string>("");
    const [openTaskModal, setOpenTaskModal] = useState(false);
    const [selectedView, setSelectedView] = useState<"Kanban" | "List" | "Gantt">(() => {
        const saved = localStorage.getItem("taskPageViewPreference");
        return (saved as "Kanban" | "List" | "Gantt") || "List";
    });
    const [isOpen, setIsOpen] = useState(false);
    const [openStatusOptions, setOpenStatusOptions] = useState(false);
    const [selectedFilterOption, setSelectedFilterOption] = useState("all");
    const [statuses, setStatuses] = useState([]);
    const [taskType, setTaskType] = useState<"all" | "my">(() => {
        const urlTaskType = searchParams.get("task_type");
        if (urlTaskType === "all" || urlTaskType === "my") {
            return urlTaskType;
        }
        // Fallback to path-based logic on initial load
        const path = location.pathname;
        if (path.includes("/projects/") && path.includes("/milestones/")) {
            return "all";
        } else if (path === "/vas/tasks") {
            return "my";
        }
        return "all";
    });
    const [currentPage, setCurrentPage] = useState(() => {
        const urlPage = Number(searchParams.get("page"));
        return urlPage > 0 ? urlPage : 1;
    });
    const [searchTerm, setSearchTerm] = useState<string>("");
    const debouncedSearchTerm = useDebounce(searchTerm, 500);

    // Sorting state
    const [sortColumn, setSortColumn] = useState<string | null>(null);
    const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>(
        null
    );

    // Import modal state
    const [showActionPanel, setShowActionPanel] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    // Filter Modal State
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
    const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
    const [selectedResponsible, setSelectedResponsible] = useState<number[]>([]);
    const [selectedCreators, setSelectedCreators] = useState<number[]>([]);
    const [selectedProjects, setSelectedProjects] = useState<number[]>([]);
    const [selectedWorkflowStatus, setSelectedWorkflowStatus] = useState<
        string[]
    >([]);
    const [selectedTags, setSelectedTags] = useState<any[]>([]);
    const [dates, setDates] = useState({
        startDate: "",
        endDate: "",
        completedAt: "",
    });
    const [dateRangeFilter, setDateRangeFilter] = useState({
        startDate: "",
        endDate: "",
    });
    // Snapshot of the advanced filters actually applied to the API query.
    // The selection state above changes live as the user interacts with the
    // filter modal; this only updates on "Apply"/"Clear" so the API isn't
    // called on every checkbox/date change.
    const [appliedAdvancedFilters, setAppliedAdvancedFilters] = useState({
        selectedStatuses: [] as string[],
        selectedResponsible: [] as number[],
        selectedCreators: [] as number[],
        selectedProjects: [] as number[],
        selectedWorkflowStatus: [] as string[],
        selectedTags: [] as any[],
        dates: { startDate: "", endDate: "", completedAt: "" },
        dateRangeFilter: { startDate: "", endDate: "" },
    });
    const [isDateRangePickerOpen, setIsDateRangePickerOpen] = useState(false);
    const [projectOptions, setProjectOptions] = useState<any[]>([]);
    const [tags, setTags] = useState<any[]>([]);
    const [dropdowns, setDropdowns] = useState({
        status: false,
        workflowStatus: false,
        responsiblePerson: false,
        createdBy: false,
        project: false,
        tags: false,
        completedAt: false,
        dateRange: false,
    });
    const [searchTerms, setSearchTerms] = useState({
        status: "",
        workflowStatus: "",
        responsiblePerson: "",
        createdBy: "",
        project: "",
        tags: "",
    });

    // Pause Modal State
    const [isPauseModalOpen, setIsPauseModalOpen] = useState(false);
    const [pauseTaskId, setPauseTaskId] = useState<number | null>(null);
    const [isPauseLoading, setIsPauseLoading] = useState(false);

    // Hold Reason Modal State
    const [isHoldModalOpen, setIsHoldModalOpen] = useState(false);
    const [holdTaskId, setHoldTaskId] = useState<number | null>(null);
    const [isHoldLoading, setIsHoldLoading] = useState(false);

    // Responsible Person Change Modal State
    const [isResponsibleModalOpen, setIsResponsibleModalOpen] = useState(false);
    const [responsibleTaskId, setResponsibleTaskId] = useState<number | null>(
        null
    );
    const [pendingResponsiblePersonId, setPendingResponsiblePersonId] = useState<
        number | null
    >(null);
    const [isResponsibleLoading, setIsResponsibleLoading] = useState(false);

    // Overdue Reason Modal State
    const [isOverdueModalOpen, setIsOverdueModalOpen] = useState(false);
    const [overdueTaskId, setOverdueTaskId] = useState<number | null>(null);
    const [pendingCompletionPercentage, setPendingCompletionPercentage] =
        useState<number>(0);
    const [isOverdueLoading, setIsOverdueLoading] = useState(false);
    const [pendingStatusChange, setPendingStatusChange] = useState<{
        id: number;
        status: string;
    } | null>(null);

    // Status Change Confirmation Modal State (every other status change)
    const [isStatusConfirmOpen, setIsStatusConfirmOpen] = useState(false);
    const [isStatusConfirmLoading, setIsStatusConfirmLoading] = useState(false);
    const [pendingDirectStatusChange, setPendingDirectStatusChange] = useState<{
        id: number;
        status: string;
    } | null>(null);

    // Play (Start) Confirmation Modal State
    const [isPlayConfirmOpen, setIsPlayConfirmOpen] = useState(false);
    const [isPlayConfirmLoading, setIsPlayConfirmLoading] = useState(false);
    const [pendingPlayTaskId, setPendingPlayTaskId] = useState<number | null>(
        null
    );

    // Row selection state
    const [selectedItems, setSelectedItems] = useState<string[]>([]);

    // Add to Sprint state
    const [isAddToSprintModalOpen, setIsAddToSprintModalOpen] = useState(false);
    const [sprints, setSprints] = useState<any[]>([]);
    const [selectedSprintId, setSelectedSprintId] = useState<string>("");
    const [isAddingToSprint, setIsAddingToSprint] = useState(false);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedItems(tasks.map((t: any) => String(t.id)));
        } else {
            setSelectedItems([]);
        }
    };

    const handleSelectItem = (itemId: string, checked: boolean) => {
        if (checked) {
            setSelectedItems((prev) => [...prev, itemId]);
        } else {
            setSelectedItems((prev) => prev.filter((id) => id !== itemId));
        }
    };

    const fetchSprintsList = useCallback(async () => {
        try {
            const user_id = localStorage.getItem("userId")
            const result = await dispatch(fetchSprints({ token, baseUrl })).unwrap();
            const list =
                result?.sprints ||
                result?.data?.sprints ||
                (Array.isArray(result) ? result : []);
            setSprints(list);
        } catch (error) {
            console.error("Failed to fetch sprints:", error);
        }
    }, [dispatch, token, baseUrl]);

    const handleAddToSprintSubmit = async () => {
        if (!selectedSprintId) {
            toast.error("Please select a sprint");
            return;
        }
        setIsAddingToSprint(true);
        try {
            const result = await dispatch(
                updateSprint({
                    token,
                    baseUrl,
                    id: selectedSprintId,
                    data: { sprint: { task_ids: selectedItems.map(Number) } },
                })
            ).unwrap();

            const createdTaskIds: number[] = result?.created_task_ids || [];
            const createdIssueIds: number[] = result?.created_issue_ids || [];
            const existingTaskIds: number[] = result?.existing_task_ids || [];
            const existingIssueIds: number[] = result?.existing_issue_ids || [];
            const notAddedTasks: Array<{
                task_id: number;
                project_management_title?: string;
                message: string;
            }> = result?.not_added_tasks || [];
            const notAddedIssues: Array<{ issue_id: number; message: string }> =
                result?.not_added_issues || [];

            if (createdTaskIds.length > 0 || createdIssueIds.length > 0) {
                const parts: string[] = [];
                if (createdTaskIds.length > 0) parts.push(`${createdTaskIds.length} task(s)`);
                if (createdIssueIds.length > 0) parts.push(`${createdIssueIds.length} issue(s)`);
                toast.success(`${parts.join(" and ")} added to sprint successfully`);
            }

            if (existingTaskIds.length > 0) {
                toast.warning(
                    `Task${existingTaskIds.length > 1 ? "s" : ""} T-${existingTaskIds.join(", T-")} already added to this sprint`
                );
            }
            if (existingIssueIds.length > 0) {
                toast.warning(
                    `Issue${existingIssueIds.length > 1 ? "s" : ""} ${existingIssueIds.join(", ")} already added to this sprint`
                );
            }

            notAddedTasks.forEach((t) => {
                toast.error(
                    `T-${t.task_id}${t.project_management_title ? ` (${t.project_management_title})` : ""}: ${t.message}`
                );
            });
            notAddedIssues.forEach((i) => {
                toast.error(`Issue ${i.issue_id}: ${i.message}`);
            });

            setIsAddToSprintModalOpen(false);
            setSelectedSprintId("");
            setSelectedItems([]);
        } catch (error) {
            toast.error("Failed to add tasks to sprint");
        } finally {
            setIsAddingToSprint(false);
        }
    };

    const viewDropdownRef = useRef<HTMLDivElement>(null);
    const statusDropdownRef = useRef<HTMLDivElement>(null);
    const filterModalRef = useRef<HTMLDivElement>(null);

    /**
     * Helper function to update URL query parameters
     * Deletes params if value is null/undefined/empty array
     */
    const updateQueryParams = useCallback(
        (updates: Record<string, any>, replace = false) => {
            const params = new URLSearchParams(searchParams);

            Object.entries(updates).forEach(([key, value]) => {
                if (
                    value === undefined ||
                    value === null ||
                    value === "" ||
                    (Array.isArray(value) && value.length === 0)
                ) {
                    params.delete(key);
                } else if (Array.isArray(value)) {
                    // Remove old array params
                    for (const [paramKey] of params) {
                        if (paramKey.startsWith(key)) {
                            params.delete(paramKey);
                        }
                    }
                    // Add new array values
                    value.forEach((val) => {
                        params.append(key, String(val));
                    });
                } else {
                    params.set(key, String(value));
                }
            });

            setSearchParams(params, { replace });
        },
        [searchParams, setSearchParams]
    );

    useEffect(() => {
        const urlStatuses = searchParams.getAll("status");
        const urlResponsible = searchParams.getAll("responsible");
        const urlCreators = searchParams.getAll("created_by");
        const urlProjects = searchParams.getAll("project");
        const urlWorkflowStatus = searchParams.getAll("workflow_status");
        const urlTags = searchParams.getAll("tags");
        const urlCompletedAt = searchParams.get("completed_at") || "";
        const urlDateRangeStart = searchParams.get("date_range_start") || "";
        const urlDateRangeEnd = searchParams.get("date_range_end") || "";

        setSelectedStatuses(urlStatuses);
        setSelectedResponsible(urlResponsible.map(Number));
        setSelectedCreators(urlCreators.map(Number));
        setSelectedProjects(urlProjects.map(Number));
        setSelectedWorkflowStatus(urlWorkflowStatus);
        setSelectedTags(urlTags.map(Number));
        setDates((prev) => ({ ...prev, completedAt: urlCompletedAt }));
        setDateRangeFilter({
            startDate: urlDateRangeStart,
            endDate: urlDateRangeEnd,
        });

        setAppliedAdvancedFilters({
            selectedStatuses: urlStatuses,
            selectedResponsible: urlResponsible.map(Number),
            selectedCreators: urlCreators.map(Number),
            selectedProjects: urlProjects.map(Number),
            selectedWorkflowStatus: urlWorkflowStatus,
            selectedTags: urlTags.map(Number),
            dates: { startDate: "", endDate: "", completedAt: urlCompletedAt },
            dateRangeFilter: {
                startDate: urlDateRangeStart,
                endDate: urlDateRangeEnd,
            },
        });

        const urlView = (searchParams.get("view") || "List") as "Kanban" | "List" | "Gantt";
        if (urlView !== selectedView) {
            setSelectedView(urlView);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams.toString()]);

    // Sync view preference to URL and localStorage
    useEffect(() => {
        localStorage.setItem("taskPageViewPreference", selectedView);
        updateQueryParams({ view: selectedView }, true);
    }, [selectedView, updateQueryParams]);

    // Sync taskType to URL
    useEffect(() => {
        updateQueryParams({ task_type: taskType }, true);
    }, [taskType, updateQueryParams]);

    // Sync currentPage to URL
    useEffect(() => {
        updateQueryParams({ page: currentPage }, true);
    }, [currentPage, updateQueryParams]);

    // Handle click outside for view dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                viewDropdownRef.current &&
                !viewDropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            return () => {
                document.removeEventListener("mousedown", handleClickOutside);
            };
        }
    }, [isOpen]);

    // Handle click outside for status dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                statusDropdownRef.current &&
                !statusDropdownRef.current.contains(event.target as Node)
            ) {
                setOpenStatusOptions(false);
            }
        };

        if (openStatusOptions) {
            document.addEventListener("mousedown", handleClickOutside);
            return () => {
                document.removeEventListener("mousedown", handleClickOutside);
            };
        }
    }, [openStatusOptions]);

    const getStatuses = async () => {
        try {
            const response = baseUrl
                ? await axios.get(
                    `https://${baseUrl}/project_statuses.json?q[active_eq]=true`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                )
                : await baseClient.get(`/project_statuses.json?q[active_eq]=true`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
            setStatuses(response.data);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchProjectAndMilestoneNames = async () => {
        try {
            // Fetch project name
            if (projectId) {
                const projectResponse = baseUrl
                    ? await axios.get(
                        `https://${baseUrl}/project_managements/${projectId}.json`,
                        {
                            headers: { Authorization: `Bearer ${token}` },
                        }
                    )
                    : await baseClient.get(`/project_managements/${projectId}.json`, {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                setProjectName(
                    projectResponse.data.title || projectResponse.data.project_code || ""
                );
            }

            // Fetch milestone name
            if (mid) {
                const milestoneResponse = baseUrl
                    ? await axios.get(`https://${baseUrl}/milestones/${mid}.json`, {
                        headers: { Authorization: `Bearer ${token}` },
                    })
                    : await baseClient.get(`/milestones/${mid}.json`, {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                setMilestoneName(milestoneResponse.data.title || "");
            }
        } catch (error) {
            console.error("Failed to fetch project/milestone names:", error);
        }
    };

    useEffect(() => {
        getStatuses();
    }, []);

    useEffect(() => {
        if (token && (projectId || mid)) {
            fetchProjectAndMilestoneNames();
        }
    }, [token, projectId, mid]);

    // Fetch projects from API
    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const response = baseUrl
                    ? await axios.get(
                        `https://${baseUrl}/project_managements/projects_for_dropdown.json`,
                        {
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                        }
                    )
                    : await baseClient.get(
                        `/project_managements/projects_for_dropdown.json`,
                        {
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                        }
                    );
                if (response.data && Array.isArray(response.data)) {
                    setProjectOptions(
                        response.data.map((project: any) => ({
                            label: project.name || project.title,
                            value: project.id,
                        }))
                    );
                }
            } catch (error) {
                console.error("Error fetching projects:", error);
            }
        };

        if (token && baseUrl) {
            fetchProjects();
        }
    }, [token, baseUrl]);

    // Save selected view preference to localStorage
    useEffect(() => {
        localStorage.setItem("taskPageViewPreference", selectedView);
    }, [selectedView]);

    // Fetch tags from API
    useEffect(() => {
        const fetchTags = async () => {
            try {
                const response = baseUrl
                    ? await axios.get(`https://${baseUrl}/company_tags.json`, {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    })
                    : await baseClient.get(`/company_tags.json`, {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    });
                const tagsList = response.data || [];
                setTags(tagsList);
            } catch (error) {
                console.log("Error fetching tags:", error);
                setTags([]);
            }
        };

        if (token && baseUrl) {
            fetchTags();
        }
    }, [baseUrl, token]);

    // Save filter state to localStorage whenever it changes
    useEffect(() => {
        const filters = {
            selectedStatuses,
            selectedResponsible,
            selectedCreators,
            selectedProjects,
            selectedWorkflowStatus,
            selectedTags,
            dates,
            dateRangeFilter,
            statusSearch: searchTerms.status,
            workflowStatusSearch: searchTerms.workflowStatus,
            ResponsiblePersonSearch: searchTerms.responsiblePerson,
            creatorSearch: searchTerms.createdBy,
            projectSearch: searchTerms.project,
            tagsSearch: searchTerms.tags,
        };
        if (
            selectedStatuses?.length > 0 ||
            selectedResponsible?.length > 0 ||
            selectedCreators?.length > 0 ||
            selectedProjects?.length > 0 ||
            selectedWorkflowStatus?.length > 0 ||
            selectedTags?.length > 0 ||
            dates.completedAt ||
            dateRangeFilter.startDate ||
            dateRangeFilter.endDate
        ) {
            localStorage.setItem("taskFilters", JSON.stringify(filters));
        }
    }, [
        selectedStatuses,
        selectedResponsible,
        selectedCreators,
        selectedProjects,
        selectedWorkflowStatus,
        selectedTags,
        dates,
        dateRangeFilter,
        searchTerms,
    ]);

    const toggleDropdown = (key: keyof typeof dropdowns) => {
        setDropdowns((prev) => {
            const isAlreadyOpen = prev[key];
            if (isAlreadyOpen) {
                return { ...prev, [key]: false };
            }
            return {
                status: false,
                workflowStatus: false,
                responsiblePerson: false,
                createdBy: false,
                project: false,
                completedAt: false,
                dateRange: false,
                tags: false,
                [key]: true,
            };
        });
    };

    const toggleOption = (value: any, selected: any[], setSelected: Function) => {
        setSelected((prev: any[]) =>
            prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
        );
    };

    const renderCheckboxList = (
        options: any[],
        selected: any[],
        setSelected: Function,
        searchTerm = ""
    ) => {
        const filtered = options.filter((opt) =>
            typeof opt === "string"
                ? opt.toLowerCase().includes(searchTerm.toLowerCase())
                : opt.label?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                opt.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );

        return (
            <div className="max-h-40 overflow-y-auto p-2">
                {filtered.map((option) => {
                    const label =
                        typeof option === "string"
                            ? option
                            : option.label || option.full_name;
                    const color = typeof option === "string" ? null : option.color;
                    const value = typeof option === "string" ? option : option.value;

                    return (
                        <label
                            key={value}
                            className="flex items-center justify-between py-2 px-2 text-sm cursor-pointer hover:bg-gray-50 rounded"
                        >
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={selected.includes(value)}
                                    onChange={() => toggleOption(value, selected, setSelected)}
                                />
                                <span>{label}</span>
                            </div>
                            {color && (
                                <span className={clsx("w-2 h-2 rounded-full", color)}></span>
                            )}
                        </label>
                    );
                })}
                {filtered?.length === 0 && (
                    <div className="text-center text-gray-400 text-sm py-2">
                        No results found
                    </div>
                )}
            </div>
        );
    };

    const handleApplyFilter = () => {
        try {
            const params: any = { page: 1 };

            if (selectedStatuses.length > 0) {
                params["q[status_in][]"] = selectedStatuses;
            }
            if (selectedWorkflowStatus.length > 0) {
                params["q[project_status_id_in][]"] = selectedWorkflowStatus;
            }
            if (selectedResponsible.length > 0) {
                params["q[responsible_person_id_in][]"] = selectedResponsible;
            }
            if (selectedCreators.length > 0) {
                params["q[created_by_id_in][]"] = selectedCreators;
            }
            if (selectedProjects.length > 0) {
                params["q[project_management_id_in][]"] = selectedProjects;
            }
            if (dates.completedAt) {
                params["q[completed_at_gteq]"] = `${dates.completedAt}T00:00:00`;
                params["q[completed_at_lteq]"] = `${dates.completedAt}T23:59:59`;
            }
            if (dateRangeFilter.startDate && dateRangeFilter.endDate) {
                params["q[expected_start_date_gteq]"] = dateRangeFilter.startDate;
                params["q[expected_start_date_lteq]"] = dateRangeFilter.endDate;
                params["q[target_date_gteq]"] = dateRangeFilter.startDate;
                params["q[target_date_lteq]"] = dateRangeFilter.endDate;
            }
            if (mid) {
                params["q[milestone_id_eq]"] = mid;
            }

            // Update URL with current filter state
            updateQueryParams(
                {
                    status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
                    workflow_status:
                        selectedWorkflowStatus.length > 0
                            ? selectedWorkflowStatus
                            : undefined,
                    responsible:
                        selectedResponsible.length > 0 ? selectedResponsible : undefined,
                    created_by:
                        selectedCreators.length > 0 ? selectedCreators : undefined,
                    project: selectedProjects.length > 0 ? selectedProjects : undefined,
                    tags: selectedTags.length > 0 ? selectedTags : undefined,
                    completed_at: dates.completedAt || undefined,
                    date_range_start: dateRangeFilter.startDate || undefined,
                    date_range_end: dateRangeFilter.endDate || undefined,
                },
                true
            );

            // Snapshot the current selections so buildFilters()/useTasks only
            // pick up the new filters now, on Apply, not on every change above.
            setAppliedAdvancedFilters({
                selectedStatuses,
                selectedResponsible,
                selectedCreators,
                selectedProjects,
                selectedWorkflowStatus,
                selectedTags,
                dates,
                dateRangeFilter,
            });

            setIsFilterModalOpen(false);
            setCurrentPage(1);
            // Filters automatically applied through useTasks hook
        } catch (e) {
            console.log(e);
        }
    };

    // Build filters for useTasks hook
    const buildFilters = () => {
        const filters: Record<string, any> = {};
        const searchParams = new URLSearchParams(location.search);
        const urlProjectId = searchParams.get("project_id");

        if (selectedFilterOption !== "all") {
            filters["q[status_eq]"] = selectedFilterOption;
        }

        if (urlProjectId) {
            filters["q[project_management_id_eq]"] = urlProjectId;
        }

        if (mid) {
            filters["q[milestone_id_eq]"] = mid;
        }

        // Add advanced filters (only what's actually been applied via the
        // filter modal's Apply button, not the in-progress selection)
        const {
            selectedStatuses: appliedStatuses,
            selectedWorkflowStatus: appliedWorkflowStatus,
            selectedResponsible: appliedResponsible,
            selectedCreators: appliedCreators,
            selectedProjects: appliedProjects,
            selectedTags: appliedTags,
            dates: appliedDates,
            dateRangeFilter: appliedDateRangeFilter,
        } = appliedAdvancedFilters;

        if (appliedStatuses.length > 0) {
            filters["q[status_in][]"] = appliedStatuses;
        }
        if (appliedWorkflowStatus.length > 0) {
            filters["q[project_status_id_in][]"] = appliedWorkflowStatus;
        }
        if (appliedResponsible.length > 0) {
            filters["q[responsible_person_id_in][]"] = appliedResponsible;
        }
        if (appliedCreators.length > 0) {
            filters["q[created_by_id_in][]"] = appliedCreators;
        }
        if (appliedProjects.length > 0) {
            filters["q[project_management_id_in][]"] = appliedProjects;
        }
        if (appliedTags.length > 0) {
            filters["q[task_tags_company_tag_id_in][]"] = appliedTags;
        }
        if (appliedDates.completedAt) {
            filters["q[completed_at_gteq]"] = `${appliedDates.completedAt}T00:00:00`;
            filters["q[completed_at_lteq]"] = `${appliedDates.completedAt}T23:59:59`;
        }
        if (appliedDateRangeFilter.startDate && appliedDateRangeFilter.endDate) {
            filters["q[expected_start_date_gteq]"] = appliedDateRangeFilter.startDate;
            filters["q[expected_start_date_lteq]"] = appliedDateRangeFilter.endDate;
            filters["q[target_date_gteq]"] = appliedDateRangeFilter.startDate;
            filters["q[target_date_lteq]"] = appliedDateRangeFilter.endDate;
        }

        // Add global search filter (searches in title, task_code, and description)
        if (debouncedSearchTerm.trim()) {
            // task_code is stored without the "T-" prefix (e.g. "T-23432" -> "23432")
            const normalizedSearchTerm = debouncedSearchTerm
                .trim()
                .replace(/^t-/i, "");
            filters["q[id_or_title_or_task_code_or_description_cont]"] =
                normalizedSearchTerm;
        }

        return filters;
    };

    // TanStack Query hook for fetching tasks
    const filters = buildFilters();
    const {
        data: tasksData,
        isLoading,
        isFetching,
        error,
        refetch: refetchTasks,
    } = useTasks({
        taskType,
        page: currentPage,
        filters,
        sortBy: sortColumn
            ? COLUMN_TO_BACKEND_MAP[sortColumn] || sortColumn
            : undefined,
        sortDirection,
    });

    // Extract tasks and pagination from response
    const tasks =
        tasksData?.data?.task_managements || tasksData?.task_managements || [];
    const paginationData = tasksData?.data?.pagination || tasksData?.pagination;
    const hasMore = currentPage < (paginationData?.total_pages || 1);

    // Mutations
    const statusMutation = useChangeTaskStatus();
    const createMutation = useCreateTask();
    const completionMutation = useUpdateTaskCompletion();
    const deleteMutation = useDeleteTask();
    const importMutation = useImportTasks();

    const handleClearFilters = () => {
        setSelectedStatuses([]);
        setSelectedResponsible([]);
        setSelectedCreators([]);
        setSelectedProjects([]);
        setSelectedWorkflowStatus([]);
        setSelectedTags([]);
        setDates({ startDate: "", endDate: "", completedAt: "" });
        setDateRangeFilter({ startDate: "", endDate: "" });
        setAppliedAdvancedFilters({
            selectedStatuses: [],
            selectedResponsible: [],
            selectedCreators: [],
            selectedProjects: [],
            selectedWorkflowStatus: [],
            selectedTags: [],
            dates: { startDate: "", endDate: "", completedAt: "" },
            dateRangeFilter: { startDate: "", endDate: "" },
        });
        setSearchTerms({
            status: "",
            workflowStatus: "",
            responsiblePerson: "",
            createdBy: "",
            project: "",
            tags: "",
        });
        localStorage.removeItem("taskFilters");

        // Clear URL params for all filters
        updateQueryParams(
            {
                status: undefined,
                workflow_status: undefined,
                responsible: undefined,
                created_by: undefined,
                project: undefined,
                tags: undefined,
                start_date: undefined,
                end_date: undefined,
                completed_at: undefined,
                date_range_start: undefined,
                date_range_end: undefined,
            },
            true
        );

        setCurrentPage(1);
        // Filters automatically cleared and refetched through useTasks hook
    };

    // Handle search input changes
    const handleSearchChange = useCallback((searchValue: string) => {
        setSearchTerm(searchValue);
        setCurrentPage(1); // Reset to first page when searching
    }, []);

    const getUsers = useCallback(async () => {
        try {
            const response = baseUrl
                ? await axios.get(
                    `https://${baseUrl}/pms/users/get_escalate_to_users.json?type=Task`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                )
                : await baseClient.get(
                    `/pms/users/get_escalate_to_users.json?type=Task`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
            setUsers(response.data.users);
        } catch (error) {
            console.log(error);
        }
    }, [baseUrl, token]);

    useEffect(() => {
        getUsers();
    }, [getUsers]);

    const handleOpenDialog = () => {
        setOpenTaskModal(true);
    };

    const handleCloseModal = () => {
        setOpenTaskModal(false);
        dispatch(resetUserAvailability());
    };

    const handlePageChange = async (page: number) => {
        if (
            page < 1 ||
            page > (paginationData?.total_pages || 1) ||
            page === currentPage ||
            isLoading
        ) {
            return;
        }
        setCurrentPage(page);
    };

    const renderPaginationItems = () => {
        if (!paginationData?.total_pages || paginationData.total_pages <= 0) {
            return null;
        }
        const items = [];
        const totalPages = paginationData.total_pages;
        const paginationCurrentPage = paginationData.current_page;
        const showEllipsis = totalPages > 7;

        if (showEllipsis) {
            items.push(
                <PaginationItem key={1} className="cursor-pointer">
                    <PaginationLink
                        onClick={() => handlePageChange(1)}
                        isActive={paginationCurrentPage === 1}
                        aria-disabled={isLoading}
                        className={isLoading ? "pointer-events-none opacity-50" : ""}
                    >
                        1
                    </PaginationLink>
                </PaginationItem>
            );

            if (paginationCurrentPage > 4) {
                items.push(
                    <PaginationItem key="ellipsis1">
                        <PaginationEllipsis />
                    </PaginationItem>
                );
            } else {
                for (let i = 2; i <= Math.min(3, totalPages - 1); i++) {
                    items.push(
                        <PaginationItem key={i} className="cursor-pointer">
                            <PaginationLink
                                onClick={() => handlePageChange(i)}
                                isActive={paginationCurrentPage === i}
                                aria-disabled={isLoading}
                                className={isLoading ? "pointer-events-none opacity-50" : ""}
                            >
                                {i}
                            </PaginationLink>
                        </PaginationItem>
                    );
                }
            }

            if (paginationCurrentPage > 3 && paginationCurrentPage < totalPages - 2) {
                for (
                    let i = paginationCurrentPage - 1;
                    i <= paginationCurrentPage + 1;
                    i++
                ) {
                    items.push(
                        <PaginationItem key={i} className="cursor-pointer">
                            <PaginationLink
                                onClick={() => handlePageChange(i)}
                                isActive={paginationCurrentPage === i}
                                aria-disabled={isLoading}
                                className={isLoading ? "pointer-events-none opacity-50" : ""}
                            >
                                {i}
                            </PaginationLink>
                        </PaginationItem>
                    );
                }
            }

            if (paginationCurrentPage < totalPages - 3) {
                items.push(
                    <PaginationItem key="ellipsis2">
                        <PaginationEllipsis />
                    </PaginationItem>
                );
            } else {
                for (let i = Math.max(totalPages - 2, 2); i < totalPages; i++) {
                    if (!items.find((item: any) => item.key === i.toString())) {
                        items.push(
                            <PaginationItem key={i} className="cursor-pointer">
                                <PaginationLink
                                    onClick={() => handlePageChange(i)}
                                    isActive={paginationCurrentPage === i}
                                    aria-disabled={isLoading}
                                    className={isLoading ? "pointer-events-none opacity-50" : ""}
                                >
                                    {i}
                                </PaginationLink>
                            </PaginationItem>
                        );
                    }
                }
            }

            if (totalPages > 1) {
                items.push(
                    <PaginationItem key={totalPages} className="cursor-pointer">
                        <PaginationLink
                            onClick={() => handlePageChange(totalPages)}
                            isActive={paginationCurrentPage === totalPages}
                            aria-disabled={isLoading}
                            className={isLoading ? "pointer-events-none opacity-50" : ""}
                        >
                            {totalPages}
                        </PaginationLink>
                    </PaginationItem>
                );
            }
        } else {
            for (let i = 1; i <= totalPages; i++) {
                items.push(
                    <PaginationItem key={i} className="cursor-pointer">
                        <PaginationLink
                            onClick={() => handlePageChange(i)}
                            isActive={paginationCurrentPage === i}
                            aria-disabled={isLoading}
                            className={isLoading ? "pointer-events-none opacity-50" : ""}
                        >
                            {i}
                        </PaginationLink>
                    </PaginationItem>
                );
            }
        }

        return items;
    };

    const handleSubmit = async (data: any) => {
        console.log(data);
        // Validate all required fields
        if (!data.title?.trim()) {
            toast.error("Task title is required");
            return;
        }
        if (!data.expected_start_date) {
            toast.error("Start date is required");
            return;
        }
        if (!data.target_date) {
            toast.error("End date is required");
            return;
        }

        // Validate date range
        const dateValidation = validateDateRange(
            data.expected_start_date,
            data.target_date
        );
        if (!dateValidation.valid) {
            toast.error(dateValidation.error);
            return;
        }

        const generateAllocationDates = (start, end) => {
            const result = [];
            const current = new Date(start);
            const endDate = new Date(end);

            while (current <= endDate) {
                const formatted = current.toISOString().split("T")[0];

                result.push({
                    date: formatted,
                    hours: 8,
                    minutes: 0,
                });

                // move to next day
                current.setDate(current.getDate() + 1);
            }

            return result;
        };

        const allocation = generateAllocationDates(
            data.expected_start_date,
            data.target_date
        );

        const payload = {
            task_management: {
                title: data.title,
                expected_start_date: data.expected_start_date,
                target_date: data.target_date,
                status: data.status || "open",
                priority: data.priority || "P2",
                active: true,
                responsible_person_id: data.responsible || data.responsible_person_id,
                ...(projectId && { project_management_id: projectId }),
                ...(mid && { milestone_id: mid }),
                task_allocation_times_attributes: allocation,
                estimated_hour: 8 * allocation.length,
            },
        };
        try {
            const response = await dispatch(
                createProjectTask({ token, baseUrl, data: payload })
            ).unwrap();

            const newTaskId = response?.id || "unknown";
            patmEvents.onTaskCreated(newTaskId, data.title, data.priority || "P2");

            toast.success("Task created successfully");
            await refetchTasks();
        } catch (error) {
            console.log(error);
            // toast.error(String(error) || "Failed to create task")
            const fullError = error.response.data;
            Object.keys(fullError).forEach((key) => {
                toast.error(`${key} ${fullError[key]}`);
            });
        }
    };

    const handleSampleDownload = async () => {
        try {
            const response = await axios.get(
                `https://${baseUrl}/task_import.xlsx`,
                {
                    responseType: "blob",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", "sample_task.xlsx");
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success("Sample format downloaded successfully");
        } catch (error) {
            console.error("Error downloading sample file:", error);
            toast.error("Failed to download sample file. Please try again.");
        }
    };

    const handleImportTasks = async () => {
        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", selectedFile);
            const response = await axios.post(
                `https://${baseUrl}/task_managements/import.json`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            // toast.success("Tasks imported successfully");
            // setIsImportModalOpen(false);
            // setSelectedFile(null);
            // fetchData();
            if (response.data.failed && response.data.failed.length > 0) {
                response.data.failed.forEach(
                    (item: { row: number; errors: string[] }) => {
                        const errorMessages = item.errors.join(", ");
                        toast.error(`Row ${item.row}: ${errorMessages}`);
                    }
                );
            } else {
                toast.success("Tasks imported successfully");
                setIsImportModalOpen(false);
                setSelectedFile(null);
                refetchTasks();
            }
        } catch (error) {
            console.log(error);
            toast.error("Failed to import tasks");
        } finally {
            setIsUploading(false);
        }
    };

    const handleView = (id) => {
        if (location.pathname.startsWith("/mobile-projects")) {
            navigate(`${id}`);
        } else if (location.pathname.startsWith("/vas/tasks")) {
            navigate(`/vas/tasks/${id}`);
        } else if (location.pathname.startsWith("/business-compass/tasks")) {
            navigate(`/business-compass/tasks/${id}`);
        } else {
            navigate(`/vas/projects/${projectId}/milestones/${mid}/tasks/${id}`);
        }
    };

    // const renderActions = (item: any) => (
    // <div className="flex items-center justify-center gap-2">
    //     {shouldShow("employee_project_tasks", "show") && (
    //         <Button
    //             size="sm"
    //             variant="ghost"
    //             className="p-1"
    //             onClick={() => handleView(item.id)}
    //             title="View Task Details"
    //         >
    //             <Eye className="w-4 h-4" />
    //         </Button>
    //     )}
    // </div>
    // );

    const handleStatusChange = async (id: number, status: string) => {
        try {
            // Check if task is being put on hold
            if (status === "on_hold") {
                setHoldTaskId(id);
                setIsHoldModalOpen(true);
                return;
            }

            // Check if task is being marked as completed and if it's overdue
            if (status === "completed") {
                // `tasks` only holds top-level rows - subtasks live nested
                // under each task's `sub_tasks_managements`, so look there too.
                const task = tasks.find((t) => t.id === id) ||
                    tasks
                        .flatMap((t) => t.sub_tasks_managements || [])
                        .find((s) => s.id === id);
                if (!task) {
                    toast.error("Task not found");
                    return;
                }

                // Check if task is overdue using the target_date
                const isTaskOverdue = (date: string | Date) => {
                    const d = new Date(date);
                    const today = new Date();

                    d.setHours(0, 0, 0, 0);
                    today.setHours(0, 0, 0, 0);

                    return d < today;
                };

                if (isTaskOverdue(new Date(task.target_date))) {
                    // Show overdue reason modal for status change
                    setOverdueTaskId(id);
                    setPendingStatusChange({ id, status });
                    setIsOverdueModalOpen(true);
                    return;
                }
            }

            // Every other status change goes through a confirmation modal
            // (on_hold and overdue-completed already confirm via their own
            // reason-collection modals above).
            setPendingDirectStatusChange({ id, status });
            setIsStatusConfirmOpen(true);
        } catch (error) {
            console.log(error);
        }
    };

    const handleConfirmDirectStatusChange = async () => {
        if (!pendingDirectStatusChange) return;
        const { id, status } = pendingDirectStatusChange;

        setIsStatusConfirmLoading(true);
        try {
            await statusMutation.mutateAsync({ id, status });
            patmEvents.onTaskUpdated(id);
            toast.success("Task status changed successfully");
            setIsStatusConfirmOpen(false);
            setPendingDirectStatusChange(null);
        } catch (error) {
            console.log(error);
            toast.error("Failed to update task status");
        } finally {
            setIsStatusConfirmLoading(false);
        }
    };

    const handleWorkflowStatusChange = async (id: number, status: string) => {
        try {
            await dispatch(
                editProjectTask({
                    token,
                    baseUrl,
                    id: String(id),
                    data: { project_status_id: status },
                })
            ).unwrap();
            await refetchTasks();
            toast.success("Task status changed successfully");
        } catch (error) {
            console.log(error);
            toast.error("Failed to update task status");
        }
    };

    const handleUpdateTask = async (
        id: number,
        responsible_person_id: number
    ) => {
        // Show modal to ask for reason
        setResponsibleTaskId(id);
        setPendingResponsiblePersonId(responsible_person_id);
        setIsResponsibleModalOpen(true);
    };

    const handleResponsiblePersonReasonSubmit = async (
        reason: string,
        tid: number,
        newResponsiblePersonId: number
    ) => {
        if (!tid || !newResponsiblePersonId) return;

        setIsResponsibleLoading(true);
        try {
            // Get the current task to find old responsible person
            const task = tasks.find((t) => t.id === tid);
            const oldResponsibleUser = users.find(
                (u) => u.id === task?.responsible_person_id
            );
            const oldResponsibleName = oldResponsibleUser?.full_name || "Unknown";

            // Find new responsible person name from users list
            const newResponsibleUser = users.find(
                (u) => u.id === newResponsiblePersonId
            );
            const newResponsibleName =
                newResponsibleUser?.full_name || `User ${newResponsiblePersonId}`;

            // Update task with new responsible person
            await dispatch(
                editProjectTask({
                    token,
                    baseUrl,
                    id: String(tid),
                    data: { responsible_person_id: newResponsiblePersonId },
                })
            ).unwrap();

            // Save the change reason as a comment
            const commentPayload = {
                comment: {
                    body: `Responsible person changed from ${oldResponsibleName} to ${newResponsibleName} with reason: ${reason}`,
                    commentable_id: tid,
                    commentable_type: "TaskManagement",
                    commentor_id: JSON.parse(localStorage.getItem("user"))?.id,
                    active: true,
                },
            };

            await axios.post(`https://${baseUrl}/comments.json`, commentPayload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            toast.success("Responsible person changed with reason");
            setIsResponsibleModalOpen(false);
            setResponsibleTaskId(null);
            setPendingResponsiblePersonId(null);

            // Refresh task list in background
            refetchTasks();
        } catch (error) {
            console.error("Failed to update responsible person:", error);
            toast.error(
                `Failed to update responsible person: ${error?.response?.data?.error || error?.message || "Server error"}`
            );
        } finally {
            setIsResponsibleLoading(false);
        }
    };

    // Handle column sort
    const handleColumnSort = (columnKey: string) => {
        let newDirection: "asc" | "desc" | null;

        // Cycle through: asc -> desc -> null -> asc
        if (sortColumn === columnKey) {
            newDirection =
                sortDirection === "asc"
                    ? "desc"
                    : sortDirection === "desc"
                        ? null
                        : "asc";
        } else {
            newDirection = "asc";
        }

        setSortColumn(newDirection ? columnKey : null);
        setSortDirection(newDirection);
        setCurrentPage(1);
        // Sorting automatically applied through useTasks hook
    };

    const handlePauseTaskSubmit = async (reason: string, tid: number) => {
        if (!tid) return;

        setIsPauseLoading(true);
        try {
            // Update task status to "on_hold" (paused)
            await dispatch(
                updateTaskStatus({
                    token,
                    baseUrl,
                    id: String(tid),
                    data: { status: "stopped" },
                })
            ).unwrap();
            setCurrentPage(1);

            const commentPayload = {
                comment: {
                    body: `Paused with reason: ${reason}`,
                    commentable_id: tid,
                    commentable_type: "TaskManagement",
                    commentor_id: JSON.parse(localStorage.getItem("user"))?.id,
                    active: true,
                },
            };

            await axios.post(`https://${baseUrl}/comments.json`, commentPayload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            toast.success("Task paused successfully with reason");
            setIsPauseModalOpen(false);
            setPauseTaskId(null);

            // Refresh task list in background
            refetchTasks();
        } catch (error) {
            console.error("Failed to pause task:", error);
            toast.error(
                `Failed to pause task: ${error?.response?.data?.error || error?.message || "Server error"}`
            );
        } finally {
            setIsPauseLoading(false);
        }
    };

    const handleHoldReasonSubmit = async (reason: string, tid: number) => {
        if (!tid) return;

        setIsHoldLoading(true);
        try {
            // Update task status to "on_hold"
            await statusMutation.mutateAsync({ id: tid, status: "on_hold" });

            // Save the hold reason as a comment
            const commentPayload = {
                comment: {
                    body: `On hold with reason: ${reason}`,
                    commentable_id: tid,
                    commentable_type: "TaskManagement",
                    commentor_id: JSON.parse(localStorage.getItem("user"))?.id,
                    active: true,
                },
            };

            await axios.post(`https://${baseUrl}/comments.json`, commentPayload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            toast.success("Task put on hold with reason");
            setIsHoldModalOpen(false);
            setHoldTaskId(null);

            // Refresh task list in background
            refetchTasks();
        } catch (error) {
            console.error("Failed to put task on hold:", error);
            toast.error(
                `Failed to put task on hold: ${error?.response?.data?.error || error?.message || "Server error"}`
            );
        } finally {
            setIsHoldLoading(false);
        }
    };

    const handleEndTaskSubmit = async (reason: string, tid: number) => {
        if (!tid) return;

        setIsPauseLoading(true);
        try {
            // Update task status to "completed"
            await dispatch(
                updateTaskStatus({
                    token,
                    baseUrl,
                    id: String(tid),
                    data: { status: "completed" },
                })
            ).unwrap();

            // TanStack Query will refetch and update the cache automatically
            await refetchTasks();

            const commentPayload = {
                comment: {
                    body: `Ended with reason: ${reason}`,
                    commentable_id: tid,
                    commentable_type: "TaskManagement",
                    commentor_id: JSON.parse(localStorage.getItem("user"))?.id,
                    active: true,
                },
            };

            await axios.post(`https://${baseUrl}/comments.json`, commentPayload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            toast.success("Task ended successfully");
            setIsPauseModalOpen(false);
            setPauseTaskId(null);

            // Refresh task list in background
            refetchTasks();
        } catch (error) {
            console.error("Failed to end task:", error);
            toast.error(
                `Failed to end task: ${error?.response?.data?.error || error?.message || "Server error"}`
            );
        } finally {
            setIsPauseLoading(false);
        }
    };

    const handlePlayTask = (id: number) => {
        setPendingPlayTaskId(id);
        setIsPlayConfirmOpen(true);
    };

    const showStartTaskError = (data: any) => {
        toast.error(data?.error || "Failed to start task");
    };

    const handleConfirmPlayTask = async () => {
        if (pendingPlayTaskId === null) return;

        setIsPlayConfirmLoading(true);
        try {
            const response = await dispatch(
                updateTaskStatus({
                    token,
                    baseUrl,
                    id: String(pendingPlayTaskId),
                    data: { status: "started" },
                })
            ).unwrap();

            // Backend may respond with 2xx but still refuse to start the task
            // (e.g. max concurrent running tasks reached)
            if (response?.error) {
                showStartTaskError(response);
                setIsPlayConfirmOpen(false);
                setPendingPlayTaskId(null);
                return;
            }

            // TanStack Query will refetch and update the cache automatically
            await refetchTasks();

            toast.success("Task started successfully");
            setIsPlayConfirmOpen(false);
            setPendingPlayTaskId(null);
        } catch (error) {
            console.log(error);
            showStartTaskError(error?.response?.data || error);
            setIsPlayConfirmOpen(false);
            setPendingPlayTaskId(null);
        } finally {
            setIsPlayConfirmLoading(false);
        }
    };

    const handleCompletionPercentageChange = async (
        id: number,
        completionPercentage: number | string
    ) => {
        const percentage = Number(completionPercentage);

        // Validate percentage
        if (isNaN(percentage) || percentage < 0 || percentage > 100) {
            toast.error("Completion percentage must be between 0 and 100");
            return;
        }

        if (percentage > 100) {
            toast.error("Completion percentage must be less than 100");
            return;
        }

        // Find the task to check if it's overdue
        // `tasks` only holds top-level rows - subtasks live nested under
        // each task's `sub_tasks_managements`, so look there too.
        const task = tasks.find((t) => t.id === id) ||
            tasks
                .flatMap((t) => t.sub_tasks_managements || [])
                .find((s) => s.id === id);
        if (!task) {
            toast.error("Task not found");
            return;
        }

        // Check if task is overdue using the target_date
        const isTaskOverdue = (date: string | Date) => {
            const d = new Date(date);
            const today = new Date();

            d.setHours(0, 0, 0, 0);
            today.setHours(0, 0, 0, 0);

            return d < today;
        };

        if (isTaskOverdue(new Date(task.target_date))) {
            // Show overdue reason modal
            setOverdueTaskId(id);
            setPendingCompletionPercentage(percentage);
            setIsOverdueModalOpen(true);
        } else {
            // Directly save the percentage if not overdue using TanStack Query mutation
            try {
                await completionMutation.mutateAsync({
                    id,
                    completionPercent: percentage,
                });
                patmEvents.onTaskUpdated(id);
                toast.success("Completion percentage updated successfully");
            } catch (error) {
                console.log(error);
                toast.error("Failed to update completion percentage");
            }
        }
    };

    const handleOverdueReasonSubmit = async (reason: string) => {
        if (!overdueTaskId) return;

        setIsOverdueLoading(true);
        try {
            // If this is a status change (marking as complete)
            if (pendingStatusChange) {
                await statusMutation.mutateAsync({
                    id: overdueTaskId,
                    status: pendingStatusChange.status,
                });
            } else {
                // Otherwise it's a completion percentage change
                await completionMutation.mutateAsync({
                    id: overdueTaskId,
                    completionPercent: pendingCompletionPercentage,
                });
            }

            // Save the overdue reason as a comment
            const commentPayload = {
                comment: {
                    body: `Overdue reason: ${reason}`,
                    commentable_id: overdueTaskId,
                    commentable_type: "TaskManagement",
                    commentor_id: JSON.parse(localStorage.getItem("user"))?.id,
                    active: true,
                },
            };

            await axios.post(`https://${baseUrl}/comments.json`, commentPayload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            refetchTasks();

            const message = pendingStatusChange
                ? "Task marked as complete with overdue reason"
                : "Completion percentage updated with overdue reason";

            toast.success(message);
            setIsOverdueModalOpen(false);
            setOverdueTaskId(null);
            setPendingCompletionPercentage(0);
            setPendingStatusChange(null);
        } catch (error) {
            console.log(error);
            toast.error("Failed to update task");
        } finally {
            setIsOverdueLoading(false);
        }
    };

    function formatHours(hours: number): string {
        console.log(hours);
        if (hours < 1) {
            const minutes = Math.round(hours * 60);
            return `${minutes} min${minutes !== 1 ? "s" : ""}`;
        }

        const wholeHours = Math.floor(hours);
        const remainingMinutes = Math.round((hours - wholeHours) * 60);

        if (remainingMinutes === 0) {
            return `${wholeHours} hr${wholeHours !== 1 ? "s" : ""}`;
        }

        return `${wholeHours} hr${wholeHours !== 1 ? "s" : ""} ${remainingMinutes} min${remainingMinutes !== 1 ? "s" : ""}`;
    }

    const getEffortsDuration = (item: any): number =>
        item?.total_allocated_hours
            ? item.total_allocated_hours
            : (item?.estimated_hour || 0) + (item?.estimated_min || 0) / 60;

    const renderCell = (
        item: any,
        columnKey: string,
        isSubtask: boolean = false
    ) => {
        const renderProgressBar = (
            completed: number,
            total: number,
            color: string,
            type?: string
        ) => {
            const progress = total > 0 ? (completed / total) * 100 : 0;
            return (
                <div
                    className="flex items-center gap-2 cursor-pointer"
                    onClick={() =>
                        type === "issues"
                            ? navigate(`/vas/issues?task_id=${item.id}`)
                            : null
                    }
                >
                    <span className="text-xs font-medium text-gray-700 min-w-[1.5rem] text-center">
                        {completed}
                    </span>
                    <div className="relative w-[8rem] bg-gray-200 rounded-full h-4 overflow-hidden flex items-center !justify-center">
                        <div
                            className={`absolute top-0 left-0 h-6 ${color} rounded-full transition-all duration-300`}
                            style={{ width: `${progress}%` }}
                        ></div>
                        <span className="relative text-xs font-semibold text-gray-800">
                            {Math.round(progress)}%
                        </span>
                    </div>
                    <span className="text-xs font-medium text-gray-700 min-w-[1.5rem] text-center">
                        {total}
                    </span>
                </div>
            );
        };

        switch (columnKey) {
            case "actions":
                return (
                    <div className="flex items-center justify-center gap-2">
                        {shouldShow("employee_project_tasks", "show") && (
                            <Button
                                size="sm"
                                variant="ghost"
                                className="p-1"
                                onClick={() => handleView(item.id)}
                                title="View Task Details"
                            >
                                <Eye className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                );
            case "id":
                return (
                    <div className="flex flex-col w-[100px]">
                        <span>
                            {isSubtask ? "S-" : "T-"}
                            {item.id}
                        </span>
                        {item.task_code && (
                            <span className="text-[11px] text-gray-500 font-medium">
                                {item.task_code}
                            </span>
                        )}
                    </div>
                );
            case "title":
                const isCompleted = item.status === "completed";
                const isTaskStarted = item.is_started;
                const hasSubtasks = item.total_sub_tasks > 0;

                return (
                    <div className="flex flex-col gap-1 w-full min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <span className="min-w-0 flex-1 truncate">{item.title}</span>
                                    </TooltipTrigger>
                                    <TooltipContent className="rounded-[5px]">
                                        <p>{item.title}</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            {!hasSubtasks &&
                                !isCompleted &&
                                (isTaskStarted ? (
                                    <button
                                        onClick={() => {
                                            setPauseTaskId(item.id);
                                            setIsPauseModalOpen(true);
                                        }}
                                        disabled={isCompleted}
                                        className="p-1 hover:bg-gray-200 rounded transition disabled:opacity-50"
                                        title="Pause task"
                                    >
                                        <Pause size={13} className="text-orange-500" />
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => handlePlayTask(item.id)}
                                        disabled={isCompleted}
                                        className="p-1 hover:bg-gray-200 rounded transition disabled:opacity-50"
                                        title="Play task"
                                    >
                                        <Play size={13} color="#22c55e" />
                                    </button>
                                ))}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-gray-500 font-medium">
                            <span className="flex items-center gap-1">
                                Effort taken:
                                <ActiveTimer
                                    activeTimeTillNow={item?.active_time_till_now}
                                    isStarted={item?.is_started}
                                />
                            </span>
                            <span>•</span>
                            <span>
                                Duration: {formatHours(getEffortsDuration(item))}
                            </span>
                        </div>
                    </div>
                );
            case "status": {
                const statusColorMap = {
                    open: { dot: "bg-blue-500" },
                    in_progress: { dot: "bg-amber-500" },
                    on_hold: { dot: "bg-gray-500" },
                    completed: { dot: "bg-teal-500" },
                    overdue: { dot: "bg-red-500" },
                };

                const colors =
                    statusColorMap[item.status as keyof typeof statusColorMap] ||
                    statusColorMap.open;

                return (
                    <FormControl
                        variant="standard"
                        sx={{ width: 148 }} // same as w-32
                    >
                        <Select
                            value={item.status}
                            onChange={(e) =>
                                handleStatusChange(item.id, e.target.value as string)
                            }
                            // disabled
                            disableUnderline
                            renderValue={(value) => (
                                <div
                                    style={{ display: "flex", alignItems: "center", gap: "8px" }}
                                >
                                    <span
                                        className={`inline-block w-2 h-2 rounded-full ${colors.dot}`}
                                    ></span>
                                    <span>
                                        {statusOptions.find((opt) => opt.value === value)?.label ||
                                            value}
                                    </span>
                                </div>
                            )}
                            sx={{
                                fontSize: "0.875rem",
                                cursor: "pointer",
                                "& .MuiSelect-select": {
                                    padding: "4px 0",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                },
                                // "&.Mui-disabled": {
                                //     color: "#000",
                                // },
                                // // For the selected value text
                                // "&.Mui-disabled .MuiSelect-select": {
                                //     color: "#000",
                                //     WebkitTextFillColor: "#000",
                                // },
                            }}
                        >
                            {statusOptions.map((opt) => {
                                const optColors =
                                    statusColorMap[opt.value as keyof typeof statusColorMap];
                                return (
                                    <MenuItem
                                        key={opt.value}
                                        value={opt.value}
                                        sx={{ display: "flex", alignItems: "center", gap: "8px" }}
                                    >
                                        <span
                                            className={`inline-block w-2 h-2 rounded-full ${optColors?.dot || "bg-gray-500"}`}
                                        ></span>
                                        <span>{opt.label}</span>
                                    </MenuItem>
                                );
                            })}
                        </Select>
                    </FormControl>
                );
            }
            case "workflowStatus": {
                return (
                    <FormControl
                        variant="standard"
                        sx={{ width: 128 }} // same as w-32
                    >
                        <Select
                            value={item.project_status_id ?? "1"}
                            onChange={(e) =>
                                handleWorkflowStatusChange(item.id, e.target.value as string)
                            }
                            disableUnderline
                            sx={{
                                fontSize: "0.875rem",
                                cursor: "pointer",
                                "& .MuiSelect-select": {
                                    padding: "4px 0",
                                },
                            }}
                        >
                            {statuses.map((opt) => (
                                <MenuItem key={opt.id} value={opt.id}>
                                    {opt.status}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                );
            }
            case "responsible": {
                return (
                    <FormControl
                        variant="standard"
                        fullWidth
                        sx={{
                            minWidth: 200,
                        }}
                    >
                        <Select
                            value={item.responsible_person_id ?? ""}
                            onChange={(e) =>
                                handleUpdateTask(item.id, Number(e.target.value))
                            }
                            disableUnderline
                            sx={{
                                fontSize: "0.875rem",
                                cursor: "pointer",
                                "& .MuiSelect-select": {
                                    padding: "4px 0",
                                },
                            }}
                        >
                            {users.map((user) => (
                                <MenuItem key={user.id} value={user.id}>
                                    {user.full_name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                );
            }
            case "created_by": {
                return item.created_by_name || "-";
            }
            case "subtasks": {
                const completed = item.completed_sub_tasks || 0;
                const total = item.total_sub_tasks || 0;
                return renderProgressBar(completed, total, "bg-[#b4e7ff]", "subtasks");
            }
            case "issues": {
                const completed = item.completed_issues || 0;
                const total = item.total_issues || 0;
                return renderProgressBar(completed, total, "bg-[#ff9a9e]", "issues");
            }
            case "duration": {
                return (
                    <CountdownTimer
                        startDate={item.expected_start_date}
                        targetDate={item.target_date}
                    />
                );
            }
            case "priority": {
                return item.priority ? PRIORITY_LABELS[item.priority] || item.priority : "-";
            }
            case "predecessor": {
                return item.predecessor_task?.length || "0";
            }
            case "successor": {
                return item.successor_task?.length || "0";
            }
            case "completion_percentage": {
                const loggedInUserId = JSON.parse(
                    localStorage.getItem("user") || "{}"
                )?.id;

                if (item.responsible_person_id === loggedInUserId) {
                    return (
                        <input
                            type="number"
                            defaultValue={item.completion_percent || 0}
                            className="border border-gray-200 focus:outline-none p-2 w-[4rem]"
                            min={0}
                            max={100}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    const value = (e.target as HTMLInputElement).value;
                                    if (value < item.completion_percent) {
                                        toast.error(
                                            `Completion percentage must be greater than or equal to the current completion percentage (${item.completion_percent}%)`
                                        );
                                        return;
                                    }
                                    handleCompletionPercentageChange(item.id, value);
                                }
                            }}
                            onBlur={(e) => {
                                const value = e.target.value;
                                if (value !== String(item.completion_percent)) {
                                    if (value < item.completion_percent) {
                                        toast.error(
                                            `Completion percentage must be greater than or equal to the current completion percentage (${item.completion_percent}%)`
                                        );
                                        return;
                                    }
                                    handleCompletionPercentageChange(item.id, value);
                                }
                            }}
                        />
                    );
                }

                return (
                    <input
                        type="number"
                        defaultValue={item.completion_percent || 0}
                        className="border border-gray-200 focus:outline-none p-2 w-[4rem]"
                        min={0}
                        max={100}
                        readOnly
                    />
                );
            }
            default:
                return item[columnKey] || "-";
        }
    };

    const renderEditableCell = (
        columnKey: string,
        value: any,
        onChange: (val: any) => void
    ) => {
        if (columnKey === "status") {
            return (
                <Select
                    value={value || "open"}
                    onChange={(e) => onChange(e.target.value)}
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 120 }}
                >
                    <MenuItem value="open">Open</MenuItem>
                    <MenuItem value="in_progress">In Progress</MenuItem>
                    <MenuItem value="on_hold">On Hold</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                    <MenuItem value="overdue">Overdue</MenuItem>
                </Select>
            );
        }
        if (columnKey === "responsible") {
            return (
                <Select
                    value={value || ""}
                    onChange={(e) => onChange(e.target.value)}
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 150 }}
                >
                    <MenuItem value="">
                        <em>Select Responsible Person</em>
                    </MenuItem>
                    {users.map((user: any) => (
                        <MenuItem key={user.id} value={user.id}>
                            {user.full_name || user.name}
                        </MenuItem>
                    ))}
                </Select>
            );
        }
        if (columnKey === "expected_start_date") {
            return (
                <TextField
                    type="date"
                    value={value || ""}
                    onChange={(e) => onChange(e.target.value)}
                    size="small"
                    sx={{ minWidth: 130 }}
                    InputLabelProps={{ shrink: true }}
                />
            );
        }
        if (columnKey === "target_date") {
            return (
                <TextField
                    type="date"
                    value={value || ""}
                    onChange={(e) => onChange(e.target.value)}
                    size="small"
                    sx={{ minWidth: 130 }}
                    InputLabelProps={{ shrink: true }}
                />
            );
        }
        if (columnKey === "priority") {
            return (
                <Select
                    value={value || "P2"}
                    onChange={(e) => onChange(e.target.value)}
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 110 }}
                >
                    <MenuItem value="P1">P1</MenuItem>
                    <MenuItem value="P2">P2</MenuItem>
                    <MenuItem value="P3">P3</MenuItem>
                    <MenuItem value="P4">P4</MenuItem>
                </Select>
            );
        }
        if (columnKey === "title") {
            return (
                <TextField
                    type="text"
                    value={value || ""}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Enter task title"
                    size="small"
                    sx={{ minWidth: 200 }}
                />
            );
        }
        return null;
    };

    const leftActions = (
        <>
            {shouldShow("employee_project_tasks", "create") && (
                <Button
                    className="bg-[#C72030] hover:bg-[#A01020] text-white px-2 sm:px-4"
                    onClick={() => setShowActionPanel(true)}
                >
                    <Plus className="w-4 h-4 sm:mr-2" />
                    <span className="hidden sm:inline">Action</span>
                </Button>
            )}
        </>
    );

    const rightActions = (
        <div className="flex flex-wrap items-center gap-1">
            {/* Total Tasks count - visible on all screen sizes */}
            <div className="flex items-center gap-1.5 px-2 py-1 bg-gray-50 rounded-lg border border-gray-200">
                <span className="text-gray-700 font-medium text-xs whitespace-nowrap">
                    Total:
                </span>
                <span className="text-sm font-bold text-[#C72030]">
                    {paginationData?.total_count || 0}
                </span>
            </div>

            {/* Task Type Toggle - Only show when NOT in milestone context */}
            {!mid && (
                <div className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-1">
                    <span className="text-gray-700 font-medium text-xs whitespace-nowrap">
                        My
                    </span>
                    <Switch
                        checked={taskType === "all"}
                        onChange={() => setTaskType(taskType === "all" ? "my" : "all")}
                        sx={{
                            "& .MuiSwitch-switchBase.Mui-checked": {
                                color: "#C72030",
                            },
                            "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                                backgroundColor: "#C72030",
                            },
                            transform: "scale(0.8)",
                            margin: "-4px",
                        }}
                    />
                    <span className="text-gray-700 font-medium text-xs whitespace-nowrap">
                        All
                    </span>
                </div>
            )}

            {/* View Type Selector */}
            <div className="relative" ref={viewDropdownRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-1 px-2 py-1.5 text-gray-700 hover:bg-gray-100 rounded"
                >
                    <span className="text-[#C72030] font-medium flex items-center gap-1">
                        {selectedView === "Kanban" ? (
                            <ChartNoAxesColumn className="w-3.5 h-3.5 rotate-180 text-[#C72030]" />
                        ) : selectedView === "Gantt" ? (
                            <ChartNoAxesGantt className="w-3.5 h-3.5 rotate-180 text-[#C72030]" />
                        ) : (
                            <List className="w-3.5 h-3.5 text-[#C72030]" />
                        )}
                        <span className="hidden sm:inline text-xs">{selectedView}</span>
                    </span>
                    <ChevronDown className="w-3 h-3 text-gray-600" />
                </button>

                {isOpen && (
                    <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[150px]">
                        <div className="py-2">
                            <button
                                onClick={() => {
                                    setSelectedView("Gantt");
                                    setIsOpen(false);
                                }}
                                className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                            >
                                <div className="w-4 flex justify-center">
                                    <ChartNoAxesGantt className="rotate-180 text-[#C72030]" />
                                </div>
                                <span className="text-gray-700">Gantt</span>
                            </button>
                            <button
                                onClick={() => {
                                    setSelectedView("Kanban");
                                    setIsOpen(false);
                                }}
                                className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                            >
                                <div className="w-4 flex justify-center">
                                    <ChartNoAxesColumn className="rotate-180 text-[#C72030]" />
                                </div>
                                <span className="text-gray-700">Kanban</span>
                            </button>

                            <button
                                onClick={() => {
                                    setSelectedView("List");
                                    setIsOpen(false);
                                }}
                                className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                            >
                                <div className="w-4 flex justify-center">
                                    <List className="w-4 h-4 text-[#C72030]" />
                                </div>
                                <span className="text-gray-700">List</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Status Filter */}
            <div className="relative" ref={statusDropdownRef}>
                <button
                    onClick={() => setOpenStatusOptions(!openStatusOptions)}
                    className="flex items-center gap-1 px-2 py-1.5 text-gray-700 hover:bg-gray-100 rounded"
                >
                    <span className="text-[#C72030] font-medium text-xs max-w-[50px] sm:max-w-[80px] truncate">
                        {STATUS_OPTIONS.find(
                            (option) => option.value === selectedFilterOption
                        )?.label || "All"}
                    </span>
                    <ChevronDown className="w-3 h-3 text-gray-600 flex-shrink-0" />
                </button>

                {openStatusOptions && (
                    <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[150px]">
                        <div className="py-2">
                            {STATUS_OPTIONS.map((option) => (
                                <button
                                    onClick={() => {
                                        setSelectedFilterOption(option.value);
                                        setOpenStatusOptions(false);
                                    }}
                                    className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                >
                                    <span className="text-gray-700">{option.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    if (selectedView === "Gantt") {
        return (
            <div className="p-3 sm:p-6">
                {location.pathname.includes("projects") && (
                    <Button
                        variant="ghost"
                        onClick={() => navigate(-1)}
                        className="px-0 mb-2"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </Button>
                )}
                <div className="flex items-center justify-between mb-4">
                    <Button
                        className="bg-[#C72030] hover:bg-[#A01020] text-white"
                        onClick={handleOpenDialog}
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Add
                    </Button>
                    <div className="relative" ref={viewDropdownRef}>
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded"
                        >
                            <span className="text-[#C72030] font-medium flex items-center gap-2">
                                <ChartNoAxesGantt className="w-4 h-4 rotate-180 text-[#C72030]" />
                                {selectedView}
                            </span>
                            <ChevronDown className="w-4 h-4 text-gray-600" />
                        </button>
                        {isOpen && (
                            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[180px]">
                                <div className="py-2">
                                    <button
                                        onClick={() => { setSelectedView("Gantt"); setIsOpen(false); }}
                                        className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                    >
                                        <div className="w-4 flex justify-center">
                                            <ChartNoAxesGantt className="rotate-180 text-[#C72030]" />
                                        </div>
                                        <span className="text-gray-700">Gantt</span>
                                    </button>
                                    <button
                                        onClick={() => { setSelectedView("Kanban"); setIsOpen(false); }}
                                        className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                    >
                                        <div className="w-4 flex justify-center">
                                            <ChartNoAxesColumn className="rotate-180 text-[#C72030]" />
                                        </div>
                                        <span className="text-gray-700">Kanban</span>
                                    </button>
                                    <button
                                        onClick={() => { setSelectedView("List"); setIsOpen(false); }}
                                        className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                    >
                                        <div className="w-4 flex justify-center">
                                            <List className="w-4 h-4 text-[#C72030]" />
                                        </div>
                                        <span className="text-gray-700">List</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <TasksGanttChart
                    projectId={projectId}
                    milestoneId={mid}
                    taskType={taskType}
                    filters={buildFilters()}
                />

                <Dialog
                    open={openTaskModal}
                    onClose={handleCloseModal}
                    TransitionComponent={Transition}
                    maxWidth={false}
                >
                    <DialogContent
                        className="w-full sm:w-1/2 fixed right-0 top-0 rounded-none bg-[#fff] text-sm overflow-y-auto"
                        style={{ margin: 0, maxHeight: "100vh", display: "flex", flexDirection: "column" }}
                        sx={{ padding: "0 !important", "& .MuiDialogContent-root": { padding: "0 !important", overflow: "auto" } }}
                    >
                        <div className="sticky top-0 bg-white z-10">
                            <h3 className="text-[14px] font-medium text-center mt-8">Add Tasks</h3>
                            <X className="absolute top-[26px] right-8 cursor-pointer w-4 h-4" onClick={handleCloseModal} />
                            <hr className="border border-[#E95420] mt-4" />
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <ProjectTaskCreateModal isEdit={false} onCloseModal={handleCloseModal} />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        );
    }

    if (selectedView === "Kanban") {
        return (
            <div className="p-3 sm:p-6">
                {location.pathname.includes("projects") && (
                    <Button
                        variant="ghost"
                        onClick={() => navigate(-1)}
                        className="px-0 mb-2"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </Button>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                        className="bg-[#C72030] hover:bg-[#A01020] text-white"
                        onClick={handleOpenDialog}
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Add
                    </Button>
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Task Type Toggle - Only show when NOT in milestone context */}
                        {!mid && (
                            <div className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2">
                                <span className="text-gray-700 font-medium text-xs sm:text-sm">
                                    My Task
                                </span>
                                <Switch
                                    checked={taskType === "all"}
                                    onChange={() =>
                                        setTaskType(taskType === "all" ? "my" : "all")
                                    }
                                    sx={{
                                        "& .MuiSwitch-switchBase.Mui-checked": {
                                            color: "#C72030",
                                        },
                                        "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                                            backgroundColor: "#C72030",
                                        },
                                    }}
                                />
                                <span className="text-gray-700 font-medium text-xs sm:text-sm">
                                    All Task
                                </span>
                            </div>
                        )}

                        <div className="relative">
                            <button
                                onClick={() => setIsOpen(!isOpen)}
                                className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded"
                            >
                                <span className="text-[#C72030] font-medium flex items-center gap-2">
                                    {selectedView === "Kanban" ? (
                                        <ChartNoAxesColumn className="w-4 h-4 rotate-180 text-[#C72030]" />
                                    ) : selectedView === "Gantt" ? (
                                        <ChartNoAxesGantt className="w-4 h-4 rotate-180 text-[#C72030]" />
                                    ) : (
                                        <List className="w-4 h-4 text-[#C72030]" />
                                    )}
                                    {selectedView}
                                </span>
                                <ChevronDown className="w-4 h-4 text-gray-600" />
                            </button>

                            {isOpen && (
                                <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[180px]">
                                    <div className="py-2">
                                        <button
                                            onClick={() => {
                                                setSelectedView("Gantt");
                                                setIsOpen(false);
                                            }}
                                            className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                        >
                                            <div className="w-4 flex justify-center">
                                                <ChartNoAxesGantt className="rotate-180 text-[#C72030]" />
                                            </div>
                                            <span className="text-gray-700">Gantt</span>
                                        </button>
                                        <button
                                            onClick={() => {
                                                setSelectedView("Kanban");
                                                setIsOpen(false);
                                            }}
                                            className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                        >
                                            <div className="w-4 flex justify-center">
                                                <ChartNoAxesColumn className="rotate-180 text-[#C72030]" />
                                            </div>
                                            <span className="text-gray-700">Kanban</span>
                                        </button>

                                        <button
                                            onClick={() => {
                                                setSelectedView("List");
                                                setIsOpen(false);
                                            }}
                                            className="flex items-center gap-3 w-full px-4 py-2 text-left hover:bg-gray-50"
                                        >
                                            <div className="w-4 flex justify-center">
                                                <List className="w-4 h-4 text-[#C72030]" />
                                            </div>
                                            <span className="text-gray-700">List</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <TaskManagementKanban
                    fetchData={() => {
                        setCurrentPage(1);
                        refetchTasks();
                    }}
                    showMyTasksOnly={taskType === "my"}
                    selectedFilterOption={selectedFilterOption}
                    selectedStatuses={appliedAdvancedFilters.selectedStatuses}
                    selectedWorkflowStatus={appliedAdvancedFilters.selectedWorkflowStatus}
                    selectedResponsible={appliedAdvancedFilters.selectedResponsible}
                    selectedCreators={appliedAdvancedFilters.selectedCreators}
                    selectedProjects={appliedAdvancedFilters.selectedProjects}
                    dates={appliedAdvancedFilters.dates}
                />

                <Dialog
                    open={openTaskModal}
                    onClose={handleCloseModal}
                    TransitionComponent={Transition}
                    maxWidth={false}
                >
                    <DialogContent
                        className="w-full sm:w-1/2 fixed right-0 top-0 rounded-none bg-[#fff] text-sm overflow-y-auto"
                        style={{
                            margin: 0,
                            maxHeight: "100vh",
                            display: "flex",
                            flexDirection: "column",
                        }}
                        sx={{
                            padding: "0 !important",
                            "& .MuiDialogContent-root": {
                                padding: "0 !important",
                                overflow: "auto",
                            },
                        }}
                    >
                        <div className="sticky top-0 bg-white z-10">
                            <h3 className="text-[14px] font-medium text-center mt-8">
                                Add Tasks
                            </h3>
                            <X
                                className="absolute top-[26px] right-8 cursor-pointer w-4 h-4"
                                onClick={handleCloseModal}
                            />
                            <hr className="border border-[#E95420] mt-4" />
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            <ProjectTaskCreateModal
                                isEdit={false}
                                onCloseModal={handleCloseModal}
                            />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        );
    }

    // Render subtasks as collapsible child rows
    const renderChildrenRows = (children: any[], parentId: string) => {
        return (
            <>
                {children.map((subtask, idx) => (
                    <tr
                        key={`${parentId}-subtask-${idx}`}
                        className="bg-blue-50 hover:bg-blue-100 border-b border-gray-200"
                    >
                        {/* Collapse column (empty for subtasks) */}
                        <td className="p-4 text-center w-12 min-w-12"></td>

                        {/* Checkbox to add this subtask to a sprint, same as parent tasks */}
                        <td className="p-4 w-12 min-w-12 text-center">
                            <div className="flex justify-center">
                                <Checkbox
                                    checked={selectedItems.includes(String(subtask.id))}
                                    onCheckedChange={(checked) =>
                                        handleSelectItem(String(subtask.id), !!checked)
                                    }
                                    aria-label={`Select subtask ${subtask.id}`}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            </div>
                        </td>

                        {/* Subtask data in same columns */}
                        {columns.map((column) => (
                            <td
                                key={`${parentId}-subtask-${idx}-${column.key}`}
                                className="p-4 text-left min-w-32"
                            >
                                {renderCell(subtask, column.key, true)}
                            </td>
                        ))}
                    </tr>
                ))}
            </>
        );
    };

    return (
        <div className="p-3 sm:p-6">
            {/* Breadcrumbs */}
            {location.pathname.includes("projects") && (
                <Breadcrumb className="mb-4">
                    <BreadcrumbList>
                        <BreadcrumbItem>
                            <BreadcrumbLink
                                onClick={() =>
                                    navigate(`/vas/projects/${projectId}/milestones/${mid}`)
                                }
                                className="cursor-pointer"
                            >
                                {projectName || "Project"}
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbLink
                                onClick={() =>
                                    navigate(`/vas/projects/${projectId}/milestones`)
                                }
                                className="cursor-pointer"
                            >
                                {milestoneName || "Milestone"}
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbPage>Tasks</BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            )}

            {/* {
                location.pathname.includes("projects") && (
                    <Button
                        variant="ghost"
                        onClick={() => navigate(-1)}
                        className="px-0 mb-2"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </Button>
                )
            } */}

            <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
                <EnhancedTable
                    data={tasks}
                    columns={columns}
                    // renderActions={renderActions}
                    renderCell={renderCell}
                    leftActions={leftActions}
                    rightActions={rightActions}
                    storageKey="projects-table"
                    onSort={handleColumnSort}
                    onSearchChange={handleSearchChange}
                    disableClientSearch
                    onFilterClick={() => setIsFilterModalOpen(true)}
                    // canAddRow={true}
                    loading={isLoading}
                    readonlyColumns={["id", "duration", "predecessor", "successor"]}
                    onAddRow={(newRowData) => {
                        handleSubmit(newRowData);
                    }}
                    renderEditableCell={renderEditableCell}
                    newRowPlaceholder="Click to add new task"
                    collapsible={true}
                    getChildrenKey={() => "sub_tasks_managements"}
                    renderChildrenRows={renderChildrenRows}
                    // enableFreeze={true}
                    // freezeColumnsCount={4}
                    selectable={true}
                    selectedItems={selectedItems}
                    onSelectAll={handleSelectAll}
                    onSelectItem={handleSelectItem}
                    getItemId={(item: any) => String(item.id)}
                />
            </div>

            <Dialog
                open={openTaskModal}
                onClose={handleCloseModal}
                TransitionComponent={Transition}
                maxWidth={false}
            >
                <DialogContent
                    className="w-full sm:w-1/2 fixed right-0 top-0 rounded-none bg-[#fff] text-sm overflow-y-auto"
                    style={{
                        margin: 0,
                        maxHeight: "100vh",
                        display: "flex",
                        flexDirection: "column",
                    }}
                    sx={{
                        padding: "0 !important",
                        "& .MuiDialogContent-root": {
                            padding: "0 !important",
                            overflow: "auto",
                        },
                    }}
                >
                    <div className="sticky top-0 bg-white z-10">
                        <h3 className="text-[14px] font-medium text-center mt-8">
                            Add Tasks
                        </h3>
                        <X
                            className="absolute top-[26px] right-8 cursor-pointer w-4 h-4"
                            onClick={handleCloseModal}
                        />
                        <hr className="border border-[#E95420] mt-4" />
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <ProjectTaskCreateModal
                            isEdit={false}
                            onCloseModal={handleCloseModal}
                        />
                    </div>
                </DialogContent>
            </Dialog>

            {paginationData && paginationData.total_pages > 1 && (
                <div className="flex justify-center mt-6">
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    onClick={() =>
                                        handlePageChange(
                                            Math.max(1, paginationData.current_page - 1)
                                        )
                                    }
                                    className={
                                        paginationData.current_page === 1 || isLoading
                                            ? "pointer-events-none opacity-50"
                                            : "cursor-pointer"
                                    }
                                />
                            </PaginationItem>
                            {renderPaginationItems()}
                            <PaginationItem>
                                <PaginationNext
                                    onClick={() =>
                                        handlePageChange(
                                            Math.min(
                                                paginationData.total_pages,
                                                paginationData.current_page + 1
                                            )
                                        )
                                    }
                                    className={
                                        paginationData.current_page ===
                                            paginationData.total_pages || isLoading
                                            ? "pointer-events-none opacity-50"
                                            : "cursor-pointer"
                                    }
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}

            {/* Advanced Filter Modal */}
            <Dialog
                open={isFilterModalOpen}
                onClose={() => setIsFilterModalOpen(false)}
                TransitionComponent={Transition}
                maxWidth={false}
            >
                <DialogContent
                    className="w-full max-w-sm fixed right-0 top-0 rounded-none bg-[#fff] text-sm overflow-y-auto h-full"
                    style={{
                        margin: 0,
                        maxHeight: "100vh",
                        display: "flex",
                        flexDirection: "column",
                    }}
                    sx={{
                        padding: "0 !important",
                        "& .MuiDialogContent-root": {
                            padding: "0 !important",
                            overflow: "auto",
                        },
                    }}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-5 border-b sticky top-0 bg-white z-10">
                        <h2 className="text-xl font-semibold">Filter</h2>
                        <X
                            className="cursor-pointer"
                            onClick={() => setIsFilterModalOpen(false)}
                        />
                    </div>

                    {/* Search Bar */}
                    <div className="px-6 py-4 border-b">
                        <div className="relative">
                            <Search
                                className="absolute left-3 top-2.5 text-red-400"
                                size={18}
                            />
                            <input
                                type="text"
                                placeholder="Filter search..."
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-red-600"
                            />
                        </div>
                    </div>

                    {/* Filter Options */}
                    <div className="flex-1 overflow-y-auto divide-y">
                        {/* Project - Only show when NOT in project view */}
                        {!location.pathname.includes("/projects/") && (
                            <div className="p-6 py-3">
                                <div
                                    className="flex items-center justify-between cursor-pointer"
                                    onClick={() => toggleDropdown("project")}
                                >
                                    <span className="font-medium text-sm select-none">
                                        Project
                                    </span>
                                    {dropdowns.project ? (
                                        <ChevronDown className="text-gray-400" />
                                    ) : (
                                        <ChevronRight className="text-gray-400" />
                                    )}
                                </div>
                                {dropdowns.project && (
                                    <div className="mt-4 border">
                                        <div className="relative border-b">
                                            <Search
                                                className="absolute left-3 top-2.5 text-red-400"
                                                size={16}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Filter project..."
                                                className="w-full pl-8 pr-4 py-2 text-sm border focus:outline-none"
                                                value={searchTerms.project}
                                                onChange={(e) =>
                                                    setSearchTerms({
                                                        ...searchTerms,
                                                        project: e.target.value,
                                                    })
                                                }
                                            />
                                        </div>
                                        {renderCheckboxList(
                                            projectOptions,
                                            selectedProjects,
                                            setSelectedProjects,
                                            searchTerms.project
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Status */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("status")}
                            >
                                <span className="font-medium text-sm select-none">Status</span>
                                {dropdowns.status ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.status && (
                                <div className="mt-4 border">
                                    <div className="relative border-b">
                                        <Search
                                            className="absolute left-3 top-2.5 text-red-400"
                                            size={16}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Filter status..."
                                            className="w-full pl-8 pr-4 py-2 text-sm border focus:outline-none"
                                            value={searchTerms.status}
                                            onChange={(e) =>
                                                setSearchTerms({
                                                    ...searchTerms,
                                                    status: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    {renderCheckboxList(
                                        STATUS_OPTIONS.filter((opt) => opt.value !== "all"),
                                        selectedStatuses,
                                        setSelectedStatuses,
                                        searchTerms.status
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Workflow Status */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("workflowStatus")}
                            >
                                <span className="font-medium text-sm select-none">
                                    Workflow Status
                                </span>
                                {dropdowns.workflowStatus ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.workflowStatus && (
                                <div className="mt-4 border">
                                    <div className="relative border-b">
                                        <Search
                                            className="absolute left-3 top-2.5 text-red-400"
                                            size={16}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Filter workflow status..."
                                            className="w-full pl-8 pr-4 py-2 text-sm border focus:outline-none"
                                            value={searchTerms.workflowStatus}
                                            onChange={(e) =>
                                                setSearchTerms({
                                                    ...searchTerms,
                                                    workflowStatus: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    {renderCheckboxList(
                                        statuses,
                                        selectedWorkflowStatus,
                                        setSelectedWorkflowStatus,
                                        searchTerms.workflowStatus
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Responsible Person */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("responsiblePerson")}
                            >
                                <span className="font-medium text-sm select-none">
                                    Responsible Person
                                </span>
                                {dropdowns.responsiblePerson ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.responsiblePerson && (
                                <div className="mt-4 border">
                                    <div className="relative border-b">
                                        <Search
                                            className="absolute left-3 top-2.5 text-red-400"
                                            size={16}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Filter responsible person..."
                                            className="w-full pl-8 pr-4 py-2 text-sm border focus:outline-none"
                                            value={searchTerms.responsiblePerson}
                                            onChange={(e) =>
                                                setSearchTerms({
                                                    ...searchTerms,
                                                    responsiblePerson: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    {renderGroupedUserCheckboxList(
                                        users,
                                        selectedResponsible,
                                        setSelectedResponsible,
                                        searchTerms.responsiblePerson
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Created By */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("createdBy")}
                            >
                                <span className="font-medium text-sm select-none">
                                    Created By
                                </span>
                                {dropdowns.createdBy ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.createdBy && (
                                <div className="mt-4 border">
                                    <div className="relative border-b">
                                        <Search
                                            className="absolute left-3 top-2.5 text-red-400"
                                            size={16}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Filter created by..."
                                            className="w-full pl-8 pr-4 py-2 text-sm border focus:outline-none"
                                            value={searchTerms.createdBy}
                                            onChange={(e) =>
                                                setSearchTerms({
                                                    ...searchTerms,
                                                    createdBy: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    {renderGroupedUserCheckboxList(
                                        users,
                                        selectedCreators,
                                        setSelectedCreators,
                                        searchTerms.createdBy
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Tags */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("tags")}
                            >
                                <span className="font-medium text-sm select-none">Tags</span>
                                {dropdowns.tags ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.tags && (
                                <div className="mt-4 border">
                                    <div className="relative border-b">
                                        <Search
                                            className="absolute left-3 top-2.5 text-red-400"
                                            size={16}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Filter tags..."
                                            className="w-full pl-8 pr-4 py-2 text-sm border focus:outline-none"
                                            value={searchTerms.tags}
                                            onChange={(e) =>
                                                setSearchTerms({ ...searchTerms, tags: e.target.value })
                                            }
                                        />
                                    </div>
                                    {renderCheckboxList(
                                        tags.map((tag: any) => ({
                                            label: tag.name || tag.label,
                                            value: tag.id,
                                        })),
                                        selectedTags,
                                        setSelectedTags,
                                        searchTerms.tags
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Completed At */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("completedAt")}
                            >
                                <span className="font-medium text-sm select-none">
                                    Completed At
                                </span>
                                {dropdowns.completedAt ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.completedAt && (
                                <div className="mt-4">
                                    <input
                                        type="date"
                                        value={dates.completedAt}
                                        onChange={(e) =>
                                            setDates({ ...dates, completedAt: e.target.value })
                                        }
                                        className="w-full p-2 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-red-600"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Date Range */}
                        <div className="p-6 py-3">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleDropdown("dateRange")}
                            >
                                <span className="font-medium text-sm select-none">
                                    Date Range
                                </span>
                                {dropdowns.dateRange ? (
                                    <ChevronDown className="text-gray-400" />
                                ) : (
                                    <ChevronRight className="text-gray-400" />
                                )}
                            </div>
                            {dropdowns.dateRange && (
                                <div className="mt-4">
                                    <div className="relative mb-3">
                                        <input
                                            type="text"
                                            readOnly
                                            placeholder="MM/DD/YYYY – MM/DD/YYYY"
                                            onClick={() => setIsDateRangePickerOpen(true)}
                                            value={
                                                dateRangeFilter.startDate
                                                    ? `${formatYMDToDisplay(dateRangeFilter.startDate)} – ${dateRangeFilter.endDate
                                                        ? formatYMDToDisplay(dateRangeFilter.endDate)
                                                        : "MM/DD/YYYY"
                                                    }`
                                                    : ""
                                            }
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 pr-9 text-sm cursor-pointer focus:outline-none focus:ring-1 focus:ring-red-600"
                                        />
                                        {dateRangeFilter.startDate ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDateRangeFilter({ startDate: "", endDate: "" })
                                                }
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                                aria-label="Clear date range"
                                            >
                                                <X size={14} />
                                            </button>
                                        ) : (
                                            <CalendarIcon
                                                size={14}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                            />
                                        )}
                                    </div>
                                    {isDateRangePickerOpen && (
                                        <DateRangePicker
                                            startDate={parseYMDToDate(dateRangeFilter.startDate)}
                                            endDate={parseYMDToDate(dateRangeFilter.endDate)}
                                            onChange={({ startDate, endDate }) => {
                                                setDateRangeFilter({
                                                    startDate: startDate ? formatDateToYMD(startDate) : "",
                                                    endDate: endDate ? formatDateToYMD(endDate) : "",
                                                });
                                                if (startDate && endDate) {
                                                    setIsDateRangePickerOpen(false);
                                                }
                                            }}
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-center items-center gap-4 px-6 py-3 border-t sticky bottom-0 bg-white">
                        <button
                            className="bg-[#C72030] text-white rounded px-10 py-2 text-sm font-semibold hover:bg-[#b71c1c]"
                            onClick={handleApplyFilter}
                        >
                            Apply
                        </button>
                        <button
                            className="border border-[#C72030] text-[#C72030] rounded px-10 py-2 text-sm font-semibold hover:bg-red-50"
                            onClick={handleClearFilters}
                        >
                            Reset
                        </button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Pause Reason Modal */}
            <PauseReasonModal
                isOpen={isPauseModalOpen}
                onClose={() => {
                    setIsPauseModalOpen(false);
                    setPauseTaskId(null);
                }}
                onSubmit={handlePauseTaskSubmit}
                onEndTask={handleEndTaskSubmit}
                isLoading={isPauseLoading}
                taskId={pauseTaskId}
            />

            {/* Hold Reason Modal */}
            <HoldReasonModal
                isOpen={isHoldModalOpen}
                onClose={() => {
                    setIsHoldModalOpen(false);
                    setHoldTaskId(null);
                }}
                onSubmit={handleHoldReasonSubmit}
                isLoading={isHoldLoading}
                taskId={holdTaskId}
            />

            {/* Responsible Person Change Reason Modal */}
            <ResponsiblePersonReasonModal
                isOpen={isResponsibleModalOpen}
                onClose={() => {
                    setIsResponsibleModalOpen(false);
                    setResponsibleTaskId(null);
                    setPendingResponsiblePersonId(null);
                }}
                onSubmit={handleResponsiblePersonReasonSubmit}
                isLoading={isResponsibleLoading}
                taskId={responsibleTaskId}
                pendingResponsiblePersonId={pendingResponsiblePersonId}
                users={users}
            />

            {/* Overdue Reason Modal */}
            <OverdueReasonModal
                isOpen={isOverdueModalOpen}
                onClose={() => {
                    setIsOverdueModalOpen(false);
                    setOverdueTaskId(null);
                    setPendingCompletionPercentage(0);
                }}
                onSubmit={handleOverdueReasonSubmit}
                isLoading={isOverdueLoading}
            />

            {/* Status Change Confirmation Modal */}
            <ConfirmationModal
                isOpen={isStatusConfirmOpen}
                onClose={() => {
                    setIsStatusConfirmOpen(false);
                    setPendingDirectStatusChange(null);
                }}
                onConfirm={handleConfirmDirectStatusChange}
                isLoading={isStatusConfirmLoading}
                title="Change Status"
                message={
                    <>
                        Are you sure you want to change the status to{" "}
                        <span className="font-medium text-gray-900">
                            {statusOptions.find(
                                (opt) => opt.value === pendingDirectStatusChange?.status
                            )?.label ||
                                pendingDirectStatusChange?.status ||
                                ""}
                        </span>
                        ?
                    </>
                }
            />

            {/* Play (Start) Confirmation Modal */}
            <ConfirmationModal
                isOpen={isPlayConfirmOpen}
                onClose={() => {
                    setIsPlayConfirmOpen(false);
                    setPendingPlayTaskId(null);
                }}
                onConfirm={handleConfirmPlayTask}
                isLoading={isPlayConfirmLoading}
                title="Start Task"
                message="Are you sure you want to start this task?"
                loadingLabel="Starting..."
            />

            {showActionPanel && (
                <SelectionPanel
                    onAdd={handleOpenDialog}
                    onImport={() => setIsImportModalOpen(true)}
                    onClearSelection={() => setShowActionPanel(false)}
                />
            )}

            {selectedItems.length > 0 && (
                <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white shadow-[0px_4px_20px_rgba(0,0,0,0.15)] rounded-lg z-50 flex h-[105px] w-[90vw] sm:w-auto selection-panel">
                    <div className="w-[44px] bg-[#C4B59A] rounded-l-lg flex flex-col items-center justify-center">
                        <div className="text-[#C72030] font-bold text-lg"></div>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-6 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[#1a1a1a]">Action</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                onClick={() => {
                                    fetchSprintsList();
                                    setIsAddToSprintModalOpen(true);
                                }}
                                variant="ghost"
                                size="sm"
                                className="flex flex-col items-center gap-1 h-auto py-2 px-3 hover:bg-gray-50 transition-colors duration-200"
                            >
                                <Plus className="w-6 h-6 text-black" />
                                <span className="text-xs text-gray-600">Add to Sprint</span>
                            </Button>
                        </div>
                    </div>
                    <div className="w-[44px] flex items-center justify-center border-l border-gray-200">
                        <button
                            onClick={() => setSelectedItems([])}
                            className="w-full h-full flex items-center justify-center hover:bg-gray-50 transition-colors duration-200"
                        >
                            <X className="w-4 h-4 text-black" />
                        </button>
                    </div>
                </div>
            )}

            <AddToSprintModal
                isOpen={isAddToSprintModalOpen}
                onClose={() => {
                    setIsAddToSprintModalOpen(false);
                    setSelectedSprintId("");
                }}
                sprints={sprints}
                selectedSprintId={selectedSprintId}
                setSelectedSprintId={setSelectedSprintId}
                onSubmit={handleAddToSprintSubmit}
                isLoading={isAddingToSprint}
            />

            <CommonImportModal
                selectedFile={selectedFile}
                setSelectedFile={setSelectedFile}
                open={isImportModalOpen}
                onOpenChange={setIsImportModalOpen}
                title="Import Tasks"
                entityType="tasks"
                onSampleDownload={handleSampleDownload}
                onImport={handleImportTasks}
                isUploading={importMutation.isPending}
            />
        </div>
    );
};

export default ProjectTasksPage;
