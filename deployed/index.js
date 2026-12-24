"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Server_1 = __importDefault(require("./Server"));
const Logger_1 = __importDefault(require("./tools/Logger"));
const db_1 = __importDefault(require("./db"));
const notificationManager = __importStar(require("./service/NotificationManager"));
const scheduleManager = __importStar(require("./service/ScheduleManager"));
const templates_1 = __importDefault(require("./service/templates"));
const stripeManager = __importStar(require("./service/StripeManager"));
const squareManager = __importStar(require("./service/SquareManager"));
const cloverManager = __importStar(require("./service/CloverManager"));
db_1.default.init().then(async () => {
    await scheduleManager.init();
    notificationManager.init();
    templates_1.default.init();
    stripeManager.init();
    squareManager.init();
    cloverManager.init();
    // Start the server
    const port = Number(process.env.PORT || 10000);
    Server_1.default.listen(port, async () => {
        Logger_1.default.info('Express server started on port: ' + port);
    });
});
//# sourceMappingURL=index.js.map