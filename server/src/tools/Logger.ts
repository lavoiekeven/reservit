import configs from '../config';
import { createLogger, format, transports } from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import fs from 'fs';

// Import Functions
const { Console } = transports;

const logFolder = configs.workingDirectory + '/logs';

// Init Logger
const logger = createLogger({
    level: 'info',
});

if (!fs.existsSync(logFolder)) {
    try {
        fs.mkdirSync(logFolder);
    } catch (error) { }
}

const myFormat = format.printf(({ level, message, timestamp, ...metadata }: any) => {
    let msg = timestamp + ' ' + '[' + level.toUpperCase() + ']: ';
    msg = msg.padEnd(29, ' ');
    if (typeof (message) === 'object')
        msg += JSON.stringify(message);
    else if (message)
        msg += message;

    if (typeof (metadata) === 'object') {
        msg += ' ';
        try {
            msg += JSON.stringify(metadata);
        } catch (error) {

        }
    }

    return msg
});

logger.add(new (DailyRotateFile)({
    filename: path.join(logFolder, '%DATE%.log'),
    format: format.combine(
        format.splat(),
        format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        myFormat
    )
}));

const errorStackFormat = format((info: any) => {
    if (info.stack) {
        // tslint:disable-next-line:no-console
        console.log(info.stack);
        return false;
    }
    return info;
});
const consoleTransport = new Console({
    format: format.combine(
        format.colorize(),
        format.splat(),
        format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        myFormat,
        errorStackFormat(),
    ),
});
logger.add(consoleTransport);


export default logger;