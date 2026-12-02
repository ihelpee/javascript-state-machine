/**
 * Oráculo black-box para a intent `module-intents`.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/ — e verifica as
 * regras de .prumo/contract/module-intents.contract.ts:
 *   R-app-002     métodos camelizados; setter de state bloqueado
 *   R-config-002  nomes validados via camelize; duplicata exata deduplica
 *   R-plugins-002 history navega: back/forward, limites, clear
 *   R-util-001    mixin seguro, camelize previsível, Exception com contexto
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';
import {
  R_app_002,
  R_config_002,
  R_plugins_002,
  R_util_001,
} from '../../.prumo/contract/module-intents.contract';

const StateMachine = (prumoFsm as { default: unknown }).default as any;
const util = (prumoFsm as { util: { default: any } }).util.default;

describe(`oracle ${R_app_002.id}`, () => {
  it(`${R_app_002.id}: transição vira método camelize(name)`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'do_it', from: 'a', to: 'b' }],
    });
    expect(typeof fsm.doIt).toBe('function');
    expect(fsm.is('a')).toBe(true);
    fsm.doIt();
    expect(fsm.is('b')).toBe(true);
  });

  it(`${R_app_002.id}: setter de state lança e estado não muda`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
    });
    expect(() => {
      (fsm as any).state = 'b';
    }).toThrow(/use transitions to change state/);
    expect(fsm.is('a')).toBe(true);
  });
});

describe(`oracle ${R_config_002.id}`, () => {
  it(`${R_config_002.id}: validação reserva compara camelize(name)`, () => {
    // 'is' → camelize('is') === 'is' ∈ RESERVED_NAMES: rejeitado
    expect(
      () =>
        new StateMachine({
          init: 'a',
          transitions: [{ name: 'is', from: 'a', to: 'b' }],
        }),
    ).toThrow(/is reserved/);
    // 'observe' idem
    expect(
      () =>
        new StateMachine({
          init: 'a',
          transitions: [{ name: 'observe', from: 'a', to: 'b' }],
        }),
    ).toThrow(/is reserved/);
    // 'Go' → camelize('Go') === 'go' ∉ lista: aceito
    const ok = new StateMachine({
      init: 'a',
      transitions: [{ name: 'Go', from: 'a', to: 'b' }],
    });
    expect(typeof ok.go).toBe('function');
    // 'state_machine' → 'stateMachine' ∉ lista: aceito
    const ok2 = new StateMachine({
      init: 'a',
      transitions: [{ name: 'state_machine', from: 'a', to: 'b' }],
    });
    expect(typeof ok2.stateMachine).toBe('function');
  });

  it(`${R_config_002.id}: declaração duplicada exata deduplica sem erro`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 'go', from: 'a', to: 'b' },
        { name: 'go', from: 'a', to: 'b' },
      ],
    });
    expect(typeof fsm.go).toBe('function');
    expect(fsm.transitions()).toHaveLength(1);
  });
});

describe(`oracle ${R_plugins_002.id}`, () => {
  it(`${R_plugins_002.id}: back move para anterior e empurra para future; forward desfaz`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 't1', from: 'a', to: 'b' },
        { name: 't2', from: 'b', to: 'c' },
      ],
      plugins: [prumoFsm.plugins.history()],
    });
    fsm.t1();
    fsm.t2();
    expect(fsm.history).toEqual(['a', 'b', 'c']);
    fsm.historyBack();
    expect(fsm.state).toBe('b');
    expect(fsm.future).toEqual(['c']);
    expect(fsm.history).toEqual(['a', 'b']);
    fsm.historyForward();
    expect(fsm.state).toBe('c');
    expect(fsm.future).toEqual([]);
    expect(fsm.history).toEqual(['a', 'b', 'c']);
  });

  it(`${R_plugins_002.id}: navegar além dos limites lança "no history"`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 't1', from: 'a', to: 'b' }],
      plugins: [prumoFsm.plugins.history()],
    });
    fsm.t1();
    fsm.historyBack();
    // past = ['a'] com base no início: segundo back não tem para onde ir
    expect(() => fsm.historyBack()).toThrow(/no history/);
    // forward volta ao topo do future; um segundo forward sem futuro lança
    fsm.historyForward();
    expect(() => fsm.historyForward()).toThrow(/no history/);
  });

  it(`${R_plugins_002.id}: clearHistory zera past+future sem mudar state`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 't1', from: 'a', to: 'b' },
        { name: 't2', from: 'b', to: 'c' },
      ],
      plugins: [prumoFsm.plugins.history()],
    });
    fsm.t1();
    fsm.t2();
    fsm.historyBack(); // state=b, future=['c']
    fsm.clearHistory();
    expect(fsm.history).toEqual([]);
    expect(fsm.future).toEqual([]);
    expect(fsm.state).toBe('b');
  });
});

describe(`oracle ${R_util_001.id}`, () => {
  it(`${R_util_001.id}: mixin copia só own properties e nunca __proto__`, () => {
    const target: Record<string, unknown> = {};
    const source = JSON.parse('{"__proto__": {"polluted": true}, "a": 1}');
    util.mixin(target, source);
    expect(({} as any).polluted).toBeUndefined();
    expect(target['a']).toBe(1);
    // herança não é copiada
    class Base {
      herdado() {
        return 1;
      }
    }
    const t2: Record<string, unknown> = {};
    util.mixin(t2, new Base());
    expect('herdado' in t2).toBe(false);
  });

  it(`${R_util_001.id}: camelize converte e respeita vazio`, () => {
    expect(util.camelize('foo_bar')).toBe('fooBar');
    expect(util.camelize('foo-bar-baz')).toBe('fooBarBaz');
    expect(util.camelize('foo__bar')).toBe('fooBar');
    expect(util.camelize('')).toBe('');
  });

  it(`${R_util_001.id}: Exception preserva contexto de transição`, () => {
    const ex = new util.Exception('invalid', 'go', 'a', 'b', 'c');
    expect(ex.message).toBe('invalid');
    expect(ex.name).toBe('Exception');
    expect(ex.transition).toBe('go');
    expect(ex.from).toBe('a');
    expect(ex.to).toBe('b');
    expect(ex.current).toBe('c');
  });
});
