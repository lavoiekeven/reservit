"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateDbConfigs = exports.updateTitleAndIcon = void 0;
const path_1 = __importDefault(require("path"));
const fs = __importStar(require("fs"));
const file_type_1 = require("file-type");
const updateTitleAndIcon = async () => {
    const htmlFilePath = path_1.default.join(configs.workingDirectory, 'public', 'index.html');
    // Read the current file content
    let content = fs.readFileSync(htmlFilePath, 'utf-8');
    if (configs.fromDb.reservation.title?.length)
        content = content.replace(/<title>[\s\S]*?<\/title>/i, `<title>${configs.fromDb.reservation.title}</title>`);
    // Update the icon
    if (configs.fromDb.reservation.iconUid?.length) {
        const iconPath = path_1.default.join(__dirname, 'public', 'images', configs.fromDb.reservation.iconUid);
        const type = await (0, file_type_1.fileTypeFromFile)(iconPath);
        let extention = type?.ext || 'png';
        if (extention === 'xml')
            extention = 'svg';
        let mimeType = type?.mime || 'image/png';
        if (mimeType === 'application/xml')
            mimeType = 'image/svg+xml';
        fs.copyFileSync(iconPath, path_1.default.join(configs.workingDirectory, 'public', `favicon.${extention}`));
        content = content.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" type="${mimeType}" href="/favicon.${extention}" />`);
    }
    fs.writeFileSync(htmlFilePath, content, 'utf-8');
};
exports.updateTitleAndIcon = updateTitleAndIcon;
const updateDbConfigs = (newDbConfig) => {
    newDbConfig = { ...defaultConfigs.fromDb, ...newDbConfig };
    newDbConfig.payment = { ...defaultConfigs.fromDb.payment, ...newDbConfig.payment };
    newDbConfig.emailSms = { ...defaultConfigs.fromDb.emailSms, ...newDbConfig.emailSms };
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
    (0, exports.updateTitleAndIcon)();
};
exports.updateDbConfigs = updateDbConfigs;
const defaultConfigs = {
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
        url: process.env.DB_URL || /*'postgresql://postgres:Reserv2026ation!@51.222.205.7:5432/postgres', //*/ 'postgresql://postgres:example@127.0.0.1:5432/postgres',
        schemaName: process.env.DB_SCHEMA || 'reserv',
    },
    fromDb: {
        reservation: {
            iconUid: '',
            title: 'Réservation en ligne',
            baseUrl: 'http://localhost:5173',
            reservationType: 'campingField' /*| 'baseReservation'*/,
            backgroundImageUid: '',
            infoMessage: ''
        },
        company: {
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
        campsite: {
            mapImageUid: '',
            licenceNumber: ''
        },
        payment: {
            currency: 'CAD',
            taxes: [{ name: 'TPS', ratio_price: 0.05 }, { name: 'TVQ', ratio_price: 0.09975 }],
            platform: 'square' /*| 'square'*/,
            stripe: {
                privateKey: 'sk_test_key',
                publicKey: 'pk_test_key',
                webhookUrl: 'https://b516-107-159-74-19.ngrok-free.app/api/stripe/webhook',
            },
            square: {
                accessToken: 'EAAAlx4r3Jcai76CYsb_An0W7WKEkcqXYIudDH2zrW9mz4doZGp7QN8frYBPUtG8',
                applicationId: 'sandbox-sq0idb-XXXXXXXXXXXXXX',
                locationId: 'LXXXXXX',
                environment: 'sandbox'
            },
            clover: {
                publicToken: '',
                privateToken: '',
                merchantUuid: '',
            }
        },
        emailSms: {
            platform: 'mailjet' /*| 'smtp2go'*/,
            emailSender: "noreply@mail.com",
            emailSenderName: 'Email sender',
            smsPhoneNumberSender: '+1234567891',
            mailjet: {
                apiKey: 'key',
                secret: 'secret',
            },
            smtp2go: {
                apiKey: 'key',
            }
        }
    }
};
const configs = defaultConfigs;
exports.default = configs;
//# sourceMappingURL=config.js.map