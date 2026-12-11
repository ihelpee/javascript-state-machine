/// <reference types="jest" />
/**
 * Regression oracle for rule R-module-intents-bug-174-apply-not-working-001:
 * apply() deve mixar todos os métodos de transição no objeto retornado,
 * assim como new StateMachine() faz.
 * 
 * This oracle cites rule: R-module-intents-bug-174-apply-not-working-001
 */
import StateMachine from '../src/app/app';

describe('Bug #174 - apply() não funciona corretamente', () => {
  
  test('StateMachine.apply() mixa métodos de transição', () => {
    const obj = { type: 'water' };
    const fsm = StateMachine.apply(obj, {
      init: 'solid',
      transitions: [
        { name: 'melt', from: 'solid', to: 'liquid' },
        { name: 'freeze', from: 'liquid', to: 'solid' }
      ]
    });

    expect(fsm.type).toBe('water');
    expect(fsm.state).toBe('solid');
    expect(typeof (fsm as any).melt).toBe('function');
    expect(typeof (fsm as any).freeze).toBe('function');
    
    // Test that transitions work
    (fsm as any).melt();
    expect(fsm.state).toBe('liquid');
    
    (fsm as any).freeze();
    expect(fsm.state).toBe('solid');
  });

  test('Factory.apply() mixa métodos de transição', () => {
    const Matter = StateMachine.factory({
      transitions: [
        { name: 'melt', from: 'solid', to: 'liquid' },
        { name: 'freeze', from: 'liquid', to: 'solid' },
        { name: 'vaporize', from: 'liquid', to: 'gas' },
        { name: 'condense', from: 'gas', to: 'liquid' }
      ]
    });

    const thing = (Matter as any).apply({ type: 'water' }, { init: 'solid' });

    expect(thing.type).toBe('water');
    expect(thing.state).toBe('solid');
    expect(typeof thing.melt).toBe('function');
    expect(typeof thing.freeze).toBe('function');
    expect(typeof thing.vaporize).toBe('function');
    expect(typeof thing.condense).toBe('function');
    
    // Test that transitions work
    thing.melt();
    expect(thing.state).toBe('liquid');
    
    thing.vaporize();
    expect(thing.state).toBe('gas');
    
    thing.condense();
    expect(thing.state).toBe('liquid');
    
    thing.freeze();
    expect(thing.state).toBe('solid');
  });

  test('Factory.apply() com classe base preserva métodos da classe', () => {
    class BaseService {
      serviceName: string;
      
      constructor(name: string) {
        this.serviceName = name;
      }
      
      getServiceInfo(): string {
        return `Service: ${this.serviceName}`;
      }
    }

    const EnhancedService = StateMachine.factory(BaseService, {
      init: 'stopped',
      transitions: [
        { name: 'start', from: 'stopped', to: 'running' },
        { name: 'stop', from: 'running', to: 'stopped' }
      ]
    });

    const service = new (EnhancedService as any)('myservice');
    
    // Should have both original class methods and FSM methods
    expect(service.getServiceInfo()).toBe('Service: myservice');
    expect(service.serviceName).toBe('myservice');
    expect(service.state).toBe('stopped');
    expect(typeof service.start).toBe('function');
    expect(typeof service.stop).toBe('function');
    
    service.start();
    expect(service.state).toBe('running');
    
    service.stop();
    expect(service.state).toBe('stopped');
  });

  test('Factory.apply() mescla options da factory com options do apply', () => {
    const Factory = StateMachine.factory({
      init: 'factory-init',
      transitions: [
        { name: 'go', from: '*', to: 'done' }
      ]
    });

    const instance = (Factory as any).apply(
      { customProp: 'custom' },
      { 
        init: 'apply-init'  // This should override factory-init
      }
    );

    expect(instance.customProp).toBe('custom');
    expect(instance.state).toBe('apply-init');  // apply's init should win
    expect(typeof instance.go).toBe('function');
  });
});
