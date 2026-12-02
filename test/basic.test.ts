//basics.test.ts
/// <reference types="jest" />
import StateMachine from '../src/app/app';
import { VERSION } from '../src/version';
import pkg from '../package.json';

test('version matches package.json (single source of truth)', () => {
  expect(VERSION).toBe(pkg.version);
  expect(StateMachine.version).toBe(pkg.version);
});

test('state machine', () => {

  const fsm = new StateMachine({
    init: 'green',
    transitions: [
      { name: 'warn',  from: 'green',  to: 'yellow' },
      { name: 'panic', from: 'yellow', to: 'red'    },
      { name: 'calm',  from: 'red',    to: 'yellow' },
      { name: 'clear', from: 'yellow', to: 'green'  }
    ]
  });

  expect(fsm.state).toBe('green');
  fsm.warn();
  expect(fsm.state).toBe('yellow');
  fsm.panic();
  expect(fsm.state).toBe('red');
  fsm.calm();
  expect(fsm.state).toBe('yellow');
  fsm.clear();
  expect(fsm.state).toBe('green');
});

test('state machine - applied to existing object', () => {

  let obj = { name: 'alarm' }

  // @ts-expect-error transition name is generated/dynamic
  obj = StateMachine.apply(obj, {
    init: 'green',
    transitions: [
      { name: 'warn',  from: 'green',  to: 'yellow' },
      { name: 'panic', from: 'yellow', to: 'red'    },
      { name: 'calm',  from: 'red',    to: 'yellow' },
      { name: 'clear', from: 'yellow', to: 'green'  }
    ]
  });

  expect(obj.name).toBe('alarm');
  // @ts-expect-error transition name is generated/dynamic
  expect(obj.state).toBe('green');
  // @ts-expect-error transition name is generated/dynamic
  obj.warn(); expect(obj.state).toBe('yellow');
  // @ts-expect-error transition name is generated/dynamic
  obj.panic(); expect(obj.state).toBe('red');
  // @ts-expect-error transition name is generated/dynamic
  obj.calm(); expect(obj.state).toBe('yellow');
  // @ts-expect-error transition name is generated/dynamic
  obj.clear(); expect(obj.state).toBe('green');
});

test('state machine factory - applied to existing class', () => {

  function Alarm(name) {
    // @ts-expect-error transition name is generated/dynamic
    this.name = name
  }

  const AlarmFSM = StateMachine.factory(Alarm, {
    init: 'green',
    transitions: [
      { name: 'warn',  from: 'green',  to: 'yellow' },
      { name: 'panic', from: 'yellow', to: 'red'    },
      { name: 'calm',  from: 'red',    to: 'yellow' },
      { name: 'clear', from: 'yellow', to: 'green'  }
    ]
  });

  const a = new AlarmFSM('A');
  const b = new AlarmFSM('B');

  expect(a.name).toBe('A');
  expect(b.name).toBe('B');

  expect(a.state).toBe('green');
  expect(b.state).toBe('green');

  a.warn (); expect(a.state).toBe('yellow'); expect(b.state).toBe('green');
  a.panic(); expect(a.state).toBe('red');    expect(b.state).toBe('green');
  a.calm (); expect(a.state).toBe('yellow'); expect(b.state).toBe('green');
  a.clear(); expect(a.state).toBe('green');  expect(b.state).toBe('green');

  b.warn();  expect(a.state).toBe('green'); expect(b.state).toBe('yellow');
  b.panic(); expect(a.state).toBe('green'); expect(b.state).toBe('red');
  b.calm();  expect(a.state).toBe('green'); expect(b.state).toBe('yellow');
  b.clear(); expect(a.state).toBe('green'); expect(b.state).toBe('green');
});

export {}