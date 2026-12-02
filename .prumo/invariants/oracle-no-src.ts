import { rule } from '@ihelpee-ai/prumo';

export const oracle_no_src = rule('oracle-no-src')
  .message('Sim, estabelecer contratos congelados e isolamento de oráculos sob .prumo/')
  .assert(() => [])
  .build();

export default [oracle_no_src];
