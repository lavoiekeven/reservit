"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = __importDefault(require("../config"));
const winston_1 = require("winston");
const winston_daily_rotate_file_1 = __importDefault(require("winston-daily-rotate-file"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// Import Functions
const { Console } = winston_1.transports;
const logFolder = config_1.default.workingDirectory + '/logs';
// Init Logger
const logger = (0, winston_1.createLogger)({
    level: 'info',
});
if (!fs_1.default.existsSync(logFolder)) {
    try {
        fs_1.default.mkdirSync(logFolder);
    }
    catch (error) { }
}
const myFormat = winston_1.format.printf(({ level, message, timestamp, ...metadata }) => {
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
        }
        catch (error) {
        }
    }
    return msg;
});
logger.add(new (winston_daily_rotate_file_1.default)({
    filename: path_1.default.join(logFolder, '%DATE%.log'),
    format: winston_1.format.combine(winston_1.format.splat(), winston_1.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), myFormat)
}));
const errorStackFormat = (0, winston_1.format)((info) => {
    if (info.stack) {
        // tslint:disable-next-line:no-console
        console.log(info.stack);
        return false;
    }
    return info;
});
const consoleTransport = new Console({
    format: winston_1.format.combine(winston_1.format.colorize(), winston_1.format.splat(), winston_1.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), myFormat, errorStackFormat()),
});
logger.add(consoleTransport);
exports.default = logger;
//# sourceMappingURL=Logger.js.map