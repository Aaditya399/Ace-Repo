import React from 'react';
import { CheckCircle2, Compass } from 'lucide-react';
import { FeatureStatus } from '../types/vision';

interface StatusLabelProps {
  status: FeatureStatus;
  className?: string;
}

/**
 * Explicit truth label required for every Vision Labs feature:
 * Always pairs text with an unmistakable icon (never color alone).
 */
export const StatusLabel: React.FC<StatusLabelProps> = ({ status, className = '' }) => {
  const isWorking = status === 'Working now';

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium whitespace-nowrap shrink-0 ${
        isWorking
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'text-slate-600 dark:text-slate-400'
      } ${className}`}
    >
      {isWorking ? (
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{status}</span>
    </span>
  );
};

export default StatusLabel;
