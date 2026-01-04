import configs from './config';
import app from './Server';
import logger from './tools/Logger';
import db from './db'
import * as notificationManager from './service/NotificationManager';
import * as scheduleManager from './service/ScheduleManager'
import templates from './service/templates';
import * as stripeManager from './service/StripeManager';
import * as squareManager from './service/SquareManager';

db.init().then(async () => {
    await scheduleManager.init();
    notificationManager.init();
    templates.init();
    stripeManager.init();
    squareManager.init();

    // Start the server
    const port = Number(process.env.PORT || 10000);
    app.listen(port, async () => {
        logger.info('Express server started on port: ' + port);
    });
});


