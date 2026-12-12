import React from 'react';
import { Laptop, X } from 'lucide-react';
import { VISION_LABS_BRAND } from '../data/visionLabs';

interface PhoneNoticeBannerProps {
  onDismiss: () => void;
  onOpenPlainView: () => void;
  isPlainView: boolean;
}

/**
 * Shown on phone / narrow screens (< 900px) so visitors immediately know
 * the interactive WASD + mouse-look 3D glasses room is built for laptops.
 */
export const PhoneNoticeBanner: React.FC<PhoneNoticeBannerProps> = ({
  onDismiss,
  onOpenPlainView,
  isPlainView,
}) => {
  return (
    <div
      role="note"
      className="w-full bg-surface border-b border-border-subtle px-4 py-3 text-sm"
    >
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-secondary">
          <Laptop className="w-4 h-4 text-accent mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold text-primary">
              {VISION_LABS_BRAND.mobileNoticeTitle}:{' '}
            </span>
            <span>{VISION_LABS_BRAND.mobileNoticeBody}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {!isPlainView && (
            <button
              type="button"
              onClick={onOpenPlainView}
              className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Plain View
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss laptop recommendation"
            className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PhoneNoticeBanner;
