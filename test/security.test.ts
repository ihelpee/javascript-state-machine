/// <reference types="jest" />
import StateMachine from '../src/app/app';

//-------------------------------------------------------------------------------------------------

test('state and transition names like __proto__ do not pollute Object.prototype', () => {

  // config may come from untrusted JSON, so reserved keys must stay local to the machine
  const config = JSON.parse(
    '{"init":"a","transitions":[{"name":"polluted","from":"__proto__","to":"b"},{"name":"other","from":"a","to":"__proto__"}]}'
  );

  const fsm = new StateMachine(config);

  expect(fsm.state).toBe('a');
  expect((Object.prototype as any).polluted).toBeUndefined();
  expect(({} as any).polluted).toBeUndefined();
  expect(({} as any).constructor).toBe(Object);

});

export {};

//-------------------------------------------------------------------------------------------------

import visualize from '../src/plugins/visualize';

test('visualize escapes state names so they cannot inject DOT attributes', () => {

  const evil = 'a" [URL="https://evil.example/x"] ; "b';
  const fsm = new StateMachine({
    init: evil,
    transitions: [{ name: 'go', from: evil, to: 'z' }]
  });

  const dot = visualize(fsm);

  expect(dot).toContain('"a\\" [URL=\\"https://evil.example/x\\"] ; \\"b"');
  expect(dot).not.toContain('"a" [URL=');

});

//-------------------------------------------------------------------------------------------------

test('transition names that would overwrite instance members are rejected', () => {

  for (const name of ['state', 'can', 'transitions', 'constructor', 'is']) {
    expect(() => new StateMachine({
      init: 'a',
      transitions: [{ name, from: 'a', to: 'b' }]
    })).toThrow(/reserved/);
  }

  // ordinary names still work
  const fsm = new StateMachine({ init: 'a', transitions: [{ name: 'go', from: 'a', to: 'b' }] });
  fsm.go();
  expect(fsm.state).toBe('b');

});

//-------------------------------------------------------------------------------------------------

import StateMachineHistory from '../src/plugins/history';

test('history is capped by default so it cannot grow without bound', () => {

  const fsm = new StateMachine({
    init: 'a',
    transitions: [
      { name: 'ping', from: 'a', to: 'b' },
      { name: 'pong', from: 'b', to: 'a' }
    ],
    plugins: [StateMachineHistory()]
  });

  for (let i = 0; i < 2100; i++) {
    fsm.ping();
    fsm.pong();
  }

  expect((fsm as any).history.length).toBeLessThanOrEqual(1000);

});
