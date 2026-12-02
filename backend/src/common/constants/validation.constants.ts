export const VALIDATION_LIMITS = {
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 72,
  passwordMaxBytes: 72,
  userNameMin: 2,
  userNameMax: 50,
  workspaceNameMin: 2,
  workspaceNameMax: 60,
  projectNameMin: 2,
  projectNameMax: 80,
  projectDescriptionMax: 500,
  taskTitleMin: 2,
  taskTitleMax: 150,
  taskDescriptionMax: 2000,
  commentMin: 1,
  commentMax: 1000,
  searchMax: 100,
} as const;

export const MAX_INPUT_DEPTH = 32;
