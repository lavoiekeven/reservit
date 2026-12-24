"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const JwtTool_1 = require("../../tools/JwtTool");
const router = (0, express_1.Router)();
const db_1 = __importDefault(require("../../db"));
const Logger_1 = __importDefault(require("../../tools/Logger"));
const ScheduleManager = __importStar(require("../../service/ScheduleManager"));
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let pricingModel = await db_1.default.pricingModels.findOne({ id: req.params.id }, client);
            if (pricingModel)
                res.json(pricingModel);
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).send({ error: 'Not found' });
        }
        else {
            let pricingModels = await db_1.default.pricingModels.find(req.query, null, client);
            res.status(http_status_codes_1.StatusCodes.OK).json(pricingModels);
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
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let pricingModel = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (pricingModel.require_weekend_pair_booking == null)
            delete pricingModel.require_weekend_pair_booking;
        if (pricingModel.require_full_weekend_booking == null)
            delete pricingModel.require_full_weekend_booking;
        if (pricingModel.weekend_price == null)
            delete pricingModel.weekend_price;
        if (pricingModel.id) {
            let sqlRes = await db_1.default.pricingModels.update(pricingModel, { id: pricingModel.id }, client);
            let resources = await db_1.default.resources.find({ pricing_model_ids: { $jsonb_arr_includes: pricingModel.id } }, null, client);
            for (let resource of resources)
                await ScheduleManager.updateResourceSchedules(resource.id, client);
            res.json(pricingModel);
        }
        else {
            if (pricingModel.id !== undefined)
                delete pricingModel.id;
            let newPricingModel = await db_1.default.pricingModels.insert(pricingModel, client);
            res.json(newPricingModel);
        }
        //TODO Update resource schedules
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
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let userExists = await db_1.default.pricingModels.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db_1.default.pricingModels.delete({ id: req.params.id }, client);
                let resources = await db_1.default.resources.find({ pricing_model_ids: { $jsonb_arr_includes: req.params.id } }, null, client);
                for (let resource of resources)
                    await ScheduleManager.updateResourceSchedules(resource.id, client);
                res.status(http_status_codes_1.StatusCodes.OK).send('Done');
            }
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'user not found' });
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
//# sourceMappingURL=PricingModel.js.map