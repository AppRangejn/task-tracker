import { ValidateBy, ValidationOptions } from 'class-validator';

export const IsParsableDate = (options?: ValidationOptions) =>
  ValidateBy(
    {
      name: 'isParsableDate',
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && !Number.isNaN(new Date(value).getTime()),
        defaultMessage: (args) =>
          `${args?.property ?? 'value'} must be a date in YYYY-MM-DD or full ISO 8601 date-time format`,
      },
    },
    options,
  );
