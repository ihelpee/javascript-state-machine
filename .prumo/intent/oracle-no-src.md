---
id: iart_01m9kat5f01cc2z11en4va34qa
author: Alex Gotardi <a@ihelpee.com>
status: approved
---

# Especificação de Intenção: ORACLE NO SRC

Documento derivado via Prumo Architectural Interview em 2026-12-02.

## Decisão e Autoridade Semântica
- **Diretriz Aprovada:** Sim, estabelecer contratos congelados e isolamento de oráculos sob .prumo/
- **Notas de Contexto:** Aprovado via prumo interview (architecture); regras de domínio aprovadas pelo owner na entrevista de gaps de 2026-12-02. A lei de isolamento (oráculo nunca importa `src/`) é o check `oracle-isolation` do core — não requer invariante de projeto

## Regras Invioláveis

1. **Transições inválidas falham sem alterar o estado.**
   <!-- prumo:rule id="R-fsm-001" -->
   Um `fire()` de uma transição que não existe a partir do estado atual lança erro
   (via `onInvalidTransition`) e `fsm.state` permanece inalterado.
   - Exemplo: máquina `solid → liquid` via `melt`; `fsm.freeze()` a partir de `solid` lança e `fsm.is('solid')` continua verdadeiro.
   - Contra-exemplo: chamar `fsm.fire('freeze')` e seguir o fluxo como se o estado tivesse mudado.

2. **A fábrica aceita apenas objeto ou função-construtora.**
   <!-- prumo:rule id="R-app-001" -->
   `apply`/`factory` rejeitam qualquer outro tipo com o erro
   "StateMachine can only be applied to objects".
   - Exemplo: `StateMachine({ transitions: [...] })` (objeto) e `StateMachine(MyClass, opts)` (construtora) funcionam.
   - Contra-exemplo: `StateMachine('solid')` (string) lança erro em vez de criar máquina.

3. **Nomes reservados são rejeitados na configuração.**
   <!-- prumo:rule id="R-config-001" -->
   Uma transição declarada com nome da lista `RESERVED_NAMES` (`_fsm`, `state`, `is`,
   `can`, `cannot`, `observe`, `transitions`, ...) é rejeitada, protegendo a
   superfície pública da instância.
   - Exemplo: `transitions: [{ name: 'state', from: 'a', to: 'b' }]` falha na construção.
   - Contra-exemplo: transição `state` silenciosamente sobrescreve `fsm.state`.

4. **O histórico do plugin history respeita o limite `max`.**
   <!-- prumo:rule id="R-plugins-001" -->
   O array de estados passados nunca excede `max` (padrão `DEFAULT_MAX_HISTORY = 1000`);
   ao ultrapassar, o estado mais antigo é descartado; `0`/`null` desabilita o limite.
   - Exemplo: máquina com `max: 3` que atravessa 5 estados mantém no máximo 3 em `past`.
   - Contra-exemplo: máquina de longa duração cresce sem limite e esgota memória.
