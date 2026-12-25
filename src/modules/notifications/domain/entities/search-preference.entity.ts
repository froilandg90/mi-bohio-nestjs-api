export type SearchPreferenceProps = Record<string, unknown> & {
  id: string;
};

const DEFAULT_NOTIFICATION_WINDOWS = [
  { period: 'MORNING', startTime: '01:00', endTime: '11:59' },
];

export class SearchPreference {
  private constructor(private readonly props: SearchPreferenceProps) {}

  static reconstitute(props: SearchPreferenceProps): SearchPreference {
    return new SearchPreference({ ...props });
  }

  toPrimitives(referenceDate = new Date()): SearchPreferenceProps {
    const result: SearchPreferenceProps = {
      ...this.props,
      provinces: Array.isArray(this.props.provinces)
        ? this.props.provinces
        : [],
      towns: Array.isArray(this.props.towns) ? this.props.towns : [],
      categories: Array.isArray(this.props.categories)
        ? this.props.categories
        : [],
      notificationWindows:
        Array.isArray(this.props.notificationWindows) &&
          this.props.notificationWindows.length > 0
          ? this.props.notificationWindows
          : DEFAULT_NOTIFICATION_WINDOWS.map((window) => ({ ...window })),
    };

    const paidExpiresAt = asDate(this.props.paidExpiresAt);
    if (
      result.status === 'ACTIVE' &&
      paidExpiresAt &&
      paidExpiresAt.getTime() < referenceDate.getTime()
    ) {
      result.status = 'EXPIRED';
    }

    return result;
  }
}

function asDate(value: unknown): Date | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsedDate = new Date(value);
    return Number.isNaN(parsedDate.getTime()) ? undefined : parsedDate;
  }
  return undefined;
}
