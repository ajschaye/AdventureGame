import type { ReactNode } from 'react';

const Icon = ({ children }: { children: ReactNode }) => <svg className="icon" viewBox="0 0 48 48" aria-hidden>{children}</svg>;

export const HomeIcon = () => (
  <Icon>
    <path d="M24 7q1.500 0 3 1.300l15 13.400q3 3.300 -1.500 3.300H38v12q0 4 -4 4H14q-4 0 -4 -4V25H7.500q-4.500 0 -1.500 -3.300l15 -13.400q1.500 -1.300 3 -1.300z" fill="currentColor" />
    <path d="M19 41V31q0 -5 5 -5t5 5v10z" fill="#fff" />
  </Icon>
);

export const BackIcon = () => (
  <Icon><path d="M28 10L14 24l14 14M15 24h22" stroke="currentColor" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Icon>
);

export const NextIcon = () => (
  <Icon><path d="M20 10l14 14l-14 14M33 24H11" stroke="currentColor" strokeWidth={7.500} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Icon>
);

export const ReplayIcon = () => (
  <Icon>
    <path d="M37 26a13.500 13.500 0 1 1 -4 -11.500" stroke="currentColor" strokeWidth={6} strokeLinecap="round" fill="none" />
    <path d="M36 6v11H25z" fill="currentColor" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
  </Icon>
);

export const SoundIcon = ({ muted }: { muted: boolean }) => (
  <Icon>
    <path d="M7 19q0 -2 2 -2h6l9 -8q3 -2 3 2v26q0 4 -3 2l-9 -8H9q-2 0 -2 -2z" fill="currentColor" />
    {muted ? (
      <path d="M33 19l9 10M42 19l-9 10" stroke="#ff5364" strokeWidth={5} strokeLinecap="round" />
    ) : (
      <path d="M32.500 18q4 6 0 12M37.500 13q8 11 0 22" stroke="currentColor" strokeWidth={4.500} strokeLinecap="round" fill="none" />
    )}
  </Icon>
);

export const BookIcon = () => (
  <Icon>
    <rect x={7} y={7} width={34} height={34} rx={8} fill="currentColor" />
    <path d="M7 15q0 -8 8 -8v34q-8 0 -8 -8z" fill="#2a2f5a" opacity={0.25} />
    <path d="M28 14l3 6.500l7 .8l-5.200 4.800l1.500 7l-6.300 -3.600l-6.300 3.600l1.500 -7l-5.200 -4.800l7 -.8z" fill="#ffe27a" />
  </Icon>
);
