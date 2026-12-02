export const USER_LOGGED_OUT = 'auth.user-logged-out';

export class UserLoggedOutEvent {
  constructor(readonly userId: string) {}
}
