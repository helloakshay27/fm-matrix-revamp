import React from "react";
import { Download, Info } from "lucide-react";
import "./analytics-ui.css";

export interface AnalyticsCardProps {
  title: string;
  subtitle?: React.ReactNode;
  info?: string;
  /** Extra header buttons (e.g. refresh), rendered before info/download. */
  actions?: React.ReactNode;
  onDownload?: () => void;
  loading?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Chart card shell: title + subtitle on the left, info/download ghost buttons on the right. */
export const AnalyticsCard: React.FC<AnalyticsCardProps> = ({
  title,
  subtitle,
  info,
  actions,
  onDownload,
  loading,
  className,
  children,
}) => (
  <div className={`an-card ${className ?? ""}`}>
    <div className="an-head">
      <div>
        <div className="an-title">{title}</div>
        {subtitle ? <div className="an-sub">{subtitle}</div> : null}
      </div>
      <div className="an-acts" data-no-drag="true">
        {actions}
        {info ? (
          <button type="button" className="an-gbtn" title={info} aria-label="About this chart">
            <Info size={16} />
          </button>
        ) : null}
        {onDownload ? (
          <button
            type="button"
            className="an-gbtn"
            title="Download"
            aria-label="Download"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDownload();
            }}
          >
            <Download size={16} />
          </button>
        ) : null}
      </div>
    </div>
    {children}
    {loading ? (
      <div className="an-loading">
        <div className="h-7 w-7 rounded-full border-2 border-gray-300 border-t-gray-600 animate-spin" />
      </div>
    ) : null}
  </div>
);
