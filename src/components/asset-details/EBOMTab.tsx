import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { EnhancedTable } from '@/components/enhanced-table/EnhancedTable';
import type { ColumnConfig } from '@/hooks/useEnhancedTable';

// Interface for each EBOM item
interface EBOMItem {
  id: number;
  name: string;
  inventory_type: string;
  asset_group: string;
  asset_sub_group: string;
  category: string;
  criticality: string;
  quantity: number;
  unit: string;
  cost: number | string | null;
  hsn: string;
  min_stock_level: string;
  min_order_level: string;
  asset_name: string;
  asset_id: number;
  active: boolean;
  expiry_date: string | null;
}

// Interface for the Asset
interface Asset {
  id: number;
  name: string;
  ebom_details?: EBOMItem[];
}

// Props for EBOMTab
interface EBOMTabProps {
  asset: Asset;
  assetId?: string | number;
  isMobile?: boolean;
}

const tableColumns: ColumnConfig[] = [
  { key: 'name', label: 'Name', sortable: false, draggable: false, hideable: false },
  { key: 'id', label: 'ID', sortable: false, draggable: false, hideable: false },
  { key: 'inventory_type', label: 'Type', sortable: false, draggable: false, hideable: false },
  { key: 'asset_group', label: 'Group', sortable: false, draggable: false, hideable: false },
  { key: 'asset_sub_group', label: 'Sub Group', sortable: false, draggable: false, hideable: false },
  { key: 'category', label: 'Category', sortable: false, draggable: false, hideable: false },
  { key: 'criticality', label: 'Criticality', sortable: false, draggable: false, hideable: false },
  { key: 'quantity', label: 'Quantity', sortable: false, draggable: false, hideable: false },
  { key: 'unit', label: 'Unit', sortable: false, draggable: false, hideable: false },
  { key: 'cost', label: 'Cost', sortable: false, draggable: false, hideable: false },
  { key: 'hsn', label: 'SAC/HSN Code', sortable: false, draggable: false, hideable: false },
  { key: 'min_stock_level', label: 'Min. Stock Level', sortable: false, draggable: false, hideable: false },
  { key: 'min_order_level', label: 'Min.Order Level', sortable: false, draggable: false, hideable: false },
  { key: 'asset_name', label: 'Asset', sortable: false, draggable: false, hideable: false },
  { key: 'active', label: 'Status', sortable: false, draggable: false, hideable: false },
  { key: 'expiry_date', label: 'Expiry Date', sortable: false, draggable: false, hideable: false },
];

// EBOMTab Component
export const EBOMTab: React.FC<EBOMTabProps> = ({ asset, isMobile = false }) => {
  const navigate = useNavigate();

  // Add button click handler
  const handleAddClick = () => {
    // navigate('/maintenance/inventory/add');
    navigate('/maintenance/inventory/add?asset_id=' + asset.id);
  };

  return (
    <div className="space-y-6">
      {/* Add Button - Hide in mobile view */}
      {!isMobile && (
        <div>
          <Button
            onClick={handleAddClick}
            className="bg-[#C72030] hover:bg-[#C72030]/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add
          </Button>
        </div>
      )}

      <EnhancedTable
        data={asset.ebom_details ?? []}
        columns={tableColumns}
        renderCell={(item, columnKey) => {
          switch (columnKey) {
            case 'name':
              return item.name?.trim() || '-';
            case 'id':
              return item.id;
            case 'inventory_type':
              return item.inventory_type ?? '-';
            case 'asset_group':
              return item.asset_group ?? '-';
            case 'asset_sub_group':
              return item.asset_sub_group ?? '-';
            case 'category':
              return item.category ?? '-';
            case 'criticality':
              return item.criticality ?? '-';
            case 'quantity':
              return item.quantity;
            case 'unit':
              return item.unit ?? '-';
            case 'cost':
              return item.cost != null && item.cost !== '' && !Number.isNaN(Number(item.cost))
                ? `${localStorage.getItem('currency') ?? ''}${Number(item.cost).toFixed(2)}`
                : '-';
            case 'hsn':
              return item.hsn || '-';
            case 'min_stock_level':
              return item.min_stock_level ?? '-';
            case 'min_order_level':
              return item.min_order_level || '-';
            case 'asset_name':
              return item.asset_name ?? '-';
            case 'active':
              return item.active ? 'Active' : 'Inactive';
            case 'expiry_date':
              return item.expiry_date || '-';
            default:
              return '-';
          }
        }}
        storageKey="asset-ebom-table"
        emptyMessage="No EBOM data available."
        enableSearch={false}
        enableExport={false}
        pagination={false}
        hideTableSearch
        hideTableExport
        hideColumnsButton
      />
    </div>
  );
};
