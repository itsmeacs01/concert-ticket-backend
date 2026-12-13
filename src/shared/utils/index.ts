
import { ValidationError } from 'class-validator';
import { HttpException } from '@nestjs/common';

const flattenValidationErrors = (
    errors: ValidationError[],
    prefix = '',
  ): { property: string; message: string }[] => {
    const result: { property: string; message: string }[] = [];
    for (const error of errors) {
      const property = prefix ? `${prefix}.${error.property}` : error.property;
      if (error.constraints) {
        result.push({
          property,
          message: Object.values(error.constraints).join(''),
        });
      }
      if (error.children?.length) {
        result.push(...flattenValidationErrors(error.children, property));
      }
    }
    return result;
  };



export const handleValidationErrorMessage = (errors: ValidationError[]) => {
    const transformedErrors = flattenValidationErrors(errors);
    return new HttpException(
        {
            data: null,
            statusCode: 422,
            error: true,
            errors: transformedErrors,
        },
        422,
    );
};