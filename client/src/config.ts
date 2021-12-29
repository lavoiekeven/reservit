export default {
    api: {
        URL: process.env.NODE_ENV === 'production' ? '/api' : 'http://127.0.0.1:10000/api'
    }
};