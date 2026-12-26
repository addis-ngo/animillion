import React from 'react';

interface PixelIconProps {
  size?: number;
  className?: string;
}

export function PixelPlayIcon({ size = 12, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="1" y="0" width="2" height="9" fill="currentColor" />
      <rect x="3" y="1" width="1" height="7" fill="currentColor" />
      <rect x="4" y="2" width="1" height="5" fill="currentColor" />
      <rect x="5" y="2" width="1" height="5" fill="currentColor" />
      <rect x="6" y="3" width="1" height="3" fill="currentColor" />
      <rect x="7" y="4" width="1" height="1" fill="currentColor" />
    </svg>
  );
}

export function PixelArrowRightIcon({ size = 14, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 11 9"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="0" y="3" width="8" height="3" fill="currentColor" />
      <rect x="5" y="0" width="2" height="2" fill="currentColor" />
      <rect x="6" y="1" width="2" height="2" fill="currentColor" />
      <rect x="7" y="2" width="2" height="2" fill="currentColor" />
      <rect x="8" y="3" width="2" height="3" fill="currentColor" />
      <rect x="9" y="4" width="1" height="1" fill="currentColor" />
      <rect x="7" y="5" width="2" height="2" fill="currentColor" />
      <rect x="6" y="6" width="2" height="2" fill="currentColor" />
      <rect x="5" y="7" width="2" height="2" fill="currentColor" />
    </svg>
  );
}

export function PixelShareIcon({ size = 20, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      {/* Up arrow shaft */}
      <rect x="9" y="2" width="2" height="11" fill="currentColor" />
      {/* Up arrow head */}
      <rect x="9" y="1" width="2" height="2" fill="currentColor" />
      <rect x="7" y="3" width="2" height="2" fill="currentColor" />
      <rect x="11" y="3" width="2" height="2" fill="currentColor" />
      <rect x="5" y="5" width="2" height="2" fill="currentColor" />
      <rect x="13" y="5" width="2" height="2" fill="currentColor" />
      {/* Open tray box */}
      <rect x="3" y="8" width="4" height="2" fill="currentColor" />
      <rect x="13" y="8" width="4" height="2" fill="currentColor" />
      <rect x="3" y="8" width="2" height="10" fill="currentColor" />
      <rect x="15" y="8" width="2" height="10" fill="currentColor" />
      <rect x="3" y="16" width="14" height="2" fill="currentColor" />
    </svg>
  );
}

export function PixelArrowLeftIcon({ size = 14, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 11 9"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="8" height="3" fill="currentColor" />
      <rect x="4" y="0" width="2" height="2" fill="currentColor" />
      <rect x="3" y="1" width="2" height="2" fill="currentColor" />
      <rect x="2" y="2" width="2" height="2" fill="currentColor" />
      <rect x="1" y="3" width="2" height="3" fill="currentColor" />
      <rect x="1" y="4" width="1" height="1" fill="currentColor" />
      <rect x="2" y="5" width="2" height="2" fill="currentColor" />
      <rect x="3" y="6" width="2" height="2" fill="currentColor" />
      <rect x="4" y="7" width="2" height="2" fill="currentColor" />
    </svg>
  );
}

export function PixelCalendarIcon({ size = 18, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="3" y="1" width="2" height="3" fill="currentColor" />
      <rect x="11" y="1" width="2" height="3" fill="currentColor" />
      <rect x="1" y="3" width="14" height="3" fill="currentColor" />
      <rect x="1" y="6" width="2" height="8" fill="currentColor" />
      <rect x="13" y="6" width="2" height="8" fill="currentColor" />
      <rect x="1" y="13" width="14" height="2" fill="currentColor" />
      <rect x="4" y="8" width="2" height="2" fill="currentColor" />
      <rect x="7" y="8" width="2" height="2" fill="currentColor" />
      <rect x="10" y="8" width="2" height="2" fill="currentColor" />
      <rect x="4" y="11" width="2" height="1" fill="currentColor" />
      <rect x="7" y="11" width="2" height="1" fill="currentColor" />
    </svg>
  );
}

