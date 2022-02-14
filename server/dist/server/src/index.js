"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const Server_1 = tslib_1.__importDefault(require("./Server"));
const Logger_1 = tslib_1.__importDefault(require("./shared/Logger"));
const db_1 = require("./service/db");
db_1.init(() => {
    const port = Number(process.env.PORT || 10000);
    Server_1.default.listen(port, () => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
        Logger_1.default.info('Express server started on port: ' + port);
    }));
});
