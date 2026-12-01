import { REALTIME_NAMESPACE, WS_EVENTS } from './common/constants';

export const SWAGGER_DESCRIPTION = `
REST API трекера задач.

**Авторизація.** Виконайте \`POST /api/auth/login\` (демо: \`demo@tasktracker.dev\` / \`DemoPass123!\` після seed),
натисніть **Authorize** і вставте \`accessToken\`. Коли він закінчиться, отримайте нову пару через \`POST /api/auth/refresh\`:
кожен refreshToken працює лише один раз.

**Помилки** мають єдиний формат \`ErrorResponseDto\`. Неіснуюча задача, проєкт чи коментар → 404;
workspace, у якому ви не учасник (або якого немає) → 403; дублікати → 409.

**Realtime (Socket.IO, не описується в OpenAPI).** Namespace \`${REALTIME_NAMESPACE}\`, токен у \`auth.token\`.
Клієнт надсилає \`${WS_EVENTS.joinProject} { projectId }\` і отримує \`${WS_EVENTS.joinedProject}\`.
Події кімнати: \`${WS_EVENTS.taskCreated}\`, \`${WS_EVENTS.taskUpdated}\`, \`${WS_EVENTS.taskDeleted}\`,
\`${WS_EVENTS.commentAdded}\`, \`${WS_EVENTS.commentUpdated}\`, \`${WS_EVENTS.commentDeleted}\`.
Коли користувача видаляють із workspace, він виходить із нього або workspace видаляють, сервер одразу виводить його сокети
з кімнат проєктів цього workspace і надсилає йому \`${WS_EVENTS.accessRevoked} { workspaceId, reason }\`,
де \`reason\` — \`removed\`, \`left\` або \`deleted\`.
`.trim();
