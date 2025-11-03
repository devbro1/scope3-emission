import { z } from 'zod'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load valid domains from VALID_DOMAINS.txt file
const validDomainsPath = join(process.cwd(), 'VALID_DOMAINS.txt')
const validDomainsContent = readFileSync(validDomainsPath, 'utf-8')
const VALID_DOMAINS = validDomainsContent
  .split('\n')
  .map((domain) => domain.trim())
  .filter(Boolean)

// Zod validation schema for query parameters
export const queryParamsSchemaDay = z.object({
  domain: z
    .string()
    .min(1, 'Domain is required')
    .refine(
      (domain) => VALID_DOMAINS.includes(domain),
      { message: 'Domain is not in the list of valid domains' }
    ),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format in the past')
    .refine(
      (dateStr) => {
        const date = new Date(dateStr);

        return date.getTime() < (new Date()).getTime();
      },
      { message: 'Date must be a valid date' }
    ),
})

export const queryParamsSchemaWeek = z.object({
  domain: z
    .string()
    .min(1, 'Domain is required')
    .refine(
      (domain) => VALID_DOMAINS.includes(domain),
      { message: 'Domain is not in the list of valid domains' }
    ),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format in the past')
    .refine(
      (dateStr) => {
        const date = new Date(dateStr);

        return date.getTime() < (new Date()).getTime() - 7 * 24 * 60 * 60 * 1000;
      },
      { message: 'Date must be a valid date' }
    ),
})

export const queryParamsSchemaMonth = z.object({
  domain: z
    .string()
    .min(1, 'Domain is required')
    .refine(
      (domain) => VALID_DOMAINS.includes(domain),
      { message: 'Domain is not in the list of valid domains' }
    ),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Date must be in YYYY-MM format in the past')
    .refine(
      (dateStr) => {
        const date = new Date(dateStr + '-01')

        return date < new Date();
      },
      { message: 'Date must be a valid date' }
    ),
})