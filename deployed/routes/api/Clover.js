"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const config_1 = __importDefault(require("../../config"));
const CloverManager_1 = require("../../service/CloverManager");
const router = (0, express_1.Router)();
router.get('/public', (req, res) => {
    res.json({ publicToken: config_1.default.fromDb.payment.clover?.publicToken, tokenUrl: (0, CloverManager_1.getTokenUrl)() });
});
exports.default = router;
//# sourceMappingURL=Clover.js.map