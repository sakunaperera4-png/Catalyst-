import React, { useRef, useState } from 'react';

interface ElasticScrubberProps {
  currentTime: number;
  duration: number;
  onSeek: (timeSec: number) => void;
  leftLabel: string;
  rightLabel: string;
  compact?: boolean;
  accentColor?: string;
}

export const ElasticScrubber: React.FC<ElasticScrubberProps> = ({
  currentTime,
  duration,
  onSeek,
  leftLabel,
  rightLabel,
  compact = false,
  accentColor = '#ffffff',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const [bendPull, setBendPull] = useState(0); // upward elastic deflection in px

  const ratio =
    dragRatio !== null
      ? dragRatio
      : duration > 0
      ? Math.max(0, Math.min(1, currentTime / duration))
      : 0;

  const computeRatioFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setBendPull(12);
    const nextRatio = computeRatioFromClientX(e.clientX);
    setDragRatio(nextRatio);
    onSeek(Math.round(nextRatio * duration));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.stopPropagation();
    const rect = trackRef.current?.getBoundingClientRect();
    if (rect) {
      const verticalDelta = rect.top + rect.height / 2 - e.clientY;
      const clampedLift = Math.max(8, Math.min(17, 11 + verticalDelta * 0.16));
      setBendPull(clampedLift);
    }
    const nextRatio = computeRatioFromClientX(e.clientX);
    setDragRatio(nextRatio);
    onSeek(Math.round(nextRatio * duration));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    setIsDragging(false);
    setDragRatio(null);
    setBendPull(0);
  };

  // SVG coordinate space: width 400, height 34, baseline y = 20
  const width = 400;
  const baseY = 20;
  const padX = 6;
  const usableW = width - padX * 2;
  const thumbX = padX + ratio * usableW;
  const activeBend = isDragging ? bendPull : isHovering ? 4.5 : 0;
  const thumbY = baseY - activeBend * 0.52;

  const waveSpread = isDragging ? 46 : 32;
  const cLeft = Math.max(padX, thumbX - waveSpread);
  const cRight = Math.min(width - padX, thumbX + waveSpread);
  const ctrlY = baseY - activeBend * 1.12;

  const fullPath =
    activeBend > 0.2
      ? `M ${padX} ${baseY} L ${cLeft} ${baseY} Q ${thumbX} ${ctrlY} ${cRight} ${baseY} L ${
          width - padX
        } ${baseY}`
      : `M ${padX} ${baseY} L ${width - padX} ${baseY}`;

  const progressPath =
    activeBend > 0.2
      ? `M ${padX} ${baseY} L ${cLeft} ${baseY} Q ${(cLeft + thumbX) / 2} ${
          (baseY + ctrlY) / 2
        } ${thumbX} ${thumbY}`
      : `M ${padX} ${baseY} L ${thumbX} ${baseY}`;

  return (
    <div className="w-full select-none">
      {compact ? (
        <>
          <div className="flex items-center justify-between text-[11px] font-medium text-white/85 tabular-nums mb-0.5">
            <span>{leftLabel}</span>
            <span>{rightLabel}</span>
          </div>
          <div
            ref={trackRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            role="slider"
            aria-label="Track progress"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
            className="relative h-8 flex items-center cursor-pointer touch-none"
          >
            <svg viewBox={`0 0 ${width} 34`} preserveAspectRatio="none" className="w-full h-8 overflow-visible">
              <path
                d={fullPath}
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                className="transition-all duration-150 ease-out"
              />
              <path
                d={progressPath}
                stroke={accentColor}
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
              />
              <circle
                cx={thumbX}
                cy={thumbY}
                r={isDragging ? 6.5 : isHovering ? 5.5 : 4.8}
                fill={accentColor}
                style={{
                  filter: isDragging
                    ? 'drop-shadow(0 0 8px rgba(255,255,255,0.9))'
                    : 'drop-shadow(0 1px 3px rgba(0,0,0,0.4))',
                }}
              />
            </svg>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3 w-full">
          <span className="text-[11px] font-medium text-white/75 tabular-nums w-9 text-left shrink-0">
            {leftLabel}
          </span>
          <div
            ref={trackRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            role="slider"
            aria-label="Track progress"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
            className="relative flex-1 h-8 flex items-center cursor-pointer touch-none"
          >
            <svg viewBox={`0 0 ${width} 34`} preserveAspectRatio="none" className="w-full h-8 overflow-visible">
              <path
                d={fullPath}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={progressPath}
                stroke={accentColor}
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              <circle
                cx={thumbX}
                cy={thumbY}
                r={isDragging ? 6.8 : isHovering ? 5.8 : 5}
                fill={accentColor}
                style={{
                  filter: isDragging
                    ? 'drop-shadow(0 0 10px rgba(110, 231, 183, 0.95))'
                    : 'drop-shadow(0 0 5px rgba(255,255,255,0.55))',
                }}
              />
            </svg>
          </div>
          <span className="text-[11px] font-medium text-white/75 tabular-nums w-9 text-right shrink-0">
            {rightLabel}
          </span>
        </div>
      )}
    </div>
  );
};
