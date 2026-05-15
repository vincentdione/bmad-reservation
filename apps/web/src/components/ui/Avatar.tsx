import { cn } from '@/lib/utils/cn';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizes = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-14 w-14', xl: 'h-20 w-20' };

export function Avatar({ src, alt = '', size = 'md', className }: AvatarProps) {
  if (!src) {
    return (
      <div
        className={cn(
          'rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-semibold',
          sizes[size],
          className,
        )}
      >
        {alt.charAt(0).toUpperCase() || '?'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn('rounded-full object-cover', sizes[size], className)}
    />
  );
}
