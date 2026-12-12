import { expect, it } from 'vitest';
import { apiOrigin } from './api-origin';

// doc 10 §4 puts /api/v1 in the variable; the generated client paths already start with it
it('apiOrigin_dropsTheVersionPrefix', () => {
  expect(apiOrigin('http://api:8080/api/v1')).toBe('http://api:8080');
  expect(apiOrigin('http://api:8080/api/v1/')).toBe('http://api:8080');
  expect(apiOrigin('/api/v1')).toBe('');
  expect(apiOrigin(undefined)).toBe('');
});
