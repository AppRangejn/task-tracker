export const FIELD_LIMITS = {
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 72,
  nameMin: 2,
  userNameMax: 50,
  workspaceNameMax: 60,
  projectNameMax: 80,
  projectDescriptionMax: 500,
  taskTitleMax: 150,
  taskDescriptionMax: 2000,
  commentMax: 1000,
} as const;

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
