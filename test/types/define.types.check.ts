import StateMachine, { defineMachine } from '../../src/index';

// ---------------------------------------------------------------------------
// Inference of transition methods + state union (transitions declared as const)
// ---------------------------------------------------------------------------
const fsm = defineMachine({
  init: 'solid',
  transitions: [
    { name: 'melt', from: 'solid', to: 'liquid' },
    { name: 'freeze', from: 'liquid', to: 'solid' },
    { name: 'vaporize', from: ['liquid', 'solid'], to: 'gas' },
  ] as const,
});

// typed methods exist
fsm.melt();
fsm.freeze();
fsm.vaporize();
fsm.is('solid');

// @ts-expect-error state is narrowed to the mentioned states + 'none'
const badState: 'gas' = fsm.state;

const okState: 'solid' | 'liquid' | 'gas' | 'none' = fsm.state;

// @ts-expect-error unknown transitions are rejected at compile time
fsm.paste();

// ---------------------------------------------------------------------------
// Data + methods
// ---------------------------------------------------------------------------
const withData = defineMachine<{ count: number }>({
  init: 'off',
  data: { count: 0 },
  transitions: [{ name: 'toggle', from: '*', to: 'on' }] as const,
  methods: {
    onToggle: function (this: any) { this.count += 1; },
  },
});
withData.toggle();
const n: number = withData.count;

// ---------------------------------------------------------------------------
// Default export remains fully dynamic (index signature accepted there)
// ---------------------------------------------------------------------------
const dynamic = new StateMachine({ init: 'a', transitions: [{ name: 'go', from: 'a', to: 'b' }] });
dynamic.go();
const alsoOk = dynamic.anythingAtAll;

export { badState, okState, n, alsoOk };
