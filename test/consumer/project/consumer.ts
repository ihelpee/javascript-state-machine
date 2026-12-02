import StateMachine, { defineMachine, VERSION } from '@ihelpee/javascript-state-machine';

// dynamic API still works
const dynamic = new StateMachine({ init: 'a', transitions: [{ name: 'go', from: 'a', to: 'b' }] });
dynamic.go();
if (dynamic.state !== 'b') throw new Error('dynamic machine broken');

// typed API: transitions inferred, unknown methods rejected at compile time
const fsm = defineMachine({
  init: 'solid',
  transitions: [
    { name: 'melt', from: 'solid', to: 'liquid' },
    { name: 'freeze', from: 'liquid', to: 'solid' },
  ] as const,
});
if ((fsm.state as string) !== 'solid') throw new Error('typed machine initial state broken');
if (!fsm.melt()) throw new Error('typed machine transition broken');
if ((fsm.state as string) !== 'liquid') throw new Error('typed machine state broken');

// can() is safe against throwing condition functions
const guarded = defineMachine({
  init: 'a',
  transitions: [
    { name: 'go', from: 'a', to: () => { throw new Error('needs args'); } },
    { name: 'safe', from: 'a', to: 'b' },
  ] as const,
});
if (guarded.can('go')) throw new Error('can() should report false for throwing condition');
if (!guarded.can('safe')) throw new Error('can() should report true for static destination');

console.log('consumer smoke ok | VERSION =', VERSION);
