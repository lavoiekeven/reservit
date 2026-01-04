import { SquareClient, SquareEnvironment } from "square";
//import { Client } from "square/legacy";
import configs from "../config";
import logger from "../tools/Logger";
/*EAAAlx4r3Jcai76CYsb_An0W7WKEkcqXYIudDH2zrW9mz4doZGp7QN8frYBPUtG8
sandbox-sq0idb-S45msD8zeBRhLDgVh4Kdug*/

let client: SquareClient | null = null;
let loadedAccessToken = '';

const checkConfigs = async () => {
    try {
        if (configs.fromDb.payment.square.accessToken != loadedAccessToken) {
            client = new SquareClient({
                environment: configs.fromDb.payment.square.applicationId.startsWith('sandbox') ? SquareEnvironment.Sandbox : SquareEnvironment.Production,
                token: configs.fromDb.payment.square.accessToken,
                logging: { logger }
            });
            loadedAccessToken = configs.fromDb.payment.square.accessToken;
        }
    } catch (error) {
        logger.error("Square initialization failed: ", error);
    }
}

export const init = () => {

    checkConfigs();
}

export const createPayment = async (paymentId: string, invoiceId: string, cardToken: string, amount: number) => {
    checkConfigs();

    return await client.payments.create({
        sourceId: cardToken,
        idempotencyKey: paymentId,
        amountMoney: {
            amount: BigInt(Math.round(amount)),
            currency: configs.fromDb.payment.currency,
        },
        autocomplete: true,
        referenceId: invoiceId,
        note: "Payment to " + configs.fromDb.company.name,
    });
}


export const refundPayment = async (paymentId: string, amount: number) => {
    checkConfigs();

    return await client.refunds.refundPayment({
        paymentId: paymentId,
        idempotencyKey: paymentId,
        amountMoney: {
            amount: BigInt(Math.round(amount)),
            currency: configs.fromDb.payment.currency,
        },
    });
}