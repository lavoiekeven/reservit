import axios from "axios";
import { send } from "process";
import logger from "./Logger";
import configs from "../config";

const Mailjet = require('node-mailjet');
let loadedApiKey = configs.fromDb.mailjet.apiKey;
let loadedSecret = configs.fromDb.mailjet.secret;

let mailjet = null;

const checkMailJetConfigs = () => {
    if (!mailjet || loadedApiKey != configs.fromDb.mailjet.apiKey || loadedSecret != configs.fromDb.mailjet.secret) {
        mailjet = new Mailjet({
            apiKey: configs.fromDb.mailjet.apiKey,
            apiSecret: configs.fromDb.mailjet.secret
        });
        loadedApiKey = configs.fromDb.mailjet.apiKey;
        loadedSecret = configs.fromDb.mailjet.secret;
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

export const sendHtmlMail = ({ emails, subject, htmlText, ccEmail }: { emails: string[], subject: string, htmlText: string, ccEmail?: string[] }) => {
    checkMailJetConfigs();

    let message: any = {
        From: {
            Email: configs.fromDb.mailjet.emailSender,
            Name: configs.fromDb.mailjet.emailSenderName
        },
        To: emails.map(email => ({ Email: email })),
        Subject: subject,
        HTMLPart: htmlText,
    };

    if (ccEmail && ccEmail.length > 0) {
        message.Cc = [];
        for (const email of ccEmail) {
            message.Cc.push({ Email: email });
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

