import {Options} from './config/config.types';
import {State, Transition} from './core.types';
import StateMachineBase from './app/app';
import {IStateMachine} from './app/app.types';

/**
 * One method per transition name, returning the standard fire() contract.
 */
export type TransitionMethods<TTransitions extends readonly Transition[]> = {
  [K in TTransitions[number]['name'] & string]: (
    ...args: any[]
  ) => boolean | Promise<boolean>;
};

/**
 * Collect every state name mentioned in the transition list:
 * - `from` may be a state, an array of states or the '*' wildcard;
 * - `to` may be a state or a function (then it contributes nothing);
 * - the implicit 'none' initial state is always included.
 *
 * When the transitions type is wide (`Transition[]`, e.g. the array was not
 * declared `as const`), no literals can be trusted and the state falls back
 * to the generic `State` (string).
 */
type IsWideArray<T extends readonly unknown[]> = number extends T['length'] ? true : false;

type FromStates<T> = T extends { from: infer F }
  ? F extends string
    ? F
    : F extends readonly (infer S)[]
      ? S & string
      : never
  : never;

type ToStates<T> = T extends { to: infer R }
  ? R extends string
    ? R
    : never
  : never;

export type StatesOf<TTransitions extends readonly Transition[]> =
  IsWideArray<TTransitions> extends true
    ? State
    : FromStates<TTransitions> | ToStates<TTransitions> | 'none';

export type DefinedMachine<
  TData = Record<string, unknown>,
  TTransitions extends readonly Transition[] = Transition[],
> = IStateMachine &
  TransitionMethods<TTransitions> & {
    state: StatesOf<TTransitions>;
  } & (TData extends Record<string, unknown> ? TData : Record<string, unknown>);

/**
 * Data contribution to the machine type. When TData has literal keys it is
 * intersected so its fields are typed; the default Record<string, unknown>
 * maps to an empty object type, because ANY index signature here (even
 * Record<string, never>) would re-open the door to unknown properties.
 */
type DataContribution<TData> = TData extends Record<string, never>
  ? TData
  : Record<string, never> extends TData ? Record<never, never> : TData;

/**
 * Compile-time view of a defined machine: the same shape as DefinedMachine but
 * WITHOUT the catch-all index signature, so unknown transition methods become
 * type errors. See DataContribution for how user data fields are merged.
 */
export type TypedMachine<
  TData = Record<string, unknown>,
  TTransitions extends readonly Transition[] = Transition[],
> = Pick<
  IStateMachine,
  | 'is' | 'can' | 'cannot' | 'observe' | 'transitions' | 'allTransitions'
  | 'allStates' | 'onInvalidTransition' | 'onPendingTransition' | '_fsm'
> &
  TransitionMethods<TTransitions> & {
    state: StatesOf<TTransitions>;
  } & DataContribution<TData>;

/**
 * Typed front door for defining a state machine. Wraps the dynamic core with
 * inference over the literal `transitions` array:
 *
 *   const fsm = defineMachine({
 *     init: 'solid',
 *     transitions: [
 *       { name: 'melt', from: 'solid', to: 'liquid' },
 *       { name: 'freeze', from: 'liquid', to: 'solid' },
 *     ],
 *   });
 *
 *   fsm.state        // 'solid' | 'liquid' | 'none' | string
 *   fsm.melt()       // typed method; fsm.paste() is a compile error
 *   fsm.is('solid')  // state union is accepted
 *
 * Custom methods can be declared via the TMethods generic parameter:
 *
 *   const fsm = defineMachine<MyData, MyTransitions, { custom(): void }>({
 *     init: 'a',
 *     transitions: [...],
 *     methods: { custom() { /* ... *\/ } }
 *   });
 *
 *   fsm.custom();    // typed method available
 */
export function defineMachine<
  TData = Record<string, unknown>,
  TTransitions extends readonly Transition[] = Transition[],
  TMethods extends Record<string, (...args: any[]) => any> = Record<never, never>,
>(
  options: Omit<Options, 'transitions' | 'methods'> & { 
    transitions?: TTransitions;
    methods?: TMethods & Options['methods'];
  },
): TypedMachine<TData, TTransitions> & TMethods {
  // the dynamic core performs the actual construction; the value of this
  // function is the compile-time view above
  return new (StateMachineBase as any)(options) as TypedMachine<TData, TTransitions> & TMethods;
}
