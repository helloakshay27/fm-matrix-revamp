import { useEffect, useState, useCallback } from "react";
import { refreshPendingApprovalsCount } from "@/utils/pendingApprovalsRefresh";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { redirect, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Copy,
  Printer,
  Rss,
  ArrowLeft,
  FileText,
  File,
  Eye,
  FileSpreadsheet,
  Download,
  Edit,
  AlertTriangle,
  Contact,
  ScrollText,
  ClipboardList,
  Images,
  Loader2
} from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { getMaterialPRById, fetchWBS } from "@/store/slices/materialPRSlice";
import { format } from "date-fns";
import axios from "axios";
import { toast } from "sonner";
import { numberToIndianCurrencyWords } from "@/utils/amountToText";
import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import { ColumnConfig } from "@/hooks/useEnhancedTable";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  DialogContentText,
} from "@mui/material";
import { approvePO, rejectPO } from "@/store/slices/purchaseOrderSlice";
import { AttachmentPreviewModal } from "@/components/AttachmentPreviewModal";
import { approveDeletionRequest } from "@/store/slices/pendingApprovalSlice";
import { getReturnToFromState } from "@/utils/listBackNavigation";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";

// Interfaces
interface BillingAddress {
  phone?: string;
  email?: string;
  pan_number?: string;
  fax?: string;
  gst_number?: string;
  address?: string;
}

interface Supplier {
  company_name?: string;
  email?: string;
  address?: string;
}

interface ApprovalLevel {
  name: string;
  status_label: string;
  approved_by?: string;
  approval_date?: string;
  rejection_reason?: string;
}

interface Inventory {
  id: string;
  name?: string;
}

interface PRInventory {
  gl_account: string;
  tax_code?: string;
  id?: number;
  inventory?: Inventory;
  availability?: string;
  sac_hsn_code?: string;
  expected_date?: string;
  prod_desc?: string;
  quantity?: number;
  unit?: string;
  total_value?: number;
  rate?: number;
  approved_qty?: number;
  transfer_qty?: number;
  wbs_code?: string;
  general_storage?: string;
}

interface Attachment {
  id: number;
  url: string;
  document_name?: string;
  document_file_name?: string;
}

interface MaterialPR {
  invoice_approval_histories: any;
  created_by: string;
  pms_po_inventories: any;
  active?: boolean;
  id?: string;
  external_id?: string;
  po_date?: string;
  all_level_approved?: boolean;
  plant_detail?: {
    plant_name?: string;
  };
  related_to?: string;
  reference_number?: string;
  adminApproval?: string;
  total_amount?: number;
  terms_conditions?: string;
  billing_address?: BillingAddress;
  supplier?: Supplier;
  approval_levels?: ApprovalLevel[];
  pms_pr_inventories?: PRInventory[];
  attachments?: Attachment[];
  show_send_sap_yes?: boolean;
  can_edit_wbs_codes?: boolean;
  pr_type?: string;

}

interface TableRow {
  id: number;
  srNo: number;
  item?: string;
  availability?: string;
  sacHsnCode?: string;
  expected_date?: string;
  prod_desc?: string;
  quantity?: string;
  unit?: string;
  total_value?: string;
  rate?: string;
  amount?: string;
  approved_qty?: string;
  transfer_qty?: string;
  wbs_code?: string;
  general_storage?: string;
  gl_account?: string;
  tax_code?: string;
}

// Column configuration
const columns: ColumnConfig[] = [
  { key: "srNo", label: "SR No.", sortable: true, defaultVisible: true },
  { key: "item", label: "Item", sortable: true, defaultVisible: true },
  {
    key: "sacHsnCode",
    label: "SAC/HSN Code",
    sortable: true,
    defaultVisible: true,
  },
  { key: "unit", label: "Unit", sortable: true, defaultVisible: true },
  { key: "rate", label: "Rate", sortable: true, defaultVisible: true },
  { key: "amount", label: "Amount", sortable: true, defaultVisible: true },
  {
    key: "gl_account",
    label: "GL Account",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "tax_code",
    label: "Tax Code",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "general_storage",
    label: "General Storage",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "expected_date",
    label: "Expected Date",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "prod_desc",
    label: "Product Additional Text",
    sortable: true,
    defaultVisible: true,
  },
  { key: "quantity", label: "Quantity", sortable: true, defaultVisible: true },
  {
    key: "total_value",
    label: "Moving Avg Rate",
    sortable: true,
    defaultVisible: true,
  },
  {
    key: "approved_qty",
    label: "Approved Qty",
    sortable: true,
    defaultVisible: true,
  },
  { key: "wbs_code", label: "Wbs Code", sortable: true, defaultVisible: true },
];

