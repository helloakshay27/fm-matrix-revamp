import { useEffect, useState, useCallback } from "react";
import { refreshPendingApprovalsCount } from "@/utils/pendingApprovalsRefresh";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Edit,
  Copy,
  Printer,
  Rss,
  ArrowLeft,
  FileText,
  FileSpreadsheet,
  File,
  Eye,
  AlertTriangle,
  Contact,
  ScrollText,
  ClipboardList,
  Images,
  Loader2,
  Download
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch } from "@/store/hooks";
import {
  approveRejectWO,
  getWorkOrderById,
} from "@/store/slices/workOrderSlice";
import { numberToIndianCurrencyWords } from "@/utils/amountToText";
import axios from "axios";
import type { ColumnConfig } from "@/hooks/useEnhancedTable";
import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AttachmentPreviewModal } from "@/components/AttachmentPreviewModal";
import { fetchWBS } from "@/store/slices/materialPRSlice";
import { approveDeletionRequest } from "@/store/slices/pendingApprovalSlice";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";

// Interfaces
interface Company {
  site_name?: string;
  phone?: string;
  fax?: string;
  email?: string;
  gst?: string;
  pan?: string;
  address?: string;
}

interface SupplierDetails {
  company_name?: string;
  mobile1?: string;
  email?: string;
  gstin_number?: string;
  pan_number?: string;
}

interface SupplierAddress {
  address?: string;
}

interface PaymentTerms {
  payment_tenure?: number;
  retention?: number;
  tds?: number;
  qc?: number;
}

interface WorkOrder {
  number?: string;
  wo_date?: string;
  kind_attention?: string;
  subject?: string;
  related_to?: string;
  payment_terms?: PaymentTerms;
  advance_amount?: number;
  description?: string;
  reference_no?: string;
  id?: string;
  supplier_details?: SupplierDetails;
  supplier_address?: SupplierAddress;
  work_category?: string;
  plant_detail?: string;
  wo_status?: string;
  term_condition?: string;
  all_level_approved?: boolean;
  active?: boolean;
}

interface ServiceItem {
  id?: number;
  sno: number;
  boq_details: string;
  quantity: number;
  uom: string;
  expected_date: string;
  product_description: string;
  rate: number;
  wbs_code: string;
  tax_code: string;
  gl_account: string;
  cgst_rate: number;
  cgst_amount: number;
  sgst_rate: number;
  sgst_amount: number;
  igst_rate: number;
  igst_amount: number;
  tcs_amount: number;
  tax_amount: number;
  total_amount: number;
  general_storage: string;
}

interface Approval {
  level: string;
  status: string;
  updated_by?: string;
  updated_at?: string;
  rejection_reason?: string;
}

interface Totals {
  net_amount?: number;
  total_taxable?: number;
  taxes?: number;
  total_value?: number;
}

interface Attachment {
  id: number;
  url: string;
  document_name?: string;
  document_file_name?: string;
}

interface ServicePR {
  amc_declaration: any;
  company?: Company;
  work_order?: WorkOrder;
  inventories?: ServiceItem[];
  approvals?: Approval[];
  totals?: Totals;
  attachments?: Attachment[];
  prepared_by?: string;
  signature?: string;
  contractor?: string;
  all_level_approved?: boolean;
  pr_type: string;
}

