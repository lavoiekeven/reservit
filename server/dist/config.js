"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = {
    jwt: {
        secret: 'camping_domaine_lavoie',
        defaultExpiresIn: 28800000,
    },
    superUser: {
        username: process.env.SU_USERNAME || 'cdl',
        password: process.env.SU_PASSWORD || 'C@mping2315'
    },
    devices: {
        password: process.env.SU_PASSWORD || 'C@mping2315'
    }
};
