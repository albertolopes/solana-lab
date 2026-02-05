import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dcaRoutes from './routes/dcaRoutes';
import tokenRoutes from './routes/tokenRoutes';
import configRoutes from './routes/configRoutes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api/dca', dcaRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/config', configRoutes);

export { app };
