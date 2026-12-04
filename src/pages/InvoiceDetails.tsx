import { useCallback, useEffect, useState } from "react";
import { refreshPendingApprovalsCount } from "@/utils/pendingApprovalsRefresh";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, AlertTriangle, ClipboardList, Contact, Download, Eye, File, FileSpreadsheet, FileText, Images, Printer, Rss, ScrollText, Loader2, Edit2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { useAppDispatch } from "@/store/hooks";
import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import { ColumnConfig } from "@/hooks/useEnhancedTable";
import {
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    TextField,
} from "@mui/material";
import { numberToIndianCurrencyWords } from "@/utils/amountToText";
import { approveInvoice, getInvoiceById } from "@/store/slices/invoicesSlice";
import { Card, CardContent } from "@/components/ui/card";
import { AttachmentPreviewModal } from "@/components/AttachmentPreviewModal";
import axios from "axios";
import DebitCreditModal from "@/components/DebitCreditModal";

// Define interfaces for data structures
interface BillingAddress {
    phone?: string;
    fax?: string;
    email?: string;
    gst_number?: string;
    pan_number?: string;
    address?: string;
}

interface PlantDetail {
    name?: string;
}

interface PaymentDetail {
    id?: number;
    status?: string | null;
    payment_mode?: string | null;
    transaction_number?: string | null;
    amount?: number | string | null;
    payment_date?: string | null;
    note?: string | null;
    billdesk_number?: string | null;
    ponumber?: string | null;
    vendorcode?: string | null;
    grnyear?: string | null;
    created_at?: string | null;
}
interface WOInvoiceInventory {
    sr_no?: number;
    boq_details?: string;
    quantity?: number;
    completed_percentage?: number;
    rate?: number;
    tax_amount?: number;
    total_amount?: number;
    inventory?: { name?: string };
    expected_date?: string;
}

interface Attachment {
    id: number;
    url: string;
    document_name?: string;
    document_file_name?: string;
}

interface ApprovalLevel {
    name?: string;
    status?: string;
    updated_by?: string;
    status_updated_at?: string;
    rejection_reason?: string | null;
}

interface DebitNote {
    id?: string;
    description?: string;
    amount?: number;
    approved?: string;
    approved_on?: string;
    approved_by?: string;
    created_on?: string;
    created_by?: string;
}

interface BillDeskDetail {
    invoice_type?: string | null;
    billdesk_number?: string;
    tracking_number?: string;
    status?: string;
    billdesk_remark?: string;
    location?: string;
}

interface Invoice {
    id?: string;
    invoice_number?: string;
    posting_date?: string;
    plant_detail?: PlantDetail;
    wo_reference_number?: string;
    related_to?: string;
    pr_type?: string;
    supplier_name?: string;
    invoice_amount?: number;
    total_taxes?: number;
    total_invoice_amount?: number;
    notes?: string;
    invoice_date?: string;
    wo_number?: string;
    adjustment_amount?: number;
    retention_amount?: number;
    tds_amount?: number;
    qc_amount?: number;
    payable_amount?: number;
    all_level_approved?: boolean | null;
    billing_address?: BillingAddress;
    wo_invoice_inventories?: WOInvoiceInventory[];
    total_value?: number;
    attachments?: Attachment[];
    approval_levels?: ApprovalLevel[];
    debit_notes?: DebitNote[];
    external_api_calls?: ExternalApiCall[];
    billdesk_detail?: BillDeskDetail;
    payment_details?: PaymentDetail[];
}

interface ExternalApiCall {
    api_provider?: string;
    response_status?: number | null;
    message?: any;
    date?: string;
    eval_status?: string | null;
    response_string?: any;
}

