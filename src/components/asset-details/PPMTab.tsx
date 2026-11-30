
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import { API_CONFIG, getAuthHeader } from "@/config/apiConfig";
import { EnhancedTable } from "@/components/enhanced-table/EnhancedTable";
import type { ColumnConfig } from "@/hooks/useEnhancedTable";

interface Asset {
  id: number;
  name: string;
}

interface Occurrence {
  id: number;
  checklist_name: string;
  type: string;
  schedule: string;
  assigned_to: string;
  task_status: string;
  grace_time: string;
  per: number;
}

interface PPMTabProps {
  asset: Asset;
  assetId?: string | number;
}

const columns: ColumnConfig[] = [
  { key: "id", label: "ID" },
  { key: "checklist_name", label: "Checklist" },
  { key: "type", label: "Type" },
  { key: "schedule", label: "Schedule" },
  { key: "assigned_to", label: "Assign To" },
  { key: "grace_time", label: "Grace Time" },
  { key: "per", label: "%" },
];

export const PPMTab: React.FC<PPMTabProps> = ({ assetId }) => {
  const [ppmData, setPpmData] = useState<Occurrence[]>([]);
  const [filteredData, setFilteredData] = useState<Occurrence[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Scheduled");
  const [loading, setLoading] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const statusCards = [
    { label: "Scheduled" },
    { label: "Open" },
    { label: "In Progress" },
    { label: "Closed" },
    { label: "Overdue" },
  ];

  const fetchPPMData = async (page = 1) => {
    if (!assetId) return;
    setLoading(true);
    try {
      const res = await axios.get(
        `${API_CONFIG.BASE_URL}/pms/assets/${assetId}/occurrences.json?page=${page}`,
        {
          headers: {
            Authorization: getAuthHeader(),
          },
        }
      );
      const occurrences: Occurrence[] = res.data.occurrences;
      setPpmData(occurrences);
      setCurrentPage(res.data.pagination.current_page);
      setTotalPages(res.data.pagination.total_pages);
      setTotalCount(res.data.pagination.total_count || occurrences.length);
    } catch (error) {
      console.error("Failed to fetch PPM data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPPMData(currentPage);
  }, [assetId, currentPage]);

  useEffect(() => {
    const filtered = ppmData.filter(
      (occ) =>
        occ.task_status === statusFilter &&
        (occ.checklist_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          occ.schedule.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    setFilteredData(filtered);
  }, [ppmData, statusFilter, searchTerm]);

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="space-y-6">
      {/* Status Cards */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statusCards.map((card) => {
          const count = ppmData.filter(
            (item) => item.task_status === card.label
          ).length;
          return (
            <div
              key={card.label}
              className={`p-4 rounded-lg cursor-pointer ${
                statusFilter === card.label ? "ring-2 ring-red-600" : ""
              }`}
              style={{ backgroundColor: "#F6F4EE" }}
              onClick={() => setStatusFilter(card.label)}
            >
              <div className="text-left">
                <div className="mb-[6px] text-[11px] font-medium text-gray-500">
                  {card.label}
                </div>
                <div className="text-[24px] font-semibold leading-none tabular-nums text-black">
                  {count.toString().padStart(2, "0")}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <EnhancedTable
        data={filteredData}
        columns={columns}
        renderCell={(item, columnKey) => {
          switch (columnKey) {
            case "id":
              return (
                <Link
                  to={`/maintenance/task/details/${item.id}`}
                  className="text-brand hover:underline"
                >
                  {item.id}
                </Link>
              );
            case "assigned_to":
              return item.assigned_to || "—";
            case "grace_time":
              return item.grace_time;
            case "checklist_name":
              return item.checklist_name;
            case "type":
              return item.type;
            case "schedule":
              return item.schedule;
            case "per":
              return (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center bg-red-700">
                    <CheckCircle className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-medium">{item.per}%</span>
                </div>
              );
            default:
              return "—";
          }
        }}
        storageKey="asset-ppm-table"
        emptyMessage="No data found."
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search"
        pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        loading={loading}
        loadingMessage="Loading..."
        enableSearch
        enableExport={false}
        disableClientSearch
        hideTableExport
        hideColumnsButton
        className="w-full"
      />

      {/* Pagination Info */}
      {totalPages > 1 && (
        <div className="text-center mt-2 text-sm text-gray-600">
          Showing page {currentPage} of {totalPages} ({totalCount} total items)
        </div>
      )}
    </div>
  );
};
