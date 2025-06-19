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

export const sendMail = (email: string, subject: string, text: string) => {
    checkMailJetConfigs();

    const request = mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                {
                    From: {
                        Email: configs.fromDb.mailjet.emailSender,
                        Name: configs.fromDb.mailjet.emailSenderName
                    },
                    To: [{ Email: email }],
                    Subject: subject,
                    TextPart: text,
                }
            ]
        })

    request
        .then((result) => {
            logger.error("Email sent to: " + email + ", subject: " + subject)
            console.log(result.body)
        })
        .catch((err) => {
            logger.error(err);
            console.log(err.statusCode)
        })
}

export const sendHtmlMail = (email: string, subject: string, htmlText: string) => {
    checkMailJetConfigs();

    const request = mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                {
                    From: {
                        Email: configs.fromDb.mailjet.emailSender,
                        Name: configs.fromDb.mailjet.emailSenderName
                    },
                    To: [{ Email: email }],
                    Subject: subject,
                    HTMLPart: htmlText,
                }
            ]
        })
    request
        .then((result) => {
            logger.error("Email sent to: " + email + ", subject: " + subject)
            console.log(result.body)
        })
        .catch((err) => {
            logger.error(err);
            console.log(err.statusCode)
        })
}

