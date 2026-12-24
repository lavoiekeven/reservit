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
const ScheduleManager = __importStar(require("../../service/ScheduleManager"));
const Logger_1 = __importDefault(require("../../tools/Logger"));
const moment_1 = __importDefault(require("moment"));
;
router.get('/search', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    let result = { resources: [], scheduleAvailabilities: [], pricingModels: [], reservations: [] };
    const { schedule_start_date, duration, resource_type_id } = req.query;
    try {
        const startDate = (0, moment_1.default)(schedule_start_date).startOf('day').toDate();
        const endDate = (0, moment_1.default)(schedule_start_date).subtract(1, 'days').endOf('day').add(parseInt(duration), 'days').toDate();
        client = await db_1.default.getConnection();
        result.resources = await db_1.default.resources.find({ resource_type_id }, { name: 1 }, client);
        result.scheduleAvailabilities = await db_1.default.scheduleAvailabilities.find({
            resource_type_id,
            start_date: { $lte: startDate },
            end_date: { $gte: endDate }
        }, null, client);
        result.pricingModels = await db_1.default.pricingModels.find({}, null, client);
        result.pricingModels = result.pricingModels.filter((pricingModel) => {
            for (let resource of result.resources) {
                if (resource.pricing_model_ids.includes(pricingModel.id))
                    return true;
            }
            return false;
        });
        result.reservations = await db_1.default.reservations.find({
            resource_type_id,
            start_date: { $lte: endDate },
            end_date: { $gte: startDate },
            status: { $ne: 'canceled' }
        }, null, client);
        res.json(result);
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        if (req.params.id) {
            let resource = await db_1.default.resources.findOne({ id: req.params.id }, client);
            return res.json(resource);
        }
        else {
            let resources = await db_1.default.resources.find(req.query, null, client);
            res.json(resources);
        }
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let resource = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (resource.id) {
            let sqlRes = await db_1.default.resources.update(resource, { id: resource.id }, client);
            await ScheduleManager.updateResourceSchedules(resource.id, client);
            res.json(resource);
        }
        else {
            if (resource.id !== undefined)
                delete resource.id;
            let newResource = await db_1.default.resources.insert(resource, client);
            await ScheduleManager.updateResourceSchedules(newResource.id, client);
            res.json(newResource);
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
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let userExists = await db_1.default.resources.findOne({ id: req.params.id }, client);
            if (userExists) {
                await db_1.default.resources.delete({ id: req.params.id }, client);
                await ScheduleManager.updateResourceSchedules(req.params.id, client);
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
//# sourceMappingURL=Resource.js.map