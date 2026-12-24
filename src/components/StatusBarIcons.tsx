import React from 'react';
import type { StatusBatteryStyle, StatusSignalStyle } from '../data/osEffects';

/**
 * Crisp One UI 17 Status Bar & Battery Icon Suite
 * Recreated cleanly from the user's status bar & battery glyph references.
 */

export const StatusSignalGlyph: React.FC<{
  style?: StatusSignalStyle;
  strength?: 1 | 2 | 3 | 4 | 5;
  className?: string;
}> = ({ style = 'bars', strength = 4, className = 'w-4 h-3.5' }) => {
  if (style === 'dots') {
    return (
      <svg viewBox="0 0 28 8" className={className} fill="currentColor" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((idx) => {
          const filled = idx <= strength;
          return filled ? (
            <circle key={idx} cx={3 + (idx - 1) * 5.5} cy={4} r={2.1} />
          ) : (
            <circle
              key={idx}
              cx={3 + (idx - 1) * 5.5}
              cy={4}
              r={1.7}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
              opacity={0.75}
            />
          );
        })}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 14" className={className} fill="currentColor" aria-hidden="true">
      {[
        { x: 1, h: 4, idx: 1 },
        { x: 5, h: 6, idx: 2 },
        { x: 9, h: 8.5, idx: 3 },
        { x: 13, h: 11, idx: 4 },
        { x: 17, h: 13, idx: 5 },
      ].map((bar) => (
        <rect
          key={bar.idx}
          x={bar.x}
          y={13.5 - bar.h}
          width={2.5}
          height={bar.h}
          rx={1.1}
          opacity={bar.idx <= strength ? 1 : 0.3}
        />
      ))}
    </svg>
  );
};

export const StatusWifiGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 20 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M10 3.2C6.4 3.2 3.1 4.6 0.6 7L2.4 8.8C4.4 6.9 7.1 5.8 10 5.8C12.9 5.8 15.6 6.9 17.6 8.8L19.4 7C16.9 4.6 13.6 3.2 10 3.2Z" />
    <path d="M10 7.4C7.6 7.4 5.4 8.3 3.7 9.9L5.5 11.7C6.7 10.6 8.3 9.9 10 9.9C11.7 9.9 13.3 10.6 14.5 11.7L16.3 9.9C14.6 8.3 12.4 7.4 10 7.4Z" />
    <circle cx="10" cy="13.8" r="1.7" />
  </svg>
);

export const StatusBatteryGlyph: React.FC<{
  pct: number;
  charging?: boolean;
  style?: StatusBatteryStyle;
  className?: string;
}> = ({ pct, charging = false, style = 'green-solid', className = 'w-6 h-3.5' }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const fillColor =
    clamped <= 15 && !charging
      ? '#ef4444'
      : style === 'segmented-4'
      ? 'currentColor'
      : '#22c55e';

  if (style === 'car-battery') {
    return (
      <svg viewBox="0 0 24 18" className={className} aria-hidden="true">
        <rect x="4" y="2" width="3" height="2" rx="0.6" fill="currentColor" />
        <rect x="17" y="2" width="3" height="2" rx="0.6" fill="currentColor" />
        <rect
          x="2"
          y="4"
          width="20"
          height="12"
          rx="2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M12.8 6.3L9.5 10.7H12.2L11.2 13.9L14.8 9.4H12.1L12.8 6.3Z" fill="#4ade80" />
      </svg>
    );
  }

  if (style === 'segmented-4') {
    const segs = clamped >= 78 ? 4 : clamped >= 52 ? 3 : clamped >= 26 ? 2 : 1;
    return (
      <svg viewBox="0 0 26 14" className={className} aria-hidden="true">
        <rect
          x="1"
          y="1.5"
          width="21"
          height="11"
          rx="2.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <rect x="23" y="4.5" width="2" height="5" rx="0.9" fill="currentColor" />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={3 + i * 4.5}
            y="3.3"
            width="3.4"
            height="7.4"
            rx="1"
            fill={i < segs ? (clamped <= 15 ? '#ef4444' : 'currentColor') : 'transparent'}
          />
        ))}
      </svg>
    );
  }

  const innerW = Math.max(2, (18 * clamped) / 100);
  const showBolt = charging || style === 'green-bolt';
  const showLeaf = style === 'green-leaf';
  const showPlusMinus = style === 'plus-minus';

  return (
    <svg viewBox="0 0 26 14" className={className} aria-hidden="true">
      <rect
        x="1"
        y="1.5"
        width="21"
        height="11"
        rx="2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeOpacity={0.9}
      />
      <rect x="23" y="4.5" width="2" height="5" rx="0.9" fill="currentColor" fillOpacity={0.9} />
      <rect x="2.6" y="3.1" width={innerW} height="7.8" rx="1.6" fill={fillColor} />
      {showBolt && (
        <path
          d="M12.2 3.4L8.8 7.5H11.4L10.7 10.6L14.2 6.4H11.6L12.2 3.4Z"
          fill="#ffffff"
        />
      )}
      {!showBolt && showLeaf && (
        <path
          d="M14.5 4.4C11.5 4.4 9.5 6.4 9.2 9.4C11.9 9.2 14.3 7.6 14.5 4.4ZM9.1 9.6L12.5 6.5"
          fill="#ffffff"
        />
      )}
      {!showBolt && showPlusMinus && (
        <>
          <rect x="5.2" y="5" width="1.2" height="4" rx="0.5" fill="#ffffff" />
          <path d="M14.2 7H17.8M16 5.2V8.8" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const StatusDndMoonGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M10.4 1.8C6.9 2.2 4.3 5.2 4.7 8.8C5.1 12.1 7.9 14.4 11.2 14.2C9.1 13.3 7.8 11.1 7.9 8.7C8 6 9.5 3.6 11.8 2.4C11.3 2 10.9 1.8 10.4 1.8Z" />
  </svg>
);

export const StatusAlarmGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M3.2 2.2L1.5 3.8L2.6 5L4.3 3.4L3.2 2.2ZM12.8 2.2L11.7 3.4L13.4 5L14.5 3.8L12.8 2.2Z" />
    <path
      d="M8 3.2C4.9 3.2 2.4 5.7 2.4 8.8C2.4 11.9 4.9 14.4 8 14.4C11.1 14.4 13.6 11.9 13.6 8.8C13.6 5.7 11.1 3.2 8 3.2ZM8.6 9.2H5.6V7.9H7.4V5.2H8.6V9.2Z"
    />
  </svg>
);

export const StatusHeadphonesGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M8 2.2C4.5 2.2 1.8 4.9 1.8 8.4V12.2C1.8 13 2.4 13.6 3.2 13.6H4.8V8.8H3.1V8.4C3.1 5.7 5.3 3.5 8 3.5C10.7 3.5 12.9 5.7 12.9 8.4V8.8H11.2V13.6H12.8C13.6 13.6 14.2 13 14.2 12.2V8.4C14.2 4.9 11.5 2.2 8 2.2Z" />
  </svg>
);

export const StatusLocationGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M13.8 2.2L2.1 7.3L7.5 8.6L8.9 13.9L13.8 2.2Z" />
  </svg>
);

export const StatusDownloadGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M8.7 2.2H7.3V8.9L4.7 6.3L3.7 7.3L8 11.6L12.3 7.3L11.3 6.3L8.7 8.9V2.2ZM2.8 12.8H13.2V14.2H2.8V12.8Z" />
  </svg>
);

export const StatusMailGlyph: React.FC<{ className?: string }> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.6" />
    <path d="M2.4 4L8 8.6L13.6 4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
