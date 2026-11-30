import React, { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { TableCell, TableFooter, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X } from 'lucide-react';
import { API_CONFIG, getAuthHeader } from '@/config/apiConfig';
import { EnhancedTable } from '@/components/enhanced-table/EnhancedTable';
import { ColumnConfig } from '@/hooks/useEnhancedTable';

// Asset Status Update modal (repair from breakdown, and Cost on Owner Cost) — labels above
// controls, white rounded fields, Cancel (white) + Submit (ink) bottom-right.
const modalLabelClass = "block mb-2 text-[13px] font-semibold text-[rgba(26,26,24,0.68)]";
const modalFieldClass =
  "h-[52px] w-full rounded-[14px] border border-[rgba(26,26,24,0.12)] bg-white px-4 text-[14px] font-medium text-[#1A1A18] placeholder:text-[rgba(26,26,24,0.38)] shadow-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-[#1A1A18] [&>span]:text-left";
const modalSelectTriggerClass =
  `${modalFieldClass} data-[placeholder]:text-[rgba(26,26,24,0.38)]`;
const modalTextareaClass =
  "min-h-[104px] w-full rounded-[14px] border border-[rgba(26,26,24,0.12)] bg-white px-4 py-3 text-[14px] font-medium text-[#1A1A18] placeholder:text-[rgba(26,26,24,0.38)] shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-[#1A1A18]";
const modalPrefixClass =
  "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-[rgba(26,26,24,0.68)]";
const modalCancelClass =
  "inline-flex h-12 items-center justify-center rounded-[10px] border border-[rgba(26,26,24,0.12)] bg-white px-6 text-[14px] font-semibold text-[#1A1A18] hover:bg-[#F7F6F2] transition-colors";
const modalSubmitClass =
  "inline-flex h-12 items-center justify-center rounded-[10px] border border-[#1A1A18] bg-[#1A1A18] px-6 text-[14px] font-semibold text-white hover:bg-[#12100E] transition-colors";

interface OwnerCostTabProps {
  asset: Asset;
  assetId?: string | number;
  refreshAssetData?: () => void;
}

interface Asset {
  id: number;
  name: string;
  breakdown?: boolean;
  ownership_total_cost?: number;
  ownership_costs?: OwnershipCost[];
}

interface OwnershipCost {
  id: number;
  date: string;
  status: string;
  cost: number;
  warranty_in_month: number;
  warranty_type?: string;
  payment_status?: string;
}

const ownerCostColumns: ColumnConfig[] = [
  { key: 'serialNumber', label: 'Sr. No.', width: 85, sortable: false, draggable: false, hideable: false },
  { key: 'date', label: 'Date', width: 110, sortable: false, draggable: false, hideable: false },
  { key: 'status', label: 'Repaired', width: 110, sortable: false, draggable: false, hideable: false },
  { key: 'cost', label: 'Cost', width: 100, sortable: false, draggable: false, hideable: false },
  { key: 'warranty', label: 'Warranty', width: 120, sortable: false, draggable: false, hideable: false },
  { key: 'warrantyType', label: 'Warranty Type', width: 150, sortable: false, draggable: false, hideable: false },
  { key: 'paymentStatus', label: 'Payment Status', width: 160, sortable: false, draggable: false, hideable: false },
  { key: 'assetName', label: 'Asset Name', width: 220, sortable: false, draggable: false, hideable: false },
];

export const OwnerCostTab: React.FC<OwnerCostTabProps> = ({ asset, refreshAssetData }) => {
  const [isInUse, setIsInUse] = useState(!(asset?.breakdown ?? true));
  const [showModal, setShowModal] = useState(false);
  const [showAssetStatusModal, setShowAssetStatusModal] = useState(false);
  const totalCost = asset?.ownership_total_cost || 0;
  const currencySymbol =
    (typeof window !== 'undefined' ? localStorage.getItem('currency') : null) || 'INR ';

  const [formData, setFormData] = useState({
    status: 'repaired',
    cost: '',
    warranty: '',
    warrantyType: '',
    paymentStatus: '',
    reason: ''
  });

  const [assetStatusFormData, setAssetStatusFormData] = useState({
    status: 'repaired',
    cost: '',
    warranty: '',
    warrantyType: '',
    paymentStatus: '',
    comments: ''
  });

  const closeRepairModal = () => {
    setShowModal(false);
    setIsInUse(!(asset?.breakdown ?? true));
  };

  const handleToggle = async () => {
    const newInUseState = !isInUse;
    setIsInUse(newInUseState);

    if (newInUseState) {
      setShowModal(true);
    } else {

      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/pms/assets/${asset?.id}.json`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': getAuthHeader(),
          },
          body: JSON.stringify({
            pms_asset: { breakdown: "true", status: "breakdown" }
          })
        });

        if (!response.ok) {
          throw new Error('Failed to update breakdown status');
        }

        console.log('Breakdown status updated.');
        refreshAssetData();
        // window.location.reload();
      } catch (error) {
        console.error('Error updating breakdown status:', error);
        alert('Failed to update asset breakdown status.');
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleStatusChange = (value: string) => {
    setFormData({ ...formData, status: value });
  };

  const handleWarrantyTypeChangeModal = (value: string) => {
    setFormData({ ...formData, warrantyType: value });
  };

  const handlePaymentStatusChangeModal = (value: string) => {
    setFormData({ ...formData, paymentStatus: value });
  };

  const handleSubmit = async () => {
    const payload = {
      asset_id: asset?.id ?? 123,
      replaced: formData.status === 'replaced',
      repaired: formData.status === 'repaired',
      cost: parseFloat(formData.cost) || 0,
      warranty_in_month: parseInt(formData.warranty) || 0,
      warranty_type: formData.warrantyType || '',
      payment_status: formData.paymentStatus || '',
      in_use_reason: formData.reason || ''
    };

    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/pms/ownership_cost.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': getAuthHeader(),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to submit ownership cost');
      }

      setShowModal(false);
      window.location.reload();
    } catch (error) {
      console.error('Error during update:', error);
      alert('Failed to submit or update asset. Please try again.');
    }
  };

  const handleAssetStatusInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setAssetStatusFormData({ ...assetStatusFormData, [name]: value });
  };

  const handleWarrantyTypeChange = (value: string) => {
    setAssetStatusFormData({ ...assetStatusFormData, warrantyType: value });
  };

  const handleAssetStatusChange = (value: string) => {
    setAssetStatusFormData({ ...assetStatusFormData, status: value });
  };

  const handlePaymentStatusChange = (value: string) => {
    setAssetStatusFormData({ ...assetStatusFormData, paymentStatus: value });
  };

  const handleAssetStatusSubmit = async () => {
    try {
      // Get current date in YYYY-MM-DD format
      const currentDate = new Date().toISOString().split('T')[0];

      const payload = {
        id: asset?.id || 123,
        date: currentDate,
        warranty_in_month: assetStatusFormData.warranty || "0",
        in_use_reason: assetStatusFormData.comments || "",
        payment_status: assetStatusFormData.paymentStatus || "",
        warranty_type: assetStatusFormData.warrantyType || "",
        cost: assetStatusFormData.cost || "0",
        repaired: assetStatusFormData.status === 'repaired', // Dynamic based on form selection
      };

      const response = await fetch(`${API_CONFIG.BASE_URL}/pms/assets/create_ownership_cost?id=${asset?.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': getAuthHeader(),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to create ownership cost');
      }

      const result = await response.json();
      console.log('Ownership cost created successfully:', result);

      // Close modal and reset form
      setShowAssetStatusModal(false);
      setAssetStatusFormData({
        status: 'repaired',
        cost: '',
        warranty: '',
        warrantyType: '',
        paymentStatus: '',
        comments: ''
      });

      // Refresh asset data to show updated information
      if (refreshAssetData) {
        refreshAssetData();
      }

    } catch (error) {
      console.error('Error creating ownership cost:', error);
      alert('Failed to create ownership cost. Please try again.');
    }
  };

  const payPill = (status?: string) => {
    const key = (status || "").toLowerCase();
    const label = key ? key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "N/A";
    const cls =
      key === "paid"
        ? "bg-[rgba(18,161,80,0.12)] text-[#0E7F3F]"
        : key === "not_paid"
        ? "bg-[rgba(229,72,77,0.12)] text-[#B42318]"
        : "bg-[#F5F4F0] text-[rgba(26,26,24,0.68)]";
    return (
      <span className={`inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-medium whitespace-nowrap ${cls}`}>
        {label}
      </span>
    );
  };

  const tdClass = "px-4 py-4 text-[13px] text-[#1A1A18]";
  const ownerCostRows = (asset?.ownership_costs ?? []).map((item, index) => ({
    ...item,
    serialNumber: index + 1,
  }));

  return (
    <div className="space-y-6">
      <div className="w-full bg-white rounded-2xl border border-[rgba(26,26,24,0.12)] p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-semibold text-[#1A1A18]">Owner Cost Details</h3>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-xs font-semibold text-[rgba(26,26,24,0.68)]">
              Breakdown
              <Switch
                checked={!isInUse}
                onCheckedChange={handleToggle}
                aria-label="Breakdown"
                className="h-5 w-9 data-[state=checked]:!bg-[#1A1A18] data-[state=unchecked]:!bg-[rgba(26,26,24,0.16)]"
              />
            </span>
            <button
              type="button"
              onClick={() => setShowAssetStatusModal(true)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[10px] bg-[#1A1A18] hover:bg-[#12100E] text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              Cost
            </button>
          </div>
        </div>

        {/* Table */}
        <EnhancedTable
          data={ownerCostRows}
          columns={ownerCostColumns}
          storageKey="asset-owner-cost-table"
          renderCell={(item, columnKey) => {
            switch (columnKey) {
              case 'serialNumber':
                return item.serialNumber;
              case 'date':
                return <span className="tabular-nums">{item.date}</span>;
              case 'status':
                return <span className="capitalize">{item.status}</span>;
              case 'cost':
                return <span className="tabular-nums">{currencySymbol}{item.cost}</span>;
              case 'warranty':
                return item.warranty_in_month
                  ? `${item.warranty_in_month} ${Number(item.warranty_in_month) === 1 ? 'month' : 'months'}`
                  : '-';
              case 'warrantyType':
                return <span className="capitalize">{(item.warranty_type || 'N/A').replace(/_/g, ' ')}</span>;
              case 'paymentStatus':
                return payPill(item.payment_status);
              case 'assetName':
                return asset.name || 'N/A';
              default:
                return '-';
            }
          }}
          emptyMessage="No owner cost logged yet"
          enableSearch={false}
          enableExport={false}
          pagination={false}
          hideTableSearch
          hideTableExport
          hideColumnsButton
          className="[&_th]:h-12 [&_th]:px-4 [&_th]:text-[11px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_td]:px-4 [&_td]:py-4 [&_td]:text-[13px] [&_td]:text-[#1A1A18] [&_th:nth-child(4)]:text-right [&_td:nth-child(4)]:text-right"
          footerContent={
            <TableFooter>
              <TableRow className="border-0 bg-[#F5F4F0] hover:bg-[#F5F4F0]">
                <TableCell className={`${tdClass} font-semibold`}>Total</TableCell>
                <TableCell className={tdClass}></TableCell>
                <TableCell className={tdClass}></TableCell>
                <TableCell className={`${tdClass} text-right tabular-nums font-semibold`}>
                  {currencySymbol}{totalCost.toLocaleString()}
                </TableCell>
                <TableCell colSpan={4} className={tdClass}></TableCell>
              </TableRow>
            </TableFooter>
          }
        />
      </div>

      {/* Modal */}
      <Dialog
        open={showModal}
        onOpenChange={(open) => (open ? setShowModal(true) : closeRepairModal())}
      >
        <DialogContent className="max-w-[620px] rounded-3xl p-8">
          <DialogHeader className="mb-2 flex flex-row items-center justify-between">
            <DialogTitle className="text-xl font-semibold">Asset Status Update</DialogTitle>
            <button
              type="button"
              onClick={closeRepairModal}
              className="rounded-sm text-gray-400 transition-colors hover:text-gray-700"
              aria-label="Close asset status update"
            >
              <X className="h-5 w-5" />
            </button>
          </DialogHeader>

          <div className="space-y-5">
            <div>
              <Label className={modalLabelClass}>Repaired</Label>
              <RadioGroup
                value={formData.status}
                onValueChange={handleStatusChange}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="repaired" id="status-repaired" />
                  <Label htmlFor="status-repaired" className="text-[14px] font-medium text-[#1A1A18]">Repaired</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label htmlFor="cost" className={modalLabelClass}>Cost ({currencySymbol.trim()})</Label>
              <div className="relative">
                <span className={modalPrefixClass}>
                  {currencySymbol.trim()}
                </span>
                <Input
                  id="cost"
                  name="cost"
                  type="number"
                  value={formData.cost}
                  onChange={handleInputChange}
                  placeholder="Enter cost"
                  className={`${modalFieldClass} pl-[62px]`}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="warranty" className={modalLabelClass}>Warranty (in months)</Label>
              <Input
                id="warranty"
                name="warranty"
                type="number"
                value={formData.warranty}
                onChange={handleInputChange}
                placeholder="Enter warranty period"
                className={modalFieldClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label className={modalLabelClass}>Type of Warranty</Label>
                <Select value={formData.warrantyType} onValueChange={handleWarrantyTypeChangeModal}>
                  <SelectTrigger className={modalSelectTriggerClass}>
                    <SelectValue placeholder="Select warranty type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fully">Fully</SelectItem>
                    <SelectItem value="partially">Partially</SelectItem>
                    <SelectItem value="no_claim">No Claim</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className={modalLabelClass}>Payment Status</Label>
                <Select value={formData.paymentStatus} onValueChange={handlePaymentStatusChangeModal}>
                  <SelectTrigger className={modalSelectTriggerClass}>
                    <SelectValue placeholder="Select payment status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="not_paid">Not Paid</SelectItem>
                    <SelectItem value="claimed">Claimed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="reason" className={modalLabelClass}>Comments</Label>
              <Textarea
                id="reason"
                name="reason"
                value={formData.reason}
                onChange={handleInputChange}
                placeholder="Enter reason"
                rows={4}
                className={modalTextareaClass}
              />
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button type="button" onClick={closeRepairModal} className={modalCancelClass}>
                Cancel
              </button>
              <button type="button" onClick={handleSubmit} className={modalSubmitClass}>
                Submit
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Asset Status Update Modal */}
      <Dialog open={showAssetStatusModal} onOpenChange={setShowAssetStatusModal}>
        <DialogContent className="max-w-[620px] rounded-3xl p-8">
          <DialogHeader className="mb-2 flex flex-row items-center justify-between">
            <DialogTitle className="text-xl font-semibold">Asset Status Update</DialogTitle>
            <button
              type="button"
              onClick={() => setShowAssetStatusModal(false)}
              className="rounded-sm text-gray-400 transition-colors hover:text-gray-700"
              aria-label="Close asset status update"
            >
              <X className="h-5 w-5" />
            </button>
          </DialogHeader>

          <div className="space-y-5">
            <div>
              <Label className={modalLabelClass}>Repaired</Label>
              <RadioGroup
                value={assetStatusFormData.status}
                onValueChange={handleAssetStatusChange}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="repaired" id="cost-status-repaired" />
                  <Label htmlFor="cost-status-repaired" className="text-[14px] font-medium text-[#1A1A18]">Repaired</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label htmlFor="asset-cost" className={modalLabelClass}>Cost ({currencySymbol.trim()})</Label>
              <div className="relative">
                <span className={modalPrefixClass}>
                  {currencySymbol.trim()}
                </span>
                <Input
                  id="asset-cost"
                  name="cost"
                  type="number"
                  value={assetStatusFormData.cost}
                  onChange={handleAssetStatusInputChange}
                  placeholder="Enter cost"
                  className={`${modalFieldClass} pl-[62px]`}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="asset-warranty" className={modalLabelClass}>Warranty (in months)</Label>
              <Input
                id="asset-warranty"
                name="warranty"
                type="number"
                value={assetStatusFormData.warranty}
                onChange={handleAssetStatusInputChange}
                placeholder="Enter warranty period"
                className={modalFieldClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label className={modalLabelClass}>Type of Warranty</Label>
                <Select value={assetStatusFormData.warrantyType} onValueChange={handleWarrantyTypeChange}>
                  <SelectTrigger className={modalSelectTriggerClass}>
                    <SelectValue placeholder="Select warranty type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fully">Fully</SelectItem>
                    <SelectItem value="partially">Partially</SelectItem>
                    <SelectItem value="no_claim">No Claim</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className={modalLabelClass}>Payment Status</Label>
                <Select value={assetStatusFormData.paymentStatus} onValueChange={handlePaymentStatusChange}>
                  <SelectTrigger className={modalSelectTriggerClass}>
                    <SelectValue placeholder="Select payment status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="not_paid">Not Paid</SelectItem>
                    <SelectItem value="claimed">Claimed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="asset-comments" className={modalLabelClass}>Comments</Label>
              <Textarea
                id="asset-comments"
                name="comments"
                value={assetStatusFormData.comments}
                onChange={handleAssetStatusInputChange}
                placeholder="Enter reason"
                rows={4}
                className={modalTextareaClass}
              />
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button type="button" onClick={() => setShowAssetStatusModal(false)} className={modalCancelClass}>
                Cancel
              </button>
              <button type="button" onClick={handleAssetStatusSubmit} className={modalSubmitClass}>
                Submit
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
