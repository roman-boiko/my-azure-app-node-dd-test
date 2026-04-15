import express, { type Request, type Response, type NextFunction } from "express";
import ordersRouter from "./routes/orders.js";
import logger from "./logger.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    logger.info("request completed", {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: Date.now() - start,
    });
  });
  next();
});

app.get("/", (_req: Request, res: Response) => {
  res.json({ message: "Hello from Express 5", status: "ok" });
});

app.use("/orders", ordersRouter);

export default app;
