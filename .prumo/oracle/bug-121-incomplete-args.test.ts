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
        onInvalidTransition: function (...args: any[]) {
          capturedArgs = args;
        },
      },
    });

    // 'two' só existe a partir de 'B'; a partir de 'A' é inválida
    try {
      fsm.two('arg1', 'arg2');
    } catch {
      // esperado: handler substitui o throw por captura
    }

    expect(capturedArgs.length).toBe(4);
    expect(capturedArgs[0]).toBe('two'); // transition
    expect(capturedArgs[1]).toBe('A'); // from
    expect(capturedArgs[2]).toBe(undefined); // to (undefined para transição inválida)
    expect(capturedArgs[3]).toEqual(['arg1', 'arg2']); // args
  });

  it('onPendingTransition recebe args como quarto parâmetro', async () => {
    let capturedArgs: any[] = [];

    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'slow', from: 'A', to: 'B' }],
      methods: {
        onBeforeSlow: async function () {
          await new Promise((resolve) => setTimeout(resolve, 50));
        },
        onPendingTransition: function (...args: any[]) {
          capturedArgs = args;
        },
      },
    });

    const first = fsm.slow('x1');
    const second = fsm.slow('x2'); // pendente enquanto a primeira está em progresso
    await Promise.allSettled([first, second]);

    expect(capturedArgs.length).toBe(4);
    expect(capturedArgs[0]).toBe('slow'); // transition
    expect(capturedArgs[1]).toBe('A'); // from
    expect(capturedArgs[2]).toBe('B'); // to
    expect(capturedArgs[3]).toEqual(['x2']); // args da segunda chamada
  });
});
