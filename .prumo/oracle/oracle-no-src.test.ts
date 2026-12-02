/**
 * Oráculo black-box do @ihelpee/javascript-state-machine.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/ — e verifica as
 * regras congeladas em .prumo/contract/oracle-no-src.contract.ts:
 *   R-fsm-001    transições inválidas falham sem alterar o estado
 *   R-app-001    a fábrica aceita apenas objeto ou função-construtora
 *   R-config-001 nomes reservados são rejeitados na configuração
 *   R-plugins-001 o histórico do plugin history respeita o limite max
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';
import { R_fsm_001, R_app_001, R_config_001, R_plugins_001 } from '../../.prumo/contract/oracle-no-src.contract';

const StateMachine = (prumoFsm as { default: unknown }).default as any;

describe(`oracle ${R_fsm_001.id}`, () => {
  it(`${R_fsm_001.id}: transição inválida lança e o estado permanece`, () => {
    const fsm = new StateMachine({
      init: 'solid',
      transitions: [{ name: 'melt', from: 'solid', to: 'liquid' }],
    });
    expect(fsm.is('solid')).toBe(true);
    // 'melt' só existe a partir de 'solid'; após derreter, é inválido
    fsm.melt();
    expect(fsm.is('liquid')).toBe(true);
    expect(() => fsm.melt()).toThrow(/transition is invalid in current state/);
    // o estado NÃO mudou como efeito da tentativa inválida
    expect(fsm.is('liquid')).toBe(true);
    // transição declarada de outro estado também falha sem trocar estado
    const other = new StateMachine({
      init: 'gas',
      transitions: [{ name: 'melt', from: 'solid', to: 'liquid' }],
    });
    expect(() => other.melt()).toThrow(/transition is invalid in current state/);
    expect(other.is('gas')).toBe(true);
    // a API pública marca a transição como impossível no estado atual
    expect(fsm.can('melt')).toBe(false);
    expect(fsm.cannot('melt')).toBe(true);
  });
});

describe(`oracle ${R_app_001.id}`, () => {
  it(`${R_app_001.id}: new StateMachine(opções) cria a máquina`, () => {
    const fsm = new StateMachine({
      init: 'solid',
      transitions: [{ name: 'melt', from: 'solid', to: 'liquid' }],
    });
    expect(fsm.is('solid')).toBe(true);
    expect(typeof fsm.melt).toBe('function');
  });

  it(`${R_app_001.id}: factory aceita função-construtora e preserva a classe`, () => {
    class Base {
      hello() {
        return 'hi';
      }
    }
    const Machine = StateMachine.factory(Base, {
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
    });
    const inst = new Machine();
    expect(inst.hello()).toBe('hi');
    expect(inst.is('a')).toBe(true);
  });

  it(`${R_app_001.id}: apply rejeita entrada que não é objeto`, () => {
    expect(() => StateMachine.apply('solid')).toThrow(
      /StateMachine can only be applied to objects/,
    );
    expect(() => StateMachine.apply(42)).toThrow(
      /StateMachine can only be applied to objects/,
    );
  });
});

describe(`oracle ${R_config_001.id}`, () => {
  it(`${R_config_001.id}: nome reservado de transição é rejeitado`, () => {
    expect(() =>
      new StateMachine({
        init: 'a',
        transitions: [{ name: 'state', from: 'a', to: 'b' }],
      }),
    ).toThrow(/is reserved/);
  });
});

describe(`oracle ${R_plugins_001.id}`, () => {
  it(`${R_plugins_001.id}: history respeita max explícito`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 't1', from: 'a', to: 'b' },
        { name: 't2', from: 'b', to: 'c' },
        { name: 't3', from: 'c', to: 'd' },
        { name: 't4', from: 'd', to: 'e' },
      ],
      plugins: [prumoFsm.plugins.history({ max: 2 })],
    });
    fsm.t1();
    fsm.t2();
    fsm.t3();
    fsm.t4();
    expect(fsm.history).toEqual(['d', 'e']);
  });

  it(`${R_plugins_001.id}: history usa max padrão (1000) sem estourar`, () => {
    const transitions = [];
    for (let i = 0; i < 1002; i += 1) {
      transitions.push({ name: `t${i}`, from: `s${i}`, to: `s${i + 1}` });
    }
    const fsm = new StateMachine({
      init: 's0',
      transitions,
      plugins: [prumoFsm.plugins.history()],
    });
    for (let i = 0; i < 1002; i += 1) {
      fsm[`t${i}`]();
    }
    expect(fsm.history).toHaveLength(1000);
    expect(fsm.history[fsm.history.length - 1]).toBe('s1002');
  });
});
