export type NotificationDeliveryProps = Record<string, unknown> & {
  id: string;
};

export class NotificationDelivery {
  private constructor(private readonly props: NotificationDeliveryProps) {}

  static reconstitute(props: NotificationDeliveryProps): NotificationDelivery {
    return new NotificationDelivery({ ...props });
  }

  toPrimitives(): NotificationDeliveryProps {
    return { ...this.props };
  }
}
