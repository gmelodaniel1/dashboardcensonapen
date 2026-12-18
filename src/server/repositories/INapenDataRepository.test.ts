import { describe, expect, it } from 'vitest';

import { RepositoryError } from './INapenDataRepository';

describe('RepositoryError', () => {
  it('preserva name, message e cause', () => {
    const cause = new Error('falha original');
    const error = new RepositoryError('planilha indisponível', { cause });
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(RepositoryError);
    expect(error.name).toBe('RepositoryError');
    expect(error.message).toBe('planilha indisponível');
    expect(error.cause).toBe(cause);
  });

  it('funciona sem cause', () => {
    expect(new RepositoryError('x').cause).toBeUndefined();
  });
});
