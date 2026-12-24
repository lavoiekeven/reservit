"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refundPayment = exports.createPayment = exports.init = void 0;
const square_1 = require("square");
//import { Client } from "square/legacy";
const config_1 = __importDefault(require("../config"));
const Logger_1 = __importDefault(require("../tools/Logger"));
/*EAAAlx4r3Jcai76CYsb_An0W7WKEkcqXYIudDH2zrW9mz4doZGp7QN8frYBPUtG8
sandbox-sq0idb-S45msD8zeBRhLDgVh4Kdug*/
let client = null;
let loadedAccessToken = '';
const checkConfigs = async () => {
    try {
        if (config_1.default.fromDb.payment.square.accessToken != loadedAccessToken) {
            client = new square_1.SquareClient({
                environment: config_1.default.fromDb.payment.square.applicationId.startsWith('sandbox') ? square_1.SquareEnvironment.Sandbox : square_1.SquareEnvironment.Production,
                token: config_1.default.fromDb.payment.square.accessToken,
                logging: { logger: Logger_1.default }
            });
            loadedAccessToken = config_1.default.fromDb.payment.square.accessToken;
        }
    }
    catch (error) {
        Logger_1.default.error("Square initialization failed: ", error);
    }
};
const init = () => {
    checkConfigs();
};
exports.init = init;
const createPayment = async (paymentId, invoiceId, cardToken, amount) => {
    checkConfigs();
    if (!client)
        throw new Error('Square client not initialized');
    return await client.payments.create({
        sourceId: cardToken,
        idempotencyKey: paymentId,
        amountMoney: {
            amount: BigInt(Math.round(amount)),
            currency: config_1.default.fromDb.payment.currency,
        },
        autocomplete: true,
        referenceId: invoiceId,
        note: "Payment to " + config_1.default.fromDb.company.name,
    });
};
exports.createPayment = createPayment;
const refundPayment = async (paymentId, amount) => {
    checkConfigs();
    if (!client)
        throw new Error('Square client not initialized');
    return await client.refunds.refundPayment({
        paymentId: paymentId,
        idempotencyKey: crypto.randomUUID(),
        amountMoney: {
            amount: BigInt(Math.round(amount)),
            currency: config_1.default.fromDb.payment.currency,
        },
    });
};
exports.refundPayment = refundPayment;
//# sourceMappingURL=SquareManager.js.map