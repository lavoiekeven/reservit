"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getElectricityAmp = exports.calculatePrice = void 0;
const calculatePrice = (pricingModel, startDate, sleepCount) => {
    return pricingModel.default_unit_price * sleepCount;
};
exports.calculatePrice = calculatePrice;
const getElectricityAmp = (resourceValue) => {
    switch (resourceValue) {
        case '50A':
            return 50;
        case '30A':
            return 30;
        case 'oui':
            return 15;
    }
    return 0;
};
exports.getElectricityAmp = getElectricityAmp;
//# sourceMappingURL=ResourceHelper.js.map