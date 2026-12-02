export interface JwtPayload {
  sub: string;
  email: string;
}

export interface RefreshTokenPayload extends JwtPayload {
  jti: string;
  /** Token family: all refresh tokens rotated from one login. */
  fid: string;
  exp: number;
}
