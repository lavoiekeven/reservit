"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const config_1 = __importDefault(require("../../config"));
const router = (0, express_1.Router)();
router.get('/public', (req, res) => {
    res.json({ applicationId: config_1.default.fromDb.payment.square?.applicationId, locationId: config_1.default.fromDb.payment.square?.locationId });
});
exports.default = router;
//# sourceMappingURL=Square.js.map