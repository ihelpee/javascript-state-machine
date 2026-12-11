// covers: src/jsm.ts
/**
 * Oráculo black-box para a regra R-oracle-no-src-bug-185-async-false-not-cancels-001:
 * Lifecycle observers assíncronos que resolvem sua Promise com false devem
 * cancelar a transição, igual ao comportamento síncrono.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/.
 * Regression oracle for upstream issue #185.
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';

const StateMachine = (prumoFsm as { default: unknown }).default as any;

describe('R-oracle-no-src-bug-185-async-false-not-cancels-001', () => {
  it('Promise que resolve com false cancela a transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: async () => {
          await new Promise((resolve) => setTimeout(resolve, 5));
          return false;
        },
      },
    });

    const result = await fsm.go();

    expect(result).toBe(false);
    expect(fsm.state).toBe('A');
  });

  it('Promise que resolve com true continua a transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: async () => {
          await new Promise((resolve) => setTimeout(resolve, 5));
          return true;
        },
      },
    });

    const result = await fsm.go();

    expect(result).toBe(true);
    expect(fsm.state).toBe('B');
  });

  it('Promise que resolve com undefined continua a transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: async () => {
          await new Promise((resolve) => setTimeout(resolve, 5));
          // no explicit return → undefined
        },
      },
    });

    const result = await fsm.go();

    expect(result).toBe(true);
    expect(fsm.state).toBe('B');
  });

  it('handler síncrono que retorna false ainda cancela', () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: () => false,
      },
    });

    const result = fsm.go();

    expect(result).toBe(false);
    expect(fsm.state).toBe('A');
  });

  it('onEnter async retornando false não reverte estado já transitado (documentado)', async () => {
    // onEnter fires AFTER doTransit: the state has already changed by design.
    // The veto contract applies to observers that run before doTransit
    // (onBefore*, onLeave*). This test pins the documented behavior so a
    // future change to event ordering is caught.
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onEnterB: async () => {
          await new Promise((resolve) => setTimeout(resolve, 5));
          return false;
        },
      },
    });

    await fsm.go();

    expect(fsm.state).toBe('B');
  });
});