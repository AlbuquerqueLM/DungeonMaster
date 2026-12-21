import { describe, it, expect } from 'vitest';
import { useAppStore } from './appStore';

describe('useAppStore', () => {
  it('inicia com tema escuro e permite alternar para claro', () => {
    expect(useAppStore.getState().theme).toBe('dark');

    useAppStore.getState().setTheme('light');
    expect(useAppStore.getState().theme).toBe('light');

    useAppStore.getState().setTheme('dark');
    expect(useAppStore.getState().theme).toBe('dark');
  });
});
