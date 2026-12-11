// covers: src/jsm.ts
/**
 * Oráculo black-box para a regra R-oracle-no-src-bug-121-incomplete-args-001:
 * Handlers de erro (onInvalidTransition, onPendingTransition) devem receber
 * os argumentos da transição como quarto parâmetro.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/.
 * Regression oracle for upstream issue #121.
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';

const StateMachine = (prumoFsm as { default: unknown }).default as any;

describe('R-oracle-no-src-bug-121-incomplete-args-001', () => {
  it('onInvalidTransition recebe args como quarto parâmetro', () => {
    let capturedArgs: any[] = [];

    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'one', from: 'A', to: 'B' },
        { name: 'two', from: 'B', to: 'A' },
      ],
      methods: {
        // User handler overrides the default throw: capture instead.
        onInvalidTransition: function (...args: any[]) {
          capturedArgs = args;
        },
      },
    });

    // 'two' is invalid from 'A': onInvalidTransition must fire with args.
    fsm.two('arg1', 'arg2');

    expect(capturedArgs.length).toBeGreaterThanOrEqual(4);
    expect(capturedArgs[0]).toBe('two'); // transition
    expect(capturedArgs[1]).toBe('A'); // from
    expect(capturedArgs[3]).toEqual(['arg1', 'arg2']); // args forwarded
  });

  it('onInvalidTransition sem args continua funcionando (backward compat)', () => {
    let capturedArgs: any[] = [];

    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'one', from: 'A', to: 'B' },
        { name: 'two', from: 'B', to: 'A' },
      ],
      methods: {
        onInvalidTransition: function (...args: any[]) {
          capturedArgs = args;
        },
      },
    });

    fsm.two(); // invalid, no args

    expect(capturedArgs[0]).toBe('two');
    expect(capturedArgs[1]).toBe('A');
  });

  it('sem handler customizado, transição inválida ainda lança Exception', () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'one', from: 'A', to: 'B' },
        { name: 'two', from: 'B', to: 'A' },
      ],
    });

    expect(() => fsm.two()).toThrow(/transition is invalid/);
  });
});