const formatIndian = (val: string | number | null | undefined): string => {
  if (val === "" || val === null || val === undefined) return "-";
  const n = parseFloat(String(val));
  if (isNaN(n)) return String(val);
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

export const MaterialPRDetailsPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { shouldShow } = useDynamicPermissions()
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const levelId = searchParams.get("level_id");
  const userId = searchParams.get("user_id");
  const requestId = searchParams.get("request_id");
  const shouldShowButtons = Boolean(levelId && userId);
  const token = localStorage.getItem("token");
  const baseUrl = localStorage.getItem("baseUrl");

  const [isDeletionRequest, setIsDeletionRequest] = useState(false)
  const [pr, setPR] = useState<MaterialPR>({} as MaterialPR);
  const [loading, setLoading] = useState<boolean>(true);
  const [openRejectDialog, setOpenRejectDialog] = useState(false);
  const [rejectComment, setRejectComment] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<Attachment | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [showEditWbsModal, setShowEditWbsModal] = useState(false);
  const [wbsCodes, setWbsCodes] = useState([]);
  const [inventories, setInventories] = useState([]);
  const [openDeletionModal, setOpenDeletionModal] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [testRunLoading, setTestRunLoading] = useState(false)
  const [sapPushDisabled, setSapPushDisabled] = useState(false)
  const [updatedWbsCodes, setUpdatedWbsCodes] = useState<{
    [key: string]: string;
  }>({})
  const [updatedGlAccounts, setUpdatedGlAccounts] = useState<{
    [key: string]: string;
  }>({})
  const [updatedTaxCodes, setUpdatedTaxCodes] = useState<{
    [key: string]: string;
  }>({})
  const [updatedHsnCodes, setUpdatedHsnCodes] = useState<{
    [key: string]: string;
  }>({})
  const [buttonCondition, setButtonCondition] = useState({
    showSap: false,
    editWbsCode: false,
    canEditAll: false,
  });
  const [externalApiCalls, setExternalApiCalls] = useState<any[]>([]);

  useEffect(() => {
    if (searchParams.get("type") === "delete-request") {
      setIsDeletionRequest(true)
    }
  }, [])

  // Fetch PR data
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      if (!baseUrl || !token) {
        toast.error("Missing required configuration");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await dispatch(
          getMaterialPRById({ baseUrl, token, id })
        ).unwrap();
        setPR(response);
        setButtonCondition({
          showSap: response.show_send_sap_yes,
          editWbsCode: response.can_edit_wbs_codes,
          canEditAll: response.can_edit_all,
        });
        // Set external API calls if available
        if (response.api_calls && Array.isArray(response.api_calls)) {
          setExternalApiCalls(response.api_calls);
          console.log("API Calls set in state:", response.api_calls);
        }
        // Initialize updatedWbsCodes with current WBS codes
        const initialWbsCodes = response.pms_po_inventories?.reduce(
          (acc: { [key: string]: string }, item: PRInventory) => {
            const key = item.id?.toString();
            acc[key] = item.wbs_code || "";
            return acc;
          },
          {}
        );
        // CORRECT - use pms_po_inventories which has gl_account and tax_code
        const initialGlAccounts = response.pms_po_inventories?.reduce(
          (acc: { [key: string]: string }, item: PRInventory) => {
            const key = item.id?.toString();
            acc[key] = item.gl_account || "";
            return acc;
          },
          {}
        );

        const initialTaxCodes = response.pms_po_inventories?.reduce(
          (acc: { [key: string]: string }, item: PRInventory) => {
            const key = item.id?.toString();
            acc[key] = item.tax_code || "";
            return acc;
          },
          {}
        );
        const initialHsnCodes = response.pms_pr_inventories?.reduce(
          (acc: { [key: string]: string }, item: PRInventory) => {
            const key = item.id?.toString();
            acc[key] = item.sac_hsn_code || "";
            return acc;
          },
          {}
        );
        setUpdatedWbsCodes(initialWbsCodes || {});
        setUpdatedGlAccounts(initialGlAccounts || {});
        setUpdatedTaxCodes(initialTaxCodes || {});
        setUpdatedHsnCodes(initialHsnCodes || {});
      } catch (err) {
        console.error("Error fetching PR:", err);
        toast.error("Failed to fetch purchase request");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [dispatch, id]);

  // Fetch WBS codes
  useEffect(() => {
    const fetchData = async () => {

      if (!baseUrl || !token) {
        toast.error("Missing required configuration");
        return;
      }

      try {
        const response = await dispatch(fetchWBS({ baseUrl, token })).unwrap();
        setWbsCodes(response.wbs);
      } catch (error) {
        console.log(error);
        toast.error(error);
      }
    };
    fetchData();
  }, [dispatch]);

  // Fetch Inventories
  useEffect(() => {
    const fetchInventoriesData = async () => {
      if (!baseUrl || !token) {
        return;
      }

      try {
        const response = await axios.get(
          `https://${baseUrl}/pms/inventories/get_inventories_for_purchase_order.json`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (response.data.inventories && Array.isArray(response.data.inventories)) {
          setInventories(response.data.inventories);
        }
      } catch (error) {
        console.error("Error fetching inventories:", error);
      }
    };
    fetchInventoriesData();
  }, []);

  // Handle WBS code change
  const handleWbsCodeChange = useCallback((event, item: PRInventory) => {
    const newWbsCode = event.target.value as string;
    const itemKey = item.id?.toString() || item.toString();
    setUpdatedWbsCodes((prev) => ({
      ...prev,
      [itemKey]: newWbsCode,
    }));
  }, []);

  // Handle GL Account change
  const handleGlAccountChange = useCallback((event, item: PRInventory) => {
    const newGlAccount = event.target.value as string;
    const itemKey = item.id?.toString() || item.toString();
    setUpdatedGlAccounts((prev) => ({
      ...prev,
      [itemKey]: newGlAccount,
    }));
  }, []);

  // Handle Tax Code change
  const handleTaxCodeChange = useCallback((event, item: PRInventory) => {
    const newTaxCode = event.target.value as string;
    const itemKey = item.id?.toString() || item.toString();
    setUpdatedTaxCodes((prev) => ({
      ...prev,
      [itemKey]: newTaxCode,
    }));
  }, []);

  // Handle HSN Code change
  const handleHsnCodeChange = useCallback((event, item: PRInventory) => {
    const newHsnCode = event.target.value as string;
    const itemKey = item.id?.toString() || item.toString();
    setUpdatedHsnCodes((prev) => ({
      ...prev,
      [itemKey]: newHsnCode,
    }));
  }, []);

  // Handle Material/Inventory change - fetch HSN code
  const handleInventoryChange = useCallback(async (event, item: PRInventory) => {
    const newInventoryId = event.target.value as string;
    const itemKey = item.id?.toString() || item.toString();

    try {
      const response = await axios.get(
        `https://${baseUrl}/pms/purchase_orders/${newInventoryId}/hsn_code_categories.json`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Update the item with fetched HSN code
      if (response.data?.hsn) {
        setUpdatedHsnCodes((prev) => ({
          ...prev,
          [itemKey]: response.data.hsn.code || "",
        }));
        toast.success("HSN code loaded successfully");
      }
    } catch (error) {
      console.error("Error fetching HSN code for inventory:", error);
      toast.error("Failed to fetch HSN code");
    }
  }, [baseUrl, token]);

  // Handle WBS code change - fetch GL code
  const handleWbsCodeChangeWithGlFetch = useCallback(async (event, item: PRInventory) => {
    const newWbsCode = event.target.value as string;
    const itemKey = item.id?.toString() || item.toString();

    // Update WBS code
    setUpdatedWbsCodes((prev) => ({
      ...prev,
      [itemKey]: newWbsCode,
    }));

    // Fetch GL code for the WBS
    if (newWbsCode) {
      try {
        const response = await axios.get(
          `https://${baseUrl}/wbs_costs/get_gl_code.json?wbs_code=${newWbsCode}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data?.gl_code) {
          setUpdatedGlAccounts((prev) => ({
            ...prev,
            [itemKey]: response.data.gl_code,
          }));
          toast.success(`GL Code ${response.data.gl_code} loaded successfully`);
        }
      } catch (error) {
        console.error("Error fetching GL code for WBS:", error);
        toast.error("Failed to fetch GL code");
      }
    }
  }, [baseUrl, token]);

  // Handle update WBS codes to backend
  const handleUpdateWbsCodes = useCallback(async () => {

    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }

    try {
      const updates = {
        pms_po_inventory_updates: Object.entries(updatedWbsCodes).map(([itemKey]) => ({
          id: itemKey,
          wbs_code: updatedWbsCodes[itemKey],
          gl_account: updatedGlAccounts[itemKey],   // stale if not in deps
          tax_code: updatedTaxCodes[itemKey],
          sac_hsn_code: updatedHsnCodes[itemKey]
        }))
      }

      await axios.patch(
        `https://${baseUrl}/pms/purchase_orders/bulk_update_wbs_codes.json`,
        updates,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success("Details updated successfully");

      setShowEditWbsModal(false);

      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 2: Fetch the updated details after test run
      try {
        const detailsResponse = await dispatch(
          getMaterialPRById({ baseUrl, token, id })
        ).unwrap();
        setPR(detailsResponse);
        setButtonCondition({
          showSap: detailsResponse.show_send_sap_yes,
          editWbsCode: detailsResponse.can_edit_wbs_codes,
          canEditAll: detailsResponse.can_edit_all,
        });
        if (detailsResponse.api_calls && Array.isArray(detailsResponse.api_calls)) {
          setExternalApiCalls(detailsResponse.api_calls);
        }
        toast.info("Test results loaded successfully");
      } catch (detailsError) {
        console.error("Error loading test results:", detailsError);
        toast.error("Failed to load test results");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update details");
    }
  }, [id, updatedWbsCodes, updatedGlAccounts, updatedTaxCodes, updatedHsnCodes]); // ← add all state deps

  const handleApproveDeletionRequest = async () => {
    const payload = {
      level_id: Number(levelId),
      user_id: Number(userId),
      approve: true,
      redirect: false
    }
    try {
      await dispatch(approveDeletionRequest({ baseUrl, token, id: requestId, data: payload })).unwrap();
      toast.success("Deletion request approved successfully");
      navigate(-1);
    } catch (error) {
      console.log(error)
    }
  }

  const handleRejectDeletionRequest = async () => {
    const payload = {
      level_id: Number(levelId),
      user_id: Number(userId),
      approve: false,
      redirect: false,
      rejection_reason: rejectComment
    }
    try {
      await dispatch(approveDeletionRequest({ baseUrl, token, id: requestId, data: payload })).unwrap();
      toast.success("Deletion request rejected successfully");
      navigate(-1);
    } catch (error) {
      console.log(error)
    }
  }

  const handleApprove = async () => {
    if (isDeletionRequest) {
      await handleApproveDeletionRequest();
    } else {
      if (!baseUrl || !token || !id || !levelId || !userId) {
        toast.error("Missing required configuration");
        return;
      }

      const payload = {
        pms_purchase_order: {
          id: Number(id),
          pms_pr_inventories_attributes:
            pr.pms_pr_inventories?.map((item) => ({
              id: item.id,
              rate: item.rate,
              total_value: item.total_value,
              approved_qty: item.quantity,
              transfer_qty: item.transfer_qty,
            })) || [],
        },
        level_id: Number(levelId),
        user_id: Number(userId),
        approve: true,
      };

      try {
        const response = await dispatch(
          approvePO({ baseUrl, token, id: Number(id), data: payload })
        ).unwrap();
        toast.success(response?.message || "PR approved successfully");
        refreshPendingApprovalsCount();
        navigate(`/finance/pending-approvals`);
      } catch (error: any) {
        toast.error(error.message || "Failed to approve PO");
      }
    }
  };

  // Handle reject action
  const handleRejectConfirm = useCallback(async () => {
    if (!rejectComment.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    if (!baseUrl || !token || !id || !levelId || !userId) {
      toast.error("Missing required configuration");
      return;
    }

    if (isDeletionRequest) {
      await handleRejectDeletionRequest();
    } else {
      const payload = {
        level_id: levelId,
        approve: "false",
        user_id: userId,
        rejection_reason: rejectComment,
        redirect: false,
      };

      try {
        const response = await dispatch(
          rejectPO({ baseUrl, token, id: Number(id), data: payload })
        ).unwrap();
        toast.success(response?.message || "PO rejected successfully");
        refreshPendingApprovalsCount();
        navigate(`/finance/pending-approvals`);
      } catch (error: any) {
        toast.error(error.message || "Failed to reject PO");
      } finally {
        setOpenRejectDialog(false);
        setRejectComment("");
      }
    }
  }, [dispatch, id, levelId, userId, rejectComment, navigate]);

  // Handle send to SAP
  const handleSendToSap = useCallback(async () => {
    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }
    setSapPushDisabled(true);
    try {
      // Step 1: Push to SAP
      const response = await axios.get<{ message: string }>(
        `https://${baseUrl}/pms/purchase_orders/${id}.json?send_sap=yes`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success(response.data.message);

      // Wait for SAP to process
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 2: Fetch the updated details after SAP push
      try {
        const detailsResponse = await dispatch(
          getMaterialPRById({ baseUrl, token, id })
        ).unwrap();
        setPR(detailsResponse);
        setButtonCondition({
          showSap: detailsResponse.show_send_sap_yes,
          editWbsCode: detailsResponse.can_edit_wbs_codes,
          canEditAll: detailsResponse.can_edit_all,
        });
        if (detailsResponse.api_calls && Array.isArray(detailsResponse.api_calls)) {
          setExternalApiCalls(detailsResponse.api_calls);
        }
        toast.info("Details updated successfully");
      } catch (detailsError) {
        console.error("Error loading updated details:", detailsError);
        toast.error("Failed to load updated details");
      }

      // Disable the button after successful push

    } catch (error: any) {
      toast.error(error.message || "Failed to push to SAP");
    }
  }, [id, baseUrl, token, dispatch]);

  // Handle test run
  const handleTestRun = useCallback(async () => {
    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }

    try {
      setTestRunLoading(true);
      // Step 1: Run the test
      const response = await axios.get<{ message: string }>(
        `https://${baseUrl}/pms/purchase_orders/test_run.json?id=${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success(response.data.message || "test run completed successfully");

      // Wait for results to be ready
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 2: Fetch the updated details after test run
      try {
        const detailsResponse = await dispatch(
          getMaterialPRById({ baseUrl, token, id })
        ).unwrap();
        setPR(detailsResponse);
        setButtonCondition({
          showSap: detailsResponse.show_send_sap_yes,
          editWbsCode: detailsResponse.can_edit_wbs_codes,
          canEditAll: detailsResponse.can_edit_all,
        });
        if (detailsResponse.api_calls && Array.isArray(detailsResponse.api_calls)) {
          setExternalApiCalls(detailsResponse.api_calls);
        }
        toast.info("Test results loaded successfully");
      } catch (detailsError) {
        console.error("Error loading test results:", detailsError);
        toast.error("Failed to load test results");
      }


    } catch (error: any) {
      toast.error(error.message || "Failed to run test run");
    } finally {
      setTestRunLoading(false);
    }
  }, [id, baseUrl, token, dispatch]);

  const handleDelete = async () => {
    const payload = {
      deletion_request: {
        resource_id: id,
        resource_type: "Pms::PurchaseOrder",
        approve: false
      }
    }
    try {
      await axios.post(`https://${baseUrl}/deletion_requests.json`, payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      toast.success("Deletion request raised successfully")
      setOpenDeletionModal(false)
    } catch (error) {
      console.log(error)
      toast.error(error.response.data.error)
    }
  }

  // Handle print
  const handlePrint = useCallback(async () => {
    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }
    setPrinting(true);
    try {
      const response = await axios.get(
        `https://${baseUrl}/pms/purchase_orders/${id}/print_pdf.pdf`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "material_pr.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);
    } catch (error: any) {
      toast.error(error.message || "Failed to download PDF");
    } finally {
      setPrinting(false);
    }
  }, [id]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const tableData: TableRow[] =
    pr?.pms_po_inventories?.map((item, index) => ({
      id: item.id || index,
      srNo: index + 1,
      item: item.inventory?.name ?? "-",
      availability: item.availability ?? "-",
      sacHsnCode: item.sac_hsn_code ?? "-",
      expected_date: item.expected_date
        ? format(new Date(item.expected_date), "dd-MM-yyyy")
        : "NA",
      prod_desc: item.prod_desc ?? "-",
      quantity: item.quantity?.toString() ?? "0",
      unit: item.unit ?? "-",
      total_value: formatIndian(item.total_value),
      rate: formatIndian(item.rate),
      amount: formatIndian(item.total_value),
      approved_qty: item.approved_qty?.toString() ?? "0",
      transfer_qty: item.transfer_qty?.toString() ?? "0",
      wbs_code: item.wbs_code ?? "-",
      general_storage: item.general_storage ?? "-",
      gl_account: item.gl_account ?? "-",
      tax_code: item.tax_code ?? "-",
    })) ?? [];

  const renderCell = (item: any, columnKey: string) => {
    const value = item[columnKey] ?? "-";
    if (columnKey === "prod_desc") {
      const truncated = value.length > 30 ? value.slice(0, 30) + "..." : value;
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="cursor-pointer">{truncated}</span>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-[20rem] text-wrap break-words">{value}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    return value;
  };

  const isAllLevelApproved = Boolean(pr?.all_level_approved);

  if (loading) {
    return (
      <div className="p-6 bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C72030] mx-auto mb-4"></div>
          <p className="text-gray-700">Loading material PR details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 mx-auto">
      <Button variant="ghost" onClick={() => {
        const returnTo = getReturnToFromState(location.state);
        navigate(returnTo ?? "/finance/material-pr");
      }} className="p-0">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Material PRs
      </Button>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">Material PR Details</h1>
        <div className="flex items-center gap-3">
          {
            !pr.active ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-gray-300 !bg-[#DA7756] !text-white cursor-default"
                >
                  Deleted
                </Button>
                {isAllLevelApproved && (
                  <Button variant="outline" size="sm" onClick={handlePrint} disabled={printing}>
                    {
                      printing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Print
                        </>
                      ) : (
                        <>
                          <Printer className="w-4 h-4 mr-2" />
                          Print
                        </>
                      )
                    }
                  </Button>
                )}
              </>
            ) : (

              <>
                {buttonCondition.canEditAll && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-gray-300 bg-blue-600 text-white"
                    onClick={handleTestRun}
                    disabled={testRunLoading}
                  >
                    {testRunLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Running...
                      </>
                    ) : (
                      "Test run"
                    )}
                  </Button>
                )}
                {buttonCondition.showSap && (
                  <Button
                    size="sm"
                    variant="outline"
                    // className="border-gray-300 bg-purple-600 text-white"
                    onClick={handleSendToSap}
                    disabled={sapPushDisabled}
                  >
                    Push To SAP
                  </Button>
                )}
                {
                  shouldShow("Material PR", "update") && (buttonCondition.canEditAll) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gray-300"
                      onClick={() => navigate(`/finance/material-pr/edit/${id}`)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                  )
                }
                {
                  !shouldShowButtons && (
                    <>
                      {
                        shouldShow("Material PR", "create") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/finance/material-pr/add?clone=${id}`)}
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Clone
                          </Button>
                        )
                      }

                      {isAllLevelApproved && (
                        <Button variant="outline" size="sm" onClick={handlePrint} disabled={printing}>
                          {
                            printing ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Print
                              </>
                            ) : (
                              <>
                                <Printer className="w-4 h-4 mr-2" />
                                Print
                              </>
                            )
                          }
                        </Button>
                      )}
                    </>
                  )
                }
                {isAllLevelApproved && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/finance/material-pr/feeds/${id}`)}
                  >
                    <Rss className="w-4 h-4 mr-2" />
                    Feeds
                  </Button>
                )}
                {(buttonCondition.canEditAll) && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gray-300 btn-primary"
                      onClick={() => setShowEditWbsModal(true)}
                    >
                      Edit Material Details
                    </Button>
                    {/* {( !shouldShowButtons) &&(
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gray-300 btn-primary"
                      onClick={() => setOpenDeletionModal(true)}
                    >
                      Raise Deletion Request
                    </Button>
                  )} */}
                  </div>
                )}
              </>
            )
          }
        </div>
      </div>

      <TooltipProvider>
        <div className="flex flex-wrap items-start gap-2 sm:gap-3 md:gap-4 my-4">
          {pr.approval_levels?.map((level, index) => (
            <div key={index} className="space-y-2 w-full sm:w-auto">
              {level.status_label.toLowerCase() === "rejected" ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={`px-3 py-1 text-sm rounded-full font-medium w-max cursor-pointer ${getStatusColor(
                        level.status_label
                      )}`}
                    >
                      {`${level.name} Approval : ${level.status_label}`}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Rejection Reason:{" "}
                      {level.rejection_reason ?? "No reason provided"}
                    </p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                <div
                  className={`px-3 py-1 text-sm rounded-full font-medium w-max ${getStatusColor(
                    level.status_label
                  )}`}
                >
                  {`${level.name} Approval : ${level.status_label}`}
                </div>
              )}
              {level.approved_by && level.approval_date && (
                <div className="ms-2">
                  {`${level.approved_by} (${level.approval_date})`}
                </div>
              )}
            </div>
          ))}
        </div>
      </TooltipProvider>

      {pr.invoice_approval_histories?.filter((h) => h.approve === false).map((h) => (
        <div key={h.id} className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 mb-2">
          <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-red-700">
              Rejected by {h.invoice_approval_level?.name ?? "Approval Level"}
              {h.updated_by?.fullname ? ` — ${h.updated_by.fullname}` : ""}
              {h.status_updated_at
                ? ` (${format(new Date(h.status_updated_at), "dd MMM yyyy")})`
                : ""}
            </p>
            <p className="text-sm text-red-600 mt-0.5">
              Reason: {h.rejection_reason ?? "No reason provided"}
            </p>
          </div>
        </div>
      ))}

      <div className="space-y-6">
        <Card className="rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 px-6 pt-6 pb-3">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <Contact className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Contact Information</h3>
          </div>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Phone</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.billing_address?.phone ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Fax</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.billing_address?.fax ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Email</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.billing_address?.email ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">GST</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.billing_address?.gst_number ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">PAN</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.billing_address?.pan_number ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Address</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.billing_address?.address ?? "-"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 px-6 pt-6 pb-3">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <ScrollText className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Material Purchase Request</h3>
          </div>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">MPR No.</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.external_id ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Reference No.</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.reference_number ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">MPR Date</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.po_date
                    ? format(new Date(pr.po_date), "dd-MM-yyyy")
                    : "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">ID</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.id ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Plant Detail</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.plant_detail?.plant_name ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Supplier</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.supplier?.company_name ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Email</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.supplier?.email ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Related To</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.related_to ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Address</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {pr.supplier?.address ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Type</span>
                <span className="text-gray-500 mx-2">:</span>

                {pr.pr_type ? (
                  <span className="text-gray-900 font-medium px-3 text-sm rounded-[5px] w-max cursor-pointer bg-blue-200">
                    {pr.pr_type.charAt(0).toUpperCase() + pr.pr_type.slice(1)}
                  </span>
                ) : (
                  <span className="text-gray-500">-</span>
                )}
              </div>

            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 px-6 pt-6 pb-3">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <ClipboardList className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Items Table</h3>
          </div>
          <CardContent>
            <EnhancedTable
              data={tableData}
              columns={columns}
              renderCell={renderCell}
              storageKey="material-pr-items"
              pagination={true}
              pageSize={10}
              hideColumnsButton={true}
              hideTableExport={true}
              hideTableSearch={true}
              loading={loading}
            />
            <div className="mt-6 pt-4 border-t border-border">
              <div className="flex justify-end">
                <div className="text-right">
                  <div className="text-lg font-semibold">
                    Net Amount(INR): ₹{formatIndian(pr.total_amount ?? 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Amount In Words:{" "}
                    {numberToIndianCurrencyWords(pr.total_amount ?? 0)}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 px-6 pt-6 pb-3">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <Images className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Attachments</h3>
          </div>
          <CardContent>
            {Array.isArray(pr.attachments) && pr.attachments.length > 0 ? (
              <div className="flex items-center flex-wrap gap-4">
                {pr.attachments.map((attachment) => {
                  const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(
                    attachment.url
                  );
                  const isPdf = /\.pdf$/i.test(attachment.url);
                  const isExcel = /\.(xls|xlsx|csv)$/i.test(attachment.url);
                  const isWord = /\.(doc|docx)$/i.test(attachment.url);
                  const isDownloadable = isPdf || isExcel || isWord;

                  return (
                    <div
                      key={attachment.id}
                      className="flex relative flex-col items-center border rounded-full pt-10 px-3 pb-6 w-full max-w-[150px] bg-[#F6F4EE] shadow-md"
                    >
                      {isImage ? (
                        <>
                          <button
                            className="absolute top-2 left-1/2 ml-0.5 z-10 p-1 text-gray-600 hover:text-black rounded-[8px]"
                            title="View"
                            onClick={() => {
                              setSelectedDoc(attachment);
                              setIsModalOpen(true);
                            }}
                            type="button"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <img
                            src={attachment.url}
                            alt={attachment.document_name}
                            className="w-14 h-14 object-cover rounded-md border mb-2 cursor-pointer"
                            onClick={() => {
                              setSelectedDoc(attachment);
                              setIsModalOpen(true);
                            }}
                          />
                        </>
                      ) : isPdf ? (
                        <div
                          className="w-14 h-14 flex items-center justify-center border rounded-md text-red-600 bg-white mb-2 cursor-pointer hover:bg-red-50"
                          onClick={() => window.open(attachment.url, "_blank")}
                        >
                          <FileText className="w-6 h-6" />
                        </div>
                      ) : isExcel ? (
                        <div
                          className="w-14 h-14 flex items-center justify-center border rounded-md text-green-600 bg-white mb-2 cursor-pointer hover:bg-green-50"
                          onClick={() => window.open(attachment.url, "_blank")}
                        >
                          <FileSpreadsheet className="w-6 h-6" />
                        </div>
                      ) : isWord ? (
                        <div
                          className="w-14 h-14 flex items-center justify-center border rounded-md text-blue-600 bg-white mb-2 cursor-pointer hover:bg-blue-50"
                          onClick={() => window.open(attachment.url, "_blank")}
                        >
                          <FileText className="w-6 h-6" />
                        </div>
                      ) : (
                        <div
                          className="w-14 h-14 flex items-center justify-center border rounded-md text-gray-600 bg-white mb-2 cursor-pointer hover:bg-gray-50"
                          onClick={() => window.open(attachment.url, "_blank")}
                        >
                          <File className="w-6 h-6" />
                        </div>
                      )}
                      <span className="text-xs text-center truncate max-w-[120px] mb-2 font-medium">
                        {attachment.document_name ||
                          attachment.document_file_name ||
                          `Document_${attachment.id}`}
                      </span>
                      {isDownloadable && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-2 right-2 h-5 w-5 p-0 text-gray-600 hover:text-black"
                          onClick={() => window.open(attachment.url, "_blank")}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted-foreground">No attachments</p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 px-6 pt-6 pb-3">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <ScrollText className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Terms & Conditions</h3>
          </div>
          <CardContent className="text-wrap break-words">
            <p className="text-muted-foreground">
              {pr.terms_conditions ?? "No terms and conditions available"}
            </p>
            <div className="mt-6">
              <p className="font-medium text-gray-900">
                For {pr.supplier?.company_name || "-"} We Confirm & Accept,
              </p>
            </div>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <p className="font-medium text-gray-900">
                  PREPARED BY: {pr.created_by || "-"}
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  SIGNATURE: -
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {shouldShowButtons && (
          <div className="flex items-center justify-center gap-4">
            <button
              className="bg-green-600 text-white py-2 px-4 rounded-md"
              onClick={handleApprove}
            >
              Approve
            </button>
            <button
              className="bg-[#C72030] text-white py-2 px-4 rounded-md"
              onClick={() => setOpenRejectDialog(true)}
            >
              Reject
            </button>
          </div>
        )}

        <Dialog
      PaperProps={{ sx: { borderRadius: "16px" } }}
          open={openRejectDialog}
          onClose={() => setOpenRejectDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>{isDeletionRequest ? "Reject Deletion Request" : "Reject Purchase Order"}</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Reason for Rejection"
              type="text"
              fullWidth
              multiline
              rows={4}
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              variant="outlined"
              sx={{
                mt: 1,
                "& .MuiOutlinedInput-root": {
                  height: "auto !important",
                  padding: "2px !important",
                  display: "flex",
                },
                "& .MuiInputBase-input[aria-hidden='true']": {
                  flex: 0,
                  width: 0,
                  height: 0,
                  padding: "0 !important",
                  margin: 0,
                  display: "none",
                },
                "& .MuiInputBase-input": {
                  resize: "none !important",
                },
              }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1.5, justifyContent: "flex-end", "& > :not(style) ~ :not(style)": { ml: 0 } }}>
            <Button
              onClick={() => setOpenRejectDialog(false)}
              variant="outline"
              className="h-[42px] sm:h-[42px] px-[22px] text-[13px] font-semibold rounded-[8px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRejectConfirm}
              className="fm-action-primary"
            >
              Reject
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
      PaperProps={{ sx: { borderRadius: "16px" } }}
          open={showEditWbsModal}
          onClose={() => setShowEditWbsModal(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Edit Material Details</DialogTitle>
          <DialogContent>
            <div className="space-y-6 mt-4">
              {pr.pms_pr_inventories?.map((item) => (
                <div key={item.id || item.toString()} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="font-semibold text-gray-900 text-sm mb-4">
                    {item.inventory?.name || `Item ${item.id}`}
                  </div>

                  {/* Grid for fields in rows */}
                  <div className="grid grid-cols-2 gap-4">
                    {/* Material Dropdown (Editable) */}
                    <FormControl fullWidth>
                      <InputLabel>Material</InputLabel>
                      <Select
                        value={item.inventory?.id || ""}
                        onChange={(e) => handleInventoryChange(e, item)}
                        label="Material"
                        disabled
                      >
                        <MenuItem value="">
                          <em>Select Material</em>
                        </MenuItem>
                        {inventories.map((inv: any) => (
                          <MenuItem key={inv.id} value={inv.id}>
                            {inv.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    {/* WBS Code Dropdown */}
                    <FormControl fullWidth>
                      <InputLabel>WBS Code</InputLabel>
                      <Select
                        value={
                          updatedWbsCodes[item.id?.toString() || item.toString()] ||
                          item.wbs_code ||
                          ""
                        }
                        onChange={(e) => handleWbsCodeChangeWithGlFetch(e, item)}
                        label="WBS Code"
                      >
                        <MenuItem value="">
                          <em>Select WBS Code</em>
                        </MenuItem>
                        {wbsCodes.map((wbs: { wbs_code: string }) => (
                          <MenuItem key={wbs.wbs_code} value={wbs.wbs_code}>
                            {wbs.wbs_code}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    {/* GL Account TextInput (Auto-populated from WBS) */}
                    <TextField
                      fullWidth
                      label="GL Account"
                      value={
                        updatedGlAccounts[item.id?.toString() || item.toString()] ||
                        item.gl_account ||
                        ""
                      }
                      disabled
                      variant="outlined"
                      size="small"
                    />

                    {/* Tax Code Dropdown */}
                    <FormControl fullWidth>
                      <InputLabel>Tax Code</InputLabel>
                      <Select
                        value={
                          updatedTaxCodes[item.id?.toString() || item.toString()] ||
                          item.tax_code ||
                          ""
                        }
                        onChange={(e) => handleTaxCodeChange(e, item)}
                        label="Tax Code"
                        size="small"
                      >
                        <MenuItem value="">
                          <em>Select Tax Code</em>
                        </MenuItem>
                        <MenuItem value="V0">V0</MenuItem>
                        <MenuItem value="V1">V1</MenuItem>
                        <MenuItem value="V2">V2</MenuItem>
                        <MenuItem value="V3">V3</MenuItem>
                        <MenuItem value="V4">V4</MenuItem>
                        <MenuItem value="V5">V5</MenuItem>
                      </Select>
                    </FormControl>

                    {/* HSN Code TextField (Auto-populated from Material) - Full width */}
                    <TextField
                      fullWidth
                      label="HSN/SAC Code"
                      value={
                        updatedHsnCodes[item.id?.toString() || item.toString()] ||
                        item.sac_hsn_code ||
                        ""
                      }
                      disabled
                      variant="outlined"
                      size="small"
                    />
                  </div>
                </div>
              ))}
              {(!pr.pms_pr_inventories ||
                pr.pms_pr_inventories.length === 0) && (
                  <p className="text-muted-foreground">
                    No inventory items available
                  </p>
                )}
            </div>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1.5, justifyContent: "flex-end", "& > :not(style) ~ :not(style)": { ml: 0 } }}>
            <Button
              onClick={() => setShowEditWbsModal(false)}
              variant="outline"
              className="h-[42px] sm:h-[42px] px-[22px] text-[13px] font-semibold rounded-[8px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateWbsCodes}
              className="fm-action-primary"
            >
              Update
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
      PaperProps={{ sx: { borderRadius: "16px" } }}
          open={openDeletionModal}
          onClose={() => setOpenDeletionModal(false)}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
        >
          <DialogTitle id="alert-dialog-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AlertTriangle size={24} color="#d32f2f" />
            Confirm Deletion Request
          </DialogTitle>
          <DialogContent>
            <DialogContentText id="alert-dialog-description">
              Are you sure you want to raise a deletion request? This action will initiate the deletion process.
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1.5, justifyContent: "flex-end", "& > :not(style) ~ :not(style)": { ml: 0 } }}>
            <Button
              onClick={() => setOpenDeletionModal(false)}
              variant="outline"
              className="h-[42px] sm:h-[42px] px-[22px] text-[13px] font-semibold rounded-[8px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              className="fm-action-primary"
            >
              Yes
            </Button>
          </DialogActions>
        </Dialog>

        <AttachmentPreviewModal
          isModalOpen={isModalOpen}
          setIsModalOpen={setIsModalOpen}
          selectedDoc={selectedDoc}
          setSelectedDoc={setSelectedDoc}
        />

        {/* External API Calls Logs Section */}
        {externalApiCalls && externalApiCalls.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6 p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Rss className="w-5 h-5" />
              External API Calls
            </h3>
            {(() => {
              const apiCall = externalApiCalls[externalApiCalls.length - 1];
              return (
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 font-semibold">Provider</p>
                      <p className="text-sm font-medium">{apiCall.api_provider || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 font-semibold">Response Status Code</p>
                      <p className={`text-sm font-medium ${apiCall.response_status === 200 ? 'text-green-600' : 'text-red-600'}`}>
                        {apiCall.response_status || '-'}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-gray-600 font-semibold">Message</p>
                      <p className="text-sm bg-white p-2 rounded border border-gray-200 mt-1 font-mono whitespace-pre-wrap break-words">
                        {apiCall.message || '-'}
                      </p>
                    </div>
                    {apiCall.created_at && (
                      <div className="md:col-span-2">
                        <p className="text-xs text-gray-500">
                          Created: {new Date(apiCall.created_at).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};

