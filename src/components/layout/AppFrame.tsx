import type { ReactNode } from 'react';

/** Page chrome: full-height column, comfortable gutters, and a narrower column on tablets, wider on desktop. */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-160 flex-col lg:max-w-295 gap-4 px-5 pb-6 pt-5 lg:gap-2 lg:px-10 lg:pb-10 lg:pt-0">
      {children}
    </div>
  );
}
