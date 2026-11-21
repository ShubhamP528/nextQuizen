import { clock, formatDuration, initials, letterFor, pct, plural, roleLabel } from '../src/lib/format';

describe('format helpers', () => {
  it('shows one decimal only when needed', () => {
    expect(pct(50)).toBe('50%');
    expect(pct(66.7)).toBe('66.7%');
    expect(pct(null)).toBe('—');
  });

  it('pluralises', () => {
    expect(plural(1, 'question')).toBe('1 question');
    expect(plural(3, 'person', 'people')).toBe('3 people');
  });

  it('formats countdowns and durations', () => {
    expect(clock(599)).toBe('9:59');
    expect(clock(3725)).toBe('1:02:05');
    expect(clock(-5)).toBe('0:00');
    expect(formatDuration(65)).toBe('1m 05s');
    expect(formatDuration(null)).toBe('—');
  });

  it('builds initials and option letters', () => {
    expect(initials('Aarav Patel')).toBe('AP');
    expect(initials('')).toBe('?');
    expect(letterFor(2)).toBe('C');
  });

  it("uses the organization's role names", () => {
    const school = { admin: 'Administrator', instructor: 'Teacher', member: 'Student' };
    expect(roleLabel('instructor', school)).toBe('Teacher');
    expect(roleLabel('owner', school)).toBe('Owner');
  });
});
