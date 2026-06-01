import { Router, type IRouter } from "express";
import healthRouter from "./health";
import incomeRouter from "./income";
import sourcesRouter from "./sources";
import recurringRouter from "./recurring";
import goalsRouter from "./goals";
import notificationsRouter from "./notifications";
import profileRouter from "./profile";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/income", incomeRouter);
router.use("/sources", sourcesRouter);
router.use("/recurring", recurringRouter);
router.use("/goals", goalsRouter);
router.use("/notifications", notificationsRouter);
router.use("/profile", profileRouter);
router.use("/analytics", analyticsRouter);

export default router;
