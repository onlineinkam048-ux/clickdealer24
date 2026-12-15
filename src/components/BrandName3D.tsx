import React from 'react';

interface BrandName3DProps {
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  className?: string;
  truncate?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<BrandName3DProps['size']>, string> = {
  sm: 'text-sm sm:text-base tracking-wider',
  md: 'text-base sm:text-lg tracking-wider',
  lg: 'text-xl sm:text-2xl tracking-wider',
  hero: 'text-2xl sm:text-4xl md:text-[38px] tracking-wider',
};

export const BrandName3D: React.FC<BrandName3DProps> = ({
  name,
  size = 'md',
  className = '',
  truncate = false,
}) => {
  const displayName = (name || 'CLICK☄DEALER').trim();
  const hasComet = displayName.includes('☄');
  const sizeClass = SIZE_CLASSES[size];

  const renderTextParts = (isDepthLayer: boolean) => {
    if (!hasComet) {
      return (
        <span className={isDepthLayer ? 'brand-3d-depth-text' : 'brand-3d-face-text'}>
          {displayName}
        </span>
      );
    }

    const parts = displayName.split('☄');
    return (
      <>
        {parts.map((part, idx) => (
          <React.Fragment key={idx}>
            {part && (
              <span
                className={
                  isDepthLayer
                    ? idx === 0
                      ? 'brand-3d-depth-text-primary'
                      : 'brand-3d-depth-text-accent'
                    : idx === 0
                    ? 'brand-3d-face-primary'
                    : 'brand-3d-face-accent'
                }
              >
                {part}
              </span>
            )}
            {idx < parts.length - 1 && (
              <span
                className={
                  isDepthLayer
                    ? 'brand-3d-comet-depth'
                    : 'brand-3d-comet-face'
                }
                aria-hidden="true"
              >
                ☄
              </span>
            )}
          </React.Fragment>
        ))}
      </>
    );
  };

  return (
    <span
      className={`brand-3d-wrap font-brand-display font-black uppercase leading-none select-none ${sizeClass} ${
        size === 'hero' ? 'brand-3d-hero' : 'brand-3d-compact'
      } ${truncate ? 'max-w-full overflow-hidden text-ellipsis whitespace-nowrap' : 'whitespace-nowrap'} ${className}`}
    >
      {/* Back 3D Extruded Depth Layer */}
      <span className="brand-3d-layer brand-3d-depth" aria-hidden="true">
        {renderTextParts(true)}
      </span>

      {/* Front Specular Shimmer Face Layer */}
      <span className="brand-3d-layer brand-3d-face">
        {renderTextParts(false)}
      </span>
    </span>
  );
};
