//basics.test.ts
/// <reference types="jest" />
import StateMachine from '../src/app/app'

test('empty state machine', () => {

  const fsm = new StateMachine();

  expect(fsm.state).toBe('none');

  expect(fsm.allStates()).toEqual([ 'none' ]);
  expect(fsm.allTransitions()).toEqual([ ]);
  expect(fsm.transitions()).toEqual([ ]);

});

// Kevin: developers should be using the new keyword to instantiate a state machine
// test('empty state machine - but caller forgot new keyword', () => {
//
//   const fsm = StateMachine() // NOTE: missing 'new'
//
//   // @ts-expect-error transition name is generated/dynamic
//   expect(fsm.state).toBe('none');
//
//   // @ts-expect-error transition name is generated/dynamic
//   expect(fsm.allStates()).toEqual([ 'none' ]);
//   // @ts-expect-error transition name is generated/dynamic
//   expect(fsm.allTransitions()).toEqual([ ]);
//   // @ts-expect-error transition name is generated/dynamic
//   expect(fsm.transitions()).toEqual([ ]);
//
// })

//-------------------------------------------------------------------------------------------------

test('empty state machine - applied to existing object', () => {

  let fsm = {};

  // @ts-expect-error transition name is generated/dynamic
  fsm = StateMachine.apply(fsm);

  // @ts-expect-error transition name is generated/dynamic
  expect(fsm.state).toBe('none');

  // @ts-expect-error transition name is generated/dynamic
  expect(fsm.allStates()).toEqual([ 'none' ]);
  // @ts-expect-error transition name is generated/dynamic
  expect(fsm.allTransitions()).toEqual([ ]);
  // @ts-expect-error transition name is generated/dynamic
  expect(fsm.transitions()).toEqual([ ]);

});

//-------------------------------------------------------------------------------------------------

test('empty state machine factory', () => {

  // @ts-expect-error transition name is generated/dynamic
  const FSM = StateMachine.factory();

  // @ts-expect-error transition name is generated/dynamic
  const fsm = new FSM();

  expect(fsm.state).toBe('none');
  expect(fsm.allStates()).toEqual([ 'none' ]);
  expect(fsm.allTransitions()).toEqual([ ]);
  expect(fsm.transitions()).toEqual([ ]);
});

//-------------------------------------------------------------------------------------------------

test('empty state machine factory - applied to existing class', () => {

  // @ts-expect-error transition name is generated/dynamic
  const BaseClass = function() { this.bar = 'foo' };

  // @ts-expect-error transition name is generated/dynamic
  const FSM = StateMachine.factory(BaseClass)

  const fsm = new FSM()

  expect(fsm.state).toBe('none');

  expect(fsm.allStates()).toEqual([ 'none' ]);
  expect(fsm.allTransitions()).toEqual([ ]);
  expect(fsm.transitions()).toEqual([ ]);
});