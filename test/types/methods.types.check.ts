import StateMachine, { defineMachine } from '../../src/index';

// ---------------------------------------------------------------------------
// Fix 1: defineMachine with TMethods generic parameter
// ---------------------------------------------------------------------------

// Custom methods are now typed and available
const fsmWithMethods = defineMachine<
  Record<string, unknown>,           // TData (default)
  readonly [
    { name: 'start'; from: 'idle'; to: 'running' },
    { name: 'stop'; from: 'running'; to: 'idle' }
  ],
  { 
    customMethod(): string;
    anotherMethod(x: number): void;
  }
>({
  init: 'idle',
  transitions: [
    { name: 'start', from: 'idle', to: 'running' },
    { name: 'stop', from: 'running', to: 'idle' },
  ] as const,
  methods: {
    customMethod() { return 'hello'; },
    anotherMethod(x) { console.log(x); },
    onBeforeStart() { /* lifecycle hook */ }
  }
});

// These should compile without errors
fsmWithMethods.start();
fsmWithMethods.stop();
fsmWithMethods.customMethod();
fsmWithMethods.anotherMethod(42);

const result: string = fsmWithMethods.customMethod();

// @ts-expect-error unknown methods are still rejected
fsmWithMethods.unknownMethod();

// @ts-expect-error wrong argument count is caught
fsmWithMethods.anotherMethod();

// ---------------------------------------------------------------------------
// Fix 2: factory() preserves the passed type
// ---------------------------------------------------------------------------

interface MyService {
  serviceName: string;
  getServiceInfo(): string;
}

class BaseService implements MyService {
  serviceName: string;
  
  constructor(name: string) {
    this.serviceName = name;
  }
  
  getServiceInfo(): string {
    return `Service: ${this.serviceName}`;
  }
}

// Factory should preserve the base class type
const EnhancedService = StateMachine.factory(BaseService, {
  init: 'stopped',
  transitions: [
    { name: 'start', from: 'stopped', to: 'running' },
    { name: 'stop', from: 'running', to: 'stopped' }
  ]
});

const service = new EnhancedService('myservice');

// Should have both the original class methods and FSM methods
const info: string = service.getServiceInfo();  // from BaseService
const name: string = service.serviceName;       // from BaseService
service.start();                                // from FSM
service.stop();                                 // from FSM

// The type should be correctly inferred
export { info, name };

// ---------------------------------------------------------------------------
// Combination: factory with object + methods in config
// ---------------------------------------------------------------------------

const ConfigFSM = StateMachine.factory({
  init: 'off',
  transitions: [
    { name: 'toggle', from: '*', to: 'on' }
  ],
  methods: {
    getStatus(): string {
      return `Status: ${this.state}`;
    },
    onToggle() {
      // lifecycle hook
    }
  }
});

const configInstance = new ConfigFSM();
configInstance.toggle();
configInstance.getStatus();

// ---------------------------------------------------------------------------
// Edge case: explicit type parameter for factory
// ---------------------------------------------------------------------------

interface ExtendedService extends MyService {
  extraMethod(): void;
}

const TypedFactory = StateMachine.factory<ExtendedService>(BaseService as any, {
  init: 'ready',
  transitions: [{ name: 'go', from: 'ready', to: 'active' }]
});

const typedInstance = new TypedFactory('test');
typedInstance.getServiceInfo();
typedInstance.extraMethod();  // should be available via ExtendedService
typedInstance.go();

export { fsmWithMethods, service, configInstance, typedInstance, result };