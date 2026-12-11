---
id: iart_01m9kat5f1yaqe3x5qb02arfny
author: Alex Gotardi <a@ihelpee.com>
status: approved
covers: src/app, src/config, src/plugins, src/util
---

# Especificação de Intenção: MODULE INTENTS

Derivada da entrevista de gaps de 2026-12-02 com o owner, complementando a
intent `oracle-no-src` (R-fsm-001, R-app-001, R-config-001, R-plugins-001)
com regras para os módulos restantes de `src/`.

## Regras Invioláveis

1. **Métodos de transição camelizados; setter de state bloqueado.**
   <!-- prumo:rule id="R-app-002" -->
   Cada transição declarada expõe um método `camelize(name)` na instância
   (`do_it` → `doIt`) que dispara o mesmo contrato de `fire()`;
   `fsm.state` não possui setter utilizável — atribuir lança erro e o estado
   só muda via transição bem-sucedida.
   - Exemplo: `transitions: [{ name: 'do_it', ... }]` gera `fsm.doIt()`.
   - Contra-exemplo: `fsm.state = 'b'` muda o estado sem transição.

2. **Nomes de transição validados via camelize; duplicata exata deduplica.**
   <!-- prumo:rule id="R-config-002" -->
   A validação de nome reservado compara `camelize(name)` contra a lista
   `RESERVED_NAMES`: `is`/`observe`/`_fsm` são rejeitados; `Go` e
   `state_machine` passam (não colidem). Declarações idênticas
   (mesmo `name`+`from`+`to`) são deduplicadas sem erro.
   - Exemplo: duas entradas `{ name: 'go', from: 'a', to: 'b' }` produzem
     uma única transição.
   - Contra-exemplo: transição chamada `state` sobrescreve `fsm.state`.

3. **History navega: back/forward simétricos, limites explícitos, clear não muda estado.**
   <!-- prumo:rule id="R-plugins-002" -->
   `historyBack` move o estado para o anterior empurrando o atual para
   `future`; `historyForward` desfaz; navegar além dos limites lança
   `no history`; `clearHistory` zera `past`+`future` sem alterar `state`.
   - Exemplo: a→b→c; `historyBack` → estado `b`, `future: ['c']`.
   - Contra-exemplo: `clearHistory` teleporta a máquina para o estado inicial.

4. **Util: mixin seguro, camelize previsível, Exception com contexto.**
   <!-- prumo:rule id="R-util-001" -->
   `mixin` copia apenas *own properties* e nunca `__proto__` (proteção contra
   prototype pollution); `camelize('foo_bar') → 'fooBar'` e `camelize('') → ''`;
   `Exception` preserva o contexto de transição (`name`, `transition`, `from`,
   `to`, `current`).
   - Exemplo: `mixin({}, JSON.parse('{"__proto__": {...}}'))` não polui
     `Object.prototype`.
   - Contra-exemplo: `target[key] = source[key]` sem guarda copia `__proto__`
     e corrompe todo objeto criado depois.
