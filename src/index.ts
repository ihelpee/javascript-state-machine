import StateMachine from './app/app';
import plugins from './plugins';
import * as plugin from './plugin';
import * as util from './util';
import { VERSION } from './version';

export * from './config/config.types';
export * from './app/app.types';
export * from './jsm.types';
export * from './plugin.type';
export * from './core.types';
export * from './version';
export { defineMachine } from './define';
export type { DefinedMachine } from './define';

export { StateMachine, plugins, plugin, util, VERSION };
export default StateMachine;
