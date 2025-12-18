import * as express from 'express';
import * as Middleware from '../../middleware/middleware';
import * as Routes from '../../routes';
import * as path from 'path';
import { createClient } from 'redis';
import  {sequelize}  from '../connection/databaseConfig';
// import { initModels } from '../../models/init-models';
import { testConnection } from '../connection/databaseConfig';
import { syncDatabase } from '../../model';



/**
 * @constant {express.Application}
 */
const app: express.Application = express();

/**
 * Serve static files from the 'uploads' directory
 * This should come before other middleware and routes
*/
app.use("/uploads/images", express.static(path.join(__dirname, "../../../uploads/images")));

// export const models =  initModels(sequelize);
// // Initialize database and Redis
const initializeDatabase = async (): Promise<void> => {
  try {
    await testConnection();
    // await testRedisConnection();
    // // Sync database - use force: true only in development
    await syncDatabase(false);
    // await syncDatabase(true);
    
    console.log('✅ Database initialization completed successfully.');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
};
initializeDatabase();

/**
 * redis client init
 */
 export const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});
redisClient.on('error', (err) => console.log('Redis Client Error', err));
redisClient.connect().then((data)=>{console.log("redis connected......")});

/**
 * @constructs express.Application Middleware
 */
Middleware.configure(app);      

/**
//  * @constructs express.Application Routes
 */
Routes.init(app);

/**
 * @constructs express.Application Error Handler
 */
Middleware.initErrorHandler(app);

/**
 * sets port 3000 to default or unless otherwise specified in the environment
 */
app.set('port', process.env.PORT || 3000);


/**
 * sets secret to 'superSecret', otherwise specified in the environment
 */
app.set('secret', process.env.SECRET || 'OurSecret');

/**
 * @exports {express.Application}
 */
export default app;
