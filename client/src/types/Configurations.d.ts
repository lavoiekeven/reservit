import { Taxe } from "./PricingModel"

export interface Configurations {
    workingDirectory: string,
    imageDirectory: string,
    jwt: {
        secret: string,
        expires_in: 28800000,
    },
    superUser: {
        username: string,
        password: string
    },
    devices: {
        password: string
    },
    db: {
        url: string,
        schemaName: string,
    },
    fromDb: {
        reservation:
        {
            iconUid: string,
            title: string,
            baseUrl: string,
            reservationType: 'campingField' /*| 'baseReservation'*/,
            backgroundImageUid: string,
            infoMessage: string
        },
        company:
        {
            name: string,
            email: string,
            website: string,
            phone: string,
            logoImageUid: string,
            address1: string,
            address2: string,
            city: string,
            state: string,
            zipcode: string,
            country: string,
        },
        campsite:
        {
            mapImageUid: string,
            licenceNumber: string
        },
        payment:
        {
            currency: 'CAD' | 'USD',
            taxes: Taxe[],
            platform: 'square' | 'stripe',
            stripe:
            {
                privateKey: string,
                publicKey: string,
                webhookUrl: string,
            },
            square:
            {
                accessToken: string,
                applicationId: string,
                locationId: string,
                environment: 'sandbox'
            },
        },
        emailSms:
        {
            platform: 'mailjet' | 'smtp2go',
            emailSender: string,
            emailSenderName: string
            smsPhoneNumberSender: string,
            mailjet:
            {
                apiKey: string,
                secret: string,
            }
            smtp2go:
            {
                apiKey: string,
            }
        }
    }
};
export default configs;