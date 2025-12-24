import axios from "axios";
import { send } from "process";
import logger from "./Logger";
import configs from "../config";

const Mailjet = require('node-mailjet');
let loadedApiKey = configs.fromDb.emailSms.mailjet?.apiKey;
let loadedSecret = configs.fromDb.emailSms.mailjet?.secret;

let mailjet = null;

const checkMailJetConfigs = () => {
    if (!mailjet || loadedApiKey != configs.fromDb.emailSms.mailjet?.apiKey || loadedSecret != configs.fromDb.emailSms.mailjet?.secret) {
        mailjet = new Mailjet({
            apiKey: configs.fromDb.emailSms.mailjet?.apiKey,
            apiSecret: configs.fromDb.emailSms.mailjet?.secret
        });
        loadedApiKey = configs.fromDb.emailSms.mailjet?.apiKey;
        loadedSecret = configs.fromDb.emailSms.mailjet?.secret;
    }
}

/*export const sendMail = (email: string, subject: string, text: string) => {
    checkMailJetConfigs();

    let message: any = {
        From: {
            Email: configs.fromDb.mailjet.emailSender,
            Name: configs.fromDb.mailjet.emailSenderName
        },
        To: [{ Email: email }],
        Subject: subject,
        TextPart: text,
    };

    if (configs.fromDb.mailjet.emailCc && configs.fromDb.mailjet.emailCc.length > 0) {
        message.Cc = [{
            Email: configs.fromDb.mailjet.emailCc
        }];
    }

    mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                { ...message }
            ]
        })
        .then((result) => {
            logger.error("Email sent to: " + email + ", subject: " + subject)
            console.log(result.body)
        })
        .catch((err) => {
            logger.error(err);
            console.log(err.statusCode)
        })
}*/

export const sendHtmlMail = ({ emails, subject, htmlText, cciEmails }: { emails: string[], subject: string, htmlText: string, cciEmails?: string[] }) => {
    checkMailJetConfigs();

    let message: any = {
        From: {
            Email: configs.fromDb.emailSms.emailSender,
            Name: configs.fromDb.emailSms.emailSenderName
        },
        To: emails.map(email => ({ Email: email })),
        Subject: subject,
        HTMLPart: htmlText,
    };

    if (cciEmails && cciEmails.length > 0) {
        message.Cc = [];
        for (const email of cciEmails) {
            message.Cci.push({ Email: email });
        }
    }

    mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                { ...message }
            ]
        })
        .then((result) => {
            logger.error("Email sent to: " + emails.join(", ") + ", subject: " + subject)
            console.log(result.body)
        })
        .catch((err) => {
            logger.error(err);
            console.log(err.statusCode)
        })
}

