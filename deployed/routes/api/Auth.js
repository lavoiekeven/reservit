"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const config_1 = __importDefault(require("../../config"));
const db_1 = __importDefault(require("../../db"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const PasswordTool_1 = require("../../tools/PasswordTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
// Init shared
const router = (0, express_1.Router)();
router.post('/', async (req, res) => {
    const { username, password } = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        const returnSuccess = (expiresIn, user) => {
            res.status(http_status_codes_1.StatusCodes.OK).json({
                token: jsonwebtoken_1.default.sign({ user }, config_1.default.jwt.secret, { expiresIn }),
                expiresIn,
                user
            });
        };
        if (username === config_1.default.superUser.username && password === config_1.default.superUser.password) {
            returnSuccess(config_1.default.jwt.expires_in, {
                id: '0',
                first_name: 'admin',
                last_name: 'admin',
                username: 'admin',
                email: ''
            });
        }
        else {
            const user = await db_1.default.users.findOne({}, client);
            if (user && (0, PasswordTool_1.comparePassword)(password, user.password)) {
                delete user.password;
                Logger_1.default.info('user logged in: ' + JSON.stringify(user));
                returnSuccess(config_1.default.jwt.expires_in, user);
            }
            else
                res.status(http_status_codes_1.StatusCodes.UNAUTHORIZED).json({ message: 'Invalid user or password!' });
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Auth.js.map