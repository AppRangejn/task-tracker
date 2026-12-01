import { registerAs } from '@nestjs/config';
import { JWT_SECRET_MIN_LENGTH } from '../common/constants';

export default registerAs('jwt', () => {
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;
  const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN;
  const refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN;

  if (
    !accessSecret ||
    !refreshSecret ||
    !accessExpiresIn ||
    !refreshExpiresIn
  ) {
    throw new Error('All JWT_* variables must be defined in .env');
  }
  if (
    accessSecret.length < JWT_SECRET_MIN_LENGTH ||
    refreshSecret.length < JWT_SECRET_MIN_LENGTH ||
    accessSecret === refreshSecret
  ) {
    throw new Error(
      `JWT access and refresh secrets must be distinct and at least ${JWT_SECRET_MIN_LENGTH} characters`,
    );
  }
  const validExpiry = /^\d+(?:\.\d+)?(?:ms|s|m|h|d|w|y)$/;
  if (
    !validExpiry.test(accessExpiresIn) ||
    !validExpiry.test(refreshExpiresIn)
  ) {
    throw new Error('JWT expiration values must use a supported duration unit');
  }

  return {
    accessSecret,
    refreshSecret,
    accessExpiresIn,
    refreshExpiresIn,
  };
});
