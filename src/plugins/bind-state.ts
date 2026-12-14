import { Plugin } from '../plugin.type';
import { LifecycleContext } from '../core.types';
import Exception from '../util/exception';

/**
 * Options for the `bindState` plugin: the plugin copies the machine state
 * into `target[field]` after every successful transition, and keeps a
 * snapshot of the last synced value for stale-state detection.
 */
export type BindStateOptions = {
  /** Object that holds the bound state field (any object works). */
  target: Record<string, any>;
  /** Name of the field on `target` that receives the machine state. */
  field: string;
};

/**
 * bindState copies the machine state into a target field.
 *
 * The initial snapshot is captured at init from the current value of
 * `target[field]`; init never writes into the target. After each successful
 * transition the plugin writes the new state into the target and refreshes
 * the snapshot. `assertCurrent(value)` throws the library `Exception` when
 * `value` differs from the last synced snapshot (stale binding, e.g. the
 * target changed from outside); `rebind()` reloads the snapshot from the
 * current target value.
 */
export default function(options: BindStateOptions): Plugin {
  if (!options || typeof options !== 'object') {
    throw new Error('bindState: options object with { target, field } is required');
  }
  const { target, field } = options;
  if (!target || typeof target !== 'object') {
    throw new Error('bindState: options.target must be an object');
  }
  if (typeof field !== 'string' || field.length === 0) {
    throw new Error('bindState: options.field must be a non-empty string');
  }

  // last synced state value: init captures target[field] as-is, without
  // writing into the target (R-plugins-003)
  let snapshot: unknown;

  const plugin: Plugin = {
    init() {
      snapshot = target[field];
    },

    // onEnterState runs after doTransit, so the machine state already
    // changed: a cancelled or rejected transition never reaches this point
    // (R-plugins-003)
    lifecycle(_instance: any, lifecycle: LifecycleContext) {
      if (lifecycle.event === 'onEnterState') {
        snapshot = lifecycle.to;
        target[field] = lifecycle.to;
      }
    },

    methods: {
      /**
       * assertCurrent throws the library Exception when the binding is
       * stale: the given value differs from the last synced snapshot, or the
       * snapshot differs from the live target field (the target changed from
       * outside). The check never mutates the machine nor the target
       * (R-plugins-004).
       */
      assertCurrent(this: any, value: unknown): void {
        const stale = value !== snapshot || snapshot !== target[field];
        if (stale) {
          throw new Exception(
            'bindState: target field is stale',
            undefined,
            undefined,
            undefined,
            this._fsm ? this._fsm.state : undefined
          );
        }
      },

      /**
       * rebind reloads the snapshot from the current target value, clearing
       * the stale flag after an external change (R-plugins-004).
       */
      rebind(this: any): void {
        snapshot = target[field];
      },
    },
  };

  return plugin;
}
