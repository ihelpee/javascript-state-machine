import mixin from './util/mixin';
import Exception from './util/exception';
import * as plugin from './plugin'
import Config from './config/config';
import {LifecycleContext} from "./core.types";
import {EventItem, EventObserverQueue, IFsm, Observer} from "./jsm.types";
import {State} from "./core.types";

const UNOBSERVED: EventItem = {
  event: null,
  observers: [],
};

class JSM implements IFsm {
  public context: any;
  public config: Config;
  public state: State;
  public observers: Observer[];

  private pending: boolean;

  /** per-event cache of interested observers, invalidated on observe() */
  private observerCache: Map<string, Record<string, any>[]> | null;

  constructor(context: any, config: Config) {
    this.context = context;
    this.config    = config;
    this.state     = config.init.from;
    this.observers = [context];

    this.pending = false;
    this.observerCache = null;
  }

  public init(args: any[]): boolean | Promise<boolean> | undefined {
    mixin(this.context, this.config.data.apply(this.context, args));
    plugin.hook(this, 'init');
    if (this.config.init.active)
      return this.fire(this.config.init.name, []);
  }

  /**
   * is verifies the state of the machine
   * @param {string|string[]} state the state name to be verified, or a list of states that
   *        may contain the state of the machine
   * @returns {boolean} verification result
   */
  public is(state: string|string[]): boolean {
    return Array.isArray(state) ?
      (state.indexOf(this.state) >= 0) :
      (this.state === state);
  }

  /**
   * isPending checks if the machine is pending a transition
   * @returns {boolean}
   */
  public isPending(): boolean { return this.pending; }

  /**
   * can queries if the transition can be executed. If the machine state is pending,
   * then no, otherwise, seeks if the transition is allowed depending on the current
   * state of the machine.
   *
   * This is a query method and must never throw: if the transition resolves its
   * destination through a function that throws when probed (e.g. it requires
   * arguments), can() reports false instead of propagating the error. Note that
   * for conditional transitions (`to` as a function) the function IS evaluated
   * during this query, so pass the same arguments you would pass to the
   * transition itself when the destination depends on them.
   * @param transition the transition name
   * @param args optional arguments forwarded to a conditional `to` function
   * @returns {boolean} verification result
   */
  public can(transition: string, ...args: any[]): boolean {
    if (this.isPending())
      return false;

    const entry = this.config.transitionFor(this.state, transition);
    // no mapping for the current state: transition is simply not available
    if (!entry)
      return false;

    // static destination: no user code runs, no failure possible
    const to = entry.to;
    if (to === undefined || to === null)
      return false;
    if (typeof to !== 'function')
      return true;

    // conditional destination: probe the function, treating a throw as "not available"
    try {
      const destination = to.apply(this.context, args);
      return destination !== undefined && destination !== null;
    } catch {
      // the condition function requires arguments or is not probe-safe;
      // treat the transition as unavailable rather than throwing from a query
      return false;
    }
  }

  /**
   * cannot does the opposite of can, see there for details.
   * @param transition the transition name
   * @param args optional arguments forwarded to a conditional `to` function
   * @returns {boolean} verification result
   */
  public cannot(transition: string, ...args: any[]): boolean {
    return !this.can(transition, ...args);
  }

  /** allStates returns all the potential states that
   * exist inside the state machine.
   * @returns {string[]} the list of states
   */
  public allStates(): string[] {
    return this.config.allStates();
  }

  /** allTransitions returns all the potential transitions that
   * exist inside the state machine.
   * @returns {string[]} the list of transitions
   */
  public allTransitions(): string[] {
    return this.config.allTransitions();
  }

  /**
   * transitions retrieves the list of transitions allowed for the current state
   * @returns {string[]} the list of transitions
   */
  public transitions(): string[] {
    return this.config.transitionsFor(this.state);
  }

  /**
   * seek finds the "to" destination of a given transition.
   * @param {string} transition the transition name
   * @param {any | any[]=} args the arguments received from when user executes the transition (Optional).
   * @private
   */
  private seek(transition: string, args?: any | any[]): any | Promise<string | undefined> {
    const { wildcard } = this.config.defaults;
    const entry = this.config.transitionFor(this.state, transition);
    const to = entry && entry.to;

    if (typeof to === 'function') {
      return to.apply(this.context, args);
    } else if (to === wildcard)
      return this.state;
    else
      return to;
  }

