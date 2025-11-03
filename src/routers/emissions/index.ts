import { Router } from 'express'
import { z } from 'zod'
import { readFileSync } from 'fs'
import { join } from 'path'
import MeasureAPI from '@/services/measure/api'
import { validateQuery } from '@/middlewares'

// Load valid domains from VALID_DOMAINS.txt file
const validDomainsPath = join(process.cwd(), 'VALID_DOMAINS.txt')
const validDomainsContent = readFileSync(validDomainsPath, 'utf-8')
const VALID_DOMAINS = validDomainsContent
  .split('\n')
  .map((domain) => domain.trim())
  .filter(Boolean)

// Zod validation schema for query parameters
const queryParamsSchema = z.object({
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
        const date = new Date(dateStr)
        if (!isNaN(date.getTime())) {
          return false;
        }

        return date > new Date();
      },
      { message: 'Date must be a valid date' }
    ),
})

const queryParamsSchemaMonth = z.object({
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
        const date = new Date(dateStr + '-1')
        if (!isNaN(date.getTime())) {
          return false;
        }

        return date > new Date();
      },
      { message: 'Date must be a valid date' }
    ),
})

const router = Router({ mergeParams: true, strict: true })

router.get('/day', validateQuery(queryParamsSchema), async (req, res) => {
  const { domain, date } = req.query as {
    domain: string
    date: string
  }

  try {
    const response = await MeasureAPI.measure([domain], date)

    if (response.totalEmissions) {
      res.json({ totalEmissions: response.totalEmissions, domain, date })
      return
    }

    res.status(404).json({ error: 'No emissions data found' })
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

type multidayEmission = {
    domain: string,
    dates: string[],
    totalEmissions: number,
    high: { value: number, date: string },
    low: { value: number, date: string },
};

async function getEmissionsByDates(domain: string, date: string, count: number): Promise<multidayEmission> { 
  let rc: multidayEmission = {
      domain,
      dates: [],
      totalEmissions: 0,
      high: { value: Number.MIN_VALUE, date: '' },
      low: { value: Number.MAX_VALUE, date: '' },
  };

  let responses: any[] = [];
  for(let i = 0; i < count; i++) {
    let d = new Date(date);
    d.setDate(d.getDate() + i);
    let date_str = d.toISOString().split('T')[0] || '';
    responses.push(MeasureAPI.measure([domain], date_str));
  }
  
  let resolvedResponses = await Promise.all(responses);
  for(let i = 0; i < resolvedResponses.length; i++) {
    rc.dates.push(resolvedResponses[i].date);
    rc.totalEmissions += resolvedResponses[i].totalEmissions;
    
    // max val
    if(resolvedResponses[i].totalEmissions > rc.high.value) {
      rc.high.value = resolvedResponses[i].totalEmissions;
      rc.high.date = resolvedResponses[i].date;
    }

    // min val
    if(resolvedResponses[i].totalEmissions < rc.low.value) {
      rc.low.value = resolvedResponses[i].totalEmissions;
      rc.low.date = resolvedResponses[i].date;
    }
  }
}

router.get('/week', validateQuery(queryParamsSchema), async (req, res) => {
  const { domain, date } = req.params as { domain: string; date: string };

  let rc: multidayEmission = await getEmissionsByDates(domain, date, 7);

  res.json(rc)
})

router.get('/month', validateQuery(queryParamsSchemaMonth), async (req, res) => {
  const { domain, date: month } = req.params as {
    domain: string
    date: string
  }

  let rc: multidayEmission = await getEmissionsByDates(domain, month + '-01', 31);
  res.json(rc);
})

export default router
