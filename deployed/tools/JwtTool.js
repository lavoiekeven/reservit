"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateJWT = void 0;
const config_1 = __importDefault(require("../config"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
        const token = authHeader.split(' ')[1];
        jsonwebtoken_1.default.verify(token, config_1.default.jwt.secret, (err, tokenData) => {
            if (err)
                return res.sendStatus(403);
            /*if (tokenData?.user)
                req.token_user = (tokenData.user as User);*/
            next();
        });
    }
    else
        res.sendStatus(401);
};
exports.authenticateJWT = authenticateJWT;
//# sourceMappingURL=JwtTool.js.map