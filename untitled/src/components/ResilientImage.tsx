import React, { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackIcon?: string;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  style,
  fallbackIcon = 'image',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant text-on-surface-variant p-gutter-md ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-[28px] text-primary mb-1" aria-hidden="true">
          {fallbackIcon}
        </span>
        <span className="font-mono text-mono-sm text-center text-on-surface-variant truncate max-w-full">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      style={style}
      onError={() => setFailed(true)}
      draggable={false}
    />
  );
};
