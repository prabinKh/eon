import React from "react";
import { Link } from "react-router-dom";

export interface ChevronBreadcrumbItem {
  label: string;
  to?: string;
  onClick?: () => void;
}

interface ChevronBreadcrumbProps {
  items: ChevronBreadcrumbItem[];
  className?: string;
  /** Width of the inner row; pass "neo-container-wide" on full-width pages so it lines up with the content */
  containerClassName?: string;
}

const FIRST_CLIP =
  "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)";
const NEXT_CLIP =
  "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)";

export const ChevronBreadcrumb: React.FC<ChevronBreadcrumbProps> = ({
  items,
  className = "",
  containerClassName = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
}) => {
  if (!items || items.length === 0) return null;

  return (
    <div
      className={`w-full bg-white border-b border-gray-200 overflow-x-auto no-scrollbar ${className}`}
    >
      <div className={`${containerClassName} py-2`}>
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center text-xs sm:text-[13px] font-semibold whitespace-nowrap"
        >
          {items.map((item, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === items.length - 1;
            const isInteractive = Boolean(item.to || item.onClick);

            const colorClasses = isFirst
              ? "bg-[#c2511a] hover:bg-[#a84312] text-white pl-4 pr-7"
              : isLast
              ? "-ml-3 bg-gray-200 text-[#c2511a] font-bold pl-7 pr-7"
              : isInteractive
              ? "-ml-3 bg-gray-500 hover:bg-gray-600 text-white pl-7 pr-7"
              : "-ml-3 bg-gray-500 text-white pl-7 pr-7";

            const baseClasses = `relative inline-flex items-center py-2 transition-colors ${colorClasses}`;
            const style: React.CSSProperties = {
              clipPath: isFirst ? FIRST_CLIP : NEXT_CLIP,
              zIndex: Math.max(1, (items.length - idx) * 10),
            };

            const content = (
              <span className={isLast ? "truncate max-w-[220px] sm:max-w-[360px]" : ""}>
                {item.label}
              </span>
            );

            if (item.to && !isLast) {
              return (
                <Link
                  key={`${item.label}-${idx}`}
                  to={item.to}
                  onClick={item.onClick}
                  className={baseClasses}
                  style={style}
                >
                  {content}
                </Link>
              );
            }

            if (item.onClick && !isLast) {
              return (
                <button
                  key={`${item.label}-${idx}`}
                  type="button"
                  onClick={item.onClick}
                  className={baseClasses}
                  style={style}
                >
                  {content}
                </button>
              );
            }

            return (
              <span
                key={`${item.label}-${idx}`}
                className={baseClasses}
                style={style}
                aria-current={isLast ? "page" : undefined}
              >
                {content}
              </span>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
