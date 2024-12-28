import axios from "axios";
import { send } from "process";
import logger from "./Logger";
import configs from "../config";

const Mailjet = require('node-mailjet');
const mailjet = new Mailjet({
    apiKey: configs.mailjet.apiKey,
    apiSecret: configs.mailjet.secret
});

export const sendMail = (email: string, subject: string, text: string) => {

    const request = mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                {
                    From: {
                        Email: configs.mailjet.emailSender,
                        Name: configs.mailjet.emailSenderName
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
    const request = mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                {
                    From: {
                        Email: configs.mailjet.emailSender,
                        Name: configs.mailjet.emailSenderName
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

