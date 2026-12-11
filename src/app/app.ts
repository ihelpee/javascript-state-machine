import mixin from '../util/mixin';
import camelize from '../util/camelize';
import * as plugin from '../plugin';
import Config from '../config/config';
import JSM from '../jsm';
import {Options} from "../config";
import {StateMachineClass, GenericConstructor, IStateMachine} from "./app.types";
import {State} from "../core.types";
import {VERSION} from "../version";

/**
 * factory takes in an object or class constructor and inherits the object or class
 * with the state machine class. When there are one argument, it should be the constructor
 * but when there are two arguments,the first one should be the constructor, and the second
 * argument should be the configuration options for the state machine.
 * @param args
 */
function factory<T>(...args: [T, Options] | [Options]): StateMachineClass<T & IStateMachine> {
  let cstor, options;
  if (typeof args[0] === 'function') {
    cstor   = args[0];
    options = args[1] || {};
  } else {
     
    cstor = function() { };
    options = args[0] || {};
  }
  return build(cstor as unknown as GenericConstructor, options);
}

/**
 * build builds the eventual state machine class. If a constructor is fed, then the state
 * machine class is going to inherit it and return the new class with the constructor taking
 * in the arguments for the parent constructor, if the argument is an object.
 * @param cstor
 * @param initOptions
 */
function build<T>(cstor?: GenericConstructor | Record<string, unknown> | undefined, initOptions?: Options): StateMachineClass<T & IStateMachine> {

  class EmptyClass {}

  let chosenBaseClass: GenericConstructor = EmptyClass as unknown as GenericConstructor;
  if (typeof cstor === 'function') {
    // assume it's a constructor
    chosenBaseClass  = cstor;
  } else if (typeof cstor === 'object') {
    chosenBaseClass = EmptyClass as unknown as GenericConstructor;
  } else if (cstor !== undefined) {
    throw Error(`only object and constructor allowed, got ${typeof cstor}`);
  }

  const result = class DerivedStateMachine extends chosenBaseClass implements IStateMachine {

    public _fsm: JSM;

    public static version  = VERSION;
    public static factory  = factory;
    public static apply    = function(instance: any, options?: Options): IStateMachine {
      // Check if target is an object or an array
      if ((typeof instance !== 'object') || Array.isArray(instance))
        throw Error('StateMachine can only be applied to objects');
      
      // Merge the factory's initOptions with the provided options
      const mergedOptions = { ...initOptions, ...options };
      const cstor = build(instance, mergedOptions);
      const newStance = new cstor();
      
      return newStance;
    };
    public static defaults = {
      wildcard: '*',
      init: {
        name: 'init',
        from: 'none'
      }
    }
    // For factory
    constructor(...ctorArgs: any[]) {
      super(...ctorArgs);
      if (chosenBaseClass === EmptyClass) {
        // what's being fed is an object
        // so mixin the object's properties into this instance
        mixin(this, cstor);
      }
      let options;
      if (initOptions) {
        // when the state machine is defined using factory method,
        // the configuration of the state machine should have already
        // been fed into through the factory method
        options = initOptions;
      }
      if (chosenBaseClass === EmptyClass && ctorArgs[0] && typeof ctorArgs[0] === 'object') {
        options = ctorArgs[0]
      }
      const config = new Config(options, DerivedStateMachine);
      plugin.build(this, config);
      mixin(this, config.methods);

      config.allTransitions().forEach((transition) => {
        (this as unknown as Record<string, unknown>)[camelize(transition)] = function(this: IStateMachine, ...callArgs: any[]) {
          return this._fsm.fire(transition, callArgs)
        }
      });

      this._fsm = new JSM(this, config);
      this._fsm.init(ctorArgs.slice());
    }

    get state(): State {
      return this._fsm.state
    }

    set state(state: State) { throw Error('use transitions to change state'); }

    public is(this: IStateMachine, state: State | State[])       { return this._fsm.is(state);                        }
    public can(this: IStateMachine, transition: string, ...args: any[])          { return this._fsm.can(transition, ...args);          }
    public cannot(this: IStateMachine, transition: string, ...args: any[])       { return this._fsm.cannot(transition, ...args);       }
     
    public observe(this: IStateMachine, ...observerArgs: any[])  { return this._fsm.observe(observerArgs);            }
    public transitions(this: IStateMachine)                      { return this._fsm.transitions();                    }
    public allTransitions(this: IStateMachine)                   { return this._fsm.allTransitions();                 }
    public allStates(this: IStateMachine)                        { return this._fsm.allStates();                      }
    public onInvalidTransition(this: IStateMachine, t: string, from: string, to: string, args?: any | any[]) { return this._fsm.onInvalidTransition(t, from, to, args); }
    public onPendingTransition(this: IStateMachine, t: string, from: string, to: string, args?: any | any[]) { return this._fsm.onPendingTransition(t, from, to, args); }
  }
  
  // Cast to satisfy the generic return type - the runtime behavior is correct
  // even though TypeScript cannot verify that DerivedStateMachine satisfies T & IStateMachine
  return result as unknown as StateMachineClass<T & IStateMachine>;
}

const StateMachine = build({});
export default StateMachine;