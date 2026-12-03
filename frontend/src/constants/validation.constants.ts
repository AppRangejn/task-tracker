export const FIELD_LIMITS = {
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 72,
  passwordMaxBytes: 72,
  nameMin: 2,
  userNameMax: 50,
  workspaceNameMax: 60,
  projectNameMax: 80,
  projectDescriptionMax: 500,
  taskTitleMax: 150,
  taskDescriptionMax: 2000,
  commentMax: 1000,
  searchMax: 100,
} as const;

export const UUID_PATTERN =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;
