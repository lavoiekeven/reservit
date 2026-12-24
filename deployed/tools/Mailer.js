"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendSms = exports.sendHtmlMail = void 0;
const axios_1 = __importDefault(require("axios"));
const Logger_1 = __importDefault(require("./Logger"));
const config_1 = __importDefault(require("../config"));
const Mailjet = require('node-mailjet');
let loadedApiKey = config_1.default.fromDb.emailSms.mailjet?.apiKey;
let loadedSecret = config_1.default.fromDb.emailSms.mailjet?.secret;
let mailjet = null;
const checkMailJetConfigs = () => {
    if (!mailjet || loadedApiKey != config_1.default.fromDb.emailSms.mailjet?.apiKey || loadedSecret != config_1.default.fromDb.emailSms.mailjet?.secret) {
        mailjet = new Mailjet({
            apiKey: config_1.default.fromDb.emailSms.mailjet?.apiKey,
            apiSecret: config_1.default.fromDb.emailSms.mailjet?.secret
        });
        loadedApiKey = config_1.default.fromDb.emailSms.mailjet?.apiKey;
        loadedSecret = config_1.default.fromDb.emailSms.mailjet?.secret;
    }
};
const sendMailJetHtmlMail = async ({ emails, subject, htmlText, cciEmails }) => {
    checkMailJetConfigs();
    let message = {
        From: {
            Email: config_1.default.fromDb.emailSms.emailSender,
            Name: config_1.default.fromDb.emailSms.emailSenderName
        },
        To: emails.map(email => ({ Email: email })),
        Subject: subject,
        HTMLPart: htmlText,
    };
    if (cciEmails && cciEmails.length > 0) {
        message.Cci = [];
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
    Logger_1.default.info("Email sent to: " + emails.join(", ") + ", subject: " + subject);
    console.log(result.body);
    return true;
};
const sendSmtp2GoHtmlMail = async ({ emails, subject, htmlText, cciEmails }) => {
    try {
        const response = await axios_1.default.post('https://api.smtp2go.com/v3/email/send', {
            sender: config_1.default.fromDb.emailSms.emailSender,
            to: emails,
            bcc: cciEmails,
            subject,
            html_body: htmlText
        }, {
            headers: {
                'Content-Type': 'application/json',
                'X-Smtp2go-Api-Key': config_1.default.fromDb.emailSms.smtp2go?.apiKey || '',
                accept: 'application/json'
            }
        });
        return true;
    }
    catch (error) {
        console.error('SMTP2GO send error:', error.response?.data ?? error.message);
    }
    return false;
};
const sendHtmlMail = async ({ emails, subject, htmlText, cciEmails }) => {
    if (config_1.default.fromDb.emailSms.platform === 'mailjet')
        return await sendMailJetHtmlMail({ emails, subject, htmlText, cciEmails });
    else
        return await sendSmtp2GoHtmlMail({ emails, subject, htmlText, cciEmails });
};
exports.sendHtmlMail = sendHtmlMail;
const formatPhoneNumber = (phoneNumber) => {
    // Remove all non-digit characters
    let digits = phoneNumber.replace(/\D/g, '');
    // Ensure it starts with '+'
    if (!digits.startsWith('+')) {
        digits = '+' + digits;
    }
    return digits;
};
const sendSms = async (phoneNumber, ccPhoneNumbers, message) => {
    if (config_1.default.fromDb.emailSms.platform === 'smtp2go') {
        const toNumbers = Array.isArray(phoneNumber) ? [...phoneNumber, ...ccPhoneNumbers] : [phoneNumber, ...ccPhoneNumbers];
        try {
            const response = await axios_1.default.post('https://api.smtp2go.com/v3/sms/send', {
                api_key: config_1.default.fromDb.emailSms.smtp2go?.apiKey || '',
                destination: toNumbers.map(num => formatPhoneNumber(num)),
                sender: formatPhoneNumber(config_1.default.fromDb.emailSms.smsPhoneNumberSender),
                content: message
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-Smtp2go-Api-Key': config_1.default.fromDb.emailSms.smtp2go?.apiKey || '',
                    accept: 'application/json'
                }
            });
            return true;
        }
        catch (error) {
            console.error('SMTP2GO SMS error:', error.response?.data ?? error.message);
        }
    }
    return false;
};
exports.sendSms = sendSms;
//# sourceMappingURL=Mailer.js.map