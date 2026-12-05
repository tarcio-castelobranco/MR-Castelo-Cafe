import React, { useState } from 'react';
import { Coffee } from 'lucide-react';

interface CoffeeImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export const CoffeeImage: React.FC<CoffeeImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E9DCC8] via-[#F8F4EC] to-[#E9DCC8] text-[#493326] p-6 text-center ${className}`}
      >
        <Coffee className="h-8 w-8 text-[#C49A54] mb-2" />
        <span className="font-display text-base font-semibold line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
