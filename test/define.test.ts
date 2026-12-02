import { defineMachine } from '../src/define';

test('defineMachine builds a working machine with typed transitions', () => {
  const fsm = defineMachine({
    init: 'solid',
    transitions: [
      { name: 'melt', from: 'solid', to: 'liquid' },
      { name: 'freeze', from: 'liquid', to: 'solid' },
    ] as const,
  });

  expect(fsm.state).toBe('solid');
  expect((fsm as any).melt).toBeInstanceOf(Function);
  expect((fsm as any).freeze).toBeInstanceOf(Function);

  expect(fsm.melt()).toBe(true);
  expect(fsm.state).toBe('liquid');
  expect(fsm.freeze()).toBe(true);
  expect(fsm.state).toBe('solid');
});

test('defineMachine forwards data, methods and lifecycle', () => {
  const log: string[] = [];
  const fsm = defineMachine<{ count: number }>({
    init: 'off',
    data: { count: 0 },
    transitions: [{ name: 'toggle', from: '*', to: 'on' }] as const,
    methods: {
      onToggle() { log.push('toggled'); },
    },
  });

  fsm.toggle();
  expect(fsm.state).toBe('on');
  expect(log).toEqual(['toggled']);
  expect((fsm as any).count).toBe(0);
});

test('defineMachine async lifecycle resolves through the same contract', async () => {
  const fsm = defineMachine({
    init: 'a',
    transitions: [{ name: 'go', from: 'a', to: 'b' }] as const,
    methods: {
      async onBeforeGo() { await new Promise((resolve) => setTimeout(resolve, 5)); },
    },
  });

  await expect((fsm as any).go()).resolves.toBe(true);
  expect(fsm.state).toBe('b');
});