  /**
   * fire executes a transition, running the full lifecycle observer chain.
   *
   * Return contract (kept for backward compatibility, now precisely typed):
   * - `true` when the transition completed synchronously;
   * - `false` when a lifecycle observer halted it by returning `false`;
   * - a `Promise<boolean>` settling with the same values when any lifecycle
   *   observer is asynchronous.
   *
   * Note: the synchronous shape is the historical contract that synchronous
   * consumers rely on (`if (fsm.go()) ...`). When any observer in the chain is
   * async, the returned value is always a Promise and should be awaited.
   *
   * Invalid transitions and transitions fired while another one is still in
   * progress throw through `onInvalidTransition` / `onPendingTransition`.
   *
   * @param transition the transition name
   * @param args arguments forwarded to the lifecycle observers
   * @returns {boolean | Promise<boolean>} transition outcome, see above
   */
  public fire(transition: string, args?: any | any[]): boolean | Promise<boolean> {
    // normalize: callers may pass varargs or a single array; observers always
    // receive (lifecycle, ...userArgs) spread, never a nested array
    if (Array.isArray(args) && args.length > 0 && Array.isArray(args[0])) {
      args = args[0];
    }
    const toDestination = this.seek(transition, args);
    if (toDestination && typeof (toDestination as Promise<any>).then === 'function') {
      return Promise.resolve(toDestination).then((output: any) => this.transit(transition, this.state, output, args));
    }
    return this.transit(transition, this.state, toDestination, args);
  }

  /**
   * transit triggers a transition.
   * At this point, the "to" destination is already determined.
   * 1. Check if the transition will lead to a change of state.
   * 2. Make sure the "to" destination is valid.
   * 3. Make sure there is not an ongoing transition.
   * 4. Flag the JSM as there is a transition ongoing.
   * 5. If the "to" destination does not exist in JSM's internal lookup, add the new state.
   * 6. Trigger the transition by returning a function that runs the whole lifecycle.
   * @param transition the transition name
   * @param from the original state
   * @param {string | undefined} to the "to" destination
   * @param {any | any[]=} args the arguments received from when user executes the transition (Optional).
   * @private
   */
  private transit(transition: string, from: string, to: string | undefined, args?: any | any[]) {
    const { lifecycle } = this.config;

    let changed;
    if ("observeUnchangedState" in this.config.options) {
      changed = this.config.options.observeUnchangedState || (from !== to);
    } else {
      changed = from !== to;
    }

    if (!to)
      return this.context.onInvalidTransition(transition, from, to, args);

    if (this.isPending())
      return this.context.onPendingTransition(transition, from, to, args);

    this.config.addState(to);  // might need to add this state if it's unknown (e.g. conditional transition or goto)

    this.beginTransit();

    const lifeCycleContext: LifecycleContext = {
      transition: transition,
      from:       from,
      to:         to,
      fsm:        this.context,
      event:      null,
    };
    args.unshift(lifeCycleContext);      // this context will be passed to each lifecycle event observer

    return this.observeEvents([
      this.observersForEvent(lifecycle.onBefore.transition /* onBeforeTransition */),
      this.observersForEvent(lifecycle.onBefore[transition] /* onBefore[Transition] */),
      changed ? this.observersForEvent(lifecycle.onLeave.state /* onLeaveState */) : UNOBSERVED,
      changed ? this.observersForEvent(lifecycle.onLeave[from] /* onLeave[FromState] */) : UNOBSERVED,
      this.observersForEvent(lifecycle.on.transition /* on[Transition] */),
      changed ? { event: 'doTransit', observers: [ this ] } : UNOBSERVED,
      changed ? this.observersForEvent(lifecycle.onEnter.state /* onEnterState */) : UNOBSERVED,
      changed ? this.observersForEvent(lifecycle.onEnter[to] /* onEnter[ToState] */) : UNOBSERVED,
      changed ? this.observersForEvent(lifecycle.on[to] /* on[ToState] */) : UNOBSERVED,
      this.observersForEvent(lifecycle.onAfter.transition /* onAfterTransition */),
      this.observersForEvent(lifecycle.onAfter[transition] /* onAfter[Transition] */),
      this.observersForEvent(lifecycle.on[transition] /* on[Transition] */)
    ], args);
  }

  /**
   * beginTransit flags the pending property to true to indicate
   * there is an ongoing transition.
   * @private
   */
  private beginTransit(): void { this.pending = true; }

  /**
   * endTransit flags the pending property to false to indicate
   * the transition is done or stopped during a transition.
   * @param {boolean} result true - transition is done, false - transition is stopped
   * @returns {boolean} the result
   * @private
   */
  private endTransit(result: boolean): boolean { this.pending = false; return result; }

  /**
   * failTransit flags the pending property to false to
   * indicate the transition is stopped because there is an error during transiton.
   * @param {Error} result error when transition failed
   * @returns {Error} the result
   * @private
   */
  private failTransit(result: Error): never { this.pending = false; throw result; }

  private doTransit(lifecycle: LifecycleContext) { this.state = lifecycle.to; }

