import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connect } from "./db.js";

const cfg = loadConfig();
const db = await connect(cfg.MONGODB_URI, cfg.MONGODB_DB);
const server = createApp(db, cfg).listen(cfg.PORT, () => console.log(`API on :${cfg.PORT}`));

const stop = () => server.close(() => db.client.close().then(() => process.exit(0)));
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
