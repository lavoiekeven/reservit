"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTokenUrl = exports.tokenizeCard = exports.refundPayment = exports.createPayment = exports.init = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = __importDefault(require("../config"));
const Logger_1 = __importDefault(require("../tools/Logger"));
let loadedMerchantUuid = '';
let loadedEnvironment = '';
let defaultCurrency = '';
let tokenUrl = '';
let ecomUrl = '';
let platformUrl = '';
// Clover endpoint roots (per environment)
const HOSTS = {
    sandbox: {
        platform: "https://apisandbox.dev.clover.com",
        token: "https://token-sandbox.dev.clover.com",
        ecom: "https://scl-sandbox.dev.clover.com",
    },
    production: {
        platform: "https://api.clover.com",
        token: "https://token.clover.com",
        ecom: "https://scl.clover.com",
    },
};
const checkConfigs = async () => {
    if (!config_1.default.fromDb.payment.clover?.publicToken || !config_1.default.fromDb.payment.clover?.privateToken || !config_1.default.fromDb.payment.clover?.merchantUuid)
        return false;
    if (config_1.default.fromDb.payment.clover.merchantUuid != loadedMerchantUuid) {
        try {
            const response = await axios_1.default.get(`${HOSTS.production.platform}/v3/merchants/${config_1.default.fromDb.payment.clover.merchantUuid}/properties`, {
                headers: {
                    Accept: "application/json",
                    Authorization: `Bearer ${config_1.default.fromDb.payment.clover?.privateToken}`,
                    "Content-Type": "application/json",
                }
            });
            loadedEnvironment = 'production';
            defaultCurrency = response.data?.defaultCurrency;
            Logger_1.default.info(`Clover production environment detected for merchant UUID: ${config_1.default.fromDb.payment.clover.merchantUuid}`);
        }
        catch (err) {
            try {
                const response = await axios_1.default.get(`${HOSTS.sandbox.platform}/v3/merchants/${config_1.default.fromDb.payment.clover.merchantUuid}/properties`, {
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${config_1.default.fromDb.payment.clover?.privateToken}`,
                        "Content-Type": "application/json",
                    }
                });
                loadedEnvironment = 'sandbox';
                defaultCurrency = response.data?.defaultCurrency;
                Logger_1.default.info(`Clover sandbox environment detected for merchant UUID: ${config_1.default.fromDb.payment.clover.merchantUuid}`);
            }
            catch (err) {
                Logger_1.default.error(`Cannot find Merchant from UUID: ${config_1.default.fromDb.payment.clover.merchantUuid}. Clover initialization failed: `, err.response?.data || err.message);
                return false;
            }
        }
        if (loadedEnvironment === 'sandbox') {
            tokenUrl = HOSTS.sandbox.token;
            ecomUrl = HOSTS.sandbox.ecom;
            platformUrl = HOSTS.sandbox.platform;
        }
        else {
            tokenUrl = HOSTS.production.token;
            ecomUrl = HOSTS.production.ecom;
            platformUrl = HOSTS.production.platform;
        }
        loadedMerchantUuid = config_1.default.fromDb.payment.clover.merchantUuid;
    }
    return true;
};
const init = async () => {
    if (config_1.default.fromDb.payment.platform === 'clover')
        await checkConfigs();
};
exports.init = init;
const createPayment = async (invoiceId, cardToken, amount) => {
    if (!await checkConfigs())
        throw new Error('Clover client not initialized');
    try {
        const response = await axios_1.default.post(`${ecomUrl}/v1/charges`, {
            amount: Math.round(amount),
            currency: defaultCurrency ?? config_1.default.fromDb.payment.currency,
            source: cardToken,
        }, {
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${config_1.default.fromDb.payment.clover?.privateToken}`,
                "Content-Type": "application/json",
            }
        });
        return response.data;
    }
    catch (err) {
        Logger_1.default.error('Clover payment failed: ', err.response?.data || err.message);
        throw new Error('Clover payment failed: ' + (err.response?.data || err.message));
    }
};
exports.createPayment = createPayment;
const refundPayment = async (paymentId, amount) => {
    if (!await checkConfigs())
        throw new Error('Clover client not initialized');
    try {
        const response = await axios_1.default.post(`${ecomUrl}/v1/refunds`, {
            charge: paymentId,
            amount: Math.round(amount)
        }, {
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${config_1.default.fromDb.payment.clover?.privateToken}`,
                "Content-Type": "application/json",
            }
        });
        return response.data;
    }
    catch (err) {
        Logger_1.default.error('Clover refund failed: ', err.response?.data || err.message);
        throw new Error('Clover refund failed: ' + (err.response?.data || err.message));
    }
};
exports.refundPayment = refundPayment;
const tokenizeCard = async (cardInfo) => {
    if (!await checkConfigs())
        throw new Error('Clover client not initialized');
    try {
        const response = await axios_1.default.post(`${tokenUrl}/v1/tokens`, {
            card: {
                number: cardInfo.number,
                exp_month: cardInfo.exp_month,
                exp_year: cardInfo.exp_year,
                cvv: cardInfo.cvv
            }
        }, {
            headers: {
                apikey: config_1.default.fromDb.payment.clover?.publicToken,
                Accept: "application/json",
                "Content-Type": "application/json",
                "User-Agent": "myapp/1.0"
            }
        });
        console.log(response.data);
        return response.data.id;
    }
    catch (err) {
        throw new Error('Card tokenization failed: ' + (err.response?.data || err.message));
    }
};
exports.tokenizeCard = tokenizeCard;
const getTokenUrl = async () => {
    await checkConfigs();
    return tokenUrl;
};
exports.getTokenUrl = getTokenUrl;
//# sourceMappingURL=CloverManager.js.map