// Column configurations for tables
const boqTableColumns: ColumnConfig[] = [
    { key: "sr_no", label: "SR No", sortable: true, draggable: true },
    { key: "boq_details", label: "BOQ Details", sortable: true, draggable: true },
    {
        key: "quantity",
        label: "Quantity/ Area(per.Sq.ft)",
        sortable: true,
        draggable: true,
    },
    {
        key: "completed_percentage",
        label: "Work Completed(%)",
        sortable: true,
        draggable: true,
    },
    { key: "rate", label: "Rate", sortable: true, draggable: true },
    { key: "tax_amount", label: "Tax Amount", sortable: true, draggable: true },
    {
        key: "total_amount",
        label: "Total Amount",
        sortable: true,
        draggable: true,
    },
];

const paymentDetailsColumns: ColumnConfig[] = [
    { key: "id", label: "ID", sortable: true, draggable: true },
    { key: "billdesk_number", label: "Billdesk Number", sortable: true, draggable: true },
    { key: "status", label: "Status", sortable: true, draggable: true },
    { key: "payment_mode", label: "Payment Mode", sortable: true, draggable: true },
    { key: "transaction_number", label: "Transaction No.", sortable: true, draggable: true },
    { key: "amount", label: "Amount", sortable: true, draggable: true },
    { key: "payment_date", label: "Payment Date", sortable: true, draggable: true },
    { key: "ponumber", label: "PO Number", sortable: true, draggable: true },
    { key: "vendorcode", label: "Vendor Code", sortable: true, draggable: true },
    { key: "grnyear", label: "GRN Year", sortable: true, draggable: true },
    { key: "note", label: "Note", sortable: true, draggable: true },
    { key: "created_at", label: "Created At", sortable: true, draggable: true },
];

const debitNoteDetailsColumns: ColumnConfig[] = [
    { key: "id", label: "ID", sortable: true, draggable: true },
    { key: "type", label: "Type", sortable: true, draggable: true },
    { key: "amount", label: "Amount", sortable: true, draggable: true },
    { key: "description", label: "Description", sortable: true, draggable: true },
    { key: "approved", label: "Approved", sortable: true, draggable: true },
    { key: "approved_on", label: "Approved On", sortable: true, draggable: true },
    { key: "approved_by", label: "Approved By", sortable: true, draggable: true },
    { key: "created_on", label: "Created On", sortable: true, draggable: true },
    { key: "created_by", label: "Created By", sortable: true, draggable: true },
];

