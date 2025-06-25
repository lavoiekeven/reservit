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
        url: process.env.DB_URL || 'postgresql://postgres:example@127.0.0.1:5432/postgres',
        schemaName: process.env.DB_SCHEMA || 'reserv',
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
            name: process.env.COMPANY_NAME || 'Camping Domaine Lavoie',
            email: process.env.COMPANY_EMAIL || 'info@campingdomainelavoie.com',
            website: process.env.COMPANY_WEBSITE || 'https://campingdomainelavoie.com',
            phone: process.env.COMPANY_PHONE || '1(418)321-2315',
            logoImageUid: ''
        },
        emailTemplates: {
            reservationConfirmationTemplateHtml: "",
            reservationConfirmationSubjectText: process.env.EMAIL_RESERVATION_SUBJECT || 'Confirmation de la réservation au Camping Domaine Lavoie',
        },
        stripe:
        {
            privateKey: process.env.STRIPE_PKEY || process.env.STRIPE_PRIVATE_KEY || 'sk_test_51QXvvIBRw986g9gU4CI8cDn4vGWx1PknkdIfsbnawuOdzACIx8NpWDtNQKz6iXVyCDnQKSPl3ckPIuaEqklMjIv100HPmpW69p',
            publicKey: process.env.STRIPE_PUBLIC_KEY || 'pk_test_51QXvvIBRw986g9gUY9fknXB1uLTST7KRQaIFD1ZzMaT209fvzRaf10qxC7mVURkXeGUDCe7O4QdBx5zGu6DCIaTN005mMYzZDc',
            webhookUrl: process.env.STRIPE_WEBHOOK_URL || ((process.env.HOST_URL || 'https://b516-107-159-74-19.ngrok-free.app') + '/api/stripe/webhook'),
        },
        mailjet:
        {
            apiKey: process.env.MAILJET_APIKEY || '9899107f3df2801333412ae84b6b5763',
            secret: process.env.MAILJET_SECRET || '25a45fbb22f1b25b10dd92bfc829d0ef',
            emailSender: process.env.MAILJET_EMAIL_SENDER || "noreply@campingdomainelavoie.com",
            emailSenderName: process.env.MAILJET_EMAIL_SENDER_NAME || process.env.COMPANY_NAME || 'Camping Domaine Lavoie'
        }
        /*,
    globalPayments:
    {
        baseUrl: process.env.GLOBALPAYMENTS_URL || 'https://apis.sandbox.globalpay.com',
        webhook: process.env.GLOBALPAYMENTS_WEBHOOK_URL || ((process.env.HOST_URL || 'https://b516-107-159-74-19.ngrok-free.app') + '/api/gp/webhook'),
        apiKey: process.env.GLOBALPAYMENTS_API_KEY || 'mNzfRwJoo9N20BN6',
        appId: process.env.GLOBALPAYMENTS_APP_SECRET || 'liXAQdOJwqIz3UrJknwcKvQ9uWJWUjem',
    }*/
    }
};
export default configs;