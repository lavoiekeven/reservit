"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelReservation = exports.registerReservation = exports.setUnavailableForReservation = exports.removeSchedule = exports.createSchedule = void 0;
const tslib_1 = require("tslib");
const mongodb_1 = require("mongodb");
const db_1 = tslib_1.__importDefault(require("../service/db"));
const Logger_1 = tslib_1.__importDefault(require("../tools/Logger"));
const createSchedule = (sellingModel_id, resource_id) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        const sellingModel = yield db_1.default.sellingModels().findOne({ _id: new mongodb_1.ObjectId(sellingModel_id) });
        const resource = yield db_1.default.resources().findOne({ _id: new mongodb_1.ObjectId(resource_id) });
        if (sellingModel) {
            if (resource) {
                if (sellingModel.sellingSchedule.type === 'daily') {
                    let schedule = {
                        startDateTime: sellingModel.sellingSchedule.startDate,
                        endDateTime: sellingModel.sellingSchedule.endDate,
                        allowOnlineReservation: sellingModel.allowOnlineReservation,
                        prevSellingModel_id: null,
                        nextSellingModel_id: null,
                        resource_id: resource_id,
                        sellingModel_id: sellingModel._id
                    };
                }
            }
            else {
                Logger_1.default.error('createSchedule : resource not found ' + resource_id);
                return false;
            }
        }
        else {
            Logger_1.default.error('createSchedule : sellingModel not found ' + sellingModel_id);
            return false;
        }
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return false;
});
exports.createSchedule = createSchedule;
const removeSchedule = (sellingModel_id, resource_id) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    return true;
});
exports.removeSchedule = removeSchedule;
const setUnavailableForReservation = (resource_id, startDate, endDate) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
});
exports.setUnavailableForReservation = setUnavailableForReservation;
const registerReservation = (reservation) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    return true;
});
exports.registerReservation = registerReservation;
const cancelReservation = (reservation) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    return true;
});
exports.cancelReservation = cancelReservation;
