import { InvalidAppVersionPolicyError } from '../errors/app-version-policy.errors.js';

export type MobilePlatform = 'ANDROID' | 'IOS';

export interface AppRelease {
  version: string;
  build: number;
}

export interface AppVersionPolicyProps {
  platform: MobilePlatform;
  enabled: boolean;
  latest?: AppRelease;
  minimumSupported?: AppRelease;
  updateUrl?: string;
  optionalMessage?: string;
  requiredMessage?: string;
  updatedAt?: Date;
}

export class AppVersionPolicy {
  private constructor(private readonly props: AppVersionPolicyProps) {}

  static create(props: AppVersionPolicyProps): AppVersionPolicy {
    if (props.enabled) {
      if (
        !props.latest ||
        !props.minimumSupported ||
        !props.updateUrl ||
        !props.optionalMessage ||
        !props.requiredMessage
      ) {
        throw new InvalidAppVersionPolicyError(
          'La política habilitada debe incluir todos los datos de actualización',
        );
      }

      for (const release of [props.latest, props.minimumSupported]) {
        if (
          !/^\d+\.\d+\.\d+$/.test(release.version) ||
          !Number.isInteger(release.build) ||
          release.build < 1
        ) {
          throw new InvalidAppVersionPolicyError(
            'La versión debe tener formato x.y.z y el build debe ser positivo',
          );
        }
      }

      if (props.minimumSupported.build > props.latest.build) {
        throw new InvalidAppVersionPolicyError(
          'El build mínimo no puede superar el build actual',
        );
      }

      let isSecureUpdateUrl = false;
      try {
        isSecureUpdateUrl = new URL(props.updateUrl).protocol === 'https:';
      } catch {
        isSecureUpdateUrl = false;
      }

      if (!isSecureUpdateUrl) {
        throw new InvalidAppVersionPolicyError(
          'La URL de actualización debe usar HTTPS',
        );
      }

      if (
        props.optionalMessage.trim().length === 0 ||
        props.requiredMessage.trim().length === 0
      ) {
        throw new InvalidAppVersionPolicyError(
          'Los mensajes de actualización no pueden estar vacíos',
        );
      }
    }

    return new AppVersionPolicy({
      ...props,
      latest: props.latest ? { ...props.latest } : undefined,
      minimumSupported: props.minimumSupported
        ? { ...props.minimumSupported }
        : undefined,
      updatedAt: props.updatedAt ? new Date(props.updatedAt) : undefined,
    });
  }

  static reconstitute(props: AppVersionPolicyProps): AppVersionPolicy {
    return AppVersionPolicy.create(props);
  }

  toPrimitives(): AppVersionPolicyProps {
    return {
      ...this.props,
      latest: this.props.latest ? { ...this.props.latest } : undefined,
      minimumSupported: this.props.minimumSupported
        ? { ...this.props.minimumSupported }
        : undefined,
      updatedAt: this.props.updatedAt
        ? new Date(this.props.updatedAt)
        : undefined,
    };
  }
}
