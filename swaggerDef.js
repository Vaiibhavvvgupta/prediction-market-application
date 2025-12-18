module.exports = {
    openapi: '3.0.0',
    info: {
        title: 'Prediction Market API',
        version: '1.0.0',
        description: 'API for managing prediction market',
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Local development server',
        },
        // You can add more servers here, for example:
        // {
        //     url: 'https://api.predictionmarket.com',
        //     description: 'Production server',
        // },
    ],
};