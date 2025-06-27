const configs = {
    workingDirectory: __dirname,
    imageDirectory: process.env.IMAGE_DIRECTORY || __dirname + '/public/images',
    /*host:
    {
        url: process.env.HOST_URL,
    },*/
    jwt: {
        secret: 'camping_domaine_lavoie',
        expires_in: 28800000,
    },
    superUser: {
        username: process.env.SU_USERNAME || 'cdl',
        password: process.env.SU_PASSWORD || 'Chapito2025'
    },
    devices: {
        password: process.env.SU_PASSWORD || 'C@mping2315'
    },
    db: {
        url: process.env.DB_URL || 'postgresql://postgres:example@66.70.190.77:5432/postgres',
        schemaName: process.env.DB_SCHEMA || 'chapiteau',
    },
    fromDb: {
        reservation:
        {
            reservationType: /*'campingField' |*/ 'baseReservation',
            backgroundImageUid: '',
            infoMessage: ''
        },
        company:
        {
            name: process.env.COMPANY_NAME || 'Nom compagnie',
            email: process.env.COMPANY_EMAIL || 'compagnie@mail.com',
            website: process.env.COMPANY_WEBSITE || 'https://website.com',
            phone: process.env.COMPANY_PHONE || '1(123)456-7891',
            logoImageUid: ''
        },
        emailTemplates: {
            reservationConfirmationTemplateHtml: "",
            reservationConfirmationSubjectText: process.env.EMAIL_RESERVATION_SUBJECT || 'Confirmation de la réservation',
        },
        stripe:
        {
            privateKey: process.env.STRIPE_PKEY || process.env.STRIPE_PRIVATE_KEY || 'sk_test_key',
            publicKey: process.env.STRIPE_PUBLIC_KEY || 'pk_test_key',
            webhookUrl: process.env.STRIPE_WEBHOOK_URL || ((process.env.HOST_URL || 'https://b516-107-159-74-19.ngrok-free.app') + '/api/stripe/webhook'),
        },
        mailjet:
        {
            apiKey: process.env.MAILJET_APIKEY || 'key',
            secret: process.env.MAILJET_SECRET || 'key',
            emailSender: process.env.MAILJET_EMAIL_SENDER || "noreply@mail.com",
            emailSenderName: process.env.MAILJET_EMAIL_SENDER_NAME || process.env.COMPANY_NAME || 'Email sender'
        }
    }
};
export default configs;