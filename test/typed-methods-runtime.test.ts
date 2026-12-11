/// <reference types="jest" />
import StateMachine, { defineMachine } from '../src/index';

describe('Typed custom methods - runtime verification', () => {
  
  test('defineMachine with TMethods generic works at runtime', () => {
    const fsm = defineMachine<
      Record<string, unknown>,
      readonly [
        { name: 'start'; from: 'idle'; to: 'running' },
        { name: 'stop'; from: 'running'; to: 'idle' }
      ],
      { 
        getStatus(): string;
        logAction(action: string): void;
      }
    >({
      init: 'idle',
      transitions: [
        { name: 'start', from: 'idle', to: 'running' },
        { name: 'stop', from: 'running', to: 'idle' },
      ] as const,
      methods: {
        getStatus() { 
          return `Current state: ${this.state}`; 
        },
        logAction(_action: string) {
          // Just verify it exists and is callable
        },
        onBeforeStart() {
          // Lifecycle hook
        }
      }
    });

    expect(fsm.state).toBe('idle');
    expect(fsm.getStatus()).toBe('Current state: idle');
    
    fsm.start();
    expect(fsm.state).toBe('running');
    expect(fsm.getStatus()).toBe('Current state: running');
    
    expect(typeof fsm.logAction).toBe('function');
    fsm.logAction('test');
    
    fsm.stop();
    expect(fsm.state).toBe('idle');
  });

  test('factory preserves base class type and methods', () => {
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

    const service = new EnhancedService('my-service');

    // Original class methods work
    expect(service.getServiceInfo()).toBe('Service: my-service');
    expect(service.serviceName).toBe('my-service');

    // FSM methods work
    expect(service.state).toBe('stopped');
    expect(service.can('start')).toBe(true);
    
    service.start();
    expect(service.state).toBe('running');
    
    service.stop();
    expect(service.state).toBe('stopped');
  });

  test('hierarchical pattern: base + derived with unique methods', () => {
    const BaseFSM = StateMachine.factory({
      init: 'idle',
      transitions: [
        { name: 'activate', from: 'idle', to: 'active' },
        { name: 'deactivate', from: 'active', to: 'idle' }
      ],
      methods: {
        baseMethod(this: any): string {
          return `Base - ${this.state}`;
        }
      }
    });

    class SpecializedFSM extends BaseFSM {
      constructor() {
        super();
        (this as any).uniqueMethod = function(this: any) {
          return `Unique - ${this.state}`;
        };
      }
    }

    const machine1 = new SpecializedFSM();
    const machine2 = new SpecializedFSM();

    // Both have base method
    expect((machine1 as any).baseMethod()).toBe('Base - idle');
    expect((machine2 as any).baseMethod()).toBe('Base - idle');

    // Both have unique method
    expect((machine1 as any).uniqueMethod()).toBe('Unique - idle');
    expect((machine2 as any).uniqueMethod()).toBe('Unique - idle');

    // Instances are independent
    machine1.activate();
    expect(machine1.state).toBe('active');
    expect(machine2.state).toBe('idle');

    expect((machine1 as any).uniqueMethod()).toBe('Unique - active');
    expect((machine2 as any).uniqueMethod()).toBe('Unique - idle');
  });

  test('multiple instances with different data', () => {
    const CounterFSM = StateMachine.factory({
      init: 'ready',
      transitions: [
        { name: 'increment', from: '*', to: '*' },
        { name: 'reset', from: '*', to: 'ready' }
      ],
      data: function(initialValue: number) {
        return { count: initialValue };
      },
      methods: {
        getCount(this: any): number {
          return this.count;
        },
        onIncrement(this: any) {
          this.count++;
        }
      }
    });

    const counter1 = new CounterFSM(0);
    const counter2 = new CounterFSM(100);

    expect(counter1.getCount()).toBe(0);
    expect(counter2.getCount()).toBe(100);

    counter1.increment();
    expect(counter1.getCount()).toBe(1);
    expect(counter2.getCount()).toBe(100);

    counter2.increment();
    counter2.increment();
    expect(counter2.getCount()).toBe(102);
  });
});