  /**
   * observe attaches an observer to the list of observers.
   * If the number of arguments is 2, the first would be
   * the lifecycle name, second would be the observer. If
   * the number of arguments is 1, then the observer should be
   * an object with the lifecycle as key, the observer function
   * as the value.
   * @param args
   */
  /**
   * observe attaches an observer to the list of observers.
   * If the number of arguments is 2, the first would be
   * the lifecycle name, second would be the observer. If
   * the number of arguments is 1, then the observer should be
   * an object with the lifecycle as key, the observer function
   * as the value. Any other shape is rejected with a clear error
   * instead of being silently swallowed.
   * @param args
   */
  public observe(args: any[] | IArguments) {
    if (args.length === 2) {
      const [event, observer] = args;
      if (typeof event !== 'string' || event.length === 0)
        throw new Exception('observe: the event name must be a non-empty string', event);
      if (typeof observer !== 'function')
        throw new Exception('observe: the observer for "' + event + '" must be a function', event);
      const entry: Record<string, any> = {};
      entry[event] = observer;
      this.observers.push(entry);
      this.invalidateObserverCache();
    }
    else if (args.length === 1) {
      const observer = args[0];
      if (typeof observer !== 'object' || observer === null)
        throw new Exception('observe: the observer must be an object keyed by lifecycle event', observer);
      this.observers.push(observer);
      this.invalidateObserverCache();
    }
    else {
      throw new Exception('observe: expected (event, callback) or (observerObject), got ' + args.length + ' arguments');
    }
  }

  /**
   * invalidateObserverCache drops the per-event observer cache. Called whenever
   * a new observer is attached, so dynamically added observers are honored.
   * @private
   */
  private invalidateObserverCache(): void {
    this.observerCache = null;
  }

  /**
   * observersForEvent returns the list of observers interested in the given
   * event. The scan of the observer list is cached per event name and
   * invalidated when observers change; the queue handed to observeEvents is a
   * copy, because observeEvents consumes it with shift() as it runs.
   * @param {string} event the event name
   * @returns {EventItem} the event and a fresh queue of its observers
   * @private
   */
  private observersForEvent(event: string): EventItem {
    if (!this.observerCache)
      this.observerCache = new Map<string, Record<string, any>[]>();

    let subscribers = this.observerCache.get(event);
    if (!subscribers) {
      subscribers = (this.observers as unknown as Record<string, any>[]).filter((observer) => observer[event]);
      this.observerCache.set(event, subscribers);
    }

    return {
      event,
      observers: subscribers.slice(),
      pluggable: true,
    };
  }

  /**
   * observeEvents
   * @param eventQueue the event queue that contains the list of observers
   * @param args
   * @param previousEvent
   * @param previousResult
   * @private
   */
  private observeEvents(eventQueue: EventObserverQueue, args: [LifecycleContext, ...any], previousEvent?: string | null | undefined, previousResult?: undefined | boolean): any {
    // Recursively dequeue the event queue

    // Stopping condition
    if (eventQueue.length === 0) {
      return this.endTransit(previousResult === undefined ? true : previousResult);
    }

    // Initial
    const { event: eventName, observers, pluggable } = eventQueue[0];

    // Add eventName to the LifeCycleContext
    args[0].event = eventName;
    if (eventName && pluggable && eventName !== previousEvent)
      // Execute the plugins attached to the state machine
      // console.log(args);
      plugin.hook(this, 'lifecycle', args);

    // Execute the observer functions
    if (observers.length == 0) {
      eventQueue.shift();
      // Dequeue
      return this.observeEvents(eventQueue, args, eventName, previousResult);
    } else {
      // Get the first observer
      const observer = observers.shift();

      // Execute the observer
      if (eventName) {
        // A synchronous throw from an observer must clear the pending flag
        // before propagating (same contract as the async path via
        // failTransit), otherwise the machine stays stuck "pending" and
        // every later transition reports onPendingTransition (#171 sync twin)
        let result: any;
        try {
          result = observer[eventName](...args);
        } catch (error: any) {
          this.failTransit(error);
        }

        if (result && typeof result.then === 'function') {
          // result is a Promise
          return result.then((resolvedValue: any) => {
            // If the promise resolved with false, halt the transition (same as sync behavior)
            if (resolvedValue === false) {
              return this.endTransit(false);
            }
            // Otherwise continue with the event queue, passing the resolved value
            return this.observeEvents(eventQueue, args, eventName, resolvedValue);
          }).catch(this.failTransit.bind(this))
        } else if (result === false) {
          // Halt the transition
          return this.endTransit(false);
        } else {
          return this.observeEvents(eventQueue, args, eventName, result);
        }
      }
    }
  }

  /**
   * onInvalidTransition throws an error when the to destination is invalid
   * @param {JSM} this the JSM context (internal)
   * @param {string} transition the transition name
   * @param {string} from the original state
   * @param {string|undefined} to anything that is not an non-empty string
   * @param {any | any[]=} args the arguments received from when user executes the transition (Optional).
   */
  public onInvalidTransition(this: JSM, transition: string, from: string, to: string, _args?: any | any[]): Exception {
    throw new Exception("transition is invalid in current state", transition, from, to, this.state);
  }

  /**
   * onPendingTransition throws an error when there is a transition trying to be fired when
   * there is already an ongoing transition.
   * @param {JSM} this the JSM context (internal)
   * @param {string} transition the transition name
   * @param {string} from the original state
   * @param {string|undefined} to anything that is not an non-empty string
   * @param {any | any[]=} args the arguments received from when user executes the transition (Optional).
   */
  public onPendingTransition(this: JSM, transition: string, from: string, to: string, _args?: any | any[]): Exception {
    throw new Exception("transition is invalid while previous transition is still in progress", transition, from, to, this.state);
  }
}

export default JSM;
