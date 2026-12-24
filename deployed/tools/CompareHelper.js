"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.equalDateTime = exports.cmpStringArray = void 0;
const moment_1 = __importDefault(require("moment"));
const cmpStringArray = (oldArr, newArr) => {
    let result = { changed: false, added: [], removed: [] };
    oldArr.sort();
    newArr.sort();
    oldArr.forEach(item => {
        if (!newArr.includes(item))
            result.removed.push(item);
    });
    newArr.forEach(item => {
        if (!oldArr.includes(item))
            result.added.push(item);
    });
    result.changed = (result.added.length || result.removed.length) ? true : false;
    return result;
};
exports.cmpStringArray = cmpStringArray;
///////////////////////////////////////////////////////////////////////////////
///
const equalDateTime = (d1, d2) => {
    if ((0, moment_1.default)(d1).toDate().getTime() === (0, moment_1.default)(d2).toDate().getTime())
        return true;
    return false;
};
exports.equalDateTime = equalDateTime;
//# sourceMappingURL=CompareHelper.js.map