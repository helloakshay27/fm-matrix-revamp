import React from 'react';
import { AnalyticsCard, AnalyticsBarList, AnalyticsKpiCard, AnalyticsKpiGrid, AnalyticsTable } from '@/components/analytics-ui';
import {
  ItemsStatusData,
  CategoryWiseData,
  GreenConsumptionData,
  ConsumptionReportGreenData,
  ConsumptionReportNonGreenData,
  MinimumStockData
} from '@/store/slices/inventoryAnalyticsSlice';
import { Activity, Package, AlertTriangle, CheckCircle } from 'lucide-react';

interface InventoryAnalyticsCardsProps {
  itemsStatus?: ItemsStatusData | null;
  categoryWise?: CategoryWiseData | null;
  greenConsumption?: GreenConsumptionData | null;
  consumptionReportGreen?: ConsumptionReportGreenData | null;
  consumptionReportNonGreen?: ConsumptionReportNonGreenData | null;
  minimumStockNonGreen?: MinimumStockData | null;
  minimumStockGreen?: MinimumStockData | null;
}

export function InventoryAnalyticsCards({
  itemsStatus,
  categoryWise,
  greenConsumption,
  consumptionReportGreen,
  consumptionReportNonGreen,
  minimumStockNonGreen,
  minimumStockGreen
}: InventoryAnalyticsCardsProps) {

  const note = (t: string) => <div className="text-xs mb-3" style={{ color: 'rgba(26,26,24,.48)' }}>{t}</div>;

  const stockList = (items: MinimumStockData['response']) => (
    <div>
      {items.map((item, index) => {
        const [productName, stockData] = Object.entries(item)[0];
        const isLowStock = stockData.Current_Stock < parseFloat(stockData.Minimum_Stock);
        return (
          <div key={index} className="flex items-center justify-between py-2.5" style={{ borderBottom: '1px solid rgba(26,26,24,.08)' }}>
            <span className="flex items-center gap-2 text-[12.5px] font-medium" style={{ color: '#1A1A18' }}>
              {productName}
              {isLowStock && <AlertTriangle className="h-4 w-4" style={{ color: '#E5484D' }} />}
            </span>
            <span className="text-[12.5px] tabular-nums">
              <span className="font-semibold" style={{ color: isLowStock ? '#E5484D' : '#1A1A18' }}>{stockData.Current_Stock}</span>
              <span style={{ color: 'rgba(26,26,24,.48)' }}> / min {stockData.Minimum_Stock}</span>
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      {itemsStatus && (
        <AnalyticsCard title="Items Status Overview" subtitle={`${itemsStatus.count_of_critical_items} critical of ${itemsStatus.count_of_active_items + itemsStatus.count_of_inactive_items} items`}>
          <AnalyticsKpiGrid>
            <AnalyticsKpiCard label="Active Items" value={itemsStatus.count_of_active_items} detail={itemsStatus.info_active_items} icon={<Activity className="w-[18px] h-[18px]" style={{ color: '#12A150' }} />} delay={0} />
            <AnalyticsKpiCard label="Inactive Items" value={itemsStatus.count_of_inactive_items} detail={itemsStatus.info_inactive_items} icon={<Package className="w-[18px] h-[18px]" />} delay={1} />
            <AnalyticsKpiCard label="Critical Items" value={itemsStatus.count_of_critical_items} detail={itemsStatus.info_critical_items} icon={<AlertTriangle className="w-[18px] h-[18px]" style={{ color: '#E5484D' }} />} delay={2} />
            <AnalyticsKpiCard label="Non-Critical Items" value={itemsStatus.count_of_non_critical_items} detail={itemsStatus.info_non_critical_items} icon={<CheckCircle className="w-[18px] h-[18px]" style={{ color: '#2F6FE0' }} />} delay={3} />
          </AnalyticsKpiGrid>
        </AnalyticsCard>
      )}

      {greenConsumption && (
        <AnalyticsCard title="Green Product Consumption" subtitle={greenConsumption.info.info}>
          <div className="overflow-x-auto">
            <AnalyticsTable
              storageKey="inventory-green-consumption"
              data={greenConsumption.response.slice(0, 5).map((item, index) => ({ ...item, id: String(index) }))}
              columns={[
                { key: 'date', label: 'Date' },
                { key: 'product', label: 'Product' },
                { key: 'opening', label: 'Opening' },
                { key: 'addition', label: 'Addition' },
                { key: 'consumption', label: 'Consumption' },
                { key: 'current_stock', label: 'Current Stock' },
                { key: 'cost', label: 'Cost' },
              ]}
              renderCell={(item, key) => {
                switch (key) {
                  case 'date': return item.date;
                  case 'product': return <span className="font-medium">{item.product}</span>;
                  case 'opening': return `${item.opening} ${item.unit}`;
                  case 'addition': return <span style={{ color: '#12A150' }}>+{item.addition} {item.unit}</span>;
                  case 'consumption': return <span style={{ color: '#E5484D' }}>-{item.consumption} {item.unit}</span>;
                  case 'current_stock': return <span className="font-medium">{item.current_stock} {item.unit}</span>;
                  default: return `${localStorage.getItem('currency')}${item.cost.toLocaleString()}`;
                }
              }}
            />
            {greenConsumption.response.length > 5 && (
              <div className="text-center p-3 text-xs" style={{ color: 'rgba(26,26,24,.48)' }}>
                Showing 5 of {greenConsumption.response.length} entries
              </div>
            )}
          </div>
        </AnalyticsCard>
      )}

      {consumptionReportGreen && (
        <AnalyticsCard title="Green Products Consumption Summary" subtitle={consumptionReportGreen.info.info}>
          <AnalyticsBarList
            data={Object.entries(consumptionReportGreen.response)
              .map(([name, v]) => ({ name, value: Number(v) || 0 }))
              .sort((a, b) => b.value - a.value)}
            color="#5A4BE0"
            unit="units"
          />
        </AnalyticsCard>
      )}

      {(minimumStockGreen || minimumStockNonGreen) && (
        <div className="grid lg:grid-cols-2 gap-6">
          {minimumStockGreen && (
            <AnalyticsCard title="Green Products Stock Levels">
              {stockList(minimumStockGreen.response)}
            </AnalyticsCard>
          )}
          {minimumStockNonGreen && (
            <AnalyticsCard title="Non-Green Products Stock Levels">
              {stockList(minimumStockNonGreen.response)}
            </AnalyticsCard>
          )}
        </div>
      )}
    </div>
  );
}
