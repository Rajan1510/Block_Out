import React from 'react';

interface AppLogoProps {
  size?: number;
  className?: string;
}

export const AppLogo: React.FC<AppLogoProps> = ({ size = 88, className = '' }) => {
  return (
    <img
      src="/icon.svg"
      alt="BLOCK OUT! Orange Logo"
      width={size}
      height={size}
      className={`select-none drop-shadow-[0_10px_18px_rgba(154,52,18,0.45)] ${className}`}
    />
  );
};
