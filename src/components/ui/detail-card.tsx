import React from "react";

// Shared shell for read-only detail cards (Business Genie design-system pass):
// white card, 16px radius, heading directly on the surface, neutral icon tile -
// replaces the legacy beige header/body + orange icon treatment used across
// asset/AMC detail pages.
export const DetailCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
  /** Optional right-aligned header content, e.g. a status badge or close button */
  headerActions?: React.ReactNode;
}> = ({ icon, title, children, className, titleClassName, headerActions }) => (
  <div className={`w-full bg-white rounded-2xl shadow-sm border border-gray-200 p-6 ${className || ""}`}>
    <div className="flex items-center justify-between gap-3 mb-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="detail-card-icon w-9 h-9 rounded-full flex items-center justify-center bg-[#F6F4EE] shrink-0">
          {icon}
        </div>
        <h3 className={`font-semibold uppercase text-[#1A1A1A] ${titleClassName || "text-sm"}`}>{title}</h3>
      </div>
      {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}
    </div>
    <div className="detail-card-content text-sm text-gray-800">{children}</div>
  </div>
);
