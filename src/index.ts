import { app } from './server';
import { logger } from '@/logger';

const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 3000

app.listen(port, () => {
    logger.info(`Server is running on port ${port}`)
  })