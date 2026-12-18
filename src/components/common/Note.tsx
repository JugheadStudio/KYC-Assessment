import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Icon, Surface, Text } from '../ui';

/** A short hint with an icon, used for tips and "what happens next". */
export function Note({ icon, children, role }: { icon: LucideIcon; children: ReactNode; role?: 'status' | 'alert' }) {
  return (
    <Surface variant="info" padding="sm" role={role} className="flex items-start gap-3 rounded-2xl">
      <Icon icon={icon} size={20} className="mt-0.5 text-accent" />
      <Text size="md" tone="default" className="text-[#cde9fb]">
        {children}
      </Text>
    </Surface>
  );
}
