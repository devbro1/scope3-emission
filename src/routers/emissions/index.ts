import { Router } from 'express'
import MeasureAPI from '@/services/measure/api'
import { validateQuery } from '@/middlewares'
import { queryParamsSchemaDay, queryParamsSchemaMonth, queryParamsSchemaWeek } from './validations'



const router = Router({ mergeParams: true, strict: true })

router.get('/day', validateQuery(queryParamsSchemaDay), async (req, res) => {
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
    average: number,
};

async function getEmissionsByDates(domain: string, date: string, count: number): Promise<multidayEmission> { 
  let rc: multidayEmission = {
      domain,
      dates: [],
      totalEmissions: 0,
      high: { value: Number.MIN_VALUE, date: '' },
      low: { value: Number.MAX_VALUE, date: '' },
      average: 0,
  };

  let responses: any[] = [];
  for(let i = 0; i < count; i++) {
    let d = new Date(date);
    d.setTime(d.getTime() + i * 24 * 60 * 60 * 1000);
    let date_str = d.toISOString().split('T')[0] || '';
    responses.push(MeasureAPI.measure([domain], date_str).catch(() => undefined))
  }
  
  let resolvedResponses = await Promise.all(responses);
  for(let i = 0; i < resolvedResponses.length; i++) {
    //skipped bad values
    if(!resolvedResponses[i]) {
      continue;
    }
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

  rc.average = rc.totalEmissions / rc.dates.length || 0;

  return rc;
}

router.get('/week', validateQuery(queryParamsSchemaWeek), async (req, res) => {
  const { domain, date } = req.query as { domain: string; date: string };

  let rc: multidayEmission = await getEmissionsByDates(domain, date, 7);

  res.json(rc)
})

router.get('/month', validateQuery(queryParamsSchemaMonth), async (req, res) => {
  const { domain, date: month } = req.query as {
    domain: string
    date: string
  }

  // account for leap years and different month lengths meow
  let d = new Date(month + '-01');
  let d2 = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  let daysInMonth = (d2.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) + 1;

  let result = await getEmissionsByDates(domain, month + '-01', daysInMonth);
  let rc = {
    domain: result.domain,
    totalEmissions: result.totalEmissions,
    month,
    high: result.high,
    low: result.low,
    average: result.average,
  };
  res.json(rc);
})

export default router
