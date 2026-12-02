import React from "react";
import { ArrowRight, Layers } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

interface MatrixNoticeBannerProps {
  /** Which level of the hierarchy this list shows. */
  level: "Package" | "Sub-package" | "Action";
}

/**
 * Points from a single-level list to the screen that shows all three levels
 * together. The three lock lists are one hierarchy split across three flat
 * tables, with nothing on any of them showing the other two.
 */
export const MatrixNoticeBanner = ({ level }: MatrixNoticeBannerProps) => {
  const { pathname } = useLocation();
  // The access-control screens are mounted both under /ops-console and at the
  // root, so the link has to stay inside whichever shell is active.
  const prefix = pathname.startsWith("/ops-console") ? "/ops-console" : "";

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#e4e0d6] bg-[#faf8f2] px-3 py-2">
      <Layers className="h-3.5 w-3.5 shrink-0 text-[#6b6b62]" />
      <p className="text-[12px] text-[#55554e]">
        This list is the <strong className="font-semibold">{level}</strong>{" "}
        level on its own.
      </p>
      <Link
        to={`${prefix}/settings/account/permission-matrix`}
        className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-[#1a1a18] underline-offset-2 hover:underline"
      >
        Open the full Package &rarr; Sub-package &rarr; Action matrix
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
};

export default MatrixNoticeBanner;
