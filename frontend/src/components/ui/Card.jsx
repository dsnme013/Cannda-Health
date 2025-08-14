'use client';

import { twMerge } from 'tailwind-merge';

export default function Card({ 
  className, 
  children, 
  hover = false,
  padding = true,
  ...props 
}) {
  return (
    <div
      className={twMerge(
        'bg-white rounded-lg shadow',
        hover && 'transition-shadow hover:shadow-lg',
        padding && 'p-6',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }) {
  return (
    <div
      className={twMerge('pb-4 border-b', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }) {
  return (
    <h3
      className={twMerge('text-lg font-semibold text-gray-900', className)}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardContent({ className, children, ...props }) {
  return (
    <div
      className={twMerge('pt-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }) {
  return (
    <div
      className={twMerge('pt-4 border-t mt-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}