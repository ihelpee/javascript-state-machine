import { Plugin } from '../plugin.type';
import { LifecycleContext } from '../core.types';
import Exception from '../util/exception';

/** Context handed to every `before`/`after` guard hook. */
export type GuardContext = {
  transition: string;
  from: string;
  to: string;
};

export type GuardHook = (ctx: GuardContext) => boolean | Promise<boolean> | void | Promise<void>;

export type ErrorFactory = (ctx: GuardContext) => Error;

/**
 * Options for the `guards` plugin: a `before` pipeline that can veto the
 * transition (sync or async) and an `after` pipeline whose errors propagate
 * to the caller instead of being swallowed.
 */
export type GuardsOptions = {
  /** Hooks that run before the transition completes. Return/resolve `false` to veto. */
  before?: GuardHook[];
  /** Hooks that run after the transition completed. Errors/rejections propagate. */
  after?: GuardHook[];
  /** Builds the error thrown when a `before` hook vetoes. Default: library Exception. */
  errorFactory?: ErrorFactory;
};

const defaultErrorFactory: ErrorFactory = (ctx) =>
  new Exception(
    'transition blocked by guard',
    ctx.transition,
    ctx.from,
    ctx.to
  );

/**
 * guards veto transitions before they complete and observe them after.
 *
 * - `before` hooks receive `{ transition, from, to }` and return a boolean or
 *   a Promise of boolean. `false` (sync or resolved) cancels the transition
 *   and throws the error given by `errorFactory`. A Promise keeps the
 *   transition pending until it resolves (library pending-transition
 *   mechanics). A rejected hook cancels the transition and propagates the
 *   rejection (R-plugins-005).
 * - `after` hooks run after the transition completes and may return void or a
 *   Promise of void. A hook that throws or rejects propagates the error to
 *   the caller; the machine state already changed at that point. The plugin
 *   never hides an error (R-plugins-006).
 */
export default function(options: GuardsOptions = {}): Plugin {
  const before = Array.isArray(options.before) ? options.before : [];
  const after = Array.isArray(options.after) ? options.after : [];
  const errorFactory = typeof options.errorFactory === 'function'
    ? options.errorFactory
    : defaultErrorFactory;

  const runBefore = (lifecycle: LifecycleContext): boolean | Promise<boolean> => {
    const ctx: GuardContext = {
      transition: lifecycle.transition,
      from: lifecycle.from,
      to: lifecycle.to,
    };
    for (const hook of before) {
      const result = hook(ctx);
      if (result && typeof (result as Promise<boolean>).then === 'function') {
        // async hook: resolve false vetoes with the factory error; a
        // rejection propagates as-is (R-plugins-005)
        return (result as Promise<boolean>).then((allowed) => {
          if (allowed === false) {
            throw errorFactory(ctx);
          }
          return true;
        });
      }
      if (result === false) {
        throw errorFactory(ctx);
      }
    }
    return true;
  };

  const runAfter = (lifecycle: LifecycleContext): void | Promise<void> => {
    const ctx: GuardContext = {
      transition: lifecycle.transition,
      from: lifecycle.from,
      to: lifecycle.to,
    };
    let chain: Promise<void> | undefined;
    for (const hook of after) {
      const result = hook(ctx);
      if (result && typeof (result as Promise<void>).then === 'function') {
        // sequential chain: each async hook waits for the previous one and
        // rejections propagate to the transition caller (R-plugins-006)
        chain = (chain ?? Promise.resolve())
          .then(() => (result as Promise<void>))
          .then(() => undefined);
      }
    }
    return chain;
  };

  const plugin: Plugin = {
    // onBeforeTransition runs at the head of the lifecycle queue: a veto
    // (false or a thrown error) stops the machine before any state change;
    // a returned Promise keeps the transition pending (R-plugins-005).
    // The implicit `init` transition is skipped: there is no user call to
    // veto, and an async guard would turn a rejected hook into an unhandled
    // rejection escaping the constructor.
    methods: {
      onBeforeTransition(lifecycle: LifecycleContext): boolean | Promise<boolean> {
        if (lifecycle.transition === 'init') return true;
        return runBefore(lifecycle);
      },

      // onAfterTransition runs after onEnterState (state already changed);
      // a returned Promise keeps the call pending until it settles, and a
      // throwing/rejecting hook propagates to the caller (R-plugins-006)
      onAfterTransition(lifecycle: LifecycleContext): void | Promise<void> {
        if (lifecycle.transition === 'init') return;
        return runAfter(lifecycle);
      },
    },
  };

  return plugin;
}
