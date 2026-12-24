"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
require("express-async-errors");
const http_status_codes_1 = __importDefault(require("http-status-codes"));
const routes_1 = __importDefault(require("./routes"));
const Logger_1 = __importDefault(require("./tools/Logger"));
const fileUpload = require('express-fileupload');
const requestIp = require('request-ip');
// Init express
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(requestIp.mw());
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
app.use(fileUpload());
Logger_1.default.info('NODE_ENV: ' + process.env.NODE_ENV);
console.log('NODE_ENV: ' + process.env.NODE_ENV);
// Show routes called in console during development
if (process.env.NODE_ENV === 'development') {
    app.use((0, morgan_1.default)('dev'));
}
// Security
//if (process.env.NODE_ENV === 'production') {
//    app.use(helmet());
//}
// Add APIs
app.use('/', routes_1.default);
// Client route
const location = path_1.default.join(__dirname + '/public');
app.use(express_1.default.static(location));
app.get('*', (req, res) => {
    res.sendFile(path_1.default.join(location, '/index.html'));
});
// Print API errors
app.use((err, req, res, next) => {
    Logger_1.default.error(err.message, err);
    return res.status(http_status_codes_1.default.BAD_REQUEST).json({
        error: err.message,
    });
});
/************************************************************************************
 *                              Serve front-end content
 ***********************************************************************************/
const viewsDir = path_1.default.join(__dirname, 'views');
app.set('views', viewsDir);
const staticDir = path_1.default.join(__dirname, 'public');
app.use(express_1.default.static(staticDir));
app.get('*', (req, res) => {
    res.sendFile('index.html', { root: viewsDir });
});
// Export express instance
exports.default = app;
//# sourceMappingURL=Server.js.map