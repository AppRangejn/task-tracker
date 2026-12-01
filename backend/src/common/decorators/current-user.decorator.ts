import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserResponseDto } from '../../modules/users/dto/user-response.dto';

/** Returns the user attached to the request by JwtStrategy.validate(). */
export const CurrentUser = createParamDecorator(
  (data: keyof UserResponseDto | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user?: UserResponseDto }>();
    const user = request.user;

    return data ? user?.[data] : user;
  },
);
