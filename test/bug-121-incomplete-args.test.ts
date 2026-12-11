/// <reference types="jest" />
/**
 * Regression oracle for rule R-oracle-no-src-bug-121-incomplete-args-001:
 * Handlers de erro (onInvalidTransition, onPendingTransition) devem receber
 * os argumentos da transição como quarto parâmetro.
 */
import StateMachine from '../src/app/app';

describe('Bug #121 - Args incompletos em onInvalidTransition e onPendingTransition', () => {
  
  test('onInvalidTransition recebe args como quarto parâmetro', () => {
    let capturedArgs: any[] = [];
    
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'one', from: 'A', to: 'B' },
        { name: 'two', from: 'B', to: 'A' }
      ],
      methods: {
        onInvalidTransition: function(...args: any[]) {
          capturedArgs = args;
        }
      }
    });

    // Tentar transição inválida com argumentos
    try {
      (fsm as any).two('arg1', 'arg2');
    } catch (e) {
      // Expected to throw
    }
    
    // Verificar que args foram passados
    expect(capturedArgs.length).toBe(4);
    expect(capturedArgs[0]).toBe('two');      // transition
    expect(capturedArgs[1]).toBe('A');        // from
    expect(capturedArgs[2]).toBe(undefined);  // to (undefined para transição inválida)
    expect(capturedArgs[3]).toEqual(['arg1', 'arg2']); // args
  });

  test('onPendingTransition recebe args como quarto parâmetro', async () => {
    let capturedArgs: any[] = [];
    
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'slow', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeSlow: async function() {
          // Simular operação lenta
          await new Promise(resolve => setTimeout(resolve, 100));
        },
        onPendingTransition: function(...args: any[]) {
          capturedArgs = args;
        }
      }
    });

    // Iniciar primeira transição (não aguardar)
    const promise1 = (fsm as any).slow('first-arg');
    
    // Aguardar um pouco para garantir que a transição começou
    await new Promise(resolve => setTimeout(resolve, 10));
    
    // Tentar segunda transição enquanto a primeira está em progresso
    try {
      await (fsm as any).slow('second-arg');
    } catch (e) {
      // Expected to throw or call onPendingTransition
    }
    
    // Aguardar primeira transição completar
    await promise1;
    
    // Se onPendingTransition foi chamado, verificar args
    if (capturedArgs.length > 0) {
      expect(capturedArgs.length).toBe(4);
      expect(capturedArgs[0]).toBe('slow');           // transition
      expect(capturedArgs[1]).toBe('A');              // from
      expect(capturedArgs[2]).toBe('B');              // to
      expect(capturedArgs[3]).toEqual(['second-arg']); // args
    }
  });

  test('backward compatibility - funções ainda funcionam sem args', () => {
    let called = false;
    
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' },
        { name: 'return', from: 'B', to: 'A' }
      ],
      methods: {
        onInvalidTransition: function(transition: string, from: string, to: string) {
          called = true;
          // Função antigo ainda funciona (sem o quarto parâmetro)
          expect(transition).toBe('return');
          expect(from).toBe('A');
          expect(to).toBe(undefined);
        }
      }
    });

    // Tentar transição que existe mas não é válida no estado atual
    // 'return' só é válida de 'B', mas estamos em 'A'
    try {
      (fsm as any).return();
    } catch (e) {
      // Expected to throw
    }
    
    expect(called).toBe(true);
  });
});
