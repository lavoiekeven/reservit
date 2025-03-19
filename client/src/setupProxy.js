
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
    app.use(
        '/api',
        createProxyMiddleware({
            target: 'http://localhost:10000',
            //target: 'https://reservation.campingdomainelavoie.com',
            changeOrigin: true,
        })
    );
};