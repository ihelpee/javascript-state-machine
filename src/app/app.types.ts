import JSM from "../jsm";
import {DefaultConfig, Options} from "../config";
import Exception from "../util/exception";
import {State} from "../core.types";

export interface GenericConstructor {
  new(...args: any[]): any;
}

// https://stackoverflow.com/questions/58168229/typescript-function-to-generate-a-class-implementing-an-interface
// T is kept in the signature for backward API compatibility but the class
// produced by build() is only known to implement IStateMachine
// T is kept in the signature for backward API compatibility with factory(),
// but the class produced by build() is only known to implement IStateMachine.
// The optional __type marker is how the generic stays referenced (and the
// eslint no-unused-vars rule satisfied) without affecting the runtime class.
export type StateMachineClass<T = Record<string, unknown>> = {
  new(...args: any[]): T & IStateMachine;
  version: string;
  apply(instance: any, options?: Options): IStateMachine;
  factory<T2>(...args: [T2, Options] | [Options]): StateMachineClass<T2 & IStateMachine>;
  defaults: DefaultConfig;
  __type?: T;
}
export interface IStateMachine {
  _fsm: JSM;
  state: State;
  is: (state: State | State[]) => boolean;
  can: (transition: string, ...args: any[]) => boolean;
  cannot: (transition: string, ...args: any[]) => boolean;
  observe: (...args: any[]) => void;
  transitions: () => string[];
  allTransitions: () => string[];
  allStates: () => State[];
  onInvalidTransition: (t: string, from: string, to: string, args?: any | any[]) => Exception;
  onPendingTransition: (t: string, from: string, to: string, args?: any | any[]) => Exception;
  [method: string]: any;
}

// export interface StateMachineConstructor {
//   new: (options?: Options | any) => IStateMachine;
//   version: string;
//   defaults: DefaultConfig;
//   apply(instance: any, options?: Options): StateMachine;
//   factory<T>(...args: [T, Options] | [Options]): StateMachineConstructor & T;
//   [method: string]: any;
// }