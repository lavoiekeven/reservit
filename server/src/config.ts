import { Configurations } from "./types/Configurations";

export const updateDbConfigs = (newDbConfig: any) => {

    newDbConfig = { ...configs.fromDb, ...newDbConfig };

    if (newDbConfig.emailTemplates)
        delete newDbConfig.emailTemplates;

    if (newDbConfig.mailjet) {
        newDbConfig.emailSms.emailSender = newDbConfig.mailjet.emailSender;
        newDbConfig.emailSms.emailSenderName = newDbConfig.mailjet.emailSenderName;
        newDbConfig.emailSms.mailjet.apiKey = newDbConfig.mailjet.apiKey;
        newDbConfig.emailSms.mailjet.secret = newDbConfig.mailjet.secret;
    }

    if (newDbConfig.mailjet)
        delete newDbConfig.mailjet;

    if (newDbConfig.stripe) {
        newDbConfig.payment.stripe.privateKey = newDbConfig.stripe.privateKey;
        newDbConfig.payment.stripe.publicKey = newDbConfig.stripe.publicKey;
        newDbConfig.payment.stripe.webhookUrl = newDbConfig.stripe.webhookUrl;
    }

    if (newDbConfig.stripe)
        delete newDbConfig.stripe;

    configs.fromDb = newDbConfig;
}

const configs: Configurations = {
    workingDirectory: __dirname,
    imageDirectory: process.env.IMAGE_DIRECTORY || __dirname + '/public/images',
    jwt: {
        secret: 'camping_domaine_lavoie',
        expires_in: 28800000,
    },
    superUser: {
        username: process.env.SU_USERNAME || 'cdl',
        password: process.env.SU_PASSWORD || 'C@mping2315'
    },
    devices: {
        password: process.env.SU_PASSWORD || 'C@mping2315'
    },
    db: {
        url: process.env.DB_URL || 'postgresql://postgres:example@127.0.0.1:5432/postgres',
        schemaName: process.env.DB_SCHEMA || 'reserv',
    },
    fromDb: {
        reservation:
        {
            baseUrl: 'http://localhost:5173',
            reservationType: 'campingField' /*| 'baseReservation'*/,
            backgroundImageUid: '',
            infoMessage: ''
        },
        company:
        {
            name: 'Nom compagnie',
            email: 'compagnie@mail.com',
            website: 'https://website.com',
            phone: '1(123)456-7891',
            logoImageUid: '',
            address1: '',
            address2: '',
            city: '',
            state: '',
            zipcode: '',
            country: '',
        },
        campsite:
        {
            mapImageUid: '',
            licenceNumber: ''
        },
        payment:
        {
            platform: 'square' /*| 'square'*/,
            stripe:
            {
                privateKey: 'sk_test_key',
                publicKey: 'pk_test_key',
                webhookUrl: 'https://b516-107-159-74-19.ngrok-free.app/api/stripe/webhook',
            },
            square:
            {
                accessToken: 'EAAAlx4r3Jcai76CYsb_An0W7WKEkcqXYIudDH2zrW9mz4doZGp7QN8frYBPUtG8',
                applicationId: 'sandbox-sq0idb-XXXXXXXXXXXXXX',
                locationId: 'LXXXXXX',
                environment: 'sandbox'
            },
        },
        emailSms:
        {
            platform: 'mailjet' /*| 'smtp2go'*/,
            emailSender: "noreply@mail.com",
            emailSenderName: 'Email sender',
            smsPhoneNumberSender: '+1234567891',
            mailjet:
            {
                apiKey: 'key',
                secret: 'secret',
            },
            smtp2go:
            {
                apiKey: 'key',
            }
        },
        taxes: [{ name: 'TPS', ratio_price: 0.05 }, { name: 'TVQ', ratio_price: 0.09975 }]
    }
};
export default configs;