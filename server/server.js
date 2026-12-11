const app = require('./app');
const connectDB = require('./config/db');
const config = require('./config/config');

const startServer = async () => {
  // Connect to Database
  await connectDB();

  const server = app.listen(config.PORT, () => {
    console.log(`[AQI Vision Server] Running on http://localhost:${config.PORT}`);
    console.log(`[AQI Vision Server] ML Service Target: ${config.ML_SERVICE_URL}`);
  });

  // Handle process events
  process.on('unhandledRejection', (err) => {
    console.error(`[Unhandled Rejection]: ${err.message}`, err.stack);
  });

  // Graceful shutdown
  const handleShutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);
  process.once('SIGUSR2', () => {
    server.close(() => {
      process.kill(process.pid, 'SIGUSR2');
    });
  });
};

startServer();
