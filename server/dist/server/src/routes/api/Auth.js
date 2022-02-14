"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const config_1 = tslib_1.__importDefault(require("../../config"));
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const PasswordTool_1 = require("../../shared/PasswordTool");
const Logger_1 = tslib_1.__importDefault(require("../../shared/Logger"));
const router = express_1.Router();
router.post('/', (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    const { username, password } = req.body;
    const returnSuccess = (expiresIn, user) => {
        res.status(http_status_codes_1.StatusCodes.OK).json({
            token: jsonwebtoken_1.default.sign({ user }, config_1.default.jwt.secret, { expiresIn }),
            expiresIn,
            user
        });
    };
    if (username === config_1.default.superUser.username && password === config_1.default.superUser.password) {
        returnSuccess(config_1.default.jwt.defaultExpiresIn, {
            _id: '0',
            firstName: 'admin',
            lastName: 'admin',
            username: 'admin',
            email: ''
        });
    }
    else {
        db_1.default.users().findOne({}, (err, user) => {
            if (err)
                res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ message: err.message });
            if (user && PasswordTool_1.comparePassword(password, user.password)) {
                delete user.password;
                Logger_1.default.info('user logged in: ' + JSON.stringify(user));
                returnSuccess(config_1.default.jwt.defaultExpiresIn, user);
            }
            else
                return res.status(http_status_codes_1.StatusCodes.UNAUTHORIZED).json({ message: 'Invalid user or password!' });
        });
    }
}));
exports.default = router;
