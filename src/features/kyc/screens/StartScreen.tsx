'use client';
import { Camera, Clock, ShieldCheck, Sun, IdCard } from 'lucide-react';
import { AppFrame } from '@/components/layout';
import { Button, Heading, Icon, Surface, Text } from '@/components/ui';
import { IdCardArt } from '@/components/ui';
import { DemoScenarios } from '@/features/kyc/components';
import { copy } from '../copy';
import type { ScreenProps } from './types';

const ICONS = [IdCard, Camera, Sun];

export function StartScreen({ send, loading, failed }: Pick<ScreenProps, 'send'> & { loading?: boolean; failed?: boolean }) {
  return (
    <AppFrame>
      <div className="mx-auto flex w-full max-w-115 flex-1 flex-col items-center justify-center gap-7 py-6">
        <div className="w-50 -rotate-3 drop-shadow-[0_16px_30px_rgb(0_0_0/0.4)]">
          <IdCardArt />
        </div>
        <div className="flex flex-col items-center gap-2 text-center">
          <Heading size="display">{copy.start.title}</Heading>
          <Text size="lg" align="center" className="flex items-center justify-center gap-2">
            <Icon icon={Clock} size={18} />
            {copy.start.subtitle}
          </Text>
        </div>
        <Surface className="w-full">
          <Heading as="h2" size="section" align="start" className="mb-3">
            What you’ll need
          </Heading>
          <ul className="flex flex-col gap-3.5">
            {copy.start.requirements.map((requirement, index) => (
              <li key={requirement} className="flex items-center gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#252a2d] text-accent">
                  <Icon icon={ICONS[index] ?? IdCard} size={20} />
                </span>
                <Text tone="default" size="lg">
                  {requirement}
                </Text>
              </li>
            ))}
          </ul>
        </Surface>
        <Text size="sm" className="flex items-start gap-2">
          <Icon icon={ShieldCheck} size={16} className="mt-0.5" />
          {copy.start.privacy}
        </Text>
        {failed && (
          <Text tone="danger" role="alert" align="center">
            We couldn’t start your check. Check your connection and try again.
          </Text>
        )}
        <Button onClick={() => send({ type: failed ? 'RETRY' : 'START' })} loading={loading} loadingLabel="Starting…">
          {failed ? 'Try again' : 'Start verification'}
        </Button>
        <DemoScenarios />
      </div>
    </AppFrame>
  );
}
