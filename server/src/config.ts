import { Configs } from "./types/Configs";

const configs: Configs = {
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
            logoImageUid: ''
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
        }
    }
};
export default configs;