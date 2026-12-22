import type { ReactNode } from 'react';
import { play } from '../audio/audio.ts';
import { updateSave, useSave } from '../save.ts';
import { SoundIcon } from './Icons.tsx';

type RoundButtonProps = {
  readonly testId: string;
  /** Read out by screen readers. It never shows. */
  readonly label: string;
  readonly onPress: () => void;
  readonly children: ReactNode;
  readonly className?: string;
  readonly quiet?: boolean;
};

export function RoundButton({ testId, label, onPress, children, className = '', quiet = false }: RoundButtonProps) {
  return (
    <button
      type="button"
      className={`round ${className}`}
      data-testid={testId}
      aria-label={label}
      onClick={() => {
        if (!quiet) play('pop');
        onPress();
      }}
    >
      {children}
    </button>
  );
}

export function SoundButton() {
  const { muted } = useSave();
  return (
    <RoundButton
      testId="sound"
      label={muted ? 'Turn sound on' : 'Turn sound off'}
      quiet
      onPress={() => {
        updateSave((s) => ({ ...s, muted: !s.muted }));
        play('pop');
      }}
    >
      <SoundIcon muted={muted} />
    </RoundButton>
  );
}
