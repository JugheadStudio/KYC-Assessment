import { Check, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Chip, Heading, Icon, Surface } from '@/components/ui';

interface Props {
  title: string;
  chip: string;
  editLabel: string;
  onEdit: () => void;
  layout?: 'stacked' | 'inline';
  children: ReactNode;
}

/** A summary card: what we captured, a green status chip, and an Edit button. */
export function ReviewCard({ title, chip, editLabel, onEdit, layout = 'stacked', children }: Props) {
  return (
    <Surface className={layout === 'inline' ? 'flex items-center gap-4' : 'flex flex-col gap-4'} padding="md">
      {layout === 'inline' && children}
      <div className={layout === 'inline' ? 'flex flex-1 flex-col items-start gap-1.5' : 'flex items-start justify-between gap-3'}>
        <div className="flex flex-col items-start gap-1.5">
          <Heading as="h2" size="section" align="start">
            {title}
          </Heading>
          <Chip tone="success">
            <Icon icon={Check} size={13} strokeWidth={3} />
            {chip}
          </Chip>
        </div>
        {layout === 'stacked' && (
          <Button variant="secondary" size="sm" block={false} onClick={onEdit} aria-label={editLabel} icon={<Icon icon={Pencil} size={16} />}>
            Edit
          </Button>
        )}
      </div>
      {layout === 'inline' && (
        <Button variant="secondary" size="sm" block={false} onClick={onEdit} aria-label={editLabel} icon={<Icon icon={Pencil} size={16} />}>
          Edit
        </Button>
      )}
      {layout === 'stacked' && children}
    </Surface>
  );
}