// Column configurations
const serviceColumns: ColumnConfig[] = [
  { key: "sno", label: "S.No", sortable: true, draggable: true },
  { key: "boq_details", label: "BOQ Details", sortable: true, draggable: true },
  { key: "rate", label: "Rate", sortable: true, draggable: true },
  {
    key: "total_amount",
    label: "Total Amount",
    sortable: true,
    draggable: true,
  },
  { key: "gl_account", label: "GL Account", sortable: true, draggable: true },
  { key: "tax_code", label: "Tax Code", sortable: true, draggable: true },
  { key: "general_storage", label: "General Storage", sortable: true, draggable: true },

  { key: "quantity", label: "Quantity", sortable: true, draggable: true },
  { key: "uom", label: "UOM", sortable: true, draggable: true },
  {
    key: "expected_date",
    label: "Expected Date",
    sortable: true,
    draggable: true,
  },
  {
    key: "product_description",
    label: "Product Additional Text",
    sortable: true,
    draggable: true,
  },
  { key: "wbs_code", label: "Wbs Code", sortable: true, draggable: true },
  { key: "cgst_rate", label: "CGST Rate(%)", sortable: true, draggable: true },
  { key: "cgst_amount", label: "CGST Amount", sortable: true, draggable: true },
  { key: "sgst_rate", label: "SGST Rate(%)", sortable: true, draggable: true },
  { key: "sgst_amount", label: "SGST Amount", sortable: true, draggable: true },
  { key: "igst_rate", label: "IGST Rate(%)", sortable: true, draggable: true },
  { key: "igst_amount", label: "IGST Amount", sortable: true, draggable: true },
  { key: "tcs_amount", label: "TCS Amount", sortable: true, draggable: true },
  { key: "tax_amount", label: "Tax Amount", sortable: true, draggable: true },
];

