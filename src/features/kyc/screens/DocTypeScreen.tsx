'use client';
import { BookOpen, CreditCard, IdCard } from 'lucide-react';
import { Button } from '@/components/ui';
import { RadioGroup, SelectableCard, TitleBlock } from '@/components/common';
import { StepScreen } from '@/components/layout';
import { DOC_LABEL, DOC_TYPES, type DocType } from '@/lib/types';
import type { ScreenProps } from './types';

const ICON: Record<DocType, typeof IdCard> = { passport: BookOpen, national_id: IdCard, drivers_licence: CreditCard };
const HINT: Record<DocType, string> = {
  passport: 'Photo page only',
  national_id: 'Front and back',
  drivers_licence: 'Front and back',
};

export function DocTypeScreen({ context, send, chrome }: ScreenProps) {
  return (
    <StepScreen
      step={0}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title="Choose your ID" subtitle="Pick the document you’ll use today" desktopAlign="center" />}
      actions={
        <Button disabled={!context.docType} onClick={() => send({ type: 'CONTINUE' })}>
          Continue
        </Button>
      }
    >
      <RadioGroup label="Document type" className="flex w-full flex-col gap-3">
        {DOC_TYPES.map((type) => (
          <SelectableCard
            key={type}
            icon={ICON[type]}
            title={DOC_LABEL[type]}
            description={HINT[type]}
            selected={context.docType === type}
            onSelect={() => send({ type: 'SELECT_DOC_TYPE', docType: type })}
            layout="row"
          />
        ))}
      </RadioGroup>
    </StepScreen>
  );
}
