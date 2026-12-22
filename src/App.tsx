import { Component, useEffect, type ReactNode } from 'react';
import { formatAddress, go, parseAddress, useHash, type Address } from './address.ts';
import { listenForAudio, setMusic } from './audio/audio.ts';
import { Play } from './screens/Play.tsx';
import { Stickers } from './screens/Stickers.tsx';
import { Title } from './screens/Title.tsx';
import { TrailMap } from './screens/TrailMap.tsx';
import { Paints } from './themes/index.tsx';
import { Truck } from './themes/townArt.tsx';
import { HomeIcon } from './view/Icons.tsx';

export function App() {
  const address = parseAddress(useHash());
  useEffect(listenForAudio, []);
  const world = 'world' in address ? address.world : null;
  useEffect(() => setMusic(world), [world]);
  return (
    <>
      <Paints />
      <Rescue place={formatAddress(address)}><Screen address={address} /></Rescue>
    </>
  );
}

function Screen({ address }: { address: Address }) {
  switch (address.screen) {
    case 'title':
      return <Title />;
    case 'stickers':
      return <Stickers />;
    case 'trail':
      return <TrailMap world={address.world} trail={address.trail} />;
    case 'play':
    case 'surprise':
      return <Play key={formatAddress(address)} address={address} />;
  }
}

/** If anything breaks, a child sees a picture to tap instead of a blank page. */
class Rescue extends Component<{ place: string; children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  /** A new address is a new start. */
  override componentDidUpdate(before: { place: string }) {
    if (this.state.broken && before.place !== this.props.place) this.setState({ broken: false });
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="screen crash">
        <button
          type="button"
          className="crash-button"
          data-testid="rescue"
          aria-label="Back to the start"
          onClick={() => {
            if (this.props.place === formatAddress({ screen: 'title' })) this.setState({ broken: false });
            else go({ screen: 'title' });
          }}
        >
          <svg viewBox="0 -34 100 126" aria-hidden><Truck facing="down" load={0} look={{ name: 'red', paint: 'red', hat: 'helmet' }} driver="little" /></svg>
          <span><HomeIcon /></span>
        </button>
      </main>
    );
  }
}
