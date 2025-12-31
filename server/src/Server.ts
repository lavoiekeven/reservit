import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import cors from 'cors';

import express, { NextFunction, Request, Response } from 'express';
import 'express-async-errors';

import StatusCodes from 'http-status-codes';
import BaseRouter from './routes';
import logger from './tools/Logger';
import { User } from './types/User';
import configs from './config';

const fileUpload = require('express-fileupload');

const requestIp = require('request-ip');


declare global {
    namespace Express {
        interface Request {
            token_user?: User,
            files: any
        }
    }
}

// Init express
const app = express();

app.use(cors());
app.use(requestIp.mw());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(fileUpload());

logger.info('NODE_ENV: ' + process.env.NODE_ENV);
console.log('NODE_ENV: ' + process.env.NODE_ENV);

// Show routes called in console during development
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Security
//if (process.env.NODE_ENV === 'production') {
//    app.use(helmet());
//}

// Add APIs
app.use('/', BaseRouter);

// Client route
const location = path.join(__dirname + '/public')
app.use(express.static(location));
app.get('*', (req, res) => {
    res.sendFile(path.join(location, '/index.html'));
})

// Print API errors
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    logger.error(err.message, err);
    return res.status(StatusCodes.BAD_REQUEST).json({
        error: err.message,
    });
});



/************************************************************************************
 *                              Serve front-end content
 ***********************************************************************************/

const viewsDir = path.join(__dirname, 'views');
app.set('views', viewsDir);
const staticDir = path.join(__dirname, 'public');
app.use(express.static(staticDir));
app.get('*', (req: Request, res: Response) => {
    res.sendFile('index.html', { root: viewsDir });
});

// Export express instance
export default app;