export const InvoiceDetails = () => {
    const dispatch = useAppDispatch();
    const token = localStorage.getItem("token") ?? "";
    const baseUrl = localStorage.getItem("baseUrl") ?? "";

    const formatDate = (dateString?: string) => {
        if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return dateString;
            return format(date, "dd/MM/yyyy");
        } catch (e) {
            return dateString;
        }
    };

    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);

    const levelId = searchParams.get("level_id");
    const userId = searchParams.get("user_id");

    const shouldShowButtons = Boolean(levelId && userId);

    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    const [invoice, setInvoice] = useState<Invoice>({});
    const [openRejectDialog, setOpenRejectDialog] = useState<boolean>(false);
    const [rejectComment, setRejectComment] = useState<string>("");
    const [selectedAttachment, setSelectedAttachment] = useState<any>(null);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [openDebitModal, setOpenDebitModal] = useState(false)
    const [printing, setPrinting] = useState(false)
    const [showSapButton, setShowSapButton] = useState(false)
    const [sapPushDisabled, setSapPushDisabled] = useState(false)
    const [debitCreditForm, setDebitCreditForm] = useState({
        type: "",
        amount: "",
        description: "",
    });

    const [loading, setLoading] = useState<boolean>(true);

    const fetchData = async () => {
        if (!id) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const response = await dispatch(
                getInvoiceById({ baseUrl, token, id })
            ).unwrap();
            setInvoice(response);
            setShowSapButton((response as any).show_send_sap_yes === true);
        } catch (error) {
            console.error("Error fetching invoice:", error);
            toast.error(String(error) || "Failed to fetch invoice");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) {
            fetchData();
        }
    }, [dispatch, baseUrl, token, id]);

    const formatIndian = (val: string | number | null | undefined): string => {
        if (val === "" || val === null || val === undefined) return "-";
        const n = parseFloat(String(val));
        if (isNaN(n)) return String(val);
        return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    };

    const handleSendToSap = useCallback(async () => {
        if (!baseUrl || !token || !id) {
            toast.error("Missing required configuration");
            return;
        }
        setSapPushDisabled(true);
        try {
            const response = await axios.get<{ message: string }>(
                `https://${baseUrl}/pms/work_order_invoices/${id}.json?send_sap=yes`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success(response.data.message || "Sent to SAP successfully");

            // Wait for server-side processing then refresh
            await new Promise((resolve) => setTimeout(resolve, 2000));
            await fetchData();
        } catch (error: any) {
            console.error("Send to SAP error:", error);
            setSapPushDisabled(false);
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                "Failed to send to SAP"
            );
        }
    }, [id, baseUrl, token]);

    const handlePrint = async () => {
        setPrinting(true)
        try {
            const response = await axios.get(`https://${baseUrl}/pms/work_order_invoices/${id}/print_pdf.pdf`, {
                responseType: 'blob',
                headers: {
                    'Authorization': `Bearer ${token}`,
                }
            })

            const blob = new Blob([response.data], { type: 'application/pdf' });
            const downloadUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = 'work_order_invoice.pdf';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            console.log(error)
        } finally {
            setPrinting(false)
        }
    };

    const handleFeeds = () => {
        if (id) {
            navigate(`/finance/invoice/feeds/${id}`);
        }
    };

    const handleDebitCreditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setDebitCreditForm((prev) => ({ ...prev, [name]: value }));
    };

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

    const handleSubmitDebitCredit = async () => {
        try {
            const payload = {
                debit_note: {
                    amount: debitCreditForm.amount,
                    note: debitCreditForm.description,
                    note_type: debitCreditForm.type,
                    resource_id: Number(id),
                    resource_type: "WorkOrderInvoice",
                },
            };

            await axios.post(`https://${baseUrl}/debit_notes.json`, payload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            fetchData();
            setDebitCreditForm({
                type: "",
                amount: "",
                description: "",
            });
            toast.success("Debit note created successfully");
        } catch (error) {
            console.log(error);
            toast.error(error);
        } finally {
            setOpenDebitModal(false);
        }
    };

    const handleApprove = async () => {
        const payload = {
            level_id: Number(levelId),
            user_id: Number(userId),
            approve: true,
        }
        try {
            await dispatch(approveInvoice({ baseUrl, token, id: Number(id), data: payload })).unwrap();
            toast.success("Invoice approved successfully");
            refreshPendingApprovalsCount();
            navigate(`/finance/pending-approvals`);
        } catch (error) {
            console.error("Error approving PO:", error);
            toast.error(String(error) || "Failed to approve PO");
        }
    };

    const handleRejectClick = () => {
        setOpenRejectDialog(true);
    };

    const handleRejectConfirm = async () => {
        if (!rejectComment.trim()) {
            toast.error("Please provide a reason for rejection");
            return;
        }

        const payload = {
            level_id: Number(levelId),
            user_id: Number(userId),
            approve: false,
            rejection_reason: rejectComment.trim(),
        };

        try {
            await dispatch(approveInvoice({ baseUrl, token, id: Number(id), data: payload })).unwrap();
            toast.success("Invoice rejected successfully");
            refreshPendingApprovalsCount();
            navigate(`/finance/pending-approvals`);
        } catch (error) {
            console.error("Error rejecting invoice:", error);
            toast.error(String(error) || "Failed to reject invoice");
        } finally {
            setOpenRejectDialog(false);
            setRejectComment("");
        }
    };

    const handleRejectCancel = () => {
        setOpenRejectDialog(false);
        setRejectComment("");
    };

    if (loading) {
        return (
            <div className="p-6 bg-white min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C72030] mx-auto mb-4"></div>
                    <p className="text-gray-700">Loading invoice details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 bg-[#fafafa] min-h-screen">
            <Button
                variant="ghost"
                onClick={() => navigate(-1)}
                className="mb-2 p-0"
            >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
            </Button>
            {/* Header */}
            <div className="flex justify-between items-end">
                <h1 className="text-2xl font-semibold">
                    WORK ORDER INVOICE
                </h1>
                <div className="flex gap-2 flex-wrap">
                    {/* <Button
                        size="sm"
                        variant="outline"
                        className="border-gray-300"
                        onClick={() => navigate(`/finance/invoices/edit/${id}`)}
                    >
                        <Edit2 className="w-4 h-4 mr-1" />
                        Edit
                    </Button> */}
                    {
                        invoice.all_level_approved && localStorage.getItem("userType") === 'pms_occupant' && (
                            <Button
                                size="sm"
                                variant="outline"
                                // className="border-gray-300 bg-purple-600 text-white hover:bg-purple-700"
                                onClick={() => setOpenDebitModal(true)}
                            >
                                Debit Note
                            </Button>
                        )
                    }
                    {showSapButton && (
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
                    <Button
                        size="sm"
                        variant="outline"
                        // className="border-gray-300 bg-purple-600 text-white hover:bg-purple-700"
                        onClick={handleFeeds}
                    >
                        <Rss className="w-4 h-4 mr-1" />
                        Feeds
                    </Button>
                    {
                        !shouldShowButtons && (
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
                        )
                    }
                </div>
            </div>

            <TooltipProvider>
                <div className='flex flex-wrap items-start gap-3 my-4'>
                    {invoice?.approval_levels?.map((level, idx) => (
                        <div className='space-y-2' key={idx}>
                            {level.status?.toLowerCase() === 'rejected' ? (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className={`px-3 py-1 text-sm rounded-full font-medium w-max cursor-pointer ${getStatusColor(level.status)}`}>
                                            {`${level?.name?.toUpperCase()} : ${level.status}`}
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Rejection Reason: {level.rejection_reason ?? 'No reason provided'}</p>
                                    </TooltipContent>
                                </Tooltip>
                            ) : (
                                <div className={`px-3 py-1 text-sm rounded-full font-medium w-max ${getStatusColor(level.status)}`}>
                                    {`${level?.name?.toUpperCase()} : ${level.status}`}
                                </div>
                            )}
                            {level.updated_by && level.status_updated_at && (
                                <div className='ms-2 w-[177px] text-sm text-gray-600'>
                                    {`${level.updated_by} (${level.status_updated_at})`}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </TooltipProvider>

            {/* Rejection alert boxes */}
            {invoice?.approval_levels?.filter(a => a.status?.toLowerCase() === 'rejected').map((a, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 mb-2">
                    <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-red-700">
                            Rejected by {a.name}
                            {a.updated_by ? ` — ${a.updated_by}` : ''}
                            {a.status_updated_at ? ` (${a.status_updated_at})` : ''}
                        </p>
                        <p className="text-sm text-red-600 mt-0.5">
                            Reason: {a.rejection_reason ?? 'No reason provided'}
                        </p>
                    </div>
                </div>
            ))}

            {/* Vendor/Contact Details Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-6">
                <div className="flex items-center gap-3 pb-3">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
                        <Contact className="w-[18px] h-[18px]" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">{invoice.supplier_name}</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Address</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.billing_address?.address}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Phone</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.billing_address?.phone}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Fax</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.billing_address?.fax}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Email</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.billing_address?.email}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">GST</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.billing_address?.gst_number}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">PAN</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.billing_address?.pan_number}</span>
                    </div>
                </div>
            </div>

            {/* Purchase Order Details Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-6">
                <div className="flex items-center gap-3 pb-3">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
                        <ScrollText className="w-[18px] h-[18px]" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]"> WO INVOICE</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Invoice No.</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.invoice_number}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Invoice Date</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.invoice_date}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Posting Date</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatDate(invoice.posting_date)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">ID</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.id}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Physical Invoice Sent to</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">N/A</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">WO Number</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.wo_number}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">WO Reference Number</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.wo_reference_number}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Physical Invoice received</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">N/A</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Related to</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.related_to}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">PR Type</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.pr_type}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Period Start Date</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.period_start_date}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Period End Date</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.period_end_date}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Adjustment Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.adjustment_amount)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Supplier Name</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.supplier_name}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Retention Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.retention_amount)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Invoice Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.invoice_amount)}                        </span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">TDS Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.tds_amount)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Total Taxes</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.total_taxes)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">QC Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.qc_amount)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Total Invoice Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.total_invoice_amount)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Payable Amount</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{formatIndian(invoice.payable_amount)}</span>
                    </div>
                    <div className="flex items-start">
                        <span className="text-gray-500 min-w-[180px]">Notes</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{invoice.notes}</span>
                    </div>
                </div>
                {invoice.billdesk_detail && (
                    <>
                        <h4 className="text-sm font-semibold uppercase text-[#1A1A1A] mt-6 mb-3">Billdesk Details</h4>
                        <EnhancedTable
                            data={[{
                                invoice_type: invoice.billdesk_detail.invoice_type || "-",
                                billdesk_number: invoice.billdesk_detail.billdesk_number || "-",
                                tracking_number: invoice.billdesk_detail.tracking_number || "-",
                                status: invoice.billdesk_detail.status || "-",
                                billdesk_remark: invoice.billdesk_detail.billdesk_remark || "-",
                                location: invoice.billdesk_detail.location || "-",
                            }]}
                            columns={[
                                { key: "invoice_type", label: "Invoice Type", sortable: false, draggable: false, defaultVisible: true },
                                { key: "billdesk_number", label: "Billdesk Number", sortable: false, draggable: false, defaultVisible: true },
                                { key: "tracking_number", label: "Tracking Number", sortable: false, draggable: false, defaultVisible: true },
                                { key: "status", label: "Status", sortable: false, draggable: false, defaultVisible: true },
                                { key: "billdesk_remark", label: "Billdesk Remark", sortable: false, draggable: false, defaultVisible: true },
                                { key: "location", label: "Location", sortable: false, draggable: false, defaultVisible: true },
                            ]}
                            renderCell={(item, col) => item[col]}
                            storageKey="invoice-billdesk-table"
                            hideColumnsButton={true}
                            hideTableSearch={true}
                            hideTableExport={true}
                            pagination={false}
                        />
                    </>
                )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-6">
                <div className="flex items-center gap-3 pb-3">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
                        <ClipboardList className="w-[18px] h-[18px]" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">BOQ List</h3>
                </div>
                <div className="overflow-x-auto">
                    <EnhancedTable
                        data={invoice.wo_invoice_inventories || []}
                        columns={boqTableColumns}
                        storageKey="wo-invoice-boq-table"
                        hideColumnsButton={true}
                        hideTableExport={true}
                        hideTableSearch={true}
                        exportFileName="po-items-details"
                        pagination={true}
                        pageSize={10}
                        emptyMessage="No PO items available"
                        className="min-w-[1200px] h-max"
                        renderCell={(item, columnKey) => {
                            if (columnKey === "inventory_name") {
                                return item.inventory?.name || "-";
                            }
                            if (columnKey === "availability") {
                                return "-";
                            }
                            if (columnKey === "expected_date") {
                                return item.expected_date
                                    ? item.expected_date.split("T")[0]
                                    : "-";
                            }
                            if (["rate", "tax_amount", "total_amount"].includes(columnKey)) {
                                return formatIndian(item[columnKey]);
                            }
                            return item[columnKey] ?? "-";
                        }}
                    />
                </div>

                <div className="mt-6 border-gray-200 border-t pt-6">
                    <div className="flex justify-between items-center border-gray-200">
                        <span className="font-medium text-gray-700">Amount In Words:</span>
                        <span className="font-medium">
                            {invoice.total_value
                                ? numberToIndianCurrencyWords(invoice.total_value)
                                : "N/A"}
                        </span>
                    </div>
                </div>
            </div>

            <Card className="rounded-2xl shadow-sm border border-gray-200 mb-6">
                <div className="flex items-center gap-3 px-6 pt-6 pb-3">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
                        <Images className="w-[18px] h-[18px]" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Attachments</h3>
                </div>
                <CardContent>
                    {Array.isArray(invoice.attachments) && invoice.attachments.length > 0 ? (
                        <div className="flex items-center flex-wrap gap-4">
                            {invoice.attachments.map((attachment: Attachment) => {
                                const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(attachment.url);
                                const isPdf = /\.pdf$/i.test(attachment.url);
                                const isExcel = /\.(xls|xlsx|csv)$/i.test(attachment.url);
                                const isWord = /\.(doc|docx)$/i.test(attachment.url);

                                return (
                                    <div
                                        key={attachment.id}
                                        className="flex relative flex-col items-center border rounded-full pt-10 px-3 pb-6 w-full max-w-[150px] bg-[#F6F4EE] shadow-md"
                                    >
                                        {/* Top-right action button */}
                                        {isImage && (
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
                                        )}

                                        {isPdf && (
                                            <button
                                                className="absolute top-2 left-1/2 ml-0.5 z-10 p-1 text-gray-600 hover:text-black rounded-[8px]"
                                                title="Open PDF"
                                                onClick={() => window.open(attachment.url, '_blank', 'noopener,noreferrer')}
                                                type="button"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                        )}

                                        {(isExcel || isWord) && (
                                            <button
                                                className="absolute top-2 left-1/2 ml-0.5 z-10 p-1 text-gray-600 hover:text-black rounded-[8px]"
                                                title="Download"
                                                onClick={() => {
                                                    setSelectedAttachment(attachment);
                                                    setIsPreviewModalOpen(true);
                                                }}
                                                type="button"
                                            >
                                                <Download className="w-4 h-4" />
                                            </button>
                                        )}

                                        {/* Thumbnail */}
                                        {isImage ? (
                                            <img
                                                src={attachment.url}
                                                alt={attachment.document_name || attachment.document_file_name}
                                                className="w-14 h-14 object-cover rounded-md border mb-2 cursor-pointer"
                                                onClick={() => {
                                                    setSelectedAttachment(attachment);
                                                    setIsPreviewModalOpen(true);
                                                }}
                                            />
                                        ) : isPdf ? (
                                            <div
                                                className="w-14 h-14 flex items-center justify-center border rounded-md text-red-600 bg-white mb-2 cursor-pointer"
                                                onClick={() => window.open(attachment.url, '_blank', 'noopener,noreferrer')}
                                            >
                                                <FileText className="w-6 h-6" />
                                            </div>
                                        ) : isExcel ? (
                                            <div className="w-14 h-14 flex items-center justify-center border rounded-md text-green-600 bg-white mb-2">
                                                <FileSpreadsheet className="w-6 h-6" />
                                            </div>
                                        ) : isWord ? (
                                            <div className="w-14 h-14 flex items-center justify-center border rounded-md text-blue-600 bg-white mb-2">
                                                <FileText className="w-6 h-6" />
                                            </div>
                                        ) : (
                                            <div className="w-14 h-14 flex items-center justify-center border rounded-md text-gray-600 bg-white mb-2">
                                                <File className="w-6 h-6" />
                                            </div>
                                        )}

                                        <span className="text-xs text-center truncate max-w-[120px] mb-2 font-medium">
                                            {attachment.document_name || attachment.document_file_name || `Document_${attachment.id}`}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No attachments</p>
                    )}
                </CardContent>
            </Card>

            {/* Payment Details */}
<div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-6">
    <div className="flex items-center gap-3 pb-3">
        <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
            <ScrollText className="w-[18px] h-[18px]" />
        </div>
        <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Payment Details</h3>
    </div>
    <div className="overflow-x-auto">
        <EnhancedTable
            data={invoice?.payment_details || []}
            columns={paymentDetailsColumns}
            renderCell={(item, columnKey) => {
                if (columnKey === "amount") return formatIndian(item[columnKey]);
                if (columnKey === "payment_date" || columnKey === "created_at") {
                    return item[columnKey] ? formatDate(item[columnKey]) : "-";
                }
                return item[columnKey] ?? "-";
            }}
            storageKey="invoice-payment-details-table"
            hideColumnsButton={true}
            hideTableExport={true}
            hideTableSearch={true}
            exportFileName="payment-details"
            pagination={true}
            pageSize={10}
            emptyMessage="No payment details available"
            className="h-max"
        />
    </div>
</div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-6">
                <div className="flex items-center gap-3 pb-3">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
                        <ScrollText className="w-[18px] h-[18px]" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">Debit Note Details</h3>
                </div>
                <div className="overflow-x-auto">
                    <EnhancedTable
                        data={invoice?.debit_notes || []}
                        columns={debitNoteDetailsColumns}
                        renderCell={(item, columnKey) => {
                            if (columnKey === "type") {
                                return "Debit"
                            }
                            if (columnKey === "amount") {
                                return formatIndian(item[columnKey]);
                            }
                            return item[columnKey] ?? "-";
                        }}
                        storageKey="invoice-debit-credit-table"
                        hideColumnsButton={true}
                        hideTableExport={true}
                        hideTableSearch={true}
                        exportFileName="debit-credit-details"
                        pagination={true}
                        pageSize={10}
                        emptyMessage="No data available"
                        className="h-max"
                    />
                </div>
            </div>

            {/* External API Calls */}
            {(invoice as any)?.external_api_calls?.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mb-6 p-6">
                    <div className="flex items-center gap-3 pb-4">
                        <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 text-gray-500 shrink-0">
                            <Rss className="w-[18px] h-[18px]" />
                        </div>
                        <h3 className="text-sm font-semibold uppercase text-[#1A1A1A]">External API Calls</h3>
                    </div>
                    <div className="space-y-4">
                        {(invoice as any).external_api_calls.map((apiCall: ExternalApiCall, idx: number) => (
                            <div key={idx} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                                    <div>
                                        <p className="text-xs text-gray-500 font-semibold mb-1">Provider</p>
                                        <p className="text-sm font-medium">{apiCall.api_provider || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-semibold mb-1">Response Status</p>
                                        <p className={`text-sm font-medium ${apiCall.response_status === 200 ? 'text-green-600' : 'text-red-600'}`}>
                                            {apiCall.response_status ?? '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-semibold mb-1">Date</p>
                                        <p className="text-sm font-medium">
                                            {apiCall.date ? new Date(apiCall.date).toLocaleString() : '-'}
                                        </p>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-semibold mb-1">Message</p>
                                    <pre className="text-sm bg-white p-2 rounded border border-gray-200 font-mono whitespace-pre-wrap break-words">
                                        {typeof apiCall.message === 'object'
                                            ? JSON.stringify(apiCall.message, null, 2)
                                            : apiCall.message || '-'}
                                    </pre>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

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
                        onClick={handleRejectClick}
                    >
                        Reject
                    </button>
                </div>
            )}

            <Dialog
      PaperProps={{ sx: { borderRadius: "16px" } }}
                open={openRejectDialog}
                onClose={handleRejectCancel}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Reject Purchase Order</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Reason for Rejection"
                        type="text"
                        fullWidth
                        multiline
                        rows={2}
                        value={rejectComment}
                        onChange={(e) => setRejectComment(e.target.value)}
                        variant="outlined"
                        sx={{
                            mt: 1,
                            "& .MuiOutlinedInput-root": {
                                height: "auto !important",
                                padding: "2px !important",
                            },
                        }}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1.5, justifyContent: "flex-end", "& > :not(style) ~ :not(style)": { ml: 0 } }}>
                    <Button
                      onClick={handleRejectCancel}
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

            <DebitCreditModal
                options={["Debit"]}
                openDebitCreditModal={openDebitModal}
                handleCloseDebitCreditModal={() => setOpenDebitModal(false)}
                debitCreditForm={debitCreditForm}
                handleDebitCreditChange={handleDebitCreditChange}
                handleSubmitDebitCredit={handleSubmitDebitCredit}
            />

            <AttachmentPreviewModal
                isModalOpen={isPreviewModalOpen}
                setIsModalOpen={setIsPreviewModalOpen}
                selectedDoc={selectedAttachment}
                setSelectedDoc={setSelectedAttachment}
            />
        </div>
    );
};
