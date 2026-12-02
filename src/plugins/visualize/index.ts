import {Options} from './visualize.types';
import dotcfg from './dotcfg';
import dotify from './dotify';

export type { Options, DotEdge } from './visualize.types';

const visualize = (fsm: any, options?: Options) => dotify(dotcfg(fsm, options));

visualize.dotcfg = dotcfg;
visualize.dotify = dotify;

export default visualize;