"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.comparePassword = exports.cryptPassword = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const saltRounds = 10;
const cryptPassword = (password) => {
    return bcryptjs_1.default.hashSync(password, bcryptjs_1.default.genSaltSync(saltRounds));
};
exports.cryptPassword = cryptPassword;
const comparePassword = (password, hashword) => {
    return bcryptjs_1.default.compareSync(password, hashword ? hashword : '');
};
exports.comparePassword = comparePassword;
//# sourceMappingURL=PasswordTool.js.map