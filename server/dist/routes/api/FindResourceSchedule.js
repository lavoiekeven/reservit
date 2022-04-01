"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const router = express_1.Router();
const db_1 = tslib_1.__importDefault(require("../../service/db"));
const mongoTool_1 = require("../../tools/mongoTool");
const moment_1 = tslib_1.__importDefault(require("moment"));
const combineDateTime = (date, time) => {
    let mDate = moment_1.default(date);
    let mTime = moment_1.default(time);
    return mDate.add(mTime.hours(), 'hours').add(mTime.minutes(), 'minutes').toDate();
};
router.post('/', (req, res) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let filter = req.body;
    mongoTool_1.objectIdAndDateReviver(filter);
    try {
        if (filter.scheduledDate && filter.duration && filter.resourceType_id) {
            let resources = [];
            let sellingModel = yield db_1.default.sellingModels().findOne({ resourceType_ids: filter.ressourceType_id });
            if (sellingModel && sellingModel.type === 'daily') {
                const startDate = moment_1.default(filter.scheduledDate).startOf('day').toDate();
                const endDate = moment_1.default(filter.scheduledDate).subtract(1, 'days').endOf('day').add(filter.duration, 'days').toDate();
                const startDateTime = combineDateTime(startDate, sellingModel.startTime);
                const endDateTime = combineDateTime(endDate, sellingModel.startTime);
                let cursor = db_1.default.schedules().find({
                    resourceType_id: filter.resourceType_id,
                    startDateTime: { $lte: startDateTime },
                    endDateTime: { $gte: endDateTime },
                    allowOnlineReservation: true
                });
                while (yield cursor.hasNext()) {
                    let schedule = yield cursor.next();
                    let resource = yield db_1.default.resources().findOne({ _id: schedule.resource_id });
                    if (resource) {
                        let resourceFits = true;
                        if (filter.datas && Object.keys(filter.datas).length) {
                            Object.keys(filter.datas).forEach(key => {
                                const filterData = filter.datas[key];
                                if (filterData.type === 'boolean') {
                                    const resourceData = resource.datas[key];
                                    if (filter.datas[key].value !== resourceData.value)
                                        resourceFits = false;
                                }
                                else if (filterData.type === 'string') {
                                    const resourceData = resource.datas[key];
                                }
                                else if (filterData.type === 'number') {
                                    const resourceData = resource.datas[key];
                                }
                                else if (filterData.type === 'length') {
                                    const resourceData = resource.datas[key];
                                }
                                else if (filterData.type === 'surface') {
                                }
                                else if (filterData.type === 'volume') {
                                }
                                else if (filterData.type === 'combobox') {
                                    const resourceData = resource.datas[key];
                                    if (filter.datas[key].value !== resourceData.value)
                                        resourceFits = false;
                                }
                                else if (filterData.type === 'combobox_multiple') {
                                }
                            });
                        }
                        if (resourceFits)
                            resources.push(resource);
                    }
                }
            }
            res.json({ resources, sellingModel });
        }
        else
            res.sendStatus(http_status_codes_1.StatusCodes.BAD_REQUEST);
    }
    catch (err) {
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
}));
exports.default = router;
