/// <reference types="jest" />
/**
 * Regression oracle for rule R-oracle-no-src-bug-185-async-false-not-cancels-001:
 * Lifecycle observers assíncronos que resolvem sua Promise com false devem
 * cancelar a transição, igual ao comportamento síncrono.
 * 
 * This oracle cites rule: R-oracle-no-src-bug-185-async-false-not-cancels-001
 */
import StateMachine from '../src/app/app';

describe('Bug #185 - Async false não cancela transição', () => {
  
  test('Promise que resolve com false cancela a transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeGo: async function() {
          await new Promise(resolve => setTimeout(resolve, 10));
          return false; // Should cancel the transition
        }
      }
    });

    const result = await (fsm as any).go();
    
    expect(result).toBe(false);
    expect(fsm.state).toBe('A'); // State should not change
  });

  test('Promise que resolve com true continua a transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeGo: async function() {
          await new Promise(resolve => setTimeout(resolve, 10));
          return true; // Should continue the transition
        }
      }
    });

    const result = await (fsm as any).go();
    
    expect(result).toBe(true);
    expect(fsm.state).toBe('B'); // State should change
  });

  test('Promise que resolve com undefined continua a transição', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeGo: async function() {
          await new Promise(resolve => setTimeout(resolve, 10));
          // Returns undefined (no explicit return)
        }
      }
    });

    const result = await (fsm as any).go();
    
    expect(result).toBe(true);
    expect(fsm.state).toBe('B'); // State should change
  });

  test('Múltiplos observers async - primeiro retorna false cancela', async () => {
    let secondObserverCalled = false;
    
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeGo: async function() {
          await new Promise(resolve => setTimeout(resolve, 10));
          return false; // Should cancel
        },
        onGo: async function() {
          secondObserverCalled = true;
          return true;
        }
      }
    });

    const result = await (fsm as any).go();
    
    expect(result).toBe(false);
    expect(fsm.state).toBe('A');
    expect(secondObserverCalled).toBe(false); // Second observer should not be called
  });

  test('Handler síncrono que retorna false ainda funciona', () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeGo: function() {
          return false; // Sync behavior should still work
        }
      }
    });

    const result = (fsm as any).go();
    
    expect(result).toBe(false);
    expect(fsm.state).toBe('A');
  });

  test('Mix de observers sync e async - onBefore cancela antes do doTransit', async () => {
    const fsm = new StateMachine({
      init: 'A',
      transitions: [
        { name: 'go', from: 'A', to: 'B' }
      ],
      methods: {
        onBeforeGo: async function() {
          await new Promise(resolve => setTimeout(resolve, 10));
          return false; // Async observer in onBefore cancels before doTransit
        },
        onGo: function() {
          // This should not be called if onBeforeGo cancels
          return true;
        }
      }
    });

    const result = await (fsm as any).go();
    
    expect(result).toBe(false);
    expect(fsm.state).toBe('A'); // Should be cancelled by async onBefore observer
  });
});
