// covers: src/plugins/bindState.ts, src/plugins/guards.ts (plugins novos)
/**
 * Oráculo black-box para a intent `criar-plugins-genericos-bindstate-e-guards`.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/ — e verifica as
 * regras de .prumo/contract/plugins-bindstate-guards.contract.ts:
 *   R-plugins-003 bindState grava o novo estado em target[field] só em transição bem-sucedida
 *   R-plugins-004 bindState expõe assertCurrent(value) e rebind(); erros são sempre Exception da lib
 *   R-plugins-005 guards({ before }) veta a transição (sync/async) e lança o erro do errorFactory
 *   R-plugins-006 guards({ after }) propaga erro/rejeição sem engolir; o estado já mudou
 *   R-plugins-007 bindState e guards são independentes e compõem em qualquer ordem
 *
 * Este oráculo é VERMELHO até os plugins existirem em prumoFsm.plugins.
 *
 * Decisões de API fixadas por este oráculo (o contrato não as detalha):
 *   - `assertCurrent(value)` e `rebind()` ficam na INSTÂNCIA da máquina que tem
 *     o plugin bindState (via mecanismo de methods do plugin).
 *   - O snapshot inicial é capturado no init com o valor corrente de target[field].
 *   - `errorFactory` recebe o contexto `{ transition, from, to }` e devolve o
 *     erro a ser lançado; o erro é usado AS-IS (identidade preservada).
 *   - Hooks síncronos preservam a semântica síncrona da lib (cf. bug-171/185):
 *     veto/erro síncrono → throw síncrono para o chamador; hook assíncrono →
 *     Promise pendente que resolve/rejeita depois.
 *   - `before` e `after` são arrays de funções (formato do exemplo do contrato).
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';
import {
  R_plugins_003,
  R_plugins_004,
  R_plugins_005,
  R_plugins_006,
  R_plugins_007,
} from '../../.prumo/contract/plugins-bindstate-guards.contract';

const StateMachine = (prumoFsm as { default: unknown }).default as any;
const util = (prumoFsm as { util: { default: any } }).util.default;
const plugins = (prumoFsm as any).plugins as Record<string, any>;
const bindState = plugins.bindState as any;
const guards = plugins.guards as any;

describe(`oracle ${R_plugins_003.id}`, () => {
  it(`${R_plugins_003.id}: após transições bem-sucedidas target[field] recebe o novo estado`, () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 'go', from: 'a', to: 'b' },
        { name: 'move', from: 'b', to: 'c' },
      ],
      plugins: [bindState({ target, field: 'status' })],
    });

    expect(target.status).toBe('a'); // init não escreve; só lê o snapshot
    fsm.go();
    expect(target.status).toBe('b');
    fsm.move();
    expect(target.status).toBe('c');
    expect(fsm.is('c')).toBe(true);
  });

  it(`${R_plugins_003.id}: transição cancelada por lifecycle (false) não toca o target`, () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      methods: {
        onBeforeGo: () => false,
      },
      plugins: [bindState({ target, field: 'status' })],
    });

    const result = fsm.go();

    expect(result).toBe(false);
    expect(fsm.is('a')).toBe(true);
    expect(target.status).toBe('a');
  });

  it(`${R_plugins_003.id}: hook before rejeitado deixa target[field] no valor antigo`, async () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        bindState({ target, field: 'status' }),
        guards({ before: [() => Promise.reject(new Error('guarda recusou'))] }),
      ],
    });

    await expect(fsm.go()).rejects.toThrow('guarda recusou');

    expect(fsm.is('a')).toBe(true);
    expect(target.status).toBe('a');
  });
});

describe(`oracle ${R_plugins_004.id}`, () => {
  it(`${R_plugins_004.id}: snapshot inicial vem do valor corrente de target[field] e binding sincronizado não lança`, () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [bindState({ target, field: 'status' })],
    });

    // binding fresco: target[field] === snapshot capturado no init
    expect(() => fsm.assertCurrent('a')).not.toThrow();

    fsm.go();
    // após transição bem-sucedida o snapshot sincronizou com o novo estado
    expect(target.status).toBe('b');
    expect(() => fsm.assertCurrent('b')).not.toThrow();
  });

  it(`${R_plugins_004.id}: target alterado por fora faz assertCurrent lançar a Exception da lib`, () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [bindState({ target, field: 'status' })],
    });

    fsm.go(); // sincronizado em 'b'

    target.status = 'c'; // mudança externa: binding ficou stale

    let caught: unknown = undefined;
    try {
      fsm.assertCurrent('b');
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(util.Exception);
    expect((caught as { name?: string }).name).toBe('Exception');
    // a checagem não muda a máquina nem o target
    expect(fsm.is('b')).toBe(true);
    expect(target.status).toBe('c');
  });

  it(`${R_plugins_004.id}: rebind() recarrega o snapshot do valor atual do target`, () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 'go', from: 'a', to: 'b' },
        { name: 'back', from: 'b', to: 'a' },
      ],
      plugins: [bindState({ target, field: 'status' })],
    });

    fsm.go(); // sincronizado em 'b'
    target.status = 'c'; // mudança externa

    let caught: unknown = undefined;
    try {
      fsm.assertCurrent('b');
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(util.Exception); // stale antes do rebind

    fsm.rebind();

    // snapshot recarregado do valor atual do target: deixa de estar stale
    expect(() => fsm.assertCurrent('c')).not.toThrow();
    // e a máquina segue funcionando normalmente após o rebind
    expect(fsm.back()).toBe(true);
    expect(target.status).toBe('a');
  });
});

describe(`oracle ${R_plugins_005.id}`, () => {
  it(`${R_plugins_005.id}: cada hook before recebe { transition, from, to } e true deixa prosseguir`, () => {
    const seen: unknown[] = [];
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          before: [
            (ctx: unknown) => {
              seen.push(ctx);
              return true;
            },
            (ctx: unknown) => {
              seen.push(ctx);
              return true;
            },
          ],
        }),
      ],
    });

    const result = fsm.go();

    expect(result).toBe(true);
    expect(fsm.is('b')).toBe(true);
    expect(seen).toEqual([
      { transition: 'go', from: 'a', to: 'b' },
      { transition: 'go', from: 'a', to: 'b' },
    ]);
  });

  it(`${R_plugins_005.id}: false síncrono cancela e lança o erro do errorFactory (identidade), sem mudar estado`, () => {
    const sentinel = new Error('veto pela guarda');
    let factoryCtx: unknown = undefined;
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          before: [() => false],
          errorFactory: (ctx: unknown) => {
            factoryCtx = ctx;
            return sentinel;
          },
        }),
      ],
    });

    let caught: unknown = undefined;
    try {
      fsm.go();
    } catch (e) {
      caught = e;
    }

    expect(caught).toBe(sentinel);
    expect(factoryCtx).toEqual({ transition: 'go', from: 'a', to: 'b' });
    expect(fsm.is('a')).toBe(true);
  });

  it(`${R_plugins_005.id}: errorFactory default lança Exception da lib com contexto de transição`, () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [guards({ before: [() => false] })],
    });

    let caught: any = undefined;
    try {
      fsm.go();
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(util.Exception);
    expect(caught.name).toBe('Exception');
    expect(caught.transition).toBe('go');
    expect(caught.from).toBe('a');
    expect(caught.to).toBe('b');
    expect(fsm.is('a')).toBe(true);
  });

  it(`${R_plugins_005.id}: Promise mantém a transição pendente até resolver; estado só muda depois`, async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          before: [
            async () => {
              await gate;
              return true;
            },
          ],
        }),
      ],
    });

    const pending = fsm.go();

    // antes do resolve da Promise a transição NÃO completou
    expect(fsm.is('a')).toBe(true);

    release();
    const result = await pending;

    expect(result).toBe(true);
    expect(fsm.is('b')).toBe(true);
  });

  it(`${R_plugins_005.id}: Promise que resolve false cancela com o erro do errorFactory`, async () => {
    const sentinel = new Error('negado de forma assíncrona');
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          before: [async () => false],
          errorFactory: () => sentinel,
        }),
      ],
    });

    await expect(fsm.go()).rejects.toBe(sentinel);
    expect(fsm.is('a')).toBe(true);
  });

  it(`${R_plugins_005.id}: hook before rejeitado propaga a rejeição e cancela a transição`, async () => {
    const boom = new Error('guarda quebrou');
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [guards({ before: [() => Promise.reject(boom)] })],
    });

    await expect(fsm.go()).rejects.toBe(boom);
    expect(fsm.is('a')).toBe(true);
  });
});

describe(`oracle ${R_plugins_006.id}`, () => {
  it(`${R_plugins_006.id}: after síncrono que lança propaga o erro para o chamador com o estado já mudado`, () => {
    const boom = new Error('after falhou');
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          after: [
            () => {
              throw boom;
            },
          ],
        }),
      ],
    });

    let caught: unknown = undefined;
    try {
      fsm.go();
    } catch (e) {
      caught = e;
    }

    expect(caught).toBe(boom);
    // o estado JÁ mudou quando o erro propaga
    expect(fsm.is('b')).toBe(true);
  });

  it(`${R_plugins_006.id}: after assíncrono rejeitado propaga a rejeição com o estado já mudado`, async () => {
    const boom = new Error('after assíncrono falhou');
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          after: [
            async () => {
              throw boom;
            },
          ],
        }),
      ],
    });

    await expect(fsm.go()).rejects.toBe(boom);
    expect(fsm.is('b')).toBe(true);
  });

  it(`${R_plugins_006.id}: Promise<void> do after mantém a chamada pendente; estado muda antes do resolve`, async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let resolved = false;
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          after: [
            async () => {
              await gate;
            },
          ],
        }),
      ],
    });

    const pending = fsm.go().then(() => {
      resolved = true;
    });

    // o after roda DEPOIS da transição completa: estado já é 'b'...
    expect(fsm.is('b')).toBe(true);
    // ...mas a chamada só resolve quando a Promise do after resolve
    expect(resolved).toBe(false);

    release();
    await pending;

    expect(resolved).toBe(true);
  });

  it(`${R_plugins_006.id}: after bem-sucedido (void sync e async) não altera o resultado da transição`, async () => {
    const fsm = new StateMachine({
      init: 'a',
      transitions: [
        { name: 'go', from: 'a', to: 'b' },
        { name: 'back', from: 'b', to: 'a' },
      ],
      plugins: [
        guards({
          after: [() => {}, async () => { await Promise.resolve(); }],
        }),
      ],
    });

    const r1 = await fsm.go();
    expect(r1).toBe(true);
    expect(fsm.is('b')).toBe(true);

    const r2 = await fsm.back();
    expect(r2).toBe(true);
    expect(fsm.is('a')).toBe(true);
  });
});

describe(`oracle ${R_plugins_007.id}`, () => {
  it(`${R_plugins_007.id}: bindState sozinho funciona`, () => {
    const target: { status: string } = { status: 'a' };
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [bindState({ target, field: 'status' })],
    });

    fsm.go();

    expect(fsm.is('b')).toBe(true);
    expect(target.status).toBe('b');
  });

  it(`${R_plugins_007.id}: guards sozinho funciona, sem exigir bindState`, () => {
    const veto = new Error('veto sem bindState');
    const vetoed = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({ before: [() => false], errorFactory: () => veto }),
      ],
    });

    let caught: unknown = undefined;
    try {
      vetoed.go();
    } catch (e) {
      caught = e;
    }
    expect(caught).toBe(veto);
    expect(vetoed.is('a')).toBe(true);

    let afterRan = false;
    const approved = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({
          before: [() => true],
          after: [
            () => {
              afterRan = true;
            },
          ],
        }),
      ],
    });

    const result = approved.go();

    expect(result).toBe(true);
    expect(approved.is('b')).toBe(true);
    expect(afterRan).toBe(true);
  });

  it(`${R_plugins_007.id}: bindState + guards na ordem [bindState, guards]`, () => {
    const target: { status: string } = { status: 'a' };
    const veto = new Error('veto na composição');
    let allow = false;
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        bindState({ target, field: 'status' }),
        guards({ before: [() => allow], errorFactory: () => veto }),
      ],
    });

    // guarda veta: nem o estado nem o target mudam
    let caught: unknown = undefined;
    try {
      fsm.go();
    } catch (e) {
      caught = e;
    }
    expect(caught).toBe(veto);
    expect(fsm.is('a')).toBe(true);
    expect(target.status).toBe('a');

    // guarda aprova: target acompanha o novo estado
    allow = true;
    const result = fsm.go();
    expect(result).toBe(true);
    expect(fsm.is('b')).toBe(true);
    expect(target.status).toBe('b');
  });

  it(`${R_plugins_007.id}: bindState + guards na ordem inversa [guards, bindState]`, () => {
    const target: { status: string } = { status: 'a' };
    const veto = new Error('veto na composição inversa');
    let allow = false;
    const fsm = new StateMachine({
      init: 'a',
      transitions: [{ name: 'go', from: 'a', to: 'b' }],
      plugins: [
        guards({ before: [() => allow], errorFactory: () => veto }),
        bindState({ target, field: 'status' }),
      ],
    });

    let caught: unknown = undefined;
    try {
      fsm.go();
    } catch (e) {
      caught = e;
    }
    expect(caught).toBe(veto);
    expect(fsm.is('a')).toBe(true);
    expect(target.status).toBe('a');

    allow = true;
    const result = fsm.go();
    expect(result).toBe(true);
    expect(fsm.is('b')).toBe(true);
    expect(target.status).toBe('b');
  });
});
