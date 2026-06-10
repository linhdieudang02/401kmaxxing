import { Router, type IRouter } from "express";
import healthRouter from "./health";
import clientsRouter from "./clients";
import etfsRouter from "./etfs";
import regimesRouter from "./regimes";
import dashboardRouter from "./dashboard";
import signalsRouter from "./signals";
import backtestRouter from "./backtest";
import newsRouter from "./news";
import meRouter from "./me";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(backtestRouter);
router.use(newsRouter);
router.use(meRouter);
router.use(clientsRouter);
router.use(etfsRouter);
router.use(regimesRouter);
router.use(signalsRouter);

export default router;
