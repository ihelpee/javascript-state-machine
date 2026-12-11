// covers: src/app/app.ts
/**
 * Oráculo black-box para a regra R-module-intents-bug-174-apply-not-working-001:
 * apply() deve mixar todos os métodos de transição no objeto retornado,
 * assim como new StateMachine() faz.
 *
 * Importa SOMENTE o artefato construído (dist/cjs) — nunca src/.
 * Regression oracle for upstream issue #174.
 */
import { describe, it, expect } from '@jest/globals';
import * as prumoFsm from '../../dist/cjs/index.js';

const StateMachine = (prumoFsm as { default: unknown }).default as any;

describe('R-module-intents-bug-174-apply-not-working-001', () => {
  it('StateMachine.apply() mixa métodos de transição', () => {
    const fsm = StateMachine.apply({ type: 'water' }, {
      init: 'solid',
      transitions: [
        { name: 'melt', from: 'solid', to: 'liquid' },
        { name: 'freeze', from: 'liquid', to: 'solid' },
      ],
    });

    expect(fsm.type).toBe('water');
    expect(fsm.state).toBe('solid');
    expect(typeof fsm.melt).toBe('function');
    expect(typeof fsm.freeze).toBe('function');

    fsm.melt();
    expect(fsm.state).toBe('liquid');
    fsm.freeze();
    expect(fsm.state).toBe('solid');
  });

  it('Factory.apply() mixa métodos de transição (issue #174)', () => {
    const Matter = StateMachine.factory({
      transitions: [
        { name: 'melt', from: 'solid', to: 'liquid' },
        { name: 'freeze', from: 'liquid', to: 'solid' },
        { name: 'vaporize', from: 'liquid', to: 'gas' },
        { name: 'condense', from: 'gas', to: 'liquid' },
      ],
    });

    const thing = Matter.apply({ type: 'water' }, { init: 'solid' });

    expect(thing.type).toBe('water');
    expect(thing.state).toBe('solid');
    expect(typeof thing.melt).toBe('function');
    expect(typeof thing.vaporize).toBe('function');

    thing.melt();
    expect(thing.state).toBe('liquid');
    thing.vaporize();
    expect(thing.state).toBe('gas');
    thing.condense();
    expect(thing.state).toBe('liquid');
    thing.freeze();
    expect(thing.state).toBe('solid');
  });

  it('Factory.apply() com classe base preserva métodos da classe e da FSM', () => {
    class BaseService {
      serviceName: string;
      constructor(name: string) { this.serviceName = name; }
      getServiceInfo(): string { return `Service: ${this.serviceName}`; }
    }

    const EnhancedService = StateMachine.factory(BaseService, {
      init: 'stopped',
      transitions: [
        { name: 'start', from: 'stopped', to: 'running' },
        { name: 'stop', from: 'running', to: 'stopped' },
      ],
    });

    const service = new EnhancedService('myservice');

    expect(service.getServiceInfo()).toBe('Service: myservice');
    expect(service.state).toBe('stopped');
    expect(typeof service.start).toBe('function');

    service.start();
    expect(service.state).toBe('running');
    service.stop();
    expect(service.state).toBe('stopped');
  });

  it('Factory.apply() mescla options: apply tem precedência sobre factory', () => {
    const Factory = StateMachine.factory({
      init: 'factory-init',
      transitions: [{ name: 'go', from: '*', to: 'done' }],
    });

    const instance = Factory.apply(
      { customProp: 'custom' },
      { init: 'apply-init' },
    );

    expect(instance.customProp).toBe('custom');
    expect(instance.state).toBe('apply-init');
    expect(typeof instance.go).toBe('function');
  });

  it('apply() rejeita array e valores não-objeto (guarda com ||)', () => {
    // Kills the || → && mutant on the guard: with && neither case would throw.
    const Factory = StateMachine.factory({
      transitions: [{ name: 'go', from: '*', to: 'done' }],
    });

    expect(() => Factory.apply([], { init: 'a' })).toThrow(/only be applied to objects/);
    expect(() => StateMachine.apply(42, { init: 'a' })).toThrow(/only be applied to objects/);
    expect(() => StateMachine.apply('str', { init: 'a' })).toThrow(/only be applied to objects/);
  });
});