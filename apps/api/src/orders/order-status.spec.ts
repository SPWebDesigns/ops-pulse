import { canTransition, ORDER_TRANSITIONS } from './order-status.js';
import type { OrderStatus } from '../database/schema.js';

describe('order status state machine', () => {
  it.each<[OrderStatus, OrderStatus, boolean]>([
    ['pending', 'paid', true],
    ['pending', 'cancelled', true],
    ['pending', 'shipped', false],
    ['paid', 'shipped', true],
    ['shipped', 'delivered', true],
    ['delivered', 'refunded', true],
    ['delivered', 'pending', false],
    ['cancelled', 'paid', false],
  ])('%s → %s is %s', (from, to, expected) => {
    expect(canTransition(from, to)).toBe(expected);
  });

  it('treats cancelled and refunded as terminal', () => {
    expect(ORDER_TRANSITIONS.cancelled).toHaveLength(0);
    expect(ORDER_TRANSITIONS.refunded).toHaveLength(0);
  });

  it('never allows a transition to the same status', () => {
    for (const [from, targets] of Object.entries(ORDER_TRANSITIONS)) {
      expect(targets).not.toContain(from);
    }
  });
});
