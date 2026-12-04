import React, { useMemo } from 'react';
import { Package, TrendingDown, IndianRupee, Lock, Wrench, ShoppingBasket } from 'lucide-react';
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from '@/components/analytics-ui';

type Props = {
  data: any;
};

const InventoryOverviewSummaryCard: React.FC<Props> = ({ data }) => {
  const summary = useMemo(() => {
    const src = data?.data?.overview_summary ?? data?.overview_summary ?? data?.summary ?? null;
    return src && typeof src === 'object' ? src : null;
  }, [data]);

  const formatINR = (n: any) => {
    if (n === null || n === undefined) return '₹ 0';
    if (typeof n === 'string') {
      const s = n.trim();
      if (s.startsWith('₹')) return `₹ ${s.replace(/^₹\s*/, '').trim()}`;
      const parsed = parseFloat(s.replace(/[^0-9.\-]/g, ''));
      if (Number.isFinite(parsed)) return `₹ ${parsed.toLocaleString('en-IN')}`;
      return '₹ 0';
    }
    const num = Number(n);
    return Number.isNaN(num) ? '₹ 0' : `₹ ${num.toLocaleString('en-IN')}`;
  };

  const cards = useMemo(() => {
    const s: any = summary ?? {};
    return [
      { label: 'Over Stock Items', value: String(s.over_stock_items ?? 0), icon: <Package size={18} />, detail: 'Items above max level' },
      { label: 'Under Stock Items', value: String(s.under_stock_items ?? 0), icon: <TrendingDown size={18} />, detail: 'Items below min level' },
      { label: 'Total Value Of Inventory', value: formatINR(s.total_value_of_inventory), icon: <IndianRupee size={18} />, detail: 'All stocked items' },
      { label: 'Capital Blocked In Overstocking', value: formatINR(s.capital_blocked_in_overstock), icon: <Lock size={18} />, detail: 'Tied up in excess stock' },
      { label: 'Total Value Of Spares', value: formatINR(s.total_value_of_spares), icon: <Wrench size={18} />, detail: 'Spare parts' },
      { label: 'Total Value Of Consumables', value: formatINR(s.total_value_of_consumables), icon: <ShoppingBasket size={18} />, detail: 'Consumable items' },
    ];
  }, [summary]);

  return (
    <AnalyticsCard title="Inventory Management – Overview Summary" subtitle="Stock levels and inventory value">
      <AnalyticsKpiGrid columns={3} flush>
        {cards.map((card, index) => (
          <AnalyticsKpiCard key={card.label} label={card.label} value={card.value} detail={card.detail} icon={card.icon} delay={index} />
        ))}
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default InventoryOverviewSummaryCard;
