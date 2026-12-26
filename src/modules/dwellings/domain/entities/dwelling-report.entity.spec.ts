import { describe, expect, it } from 'vitest';
import { DwellingReport } from './dwelling-report.entity.js';

describe('DwellingReport', () => {
  it('trims descriptions and omits blank optional descriptions', () => {
    const report = DwellingReport.create({
      dwellingId: '66f000000000000000000001',
      dwellingOwner: { id: 'owner-1' },
      reporter: { id: 'reporter-1' },
      reason: 'OTROS',
      description: '  Revisar  ',
    }).toPrimitives();

    expect(report.description).toBe('Revisar');
    expect(report.createdAt).toBeInstanceOf(Date);
    expect(
      DwellingReport.create({
        dwellingId: '66f000000000000000000001',
        dwellingOwner: { id: 'owner-1' },
        reporter: { id: 'reporter-1' },
        reason: 'OTROS',
        description: '   ',
      }).toPrimitives().description,
    ).toBeUndefined();
  });

  it('rejects descriptions longer than the mobile contract allows', () => {
    expect(() => DwellingReport.create({
      dwellingId: '66f000000000000000000001',
      dwellingOwner: { id: 'owner-1' },
      reporter: { id: 'reporter-1' },
      reason: 'OTROS',
      description: 'x'.repeat(1001),
    })).toThrow('1000');
  });
});
