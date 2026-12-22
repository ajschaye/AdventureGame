import { expect, test } from 'vitest';
import { formatAddress, parseAddress, type Address } from '../src/address.ts';

test.each<[string, Address]>([
  ['', { screen: 'title' }],
  ['#/', { screen: 'title' }],
  ['#/stickers', { screen: 'stickers' }],
  ['#/town/little', { screen: 'trail', world: 'town', trail: 'little' }],
  ['#/sea/big/10', { screen: 'play', world: 'sea', trail: 'big', level: 10 }],
  ['#/sea/big/surprise/123456', { screen: 'surprise', world: 'sea', trail: 'big', seed: 123456 }],
])('address: %s opens its screen', (hash, address) => {
  expect(parseAddress(hash)).toEqual(address);
  expect(parseAddress(formatAddress(address)), 'it survives a round trip').toEqual(address);
});

test.each([
  '#/moon/little', '#/town', '#/town/huge/1', '#/town/little/0', '#/town/little/11', '#/town/little/1.5', '#/town/little/-1', '#/town/little/1/2',
  '#/town/little/surprise', '#/town/little/surprise/x', '#/town/little/surprise/1000000', '#/stickers/2', '#/%E0%A4%A', '#//////', '#<script>',
])('address: %s goes to the title', (hash) => {
  expect(parseAddress(hash)).toEqual({ screen: 'title' });
});
