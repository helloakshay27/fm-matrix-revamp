import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import { Switch } from "@/components/ui/switch";
import RuleAlert from "@/components/RuleAlert";
import RuleCreateForm from "@/components/RuleCreateForm";
import { Button } from "@/components/ui/button";
import { DetailCard } from "@/components/ui/detail-card";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { ColumnConfig } from "@/hooks/useEnhancedTable";
import {
    createRule,
    fetchCustomers,
    fetchRecurringRules,
    fetchWalletDetails,
    fetchWalletDetailsTransactionHistory,
} from "@/store/slices/walletListSlice";

import axios from "axios";
import { format } from "date-fns";
import { Plus, ArrowLeft, Repeat, User, Wallet } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useDynamicPermissions } from "@/hooks/useDynamicPermissions";

const DetailField = ({ label, value }: { label: string; value: string | number }) => (
    <div className="min-w-0">
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        <p className="text-base font-medium text-gray-900 break-words">{value}</p>
    </div>
);

const transactionColumns: ColumnConfig[] = [
    {
        key: "transactionId",
        label: "Transaction Id",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "meeting_room",
        label: "Facility Name",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "transactionType",
        label: "Transaction Type",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "transactionPoints",
        label: "Transaction Points",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "date",
        label: "Date",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
    {
        key: "ccavenue_transaction_id",
        label: "Transaction Id (CCAVENUE)",
        sortable: true,
        draggable: true,
        defaultVisible: true,
    },
];

const CRMWalletDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { shouldShow } = useDynamicPermissions();
    const token = localStorage.getItem("token");
    const baseUrl = localStorage.getItem("baseUrl");

    const [customerNames, setCustomerNames] = useState([]);
    const [showRuleCreateAlert, setShowRuleCreateAlert] = useState(false);
    const [showNewRuleForm, setShowNewRuleForm] = useState(false);
    const [recurringRules, setRecurringRules] = useState([]);
    const [transactionHistory, setTransactionHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [ruleFormData, setRuleFormData] = useState({
        points: "",
        transaction_note: "",
    });
    const [walletDetails, setWalletDetails] = useState({
        entity_id: "",
        entity_name: "",
        customer_code: "",
        mobile: "",
        email: "",
        wallet_id: "",
        wallet_access: "",
        total_wallet_balance: "",
        current_balance: "",
        complementary_points: "",
        wallet_updated_date_and_time: "",
        wallet_created_date_and_time: "",
        wallet_complementary_points_expiry_date: "",
        top_up_by: "",
        wallet_rule_status: "",
    });

    const fetchData = async () => {
        try {
            const response = await dispatch(
                fetchWalletDetails({ baseUrl, token, id: Number(id) })
            ).unwrap();
            setWalletDetails(response);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchRules = async () => {
        try {
            const response = await dispatch(
                fetchRecurringRules({ baseUrl, token, id: Number(id) })
            ).unwrap();
            setRecurringRules(response.recurring_rules);
        } catch (error) {
            console.log(error);
        }
    };

    const fetchCustomersData = async () => {
        try {
            const response = await dispatch(
                fetchCustomers({
                    baseUrl,
                    token,
                    id: Number(localStorage.getItem("selectedSiteId")),
                })
            ).unwrap();
            setCustomerNames(response.entities);
        } catch (error) {
            console.log(error);
        }
    };

    const getTransactionHistory = async () => {
        try {
            const response = await dispatch(
                fetchWalletDetailsTransactionHistory({ baseUrl, token, id: Number(id) })
            ).unwrap();
            setTransactionHistory(response.transactions);
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        const loadAll = async () => {
            setLoading(true);
            const minDelay = new Promise(resolve => setTimeout(resolve, 1200));
            await Promise.all([
                fetchData(),
                fetchRules(),
                fetchCustomersData(),
                getTransactionHistory(),
            ]);
            await minDelay;
            setLoading(false);
        };
        loadAll();
    }, []);

    const changeRuleStatus = async (id, status) => {
        try {
            await axios.put(
                `https://${baseUrl}/update_wallet_recurring_rule.json?recurring_rule_id=${id}&active=${!status}`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const newStatus = !status;
            let updatedRules = recurringRules.map((rule) =>
                rule.id === id ? { ...rule, active: newStatus } : rule
            );

            if (newStatus) {
                updatedRules = updatedRules.map((rule) =>
                    rule.id !== id ? { ...rule, active: false } : rule
                );
            }

            setRecurringRules(updatedRules);
        } catch (error) {
            console.log(error);
        }
    };

    const handleCreateRule = async () => {
        if (!ruleFormData.points) {
            toast.error("Please enter a value for Credit Points.");
            return;
        }
        const payload = {
            recurring_rule: {
                points: ruleFormData.points,
                transaction_note: ruleFormData.transaction_note,
            },
        };
        try {
            await dispatch(
                createRule({ baseUrl, token, data: payload, id: Number(id) })
            ).unwrap();
            toast.success("Rule created successfully");
            setShowNewRuleForm(false);
            setRuleFormData({
                points: "",
                transaction_note: "",
            });
            fetchRules();
        } catch (error) {
            console.log(error);
        }
    };

    const renderCell = (item: any, columnKey: string) => {
        switch (columnKey) {
            default:
                return item[columnKey] || "-";
        }
    };

    if (loading) {
        return (
            <div className="p-6 bg-white min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand mx-auto mb-4"></div>
                    <p className="text-gray-700">Loading wallet details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-[30px] min-h-screen bg-transparent">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 text-sm text-gray-600 mb-4 cursor-pointer">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-1 hover:text-gray-800 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                </button>

                <Button
                    className="bg-brand hover:bg-brand text-white cursor-not-allowed"
                    type="button"
                >
                    Available Balance: {walletDetails.total_wallet_balance}
                </Button>
            </div>
            <DetailCard
                title="Customer Details"
                icon={<User className="w-[18px] h-[18px] text-gray-500" />}
                titleClassName="text-lg"
                className="mb-6"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6">
                    <DetailField label="Customer ID" value={walletDetails.entity_id} />
                    <DetailField label="Customer Name" value={walletDetails.entity_name} />
                    <DetailField label="Customer Code" value={walletDetails.customer_code || "-"} />
                    <DetailField label="Mobile No." value={walletDetails.mobile} />
                    <DetailField label="Email ID" value={walletDetails.email} />
                </div>
            </DetailCard>

            <DetailCard
                title="Wallet Details"
                icon={<Wallet className="w-[18px] h-[18px] text-gray-500" />}
                titleClassName="text-lg"
                className="mb-6"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6">
                    <DetailField label="Wallet ID" value={walletDetails.wallet_id} />
                    <DetailField label="Wallet Access" value={walletDetails.wallet_access} />
                    <DetailField
                        label="Total Wallet Balance"
                        value={walletDetails.total_wallet_balance}
                    />
                    <DetailField
                        label="Remaining Wallet Points"
                        value={walletDetails.current_balance}
                    />
                    <DetailField
                        label="Complimentary Points"
                        value={walletDetails.complementary_points}
                    />
                    <DetailField
                        label="Updated Date & Time"
                        value={
                            walletDetails.wallet_updated_date_and_time
                                ? format(
                                    walletDetails.wallet_updated_date_and_time,
                                    "dd-MM-yyyy hh:mm a"
                                )
                                : ""
                        }
                    />
                    <DetailField
                        label="Created Date & Time"
                        value={
                            walletDetails.wallet_created_date_and_time
                                ? format(
                                    walletDetails.wallet_created_date_and_time,
                                    "dd-MM-yyyy hh:mm a"
                                )
                                : ""
                        }
                    />
                    <DetailField
                        label="Expired On"
                        value={walletDetails.wallet_complementary_points_expiry_date}
                    />
                    <DetailField label="Top-Up By" value={walletDetails.top_up_by} />
                    <DetailField
                        label="Rule Status"
                        value={walletDetails.wallet_rule_status ? "Active" : "Inactive"}
                    />
                </div>
            </DetailCard>

            <DetailCard
                title="Recurring Rule Status"
                icon={<Repeat className="w-[18px] h-[18px] text-gray-500" />}
                headerActions={
                    shouldShow("Wallet", "create") ? (
                        <Button type="button" size="sm" className="bg-brand text-white hover:bg-brand-hover h-9 px-4 text-sm font-medium" onClick={() => setShowRuleCreateAlert(true)}><Plus className="w-4 h-4 mr-2" />Add</Button>
                    ) : undefined
                }
                className="mb-6"
            >
                    {recurringRules.length > 0 ? (
                        recurringRules.map((rule, index) => (
                            <Fragment key={rule.id}>
                                {rule.active ? (
                                    <div className="px-1 flex items-center gap-3 my-4">
                                        Inactive
                                        <Switch
                                          checked={rule.active}
                                          onCheckedChange={() => changeRuleStatus(rule.id, rule.active)}
                                        />
                                        Active
                                    </div>
                                ) : (
                                    <div className="flex items-center ms-1 my-3">
                                        Rule Status : Inactive
                                    </div>
                                )}

                                <div className="flex items-center gap-5 px-1">
                                    <div>
                                        Start Date : {format(rule.start_date, "dd/MM/yyyy")}
                                    </div>
                                    <div>Created By : {rule.user_name}</div>
                                    <div>
                                        Points :{" "}
                                        {rule.points && rule.points.toLocaleString("en-IN")}
                                    </div>
                                </div>

                                <div className="px-1 mt-2">
                                    <div>Transaction Note : {rule.transaction_note}</div>
                                </div>

                                {index < recurringRules.length - 1 &&
                                    recurringRules.length > 1 && <hr className="mt-2" />}
                            </Fragment>
                        ))
                    ) : (
                        <div className="flex items-center justify-center pt-6 text-muted-foreground">
                            No rules found
                        </div>
                    )}
            </DetailCard>

            <EnhancedTable
                data={transactionHistory}
                columns={transactionColumns}
                renderCell={renderCell}
                storageKey="wallet-details-transactions"
                hideTableSearch={true}
                hideTableExport={true}
                hideColumnsButton={true}
                pagination={true}
                pageSize={5}
            />

            <RuleAlert
                open={showRuleCreateAlert}
                onClose={() => setShowRuleCreateAlert(false)}
                setShowNewRuleForm={setShowNewRuleForm}
            />

            <RuleCreateForm
                id={id}
                customerNames={customerNames}
                ruleFormData={ruleFormData}
                setRuleFormData={setRuleFormData}
                open={showNewRuleForm}
                onClose={() => setShowNewRuleForm(false)}
                handleSubmit={handleCreateRule}
            />
        </div>
    );
};

export default CRMWalletDetails;