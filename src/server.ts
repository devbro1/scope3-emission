import express from 'express'
import cors from 'cors'
import pinoHttp from 'pino-http'
import { logger } from '@/logger'
import emissionsRouter from '@/routers/emissions'
import { Axios, AxiosError } from 'axios'

const app = express();

app.use(
  pinoHttp({
    logger,
    customSuccessMessage: (req, res, responseTime) => {
      return `${req.method} ${req.url} ${res.statusCode} ${responseTime}ms`
    },
    customErrorMessage: (req, res, error) => {
      return `${req.method} ${req.url} ${res.statusCode} ${error.message}`
    },
    customProps: () => ({}),
    serializers: {
      req: () => undefined,
      res: () => undefined,
      responseTime: () => undefined,
    },
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cors())

app.get('/hello', (req, res) => {
  res.send('Hello, world!')
})

app.use('/emissions', emissionsRouter)

app.use((error, req, res, next) => {
  logger.error(error.stack);

  if(error instanceof AxiosError) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.message || 'Could not access external services',
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: error.message || 'Internal Server Error',
  });
});

export { app };
