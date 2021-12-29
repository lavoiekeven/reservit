"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateJWT = void 0;
const tslib_1 = require("tslib");
const config_1 = tslib_1.__importDefault(require("../../config"));
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
        const token = authHeader.split(' ')[1];
        jsonwebtoken_1.default.verify(token, config_1.default.jwt.secret, (err, tokenData) => {
            if (err)
                return res.sendStatus(403);
            if (tokenData === null || tokenData === void 0 ? void 0 : tokenData.user)
                req.token_user = tokenData.user;
            next();
        });
    }
    else
        res.sendStatus(401);
};
exports.authenticateJWT = authenticateJWT;
