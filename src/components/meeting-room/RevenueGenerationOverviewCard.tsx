import React from "react";
import { IndianRupee } from "lucide-react";
import { AnalyticsCard, AnalyticsKpiCard, AnalyticsKpiGrid } from "@/components/analytics-ui";

export interface RevenueGenerationOverviewCardProps {
  title?: string;
  totalRevenue?: number | string | null;
}

export const RevenueGenerationOverviewCard: React.FC<
  RevenueGenerationOverviewCardProps
> = ({ title = "Revenue Generation Overview", totalRevenue }) => {
  const [companyName, setCompanyName] = React.useState<string>("");

  React.useEffect(() => {
    try {
      const name =
        typeof window !== "undefined"
          ? localStorage.getItem("selectedCompany")
          : null;
      if (name) setCompanyName(name);
    } catch {
      // ignore read errors
    }
  }, []);

  return (
    <AnalyticsCard title={title} subtitle={companyName ? `Meeting room revenue for ${companyName}` : "Meeting room revenue"}>
      <AnalyticsKpiGrid columns={1} flush>
        <AnalyticsKpiCard
          label="Total Revenue"
          value={totalRevenue ?? "-"}
          detail={companyName ? `From ${companyName}` : undefined}
          icon={<IndianRupee size={18} />}
        />
      </AnalyticsKpiGrid>
    </AnalyticsCard>
  );
};

export default RevenueGenerationOverviewCard;