export function PixelInfinityIcon({ size = 18, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 12"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="4" height="2" fill="currentColor" />
      <rect x="1" y="3" width="2" height="6" fill="currentColor" />
      <rect x="2" y="8" width="4" height="2" fill="currentColor" />
      <rect x="6" y="3" width="2" height="2" fill="currentColor" />
      <rect x="6" y="7" width="2" height="2" fill="currentColor" />
      <rect x="8" y="5" width="2" height="2" fill="currentColor" />
      <rect x="10" y="3" width="2" height="2" fill="currentColor" />
      <rect x="10" y="7" width="2" height="2" fill="currentColor" />
      <rect x="12" y="2" width="4" height="2" fill="currentColor" />
      <rect x="15" y="3" width="2" height="6" fill="currentColor" />
      <rect x="12" y="8" width="4" height="2" fill="currentColor" />
    </svg>
  );
}

export function PixelRunnerIcon({ size = 18, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="6" y="1" width="4" height="4" fill="currentColor" />
      <rect x="4" y="6" width="8" height="2" fill="currentColor" />
      <rect x="2" y="7" width="2" height="2" fill="currentColor" />
      <rect x="12" y="5" width="2" height="2" fill="currentColor" />
      <rect x="6" y="8" width="4" height="3" fill="currentColor" />
      <rect x="4" y="11" width="3" height="2" fill="currentColor" />
      <rect x="2" y="13" width="3" height="2" fill="currentColor" />
      <rect x="9" y="11" width="3" height="2" fill="currentColor" />
      <rect x="11" y="13" width="3" height="2" fill="currentColor" />
    </svg>
  );
}

export function PixelAccountIcon({ size = 18, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="6" y="1" width="4" height="2" fill="currentColor" />
      <rect x="5" y="3" width="6" height="4" fill="currentColor" />
      <rect x="6" y="7" width="4" height="1" fill="currentColor" />
      <rect x="4" y="9" width="8" height="2" fill="currentColor" />
      <rect x="2" y="11" width="12" height="4" fill="currentColor" />
    </svg>
  );
}

export function PixelSpeakerIcon({
  size = 18,
  muted = false,
  className,
}: PixelIconProps & { muted?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="1" y="5" width="3" height="6" fill="currentColor" />
      <rect x="4" y="4" width="2" height="8" fill="currentColor" />
      <rect x="6" y="2" width="2" height="12" fill="currentColor" />
      {muted ? (
        <>
          <rect x="10" y="5" width="2" height="2" fill="currentColor" />
          <rect x="14" y="5" width="2" height="2" fill="currentColor" />
          <rect x="12" y="7" width="2" height="2" fill="currentColor" />
          <rect x="10" y="9" width="2" height="2" fill="currentColor" />
          <rect x="14" y="9" width="2" height="2" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="10" y="5" width="2" height="6" fill="currentColor" />
          <rect x="13" y="3" width="2" height="10" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function PixelStarIcon({ size = 18, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="4" fill="currentColor" />
      <rect x="6" y="4" width="4" height="2" fill="currentColor" />
      <rect x="1" y="6" width="14" height="2" fill="currentColor" />
      <rect x="3" y="8" width="10" height="2" fill="currentColor" />
      <rect x="4" y="10" width="8" height="2" fill="currentColor" />
      <rect x="3" y="12" width="3" height="2" fill="currentColor" />
      <rect x="10" y="12" width="3" height="2" fill="currentColor" />
      <rect x="2" y="14" width="2" height="1" fill="currentColor" />
      <rect x="12" y="14" width="2" height="1" fill="currentColor" />
    </svg>
  );
}

export function PixelShieldIcon({ size = 18, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className ? `px-icon ${className}` : 'px-icon'}
      aria-hidden="true"
    >
      <rect x="3" y="1" width="10" height="2" fill="currentColor" />
      <rect x="2" y="3" width="12" height="6" fill="currentColor" />
      <rect x="3" y="9" width="10" height="2" fill="currentColor" />
      <rect x="5" y="11" width="6" height="2" fill="currentColor" />
      <rect x="7" y="13" width="2" height="2" fill="currentColor" />
      <rect x="7" y="4" width="2" height="6" fill="#0c172c" />
      <rect x="5" y="6" width="6" height="2" fill="#0c172c" />
    </svg>
  );
}

