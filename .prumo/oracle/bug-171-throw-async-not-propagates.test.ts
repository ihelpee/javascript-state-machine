// covers: src/jsm.ts
/**
 * Oráculo black-box para a regra R-oracle-no-src-bug-171-throw-async-not-propagates-001:
 * Erros lançados (throw ou reject) em lifecycle observers assíncronos devem
 * propagar para o chamador de fire() e cancelar a transição.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/.
 * Regression oracle for upstream issue #171.
 *
 * NOTA: Este oráculo documenta o comportamento CORRETO após a correção #185:
 * - Erros propagam para o chamador (corrigido ✅)
 * - Estado NÃO muda quando o erro ocorre em onBefore* (corrigido ✅)
 * - Estado MUDA quando o erro ocorre em on[transition] per-transition (por design ⚠️)
 *   porque esse evento roda DEPOIS do doTransit na cadeia de lifecycle.
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';

const StateMachine = (prumoFsm as { default: unknown }).default as any;

describe('R-oracle-no-src-bug-171-throw-async-not-propagates-001', () => {
  it('throw em onBefore async propaga erro e cancela transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: async () => {
          throw new Error('failed in onBefore');
        },
      },
    });

    await expect(fsm.go()).rejects.toThrow('failed in onBefore');
    expect(fsm.state).toBe('A'); // Cancelled before doTransit
  });

  it('Promise.reject em onBefore async propaga erro e cancela transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: () => Promise.reject(new Error('rejected in onBefore')),
      },
    });

    await expect(fsm.go()).rejects.toThrow('rejected in onBefore');
    expect(fsm.state).toBe('A');
  });

  it('throw em on[transition] per-transition propaga mas estado já mudou (documentado)', async () => {
    // on[transition] runs AFTER doTransit in the lifecycle chain.
    // The error propagates (fixed by #185), but state has already changed.
    // This is documented behavior, not a bug.
    const fsm = new StateMachine({
      init: 'open',
      transitions: [{ name: 'close', from: 'open', to: 'closed' }],
      methods: {
        async onClose() {
          throw new Error('failed close');
        },
      },
    });

    await expect(fsm.close()).rejects.toThrow('failed close');
    // State HAS changed because on[transition] runs after doTransit
    expect(fsm.state).toBe('closed');
  });

  it('throw síncrono em onBefore ainda funciona', () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [{ name: 'go', from: 'A', to: 'B' }],
      methods: {
        onBeforeGo: () => {
          throw new Error('sync error');
        },
      },
    });

    expect(() => fsm.go()).toThrow('sync error');
    expect(fsm.state).toBe('A');
  });
});
