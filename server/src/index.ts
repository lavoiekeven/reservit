import app from './Server';
import logger from './shared/Logger';

// Start the server
const port = Number(process.env.PORT || 10000);
app.listen(port, async () => {
    logger.info('Express server started on port: ' + port);
});

