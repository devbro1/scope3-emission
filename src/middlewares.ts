import type { Request, Response, NextFunction } from 'express'
import { ZodType } from 'zod'

export function validateQuery<T extends ZodType>(schema: T) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const validationResult = schema.safeParse(req.query)

    if (!validationResult.success) {
      res.status(422).json({
        error: 'Validation error',
        details: validationResult.error.issues.map((issue: any) => ({
          field: issue.path.join('.') || 'query',
          message: issue.message,
          code: issue.code,
        })),
      })
      return
    }
    next()
  }
}
