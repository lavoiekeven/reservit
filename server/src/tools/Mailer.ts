import axios from "axios";
import { send } from "process";
import logger from "./Logger";
import configs from "../config";

const Mailjet = require('node-mailjet');
let loadedApiKey = configs.fromDb.emailSms.mailjet?.apiKey;
let loadedSecret = configs.fromDb.emailSms.mailjet?.secret;

let mailjet = null;

type SendMailParams = { emails: string[], subject: string, htmlText: string, cciEmails?: string[] };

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

const sendMailJetHtmlMail = async ({ emails, subject, htmlText, cciEmails }: SendMailParams): Promise<boolean> => {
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

    let result = await mailjet
        .post('send', { version: 'v3.1' })
        .request({
            Messages: [
                { ...message }
            ]
        });

    logger.error("Email sent to: " + emails.join(", ") + ", subject: " + subject)
    console.log(result.body)

    return true;
}

const sendSmtp2GoHtmlMail = async ({ emails, subject, htmlText, cciEmails }: SendMailParams): Promise<boolean> => {
    try {

        const response = await axios.post(
            'https://api.smtp2go.com/v3/email/send',
            {
                sender: configs.fromDb.emailSms.emailSender,
                to: emails,
                bcc: cciEmails,
                subject,
                html_body: htmlText
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-Smtp2go-Api-Key': configs.fromDb.emailSms.smtp2go?.apiKey || '',
                    accept: 'application/json'
                }
            }
        );

        return true;
    } catch (error: any) {
        console.error('SMTP2GO send error:', error.response?.data ?? error.message);
    }
    return false;
}

export const sendHtmlMail = async ({ emails, subject, htmlText, cciEmails }: SendMailParams): Promise<boolean> => {
    if (configs.fromDb.emailSms.platform === 'mailjet')
        return await sendMailJetHtmlMail({ emails, subject, htmlText, cciEmails });
    else
        return await sendSmtp2GoHtmlMail({ emails, subject, htmlText, cciEmails });
}

const formatPhoneNumber = (phoneNumber: string): string => {
    // Remove all non-digit characters
    let digits = phoneNumber.replace(/\D/g, '');
    // Ensure it starts with '+'
    if (!digits.startsWith('+')) {
        digits = '+' + digits;
    }
    return digits;
}

export const sendSms = async (phoneNumber: string | string[], ccPhoneNumbers: string[], message: string): Promise<boolean> => {

    if (configs.fromDb.emailSms.platform === 'smtp2go') {
        const toNumbers = Array.isArray(phoneNumber) ? [...phoneNumber, ...ccPhoneNumbers] : [phoneNumber, ...ccPhoneNumbers];
        try {
            const response = await axios.post(
                'https://api.smtp2go.com/v3/sms/send',
                {
                    api_key: configs.fromDb.emailSms.smtp2go?.apiKey || '',
                    destination: toNumbers.map(num => formatPhoneNumber(num)),
                    sender: formatPhoneNumber(configs.fromDb.emailSms.smsPhoneNumberSender),
                    content: message
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Smtp2go-Api-Key': configs.fromDb.emailSms.smtp2go?.apiKey || '',
                        accept: 'application/json'
                    }
                }
            );

            return true;
        } catch (error: any) {
            console.error('SMTP2GO SMS error:', error.response?.data ?? error.message);
        }
    }

    return false;
}



