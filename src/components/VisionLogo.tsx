import React from 'react';

interface VisionLogoProps {
  className?: string;
  showIcon?: boolean;
  onClick?: () => void;
}

/**
 * Vision Labs Brand Logo
 * ----------------------
 * Original geometric optical-frame SVG mark designed for Light and Dark themes.
 * Represents two open smart lenses bridged over a clean horizon line.
 */
export const VisionLogo: React.FC<VisionLogoProps> = ({
  className = '',
  showIcon = true,
  onClick,
}) => {
  return (
    <a
      href="#top"
      onClick={(e) => {
        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`inline-flex items-center gap-2.5 font-display font-semibold tracking-tight text-primary transition-opacity hover:opacity-85 select-none whitespace-nowrap shrink-0 group ${className}`}
      aria-label="Vision Labs Home"
    >
      {showIcon && (
        <span
          className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 transition-transform duration-200 group-hover:-translate-y-0.5"
          aria-hidden="true"
        >
          <svg
            className="w-5 h-5"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Left and right clean geometric optical frames */}
            <rect
              x="2.5"
              y="8.5"
              width="9.5"
              height="10"
              rx="2.8"
              stroke="currentColor"
              strokeWidth="2"
            />
            <rect
              x="16"
              y="8.5"
              width="9.5"
              height="10"
              rx="2.8"
              stroke="currentColor"
              strokeWidth="2"
            />
            {/* Optical nose bridge */}
            <path
              d="M12 12.2C13.2 11.4 14.8 11.4 16 12.2"
              stroke="#3B82F6"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            {/* Horizon accent beam */}
            <path
              d="M5.5 13.5H9M19 13.5H22.5"
              stroke="#3B82F6"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </span>
      )}
      <span className="text-lg font-bold text-primary whitespace-nowrap shrink-0">
        Vision Labs
      </span>
    </a>
  );
};

export default VisionLogo;
