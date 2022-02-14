"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.comparePassword = exports.cryptPassword = void 0;
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const saltRounds = 10;
const cryptPassword = (password) => {
    return bcrypt_1.default.hashSync(password, bcrypt_1.default.genSaltSync(saltRounds));
};
exports.cryptPassword = cryptPassword;
const comparePassword = (password, hashword) => {
    return bcrypt_1.default.compareSync(password, hashword ? hashword : '');
};
exports.comparePassword = comparePassword;