const formatIndian = (val: string | number | null | undefined): string => {
  if (val === "" || val === null || val === undefined) return "-";
  const n = parseFloat(String(val));
  if (isNaN(n)) return String(val);
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

export const ServicePRDetailsPage = () => {
  const dispatch = useAppDispatch();
  const token = localStorage.getItem("token");
  const baseUrl = localStorage.getItem("baseUrl");
  const { shouldShow } = useDynamicPermissions()

  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const levelId = searchParams.get("level_id");
  const userId = searchParams.get("user_id");
  const requestId = searchParams.get("request_id");
  const shouldShowButtons = Boolean(levelId && userId);

  const [isDeletionRequest, setIsDeletionRequest] = useState(false)
  const [servicePR, setServicePR] = useState<ServicePR>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [openRejectDialog, setOpenRejectDialog] = useState(false);
  const [rejectComment, setRejectComment] = useState("");
  const [selectedAttachment, setSelectedAttachment] =
    useState<Attachment | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [showEditWbsModal, setShowEditWbsModal] = useState(false);
  const [wbsCodes, setWbsCodes] = useState([]);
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

  // Fetch service PR data
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      const token = localStorage.getItem("token");
      const baseUrl = localStorage.getItem("baseUrl");

      if (!baseUrl || !token) {
        toast.error("Missing required configuration");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await dispatch(
          getWorkOrderById({ baseUrl, token, id })
        ).unwrap();
        setServicePR(response.page || {});
        setButtonCondition({
          showSap: response.show_send_sap_yes,
          editWbsCode: response.can_edit_wbs_codes,
          canEditAll: response.can_edit,
        });
        // Set external API calls if avai
        // lable
        console.log("response.page", response.page.api_responses);
        if (response.page?.api_responses && Array.isArray(response.page.api_responses)) {
          setExternalApiCalls(response.page.api_responses);
          console.log("API Calls set in state:", response.page.api_responses);
        }
        // Initialize updatedWbsCodes with current WBS codes
        const initialWbsCodes = response.page?.inventories?.reduce(
          (acc: { [key: string]: string }, item: ServiceItem) => {
            const key = item.id || item.sno.toString();
            acc[key] = item.wbs_code || "";
            return acc;
          },
          {}
        );
        setUpdatedWbsCodes(initialWbsCodes || {});
        const initialGlAccounts = response.page?.inventories?.reduce(
          (acc: { [key: string]: string }, item: ServiceItem) => {
            const key = item.id || item.sno.toString();
            acc[key] = item.gl_account || "";
            return acc;
          },
          {}
        );

        const initialTaxCodes = response.page?.inventories?.reduce(
          (acc: { [key: string]: string }, item: ServiceItem) => {
            const key = item.id || item.sno.toString();
            acc[key] = item.tax_code || "";
            return acc;
          },
          {}
        );
        setUpdatedGlAccounts(initialGlAccounts || {});
        setUpdatedTaxCodes(initialTaxCodes || {});
      } catch (error: any) {
        toast.error(error.message || "Failed to fetch service PR");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [dispatch, id]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await dispatch(fetchWBS({ baseUrl, token })).unwrap();
        setWbsCodes(response.wbs);
      } catch (error) {
        console.log(error);
        toast.error(error);
      }
    };
    fetchData();
  }, []);

  // Handle WBS code change
  // Handle Tax Code change
  const handleTaxCodeChange = useCallback((event, item: ServiceItem) => {
    const newTaxCode = event.target.value as string;
    const itemKey = (item.id || item.sno).toString();
    setUpdatedTaxCodes((prev) => ({
      ...prev,
      [itemKey]: newTaxCode,
    }));
  }, []);

  // Handle WBS code change with GL fetch
  const handleWbsCodeChangeWithGlFetch = useCallback(async (event, item: ServiceItem) => {
    const newWbsCode = event.target.value as string;
    const itemKey = (item.id || item.sno).toString();

    setUpdatedWbsCodes((prev) => ({
      ...prev,
      [itemKey]: newWbsCode,
    }));

    if (newWbsCode) {
      try {
        const response = await axios.get(
          `https://${baseUrl}/wbs_costs/get_gl_code.json?wbs_code=${newWbsCode}`,
          { headers: { Authorization: `Bearer ${token}` } }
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
  const handleWbsCodeChange = useCallback(
    (event, item: ServiceItem) => {
      const newWbsCode = event.target.value as string;
      const itemKey = (item.id || item.sno).toString();
      setUpdatedWbsCodes((prev) => ({
        ...prev,
        [itemKey]: newWbsCode,
      }));
    },
    []
  );

  // Handle update WBS codes to backend
  const handleUpdateWbsCodes = useCallback(async () => {
    const token = localStorage.getItem("token");
    const baseUrl = localStorage.getItem("baseUrl");

    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }

    try {
      const updates = {
        pms_po_inventory_updates: Object.entries(updatedWbsCodes).map(([itemKey]) => ({
          id: itemKey,
          wbs_code: updatedWbsCodes[itemKey],
          gl_account: updatedGlAccounts[itemKey],  // ← add this
          tax_code: updatedTaxCodes[itemKey],       // ← add this
        }))
      }

      await axios.patch(
        `https://${baseUrl}/pms/purchase_orders/bulk_update_wbs_codes.json`,
        updates,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success("WBS Codes updated successfully");
      setShowEditWbsModal(false);
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const detailsResponse = await axios.get(
        `https://${baseUrl}/pms/work_orders/${id}.json`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (detailsResponse.data?.page) {
        setServicePR(detailsResponse.data.page);

        if (
          detailsResponse.data.page?.api_responses &&
          Array.isArray(detailsResponse.data.page.api_responses)
        ) {
          setExternalApiCalls(detailsResponse.data.page.api_responses);
        }

        toast.success("Data refreshed after test run");
      }


    } catch (error: any) {
      toast.error(error.message || "Failed to update WBS Codes");
    }
  }, [id, updatedWbsCodes, updatedGlAccounts, updatedTaxCodes]); // ← add missing deps

  // Handle print
  const handlePrint = useCallback(async () => {
    const token = localStorage.getItem("token");
    const baseUrl = localStorage.getItem("baseUrl");
    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }
    setPrinting(true)
    try {
      const response = await axios.get(
        `https://${baseUrl}/pms/work_orders/${id}/print_pdf.pdf`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "service_pr.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);
    } catch (error: any) {
      toast.error(error.message || "Failed to download PDF");
    } finally {
      setPrinting(false)
    }
  }, [id]);

  // Handle send to SAP
  const handleSendToSap = useCallback(async () => {
    const token = localStorage.getItem("token");
    const baseUrl = localStorage.getItem("baseUrl");


    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }
    setSapPushDisabled(true);
    try {
      const response = await axios.get<{ message: string }>(
        `https://${baseUrl}/pms/work_orders/${id}.json?send_sap=yes`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(response.data.message || "Sent to SAP successfully");

      // wait for server-side processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const detailsResponse = await axios.get(
        `https://${baseUrl}/pms/work_orders/${id}.json`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (detailsResponse.data?.page) {
        setServicePR(detailsResponse.data.page);

        if (
          detailsResponse.data.page?.api_responses &&
          Array.isArray(detailsResponse.data.page.api_responses)
        ) {
          setExternalApiCalls(detailsResponse.data.page.api_responses);
          console.log(
            "API Calls updated after send to SAP:",
            detailsResponse.data.page.api_responses
          );
        }

        toast.success("Data refreshed after send to SAP");
      }

      // Disable the button after successful push

    } catch (error: any) {
      console.error("Send to SAP error:", error);

      toast.error(
        error?.response?.data?.message ||
        error.message ||
        "Failed to send to SAP"
      );
    }
  }, [id]);

  // Handle test run
  const handleTestRun = useCallback(async () => {
    const token = localStorage.getItem("token");
    const baseUrl = localStorage.getItem("baseUrl");

    if (!baseUrl || !token || !id) {
      toast.error("Missing required configuration");
      return;
    }

    try {
      setTestRunLoading(true);

      const response = await axios.get<{ message: string }>(
        `https://${baseUrl}/pms/work_orders/test_run?id=${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(
        response.data.message || "Test run completed successfully"
      );

      // wait for server-side processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const detailsResponse = await axios.get(
        `https://${baseUrl}/pms/work_orders/${id}.json`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (detailsResponse.data?.page) {
        setServicePR(detailsResponse.data.page);

        if (
          detailsResponse.data.page?.api_responses &&
          Array.isArray(detailsResponse.data.page.api_responses)
        ) {
          setExternalApiCalls(detailsResponse.data.page.api_responses);
        }

        toast.success("Data refreshed after test run");
      }
    } catch (error: any) {
      console.error("Test run error:", error);

      toast.error(
        error?.response?.data?.message ||
        error.message ||
        "Failed to run test run"
      );
    } finally {
      setTestRunLoading(false);
    }
  }, [id]);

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


  // Handle approve
  const handleApprove = async () => {
    if (isDeletionRequest) {
      await handleApproveDeletionRequest();
    } else {
      if (!baseUrl || !token || !id || !levelId || !userId) {
        toast.error("Missing required configuration");
        return;
      }

      const payload = {
        level_id: Number(levelId),
        user_id: Number(userId),
        approve: true,
      };

      try {
        const response = await dispatch(
          approveRejectWO({ baseUrl, token, id: Number(id), data: payload })
        ).unwrap();

        toast.success(response?.message || "Service PR approved successfully");
        refreshPendingApprovalsCount();
        navigate(`/finance/pending-approvals`);
      } catch (error: any) {
        toast.error(error.message || "Failed to approve Service PR");
      }
    }
  };

  // Handle reject
  const handleRejectConfirm = useCallback(async () => {
    if (!rejectComment.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    if (isDeletionRequest) {
      await handleRejectDeletionRequest();
    } else {
      if (!baseUrl || !token || !id || !levelId || !userId) {
        toast.error("Missing required configuration");
        return;
      }

      const payload = {
        level_id: Number(levelId),
        user_id: Number(userId),
        approve: false,
        rejection_reason: rejectComment,
      };

      try {
        const response = await dispatch(
          approveRejectWO({ baseUrl, token, id: Number(id), data: payload })
        ).unwrap();
        // toast.success("Service PR rejected successfully");
        toast.success(response?.message || "Service PR rejected successfully");
        refreshPendingApprovalsCount();
        navigate(`/finance/pending-approvals`);
      } catch (error: any) {
        toast.error(error.message || "Failed to reject Service PR");
      } finally {
        setOpenRejectDialog(false);
        setRejectComment("");
      }
    }
  }, [dispatch, id, levelId, userId, rejectComment, navigate]);

  const handleDelete = async () => {
    const payload = {
      deletion_request: {
        resource_id: id,
        resource_type: "Pms::WorkOrder",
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

  const serviceItems: ServiceItem[] =
    servicePR.inventories?.map((item: any, index: number) => ({
      id: item.id || index,
      sno: item.sno || index + 1,
      boq_details: item.boq_details || "-",
      quantity: item.quantity || 0,
      uom: item.uom || "-",
      expected_date: item.expected_date
        ? format(item.expected_date, "dd/MM/yyyy")
        : "-",
      product_description: item.product_description || "-",
      rate: formatIndian(item.rate),
      wbs_code: item.wbs_code || "-",
      cgst_rate: item.cgst_rate || 0,
      cgst_amount: formatIndian(item.cgst_amount),
      sgst_rate: item.sgst_rate || 0,
      sgst_amount: formatIndian(item.sgst_amount),
      igst_rate: item.igst_rate || 0,
      igst_amount: formatIndian(item.igst_amount),
      tcs_amount: formatIndian(item.tcs_amount),
      tax_amount: formatIndian(item.tax_amount),
      total_amount: formatIndian(item.total_amount),
      general_storage: item.general_storage || "-",
      gl_account: item.gl_account || "-",
      tax_code: item.tax_code || "-"

    })) || [];

  const renderCell = (item: ServiceItem, columnKey: string) => {
    const value = item[columnKey as keyof ServiceItem] ?? "-";
    if (columnKey === "product_description") {
      const truncated =
        typeof value === "string" && value.length > 30
          ? value.slice(0, 30) + "..."
          : value;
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
    return <span className="text-sm font-medium">{value}</span>;
  };

  const isAllLevelApproved = Boolean(
    servicePR?.all_level_approved ?? servicePR?.work_order?.all_level_approved
  );

  if (loading) {
    return (
      <div className="p-6 bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C72030] mx-auto mb-4"></div>
          <p className="text-gray-700">Loading service PR details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 mx-auto bg-[#fafafa] min-h-screen">
      <Button variant="ghost" onClick={() => navigate(-1)} className="p-0">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-semibold">Service PR Details</h1>
        <div className="flex items-center gap-2">
          {!servicePR?.work_order?.active ? (
            <>
              <Button
                size="sm"
                variant="outline"
                className="border-gray-300 !bg-[#C72030] !text-white cursor-default"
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
              {(buttonCondition.canEditAll) && (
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
                    "Test Run"
                  )}
                </Button>
              )}
              {buttonCondition.showSap && (
                <Button
                  size="sm"
                  variant="outline"
                  // className="border-gray-300 bg-purple-600 text-white hover:bg-purple-700"
                  onClick={handleSendToSap}
                  disabled={sapPushDisabled}
                >
                  Push To SAP
                </Button>
              )}

              {shouldShow("Service PR", "update") && buttonCondition.canEditAll && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-gray-300"
                  onClick={() => navigate(`/finance/service-pr/edit/${id}`)}
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
              )}

              {!shouldShowButtons && (
                <>
                  {
                    shouldShow("Service PR", "create") && (
                      <Button
                        size="sm"
                        variant="outline"
                        // className="border-gray-300 bg-purple-600 text-white hover:bg-purple-700"
                        onClick={() => navigate(`/finance/service-pr/add?clone=${id}`)}
                      >
                        <Copy className="w-4 h-4 mr-1" />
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
              )}

              {isAllLevelApproved && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-gray-300"
                  onClick={() => navigate(`/finance/service-pr/feeds/${id}`)}
                >
                  <Rss className="w-4 h-4 mr-1" />
                  Feeds
                </Button>
              )}

              {(buttonCondition.canEditAll) && (
                <>
                  {shouldShow("Service PR", "update") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gray-300 btn-primary"
                      onClick={() => setShowEditWbsModal(true)}
                    >
                      Edit WBS Codes
                    </Button>
                  )}
                  {/* <Button
                    size="sm"
                    variant="outline"
                    className="border-gray-300 btn-primary"
                    onClick={() => setOpenDeletionModal(true)}
                  >
                    Raise Deletion Request
                  </Button> */}
                </>
              )}
            </>
          )}
        </div>

      </div>

      <TooltipProvider>
        <div className="flex flex-wrap items-start gap-2 sm:gap-3 md:gap-4 my-4">
          {servicePR?.approvals?.map((level: Approval) => (
            <div className="space-y-2 w-full sm:w-auto" key={level.level}>
              {level.status.toLowerCase() === "rejected" ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={`px-3 py-1 text-sm rounded-full font-medium w-max cursor-pointer ${getStatusColor(
                        level.status
                      )}`}
                    >
                      {`${level.level} Approval : ${level.status}`}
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
                    level.status
                  )}`}
                >
                  {`${level.level} Approval : ${level.status}`}
                </div>
              )}
              {level.updated_by && level.updated_at && (
                <div className="ms-2 w-[190px]">
                  {`${level.updated_by} (${format(
                    new Date(level.updated_at),
                    "dd/MM/yyyy"
                  )})`}
                </div>
              )}
            </div>
          ))}
        </div>
      </TooltipProvider>

      {servicePR.approvals?.filter((a) => a.status.toLowerCase() === "rejected").map((a, idx) => (
        <div key={idx} className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 mb-2">
          <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-red-700">
              Rejected by {a.level}
              {a.updated_by ? ` — ${a.updated_by}` : ""}
              {a.updated_at
                ? ` (${format(new Date(a.updated_at), "dd MMM yyyy")})`
                : ""}
            </p>
            <p className="text-sm text-red-600 mt-0.5">
              Reason: {a.rejection_reason ?? "No reason provided"}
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
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">{servicePR.company?.site_name || "Company Details"}</h3>
          </div>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Phone</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.company?.phone ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Fax</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.company?.fax ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Email</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.company?.email ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">GST</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.company?.gst ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">PAN</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.company?.pan ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Address</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.company?.address ?? "-"}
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
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Service Purchase Request</h3>
          </div>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">SPR Number</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.number ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Reference No.</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.reference_no ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">SPR Date</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.wo_date
                    ? format(new Date(servicePR.work_order.wo_date), "dd-MM-yyyy")
                    : "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">ID</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.id ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Kind Attention</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.kind_attention ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Contractor</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.supplier_details?.company_name ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Subject</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.subject ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Address</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.supplier_address?.address ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Related To</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.related_to ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Phone</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.supplier_details?.mobile1 ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Payment Tenure</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.payment_terms?.payment_tenure ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Email</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.supplier_details?.email ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Retention(%)</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.payment_terms?.retention ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">GST</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.supplier_details?.gstin_number ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">TDS(%)</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.payment_terms?.tds ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">PAN</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.supplier_details?.pan_number ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">QC(%)</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.payment_terms?.qc ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Work Category</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.work_category ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Advance Amount</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.advance_amount ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Plant Detail</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.plant_detail ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Description</span>
                <span className="text-gray-500 mx-2">:</span>
                <span className="text-gray-900 font-medium">
                  {servicePR.work_order?.description ?? "-"}
                </span>
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Type</span>
                <span className="text-gray-500 mx-2">:</span>
                {servicePR.pr_type ? (
                  <span className="text-gray-900 font-medium px-3 text-sm rounded-[5px] w-max cursor-pointer bg-blue-200">
                    {servicePR.pr_type}
                  </span>
                ) : (
                  <span className="text-gray-500">-</span>
                )}
              </div>
              <div className="flex items-start">
                <span className="text-gray-500 min-w-[140px]">Amc Declation</span>
                <span className="text-gray-500 mx-2">:</span>
                {servicePR.amc_declaration ? (
                  <span className="text-gray-900 font-medium px-3 text-sm rounded-[5px] w-max cursor-pointer ">
                    {servicePR.amc_declaration ? "Yes" : "No"}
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
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Service Items Details</h3>
          </div>
          <CardContent>
            <EnhancedTable
              data={serviceItems}
              columns={serviceColumns}
              storageKey="service-items-table"
              className="min-w-[1200px]"
              emptyMessage="No service items available"
              pagination={true}
              pageSize={10}
              hideColumnsButton={true}
              hideTableExport={true}
              hideTableSearch={true}
              loading={loading}
              renderCell={renderCell}
            />
            <div className="mt-6 border-t pt-4">
              <div className="flex justify-between items-center py-2">
                <span className="font-medium text-gray-700">
                  Net Amount (INR):
                </span>
                <span className="font-medium">
                  {formatIndian(servicePR.totals?.net_amount)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="font-medium text-gray-700">
                  Total Taxable Value Of Service PR:
                </span>
                <span className="font-medium">
                  {formatIndian(servicePR.totals?.total_taxable)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="font-medium text-gray-700">Taxes (INR):</span>
                <span className="font-medium">
                  {formatIndian(servicePR.totals?.taxes)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-t">
                <span className="font-semibold text-gray-900">
                  Total Service PR Value (INR):
                </span>
                <span className="font-semibold">
                  {formatIndian(servicePR.totals?.total_value)}
                </span>
              </div>
              <div className="mt-4">
                <span className="font-medium text-gray-700">
                  Amount In Words:{" "}
                </span>
                <span className="text-gray-900">
                  {numberToIndianCurrencyWords(
                    servicePR.totals?.total_value ?? 0
                  )}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 px-6 pt-6 pb-1">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
              <ScrollText className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Terms & Conditions</h3>
          </div>
          <CardContent className="text-wrap break-words">
            <p className="text-muted-foreground">
              {servicePR.work_order?.term_condition ??
                "No terms and conditions available"}
            </p>
            <div className="mt-6">
              <p className="font-medium text-gray-900">
                For {servicePR.contractor || "-"} We Confirm & Accept,
              </p>
            </div>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <p className="font-medium text-gray-900">
                  PREPARED BY: {servicePR.prepared_by || "-"}
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  SIGNATURE: {servicePR.signature || "-"}
                </p>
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
            {Array.isArray(servicePR.attachments) &&
              servicePR.attachments.length > 0 ? (
              <div className="flex items-center flex-wrap gap-4">
                {servicePR.attachments.map((attachment: Attachment) => {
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
                              setSelectedAttachment(attachment);
                              setIsPreviewModalOpen(true);
                            }}
                            type="button"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <img
                            src={attachment.url}
                            alt={
                              attachment.document_name ||
                              attachment.document_file_name
                            }
                            className="w-14 h-14 object-cover rounded-md border mb-2 cursor-pointer"
                            onClick={() => {
                              setSelectedAttachment(attachment);
                              setIsPreviewModalOpen(true);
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

        {shouldShowButtons && (
          <div className="flex items-center justify-center gap-4 my-6">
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
          <DialogTitle>{isDeletionRequest ? "Reject Deletion Request" : "Reject Work Order"}</DialogTitle>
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
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Edit WBS Codes</DialogTitle>
          <DialogContent>
            <div className="space-y-6 mt-4">

              {servicePR.inventories?.map((item) => (
                <div key={item.id || item.toString()} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="font-semibold text-gray-900 text-sm mb-4">
                    {item.boq_details || `Item ${item.id}`}
                  </div>

                  {/* Grid for fields in rows */}
                  <div className="grid grid-cols-2 gap-4">
                    <FormControl fullWidth key={item.id || item.sno}>
                      <InputLabel>
                        WBS Code for {item.boq_details || `Item ${item.sno}`}
                      </InputLabel>
                      <Select
                        value={updatedWbsCodes[(item.id || item.sno).toString()] || item.wbs_code}
                        onChange={(e) => handleWbsCodeChangeWithGlFetch(e, item)}   // ← changed
                        label={`WBS Code for ${item.boq_details || `Item ${item.sno}`}`}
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



                    <TextField
                      fullWidth
                      label="GL Account"
                      value={
                        updatedGlAccounts[(item.id || item.sno).toString()] ||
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
                          updatedTaxCodes[(item.id || item.sno).toString()] ||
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



                  </div>
                </div>

              ))}
              {(!servicePR.inventories || servicePR.inventories.length === 0) && (
                <p className="text-muted-foreground">No inventory items available</p>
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
          isModalOpen={isPreviewModalOpen}
          setIsModalOpen={setIsPreviewModalOpen}
          selectedDoc={selectedAttachment}
          setSelectedDoc={setSelectedAttachment}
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